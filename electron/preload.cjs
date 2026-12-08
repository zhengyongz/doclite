// preload：在 contextIsolation 下向 renderer 暴露最小 API（文件关联打开 + 自动升级）
// 安全说明：升级相关 IPC 均不接受渲染层传入路径/命令（由主进程记账），详见 updater.cjs
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('doclite', {
  // 平台标识（渲染层 UI 分流：darwin/win32/linux 的字体与控件风格）
  platform: process.platform,

  // 拉取启动参数中待打开的文件（返回 { name, size, data: ArrayBuffer } 或 null）
  getOpenFile: () => ipcRenderer.invoke('doclite:get-open-file'),
  // 主进程推送"又有新文件要打开"（单实例二次启动场景）
  onOpenFileChanged: (cb) => {
    const listener = () => cb()
    ipcRenderer.on('doclite:open-file-changed', listener)
    return () => ipcRenderer.removeListener('doclite:open-file-changed', listener)
  },

  // 用系统默认浏览器打开 http/https 外链（MD 文档内链接点击；主进程白名单校验）
  openExternal: (url) => ipcRenderer.invoke('doclite:open-external', url),

  // ---------- 自动升级 ----------
  // 当前应用版本号（侧边栏"版本信息"展示用）
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  // 手动检查更新，返回 { ok, currentVersion, hasUpdate, latestVersion, publishedAt, releaseNotes, asset, error }
  checkUpdate: () => ipcRenderer.invoke('updater:check'),
  // 开始下载最新安装包（进度/完成/错误经 onUpdateStatus 推送）
  startDownload: () => ipcRenderer.invoke('updater:download'),
  // 把主进程记账的安装命令复制到剪贴板（Linux）
  copyInstallCmd: () => ipcRenderer.invoke('updater:copy-install-cmd'),
  // 打开主进程记账的安装包（Windows 启动安装器 / Linux 在文件管理器中显示）
  openInstaller: () => ipcRenderer.invoke('updater:open-installer'),
  // 一键安装（Linux）：pkexec 提权，系统弹原生密码框，返回 { ok, cancelled?, error? }
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  // 安装成功后重启应用加载新版本
  relaunchApp: () => ipcRenderer.invoke('updater:relaunch'),
  // 订阅升级状态：{ type: 'check-result'|'available'|'downloading'|'downloaded'|'error', ... }
  onUpdateStatus: (cb) => {
    const listener = (_e, status) => cb(status)
    ipcRenderer.on('updater:status', listener)
    return () => ipcRenderer.removeListener('updater:status', listener)
  },

  // ---------- 可选转换组件 ----------
  // 组件状态：{ installed, version, source: 'dev'|'system'|'user'|null, scriptUrl }
  getConvertersStatus: () => ipcRenderer.invoke('converters:get-status'),
  // 应用内安装组件（主进程全程：下载 zip→解包校验→写入用户级目录），返回 { ok, version?, status?, error? }
  installConverters: () => ipcRenderer.invoke('converters:install'),
  // 卸载用户级组件（系统级由包管理器移除）
  uninstallConverters: () => ipcRenderer.invoke('converters:uninstall'),

  // ---------- Office→PDF 矢量打印（性能波2，替换截图链）----------
  // 对完整 HTML 文档执行 Chromium printToPDF，返回 { ok, data: Uint8Array, error? }
  // data 为 PDF 字节；图片必须是 data: URL（blob: 跨窗口失效，由转换组件负责转换）
  printPdf: (payload) => ipcRenderer.invoke('convert:print-to-pdf', payload),
})
