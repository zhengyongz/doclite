import { useState, useEffect, useCallback, useRef } from 'react'
import DOMPurify from 'dompurify'
import { useFileStore } from '../../context/FileContext'
import { useI18n } from '../../i18n'

// 字符数硬上限（约 2M 字符）：防扩展名伪装的超大文本拖垮主线程
// 超限时仅渲染前 200K 字符并给出提示条（workbuddy M1）
const HARD_LIMIT = 2_000_000
const TRUNCATE_TO = 200_000

// ---------- marked 解析 Worker 单例（性能波2，方案 H）----------
// 大 MD 的 marked.parse 可阻塞主线程数百毫秒 → 进 Worker；DOMPurify 依赖 DOM
// 留在主线程。worker 构建失败（环境异常）时降级为错误提示，不回退同步解析。
let mdWorkerSingleton = null
const getMdWorker = () => {
  if (mdWorkerSingleton !== null) return mdWorkerSingleton
  try {
    mdWorkerSingleton = new Worker(new URL('../../utils/mdWorker.js', import.meta.url), { type: 'module' })
  } catch {
    mdWorkerSingleton = null // 保持 null：下次重试构建
  }
  return mdWorkerSingleton
}

export default function MdRenderer() {
  const { currentFile, zoomLevel, setPreviewStatus, setError } = useFileStore()
  const { t } = useI18n()
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [html, setHtml] = useState('')
  const [notices, setNotices] = useState([]) // 文档顶部提示条（编码/截断）
  const seqRef = useRef(0) // 渲染竞态守卫（workbuddy M4）：仅接受最新一次请求的结果
  const bodyRef = useRef(null)

  const renderDoc = useCallback(async () => {
    if (!currentFile?.file) return
    // 每次渲染递增序号；异步过程中被更新的请求取代时，本次结果直接丢弃
    const seq = ++seqRef.current
    try {
      setPreviewStatus('loading')
      setStatus('loading')
      setNotices([])

      // 显式 UTF-8 解码：file.text() 对非法字节静默替换为 U+FFFD，永不抛错（workbuddy M2）
      const buf = await currentFile.file.arrayBuffer()
      let text = new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, '')

      // 编码检测：替换字符占比过高时提示疑似非 UTF-8（仍渲染，顶部提示条引导）
      const bad = (text.match(/\uFFFD/g) || []).length
      if (bad > 0 && bad / text.length > 0.001) {
        setNotices((n) => [...n, t('renderer.md.noticeUtf8')])
      }

      // 超大文本降级：截断预览，避免主线程长时间阻塞（workbuddy M1）
      if (text.length > HARD_LIMIT) {
        text = text.slice(0, TRUNCATE_TO)
        setNotices((n) => [...n, t('renderer.md.noticeTruncate', { limit: HARD_LIMIT.toLocaleString(), keep: TRUNCATE_TO.toLocaleString() })])
      }

      // marked 解析进 Worker（性能波2）：主线程只做轻量的解码/检测，大 MD 不再冻 UI。
      // DOMPurify 依赖 DOM，留在主线程同步消毒（L6：禁内联 style 防视觉覆盖伪造 UI）。
      const worker = getMdWorker()
      if (!worker) throw new Error('md worker unavailable')
      const rawHtml = await new Promise((resolve, reject) => {
        const onMessage = (e) => {
          const d = e.data || {}
          if (d.seq !== seq) return // 旧请求的回包，丢弃
          worker.removeEventListener('message', onMessage)
          worker.removeEventListener('error', onError)
          if (d.ok) resolve(d.html)
          else reject(new Error(d.error || 'md worker parse failed'))
        }
        const onError = (e) => {
          worker.removeEventListener('message', onMessage)
          worker.removeEventListener('error', onError)
          reject(new Error('md worker error: ' + (e.message || 'unknown')))
        }
        worker.addEventListener('message', onMessage)
        worker.addEventListener('error', onError)
        worker.postMessage({ seq, text })
      })

      if (seq !== seqRef.current) return // 已被后续请求取代，丢弃本次结果

      const cleanHtml = DOMPurify.sanitize(rawHtml, { FORBID_ATTR: ['style'] })
      setHtml(cleanHtml)
      setStatus('ready')
      setPreviewStatus('ready')
    } catch (err) {
      console.error('[MdRenderer] render error:', err)
      if (seq !== seqRef.current) return
      setStatus('error')
      setError(t('err.md.parse'))
    }
  }, [currentFile, setPreviewStatus, setError])

  useEffect(() => {
    renderDoc()
  }, [renderDoc])

  // 链接事件代理（workbuddy M3/L4）：http(s) 交系统浏览器打开（主进程白名单校验）；
  // #锚点 在文档容器内平滑滚动。CSP 与 will-navigate 保证无其他外联途径。
  const onBodyClick = useCallback((e) => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const href = a.getAttribute('href') || ''
    if (/^https?:\/\//i.test(href)) {
      e.preventDefault()
      window.doclite?.openExternal?.(href)
    } else if (href.startsWith('#')) {
      e.preventDefault()
      let id = href.slice(1)
      let el = document.getElementById(id)
      if (!el) {
        try { el = document.getElementById(decodeURIComponent(id)) } catch { /* 编码不一致时忽略 */ }
      }
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  return (
    <div className="h-full overflow-auto p-4 lg:p-6" style={{ zoom: zoomLevel / 100 }}>
      <div
        className="mx-auto bg-white shadow-soft rounded-lg min-w-[200px] px-8 py-6"
        style={{ maxWidth: '820px', minHeight: '400px' }}
      >
        {status === 'ready' && notices.length > 0 && (
          <div className="mb-4 flex flex-col gap-2">
            {notices.map((n) => (
              <div key={n} className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs leading-relaxed">
                {n}
              </div>
            ))}
          </div>
        )}
        {status === 'ready' && (
          <div
            ref={bodyRef}
            className="md-body"
            onClick={onBodyClick}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
        {status === 'loading' && (
          <div className="flex items-center justify-center py-8 text-ink-400 text-sm">
            <svg className="w-5 h-5 mr-2 animate-spin text-accent-400" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            {t('renderer.md.loading')}
          </div>
        )}
      </div>
    </div>
  )
}