// src/utils/mdWorker.js
// Markdown 解析 Worker（性能波2，workbuddy 方案 H 改良版）
// marked.parse 是 MD 渲染链路中最重的一步（2M 字符可达数百毫秒），搬进 Worker
// 后主线程零阻塞、UI 不冻结。DOMPurify 需要 DOM，留在主线程（且实测占比远小于
// marked）。heading id 生成规则与原实现一致（workbuddy L4）。
import { marked } from 'marked'

let headingSeq = 0
marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens)
      const plain = tokens.map((t) => t.raw || '').join('')
      let id = plain.replace(/^#+\s*/, '').trim().toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .replace(/\s+/g, '-')
      if (!id) id = `heading-${++headingSeq}`
      return `<h${depth} id="${id}">${text}</h${depth}>`
    },
  },
})

self.onmessage = (e) => {
  const { seq, text } = e.data || {}
  try {
    const html = marked.parse(text, { gfm: true, breaks: false })
    self.postMessage({ seq, ok: true, html })
  } catch (err) {
    self.postMessage({ seq, ok: false, error: String(err && err.message || err) })
  }
}
