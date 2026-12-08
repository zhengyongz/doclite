// electron/print-pdf.cjs
// HTML → PDF 打印服务（性能波2，printToPDF 替换 html2canvas+jsPDF 截图链）：
//   转换组件把 Office 文档渲染为标准 HTML（docx-preview / 表格 / 幻灯片布局），
//   本模块用 Chromium printToPDF 输出**矢量、可选文本**的 PDF——
//   替代旧截图链后：产物体积降约一个数量级、可搜索可复制、无需 html2canvas/jsPDF。
// 架构：渲染层经 preload window.doclite.printPdf() → IPC → 隐藏窗口加载 HTML → printToPDF。
// 复用：metrics/L4 冒烟宿主也 require 本模块注册同一 IPC（保持转换组件环境一致）。
const { BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const fs = require('fs')
const os = require('os')

// printToPDF 在低内存/无显示环境偶发 viz CopyOutput 失败（R-132 环境病），失败重试一次
const printToPdfWithRetry = async (wc, opts) => {
  try {
    return await wc.printToPDF(opts)
  } catch {
    await new Promise((r) => setTimeout(r, 800))
    return await wc.printToPDF(opts)
  }
}

let printSeq = 0

/**
 * @param {object} p
 * @param {string} p.html        完整 HTML 文档字符串（图片须为 data: URL，blob: 跨窗口失效）
 * @param {'portrait'|'landscape'} [p.orientation]
 * @param {string|{width:number,height:number}} [p.format] 页尺寸：'A4' 或英寸对象（docx/pptx 按文档真实尺寸）
 * @returns {Promise<Uint8Array>} PDF 字节
 */
async function printHtmlToPdf({ html, orientation = 'portrait', format = 'A4', background = true }) {
  // R-152（workbuddy 审查 M3）：临时 HTML 落盘三重加固——
  //   ① mkdtemp 随机子目录：防 /tmp sticky 目录下的符号链接预占位攻击（同机其他用户
  //     预建同名 symlink 可让应用以本用户权限覆盖任意文件）；
  //   ② 0o600 + 'wx'：仅属主可读写且必须新建（已存在即失败，双保险防跟随符号链接）；
  //   ③ finally 删整个目录：转换窗口内不给同机其他用户留可读的用户文档副本
  //   （HTML 含用户文档全文，旧实现 0644 权限可被同机其他用户读取）。
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'doclite-print-'))
  const tmpFile = path.join(tmpDir, `page-${++printSeq}.html`)
  fs.writeFileSync(tmpFile, html, { encoding: 'utf8', flag: 'wx', mode: 0o600 })

  const win = new BrowserWindow({ show: false, width: 1200, height: 900 })
  try {
    await win.loadFile(tmpFile)
    // 字体就绪后再打印，避免首帧用回退字体排版（与 L4 C1 同一手法）
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)').catch(() => {})
    const buf = await printToPdfWithRetry(win.webContents, {
      // Chromium printToPDF 的自定义页尺寸单位是英寸
      pageSize: format,
      landscape: orientation === 'landscape',
      printBackground: background,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      // headerTemplate/footerTemplate 为空串才可保持零页边干扰
      headerTemplate: '<span></span>',
      footerTemplate: '<span></span>',
    })
    return buf
  } finally {
    try { win.destroy() } catch { /* 已销毁 */ }
    fs.rm(tmpDir, { recursive: true, force: true }, () => {})
  }
}

function registerPrintToPdfIpc() {
  ipcMain.handle('convert:print-to-pdf', async (_e, payload) => {
    // 参数校验：html 必须是字符串（长度上限 64MB，超限视为异常输入）
    if (!payload || typeof payload.html !== 'string' || payload.html.length > 64 * 1024 * 1024) {
      return { ok: false, error: '无效的打印参数' }
    }
    try {
      const data = await printHtmlToPdf(payload)
      return { ok: true, data }
    } catch (err) {
      return { ok: false, error: (err && err.message) || 'printToPDF 失败' }
    }
  })
}

module.exports = { printHtmlToPdf, registerPrintToPdfIpc }
