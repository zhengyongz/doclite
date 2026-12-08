#!/usr/bin/env node
// scripts/metrics.mjs
// 性能测量编排：spawn electron 跑 metrics-run.cjs，解析结果落盘
// 用法：npm run metrics [-- --tag=v0.8.5 --out=metrics/baseline-v0.8.5.json]
import { spawn } from 'child_process'
import { spawnSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const electronBin = path.join(ROOT, 'node_modules', '.bin', 'electron')

const arg = (k, d) => {
  const a = process.argv.find((x) => x.startsWith(`--${k}=`))
  return a ? a.slice(k.length + 3) : d
}
const tag = arg('tag', 'run')
const out = arg('out', path.join(ROOT, 'metrics', `metrics-${tag}.json`))

// 与 smoke 相同的环境清理（剔除 ELECTRON_RUN_AS_NODE）
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
if (!env.DISPLAY && !env.WAYLAND_DISPLAY) env.ELECTRON_OZONE_PLATFORM_HINT = 'headless'

console.log(`[metrics] tag=${tag} → ${out}`)
const t0 = Date.now()
const child = spawn(electronBin, ['--js-flags=--expose-gc', path.join(ROOT, 'scripts', 'metrics-run.cjs'), `--tag=${tag}`], {
  env, stdio: ['ignore', 'pipe', 'pipe'],
})

let stdout = ''
let stderr = ''
child.stdout.on('data', (d) => { stdout += d })
child.stderr.on('data', (d) => { stderr += d })

const code = await new Promise((resolve) => child.on('close', resolve))
if (code !== 0) {
  console.error('[metrics] 运行失败，exit=' + code)
  console.error(stdout.slice(-3000)); console.error(stderr.slice(-2000))
  console.error('提示：本机 memory/swap 压力可能影响结果，必要时重跑取稳定值')
  process.exit(1)
}

const m = stdout.match(/RESULT_JSON: (.+)/)
if (!m) { console.error('[metrics] 未解析到 RESULT_JSON'); console.error(stdout.slice(-3000)); process.exit(1) }
const result = JSON.parse(m[1])
result.wallMs = Date.now() - t0

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(result, null, 2), 'utf8')

const MB = (b) => (b / 1048576).toFixed(0)
console.log(`\n══ DocLite 性能测量 · ${result.tag} ══`)
console.log(`冷启动 loadFile: ${result.coldStart.loadFileMs} ms  (appRoot=${result.coldStart.appRoot})`)
console.log(`idle 进程树 RSS: ${MB(result.idle.rss)} MB / ${result.idle.procs} 进程`)
for (const s of result.scenarios) {
  console.log(`  ${s.name.padEnd(5)} 打开耗时 ${String(s.openMs).padStart(6)} ms · RSS 增量 ${MB(s.rssDelta).padStart(4)} MB · DOM 节点 ${s.domNodes} · ${s.ok ? 'OK' : 'FAIL'}`)
}
console.log(`\n已写入 ${out}`)
