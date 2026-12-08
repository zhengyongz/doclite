import { useState, useEffect, useCallback, useMemo, useRef, useLayoutEffect } from 'react'
import * as XLSX from 'xlsx'
import { useFileStore } from '../../context/FileContext'
import { useI18n } from '../../i18n'

// ---------- Tab icon ----------
function SheetIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <line x1="3" y1="9" x2="21" y2="9"/>
      <line x1="3" y1="15" x2="21" y2="15"/>
      <line x1="9" y1="3" x2="9" y2="21"/>
      <line x1="15" y1="3" x2="15" y2="21"/>
    </svg>
  )
}

// ---------- 行虚拟化常量（性能波2，workbuddy 方案 G 改良版）----------
// sheet_to_json 的数据仍全量解析（库限制，二维数组比 DOM 便宜两个数量级），
// 只虚拟化渲染层：未实测行用估高，渲染过的行用实测高，渐进校准（与 PdfRenderer
// 前缀和方案同构）。行高不匹配的多行/长文本单元格从此不再撑爆 DOM。
const EST_ROW_H = 32          // 估高：py-1.5(12px) + text-sm 行高(20px)，CSS 像素
const ROW_BUFFER = 10         // 视口外上下缓冲行数

export default function XlsxRenderer() {
  const { currentFile, zoomLevel, setPreviewStatus, setError } = useFileStore()
  const { t } = useI18n()
  const [sheets, setSheets] = useState([])      // [{ name, rows[][] }]
  const [activeIdx, setActiveIdx] = useState(0)
  const [viewRange, setViewRange] = useState({ start: 0, end: ROW_BUFFER * 2 })

  const scrollElRef = useRef(null)   // 滚动容器
  const tableBodyRef = useRef(null)  // 用于实测可见行高
  const heightsRef = useRef({})      // heights[ri] = 实测行高（CSS 像素，不含 zoom）

  const parseFile = useCallback(async () => {
    if (!currentFile?.file) return
    try {
      setPreviewStatus('loading')
      const arrayBuffer = await currentFile.file.arrayBuffer()
      const workbook = XLSX.read(arrayBuffer, { type: 'array' })

      const parsed = workbook.SheetNames.map((name) => {
        const ws = workbook.Sheets[name]
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
        return { name, rows }
      })

      heightsRef.current = {} // 换表/换文件：高度缓存全部作废
      setSheets(parsed)
      setActiveIdx(0)
      setViewRange({ start: 0, end: ROW_BUFFER * 2 })
      setPreviewStatus('ready')
    } catch (err) {
      console.error('[XlsxRenderer] parse error:', err)
      setError(t('err.xlsx.parse'))
    }
  }, [currentFile, setPreviewStatus, setError])

  useEffect(() => {
    parseFile()
  }, [parseFile])

  const rows = sheets[activeIdx]?.rows || []
  const rowCount = rows.length

  // 性能波1（workbuddy 方案 C）：依赖 sheets，缓存避免每次 render 全 sheet 全行遍历
  // （必须在早退 return 之前，保持 hooks 顺序稳定）
  const maxCols = useMemo(
    () => sheets.reduce((mx, s) => s.rows.reduce((m, r) => Math.max(m, r.length), mx), 1),
    [sheets]
  )

  // ---------- 全表高度前缀和（实测高优先，未实测用估高），滚动 O(1) 定位 ----------
  // 高度计算口径：单个 tr 的 CSS 高（不含 zoom），页面布局高 = 高度 × zoom
  const prefixHeights = useMemo(() => {
    const h = heightsRef.current
    const arr = new Array(rowCount)
    let acc = 0
    for (let i = 0; i < rowCount; i++) {
      acc += h[i] || EST_ROW_H
      arr[i] = acc
    }
    return arr
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowCount, rows, sheets, activeIdx, viewRange.version || 0])

  const totalHeight = rowCount > 0 ? prefixHeights[rowCount - 1] : 0

  const computeViewRange = useCallback((scrollTop, viewH, zoom) => {
    if (rowCount === 0) return { start: 0, end: 0 }
    const scaled = (i) => prefixHeights[i] * zoom
    // 二分：累积高（含 i 行）×zoom > scrollTop 的最小 i —— 即视口顶所在行
    let lo = 0, hi = rowCount - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (scaled(mid) > scrollTop) hi = mid; else lo = mid + 1
    }
    const start = lo
    let end = start
    const top = start > 0 ? scaled(start - 1) : 0
    while (end < rowCount && (end > 0 ? scaled(end - 1) : 0) < top + viewH) end++
    return {
      start: Math.max(0, start - ROW_BUFFER),
      end: Math.min(rowCount, end + ROW_BUFFER),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefixHeights, rowCount])

  const handleScroll = useCallback(() => {
    const el = scrollElRef.current
    if (!el) return
    const zoom = (zoomLevel || 100) / 100
    const next = computeViewRange(el.scrollTop, el.clientHeight, zoom)
    setViewRange((prev) => (prev.start === next.start && prev.end === next.end ? prev : next))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computeViewRange, zoomLevel])

  // 缩放变化时按新 zoom 重算窗口（滚动位置不动，视口有效高度变化）
  useEffect(() => {
    const el = scrollElRef.current
    if (!el) return
    const zoom = (zoomLevel || 100) / 100
    const next = computeViewRange(el.scrollTop, el.clientHeight, zoom)
    setViewRange((prev) => ({ ...next, version: (prev.version || 0) + 1 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computeViewRange, zoomLevel])

  // 渲染后实测可见行高并回填缓存（渐进校准；有变化才触发前缀和重建）
  useLayoutEffect(() => {
    const tbody = tableBodyRef.current
    if (!tbody) return
    const trs = tbody.querySelectorAll('tr[data-ri]')
    let changed = false
    const zoom = (zoomLevel || 100) / 100
    trs.forEach((tr) => {
      const ri = Number(tr.dataset.ri)
      const measured = Math.round(tr.getBoundingClientRect().height / zoom)
      if (measured > 0 && heightsRef.current[ri] !== measured) {
        heightsRef.current[ri] = measured
        changed = true
      }
    })
    if (changed) setViewRange((prev) => ({ ...prev, version: (prev.version || 0) + 1 }))
  }, [viewRange, zoomLevel])

  if (sheets.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-ink-400 text-sm">
        {t('renderer.xlsx.loading')}
      </div>
    )
  }

  const sheet = sheets[activeIdx]

  const zoom = (zoomLevel || 100) / 100
  const { start, end } = viewRange
  const topPad = start > 0 ? Math.round(prefixHeights[start - 1] * zoom) : 0
  const bottomPad = Math.max(0, Math.round((totalHeight - (end > 0 ? prefixHeights[end - 1] : 0)) * zoom))
  const visibleRows = rows.slice(start, end)

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Sheet tabs。data-immersive-guard（R-134）：沉浸侧栏展开时盖住左缘，
          鼠标要来点页签时热区据此收起让位 */}
      {sheets.length > 1 && (
        <div data-immersive-guard="" className="flex gap-0 overflow-x-auto border-b border-ink-200 bg-ink-50 px-2">
          {sheets.map((s, i) => (
            <button
              key={s.name}
              onClick={() => setActiveIdx(i)}
              className={`
                flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors
                ${i === activeIdx
                  ? 'border-accent-500 text-accent-700 bg-white'
                  : 'border-transparent text-ink-400 hover:text-ink-600 hover:bg-ink-100'
                }
              `}
            >
              <SheetIcon className="w-3.5 h-3.5" />
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Table area */}
      <div ref={scrollElRef} onScroll={handleScroll} className="flex-1 overflow-auto p-2 lg:p-4" style={{ zoom }}>
        <div className="inline-block min-w-full rounded-lg border border-ink-200 overflow-hidden shadow-soft bg-white">
          <table className="min-w-full border-collapse text-sm">
            <tbody ref={tableBodyRef}>
              {/* 占位撑高：视口外的行不进 DOM（性能波2） */}
              {topPad > 0 && (
                <tr aria-hidden="true"><td colSpan={maxCols + 1} style={{ padding: 0, border: 0, height: topPad }} /></tr>
              )}
              {visibleRows.map((row, i) => {
                const ri = start + i
                return (
                  <tr key={ri} data-ri={ri} className={ri === 0 ? 'bg-ink-50 font-semibold' : 'even:bg-ink-50/30'}>
                    {/* Row number */}
                    <td className="px-2 py-1.5 text-[11px] text-ink-300 text-right border-r border-ink-100 select-none w-10 shrink-0">
                      {ri + 1}
                    </td>
                    {Array.from({ length: maxCols }).map((_, ci) => {
                      const val = row[ci]
                      const display = val === undefined || val === null ? '' : String(val)
                      return (
                        <td
                          key={ci}
                          className="px-3 py-1.5 text-ink-700 border-r border-ink-100 last:border-r-0 whitespace-pre-wrap break-words max-w-[300px]"
                        >
                          {display}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
              {bottomPad > 0 && (
                <tr aria-hidden="true"><td colSpan={maxCols + 1} style={{ padding: 0, border: 0, height: bottomPad }} /></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
