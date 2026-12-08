// scripts/metrics-run.cjs
// 性能测量宿主（Electron 独立主程序，仿 smoke L4 架构）：
//   启动耗时 / idle 进程树 RSS / 各格式大样本打开耗时与内存增量
// 用法：electron scripts/metrics-run.cjs [--tag=v0.8.5]
// 输出：stdout 最后一行 RESULT_JSON: {...}，由 metrics.mjs 解析落盘
const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const fs = require('fs')

const ROOT = path.join(__dirname, '..')

// ---------- 环境与 L4 一致：有显示不加开关（保持 GPU 进程真实形态） ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- 进程树 RSS（/proc，页×4KB；对比口径统一用 RSS） ----------
function treeRss(rootPid) {
  const pidRss = new Map() // pid -> rssBytes
  const pidPpid = new Map()
  for (const dir of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(dir)) continue
    try {
      const stat = fs.readFileSync(`/proc/${dir}/stat`, 'utf8')
      // comm 字段带括号：从最后一个 ')' 之后取
      const after = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
      const ppid = Number(after[1])
      const rssPages = Number(after[21])
      pidPpid.set(Number(dir), ppid)
      pidRss.set(Number(dir), rssPages * 4096)
    } catch { /* 进程消失，忽略 */ }
  }
  // 收集 rootPid 及其全部子孙
  const kids = new Map()
  for (const [pid, ppid] of pidPpid) {
    if (!kids.has(ppid)) kids.set(ppid, [])
    kids.get(ppid).push(pid)
  }
  let total = 0
  let count = 0
  const walk = (pid) => {
    const rss = pidRss.get(pid)
    if (rss != null) { total += rss; count++ }
    for (const c of kids.get(pid) || []) walk(c)
  }
  walk(rootPid)
  return { rss: total, procs: count }
}

// ---------- printToPDF 合成大 PDF（与 L4 C 段同一手法，R-132 已验证鲁棒） ----------
const printToPdfRetry = async (wc, opts) => {
  try { return await wc.printToPDF(opts) } catch (e) {
    await sleep(800)
    return await wc.printToPDF(opts)
  }
}

async function synthLargePdf(tmpDir, pages) {
  const w = new BrowserWindow({ show: false, width: 800, height: 600 })
  let buf = null
  try {
    await w.loadURL('data:text/html,<body></body>')
    await w.webContents.executeJavaScript(`
      (() => {
        document.body.innerHTML = '<style>@page{size:A4;margin:16px}div{page-break-after:always;font:16px sans-serif}</style>'
          + Array.from({ length: ${pages} }, (_, i) =>
              '<div><h3>Metrics 合成页 ' + (i + 1) + '</h3>' +
              Array.from({ length: 25 }, (_, j) => '<p>页 ' + (i + 1) + ' 段落 ' + (j + 1) + '：The quick brown fox jumps over the lazy dog 中文混合内容测试。</p>').join('') +
              '</div>').join('')
        return document.querySelectorAll('div').length
      })()
    `)
    await w.webContents.executeJavaScript('document.fonts.ready.then(() => true)')
    buf = await printToPdfRetry(w.webContents, { pageSize: 'A4', printBackground: false })
  } finally { w.destroy() }
  const p = path.join(tmpDir, 'metrics-large.pdf')
  fs.writeFileSync(p, buf)
  return p
}

async function synthLargeDocx(tmpDir) {
  const { Document, Packer, Paragraph } = require('docx')
  const paras = []
  for (let i = 0; i < 2200; i++) {
    paras.push(new Paragraph({ text: `Metrics 合成 DOCX 第 ${i + 1} 段。` + (i % 3 === 0 ? ' 加长混排：The quick brown fox jumps over the lazy dog.' : '') }))
    if (i % 12 === 0) paras.push(new Paragraph({ text: `标题行 ${i / 12}` }))
  }
  const doc = new Document({ sections: [{ children: paras }] })
  const buf = await Packer.toBuffer(doc)
  const p = path.join(tmpDir, 'metrics-large.docx')
  fs.writeFileSync(p, buf)
  return p
}

async function synthLargeXlsx(tmpDir) {
  const XLSX = require('xlsx')
  const rows = []
  for (let r = 0; r < 10000; r++) rows.push(Array.from({ length: 20 }, (_, c) => `R${r + 1}C${c + 1}`))
  const ws = XLSX.utils.aoa_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Metrics')
  const p = path.join(tmpDir, 'metrics-large.xlsx')
  XLSX.writeFile(wb, p)
  return p
}

function synthLargeMd(tmpDir) {
  const p = path.join(tmpDir, 'metrics-large.md')
  const lines = ['# Metrics 合成 MD\n']
  for (let i = 0; i < 20000; i++) {
    lines.push(`## 第 ${i + 1} 节\n\n这是合成段落 ${i + 1}，用于测量 Markdown 解析与渲染性能，包含**加粗**、*斜体*、\`code\` 与 [链接](https://example.com)。\n`)
  }
  fs.writeFileSync(p, lines.join('\n'), 'utf8')
  return p
}

// 各渲染器「渲染完成」的 DOM 标志
const DONE_MARK = {
  '.md': '.md-body',
  '.markdown': '.md-body',
  '.pdf': "canvas[data-render-key]", // PdfRenderer 独有指纹（R-108）
  '.docx': '.docx-page',
  '.xlsx': 'table tbody tr',
}

async function main() {
  const tag = (process.argv.find((a) => a.startsWith('--tag=')) || '--tag=run').slice(6)
  const tmpDir = path.join(ROOT, '.temp', 'metrics')
  fs.mkdirSync(tmpDir, { recursive: true })

  const t0 = Date.now()
  ipcMain.handle('doclite:get-open-file', async () => openFilePayload)
  ipcMain.handle('doclite:open-external', async () => ({ ok: true }))
  ipcMain.handle('app:get-version', () => app.getVersion())
  let openFilePayload = null

  const win = new BrowserWindow({
    show: false, width: 1440, height: 900,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(ROOT, 'electron', 'preload.cjs') },
  })
  await win.loadFile(path.join(ROOT, 'dist', 'index.html'))
  const loadMs = Date.now() - t0
  await sleep(1500)
  const rootExists = await win.webContents.executeJavaScript("!!document.querySelector('.app-root')").catch(() => false)

  // idle 稳定采样：两次间隔采样取均值
  await sleep(4000)
  const idle1 = treeRss(process.pid)
  await sleep(2000)
  const idle2 = treeRss(process.pid)

  const scenarios = []

  const runScenario = async (name, filePath) => {
    const ext = path.extname(filePath)
    const mark = DONE_MARK[ext] || '.app-root'
    const before = treeRss(process.pid)
    const s0 = Date.now()
    const data = fs.readFileSync(filePath)
    openFilePayload = { name: path.basename(filePath), size: data.length, data }
    win.webContents.send('doclite:open-file-changed')
    let ok = false
    for (let i = 0; i < 90; i++) { // 最多 45s
      await sleep(500)
      ok = await win.webContents.executeJavaScript(`!!document.querySelector(${JSON.stringify(mark)}) && document.querySelectorAll(${JSON.stringify(mark)}).length > 0`).catch(() => false)
      if (ok) break
    }
    const openMs = ok ? Date.now() - s0 : -1
    if (!ok) {
      const diag = await win.webContents.executeJavaScript(`(() => {
        const tops = Array.from(document.querySelectorAll('main > *, .app-root > *')).slice(0, 6).map(e => e.className || e.tagName)
        return { tops: JSON.stringify(tops), body: document.body.innerText.slice(0, 200) }
      })()`).catch((e) => ({ tops: 'ERR:' + e.message, body: '' }))
      console.log(`[metrics][diag] ${name} FAIL 诊断:`, JSON.stringify(diag))
    }
    await sleep(2500) // 渲染稳定 + GC 余量
    const after = treeRss(process.pid)
    // DOM 节点数（虚拟化效果的核心指标）
    const domNodes = await win.webContents.executeJavaScript('document.querySelectorAll("*").length').catch(() => -1)
    scenarios.push({
      name, ext, openMs, ok, fileKB: Math.round(data.length / 1024),
      treeRssBefore: before.rss, treeRssAfter: after.rss,
      rssDelta: after.rss - before.rss, domNodes,
    })
  }

  // 场景顺序：小债务在前（pdf/docx/xlsx），大债务的 md 最后，避免场景间内存污染（口径已注明）
  const samples = {
    pdf: await synthLargePdf(tmpDir, 200),
    docx: await synthLargeDocx(tmpDir),
    xlsx: await synthLargeXlsx(tmpDir),
    md: synthLargeMd(tmpDir),
  }

  for (const [k, p] of Object.entries(samples)) {
    await win.webContents.executeJavaScript('if (window.gc) window.gc(); true').catch(() => {})
    await sleep(1000)
    await runScenario(k, p)
  }

  const result = {
    tag, ts: new Date().toISOString(),
    coldStart: { loadFileMs: loadMs, appRoot: rootExists },
    idle: { rss: Math.round((idle1.rss + idle2.rss) / 2), procs: idle2.procs, rss1: idle1.rss, rss2: idle2.rss },
    scenarios,
    system: { platform: process.platform, electron: process.versions.electron },
  }
  console.log('RESULT_JSON: ' + JSON.stringify(result))
  win.destroy()
  app.exit(0)
}

app.whenReady().then(main).catch((e) => { console.error('[metrics] 失败:', e); app.exit(1) })
