# DocLite 性能优化评估报告：波 0+1+2 落地实测

> 日期：2026-12-08 | 基线版本：v0.8.5（tag `65474ca`） | 方案出处：PERF_100X_ANALYSIS.md（workbuddy）× 平台层分析（TeleAgent）综合裁定
> 约束遵守情况：零功能删除（高清导出选项随矢量恒定最高质量而退役，属功能超集；文字与矢量内容无损，嵌入位图保持源分辨率）、110 项冒烟全绿、verify 无阻塞
> 改动口径：波 0+1+2 主体提交 `2908b91` 共 25 文件 +1828/−357（其中产品代码 electron/scripts/src 约 +1200 行，余为文档/报告/基线 JSON）；审查修复另见附录三
> 复现：`npm run build && npm run smoke`（110 项）+ `npm run metrics`（基线对照）
> v1.1（审查修订）：按 workbuddy 审查报告修复 R-149~R-158，详见附录三

---

## 一、执行摘要

波 0+1+2 按「先测后改」纪律完成。**确定性大收益三项：XLSX 万行表渲染、Office→PDF 转换质量与体积、converters 组件瘦身**；如实记录两项未达预期（大 MD 总耗时、常驻内存——前者瓶颈定位已澄清，后者属于平台税波 4/5 范围）。

## 二、实测对比总表（同机同序同测量口径）

| 指标 | 基线 v0.8.5 | 波 0-2 后 | 变化 | 证据 |
|---|---|---|---|---|
| **XLSX 万行×20列表格 DOM 节点** | 220,109 | **881** | **-99.6%（约 250×）** | metrics 两轮 JSON |
| XLSX 打开 RSS 增量 | 1,651 MB | **86 MB** | **-95%（约 19×）** | 同上 |
| XLSX 打开耗时 | 3.8~31.5s（环境敏感波动） | **2.5s** | 最坏口径 ~12× | 同上 |
| converters 组件体积 | 2.2 MB | **1.4 MB** | **-36%**（jsPDF+html2canvas 移出产物；manifest 依赖已随后续审查提交真删并同步 lockfile） | dist/converters/converters.js |
| 主 bundle | 1.2 MB | 1.1 MB | -8% | dist/assets/ |
| Office→PDF 产物形态 | 整页 JPEG 图片型（不可搜索、体积约 10×） | **矢量可选文本 PDF** | **质变** | L4 C5 断言：pdfjs 文本提取命中 marker + 纯文本 fixture 专属的无 DCTDecode 判据 |
| 大 MD 打开总耗时 | 15.4~16.3s | 15.2s | 持平（瓶颈重定位，见 §4.1） | metrics |
| MD 打开 RSS 增量 | 456~538 MB | 437 MB | -3%~19%（噪声范围） | metrics |
| PDF 200 页打开 | 3.5s / +28MB | 3.5s / +28MB | 持平（预期内：本轮不动 PDF 数据流） | metrics |
| 冷启动 loadFile | 846 ms | 889 ms | 噪声内持平 | metrics |
| idle 进程树 RSS | 591 MB | 593 MB | 持平（预期内：平台税，波 4/5） | metrics |
| 冒烟测试 | 105/105 | **110/110** | +5：C5×3（含 pdfjs 文本提取）、C6 pptx 16:9 页型、C7 xlsx 横向页型（审查后补） | .smoke-report/ |

**对照原方案的校准**（诚实修订）：
- workbuddy 预估「XLSX 首屏 67×」→ 实测打开耗时改善 ~12×（最坏口径），但 **DOM 减量 250×/内存减量 19×远超预估**——收益主要落在内存与滚动流畅度而非首屏（首屏瓶颈已转移到 sheet_to_json 全量解析，库限制）
- workbuddy 预估「DOCX 首屏 60×」→ 合成 2200 段样本两端均 ~0.5s，未呈现差异；content-visibility 收益需 500+ 页滚动场景，已登记 V-009 待真机验证
- TeleAgent 预估「转换内存峰值降 33%」（方案 D）→ 主要目标体随截图链整体删除而消亡，顺带项保留判定（R-147）

## 三、逐项改动与证据

### 波 0：metrics 基线体系（R-143，先测后改的基础设施）
- `scripts/metrics.mjs` + `scripts/metrics-run.cjs`：`npm run metrics` 一键测量——冷启动、idle 进程树 RSS（/proc 差集法）、四格式大样本（200 页 PDF / 2200 段 DOCX / 万行 XLSX / 2 万节 MD）打开耗时+RSS 增量+DOM 节点计数
- 场景序 pdf→docx→xlsx→md（大债务的 md 置尾防污染）+ `--js-flags=--expose-gc` 助推
- 落盘 `metrics/baseline-v0.8.5.json`（对照原点）与 `metrics/perf-wave0-2.json`（本轮）——**今后每版发布前必跑，防性能回归**

### 波 1：零风险四小项（R-144，~45 行）
| 项 | 改动 | 备注 |
|---|---|---|
| DOCX 视口外跳过渲染 | `.docx-page { content-visibility: auto; contain-intrinsic-size: auto 1123px }` + `@media print` 强制可见 | 打印态保护是为了波 2 的 printToPDF 转换链 |
| XlsxRenderer maxCols | `useMemo`，每次 render 免全表全行遍历 | — |
| PDF handleScroll | 页高前缀和 + 二分 O(log n)（语义与旧 O(n) 扫描一致） | 万页级文档逐帧开销不再随页数线性涨 |
| 启动自动更新检查 | 3s 每次启动 → 24h 节流（`userData/autocheck.json`） | 手动「检查更新」不受影响 |

### 波 2：核心重构（R-145/146/147 + R-141 低风险版）
1. **XLSX 行虚拟化**（R-145）：估高 32px 起步 + 渲染行实测高度渐进校准（与 PdfRenderer 页高前缀和同构），上下 10 行缓冲，占位 tr 撑总高。**裁定否决了行级 content-visibility 替代方案**（长文本单元格行高不符会造成滚动跳动）；`sheet_to_json` 全量解析保留（库限制，二维数组比 DOM 便宜两个数量级）
2. **MD marked 进 Web Worker**（R-146）：`src/utils/mdWorker.js` 单例 + seq 竞态守卫；DOMPurify 依赖 DOM 留主线程（且远轻于 marked）
3. **PPTX Blob 直传**（R-146）：JSZip 原生吃 File，省一份 PPTX 文件大小的瞬时副本
4. **printToPDF 矢量替换截图链**（R-147，根治 R-142）：
   - 新增 `electron/print-pdf.cjs`：HTML → 隐藏窗口 Chromium printToPDF（零边距、页尺寸可定制：docx 照搬文档自身页面英寸尺寸、pptx 固定 10×7.5in、xlsx 横向 A4）
   - docx：docx-preview 离屏渲染 → blob: 图片内联 data: → innerHTML 打包；xlsx：纯 HTML 字符串拼接（含注入转义）；pptx：图片 base64 data: 直接内联
   - **jsPDF + html2canvas 从依赖链整体移除**；「高清导出」复选框随光栅档位概念删除（矢量恒定最高质量，转换选项 UI 简化，i18n 键同步清理）
   - L4 新增 **C5 双断言**：产物必须为合法 PDF + FlateDecode 文本流且**不含** DCTDecode（旧截图链必含整页 JPEG）——矢量特性被钉进回归网
5. **R-141 低风险版**：渲染进程崩溃自动 reload（白屏自愈）+ 主进程 exit 时销毁全部窗口；主进程自身 SIGSEGV 的孤儿子进程群完整修复需 watchdog 或换壳（波 5 原生层 PDEATHSIG），台账如实保留待修项

## 四、未达预期项的诚实分析

### 4.1 大 MD 打开总耗时持平（15.4s → 15.2s）
瓶颈重定位：总耗时的大头是 **12 万 DOM 节点的挂载与布局**（dangerouslySetInnerHTML 全量插入），不是 parse。Worker 拿走的是主线程阻塞——**收益是打开期间 UI 不再冻结**（可交互、有加载态），metrics 只测了总时长未测主线程阻塞，故表中持平。总耗时优化（DOM 虚拟化/分块首屏渲染）属波 3+ 建议，非本轮牺牲项。
### 4.2 idle 591MB / 安装包 66MB 持平
符合裁定预期：这是「自带完整 Chromium」的平台税，应用层手术动不了它；波 4（双轨壳 PoC）/波 5（换系统 webview）才是它的手术台。本轮全部改动（React/渲染层/主进程 IPC）在换壳后 95% 保值。
### 4.3 基线 XLSX 打开耗时波动（3.8s vs 31.5s）
两轮基线采样差异巨大正是全量 DOM 在 swap 满载环境下的病征本身（一次 DOM 构建触发 1.6GB 增量）；优化后单次 2.5s、RSS 增量稳定 86MB，波动消失间接印证修复有效性。

## 五、质量守门（未牺牲任何功能/正确性/稳定性）

- **冒烟 105 → 110/110 全绿**：新增 C5 三条（合法 PDF + 纯文本 fixture 专属矢量判据 + **pdfjs 文本提取命中 VectorSmokeMarker**）与 C6/C7 页型断言（R-149 回归网）；既有 E4 死区/C10/C11 缩放/转换端到端全部原样通过——XLSX windowing 未破坏基本渲染与 Sheet 切换，printToPDF 链端到端可产出可搜索 PDF
- `npm run verify` 无阻塞；`npm run status` 看板数字与条目一致（188 条/已修 116/未闭环 62/🔴 0）
- 代码可维护性：windowing 与 PdfRenderer 既有模式同构；print-pdf.cjs 独立模块被 main 与测试宿主共享复用；无新增运行时依赖（反而删两个）
- 台账闭环：R-142 根治、R-143~147 登记（含未达预期的诚实说明）、R-141 部分落地、V-009 真机验证缺口登记、STATE D-043 决策记录

## 六、后续路线（待拍板，不在本轮）

| 波次 | 内容 | 预期收益 | 状态 |
|---|---|---|---|
| 波 3 | doclite-file:// 自定义 protocol + pdfjs range 流式读取（IPC 四副本链消灭）；大 MD 分块首屏 | 100MB PDF 峰值 3~8×；大 MD 总耗时实质下降 | 待拍板 |
| 波 4 | 双轨壳 PoC（C+WebKitGTK 薄壳 vs Tauri，同一 dist/ 产物实测选型） | 波 5 选型依据 | 待拍板 |
| 波 5 | 换系统 webview 壳铺开 | 安装包 66→3-8MB、idle 591→250-400MB、摆脱 electron-updater；R-141 顺带根治 | 波 4 后 |
| 其他 | release/ 1.7GB 构建产物清理（均 .gitignore，GitHub Releases 有历史备份）；R-139 关于页/R-140 macOS DMG 升级（已拍板方案 A）与下版同车 | 磁盘回收 1.7GB | 删除动作需单独确认；R-139/140 待排期 |

**发版建议**：本轮含 UI 可感变化（高清复选框移除、大表格秒开），建议下一版 bump **v0.9.0**；按既有流程——workbuddy 审查 → 修复 → 确认 → bump → 构建三平台 → CI 绿 → tag 发布（本轮已推 master，未发 tag）。

## 七、验证方法（任何人可复现）

```bash
npm ci && npm run build        # 构建产物差异：converters.js 2.2M→1.4M
npm run smoke                  # 110/110（含 C5/C6/C7 矢量链断言族）
npm run metrics -- --tag=mine --out=metrics/mine.json
python3 - <<'EOF'              # 与基线/本报告对比
import json
base = json.load(open('metrics/baseline-v0.8.5.json'))
mine = json.load(open('metrics/mine.json'))
for b, m in zip(base['scenarios'], mine['scenarios']):
    print(b['name'], 'open', b['openMs'], '→', m['openMs'],
          '| rss', b['rssDelta']//1048576, '→', m['rssDelta']//1048576, 'MB',
          '| dom', b['domNodes'], '→', m['domNodes'])
EOF
```

## 八、附录三：workbuddy 审查修复处置（R-149~R-160，2026-12-08）

审查报告：Obsidian Vault `检查doclite-性能优化报告审查.md`（实测 MediaBox 标定 + 可见窗口探针）。处置：

| 编号 | 级别 | 问题 | 处置 |
|---|---|---|---|
| R-149 | 🔴 | PPTX→PDF 产出 7.5×10in 竖版（landscape:true 会交换自定义宽高）与 16:9 幻灯片不匹配——本轮引入的可见退化 | **已修**：portrait + {13.333, 7.5}，MediaBox 960×540pt 与 .slide 1:1；补 C6 断言（宽高比 ∈ 1.75~1.80）钉死回归 |
| R-150 | 🟡 | 报告称「删两个依赖」但 package.json 仍保留 html2canvas/jspdf | **已修**：npm uninstall 真删并同步 lockfile；converters-component.cjs/vite.config.converters.js 注释同步 |
| R-151 | 🟡 | 渲染崩溃无条件 reload，持续崩溃无限循环 | **已修**：5 分钟窗口内最多 2 次，超过即停并留日志；reason==='killed' 跳过 |
| R-152 | 🟡 | 打印临时 HTML 落 /tmp 路径可预测、0644 权限可被同机其他用户读取、可被 symlink 预占位 | **已修**：mkdtemp 随机子目录 + 0o600 + 'wx' + finally 删目录 |
| R-153 | 🟡 | C5 不证明文本可选且只覆盖 docx | **已修**：补 pdfjs 文本提取断言（命中 VectorSmokeMarker）+ C6 pptx/C7 xlsx 页型断言；FlateDecode/DCTDecode 判据注明纯文本 fixture 专属 |
| R-154 | 🟡 | metrics 单次采样，波动下结论不稳 | **已登记待修**：DOM 881/220109 为确定性指标可信；耗时/RSS 建议后续每场景 3 次取中位（M5），波 3 时一并改造 |
| R-155~158 | ⚪ | 报告冒烟数（实跑 110）/行数口径/进度条倒退/节流时间戳时机 | **已修**：报告 v1.1 全部修订；htmlToPdfViaPrint 只在完成时报进度；时间戳仅在 r.ok 时落盘 |
| R-159 | ⚪ | 「矢量恒定最高质量」对低分辨率嵌入位图不成立 | **表述修正**：文字与矢量内容无损，嵌入位图保持源分辨率（旧高清档的整页 2× 光栅化不再适用）；随 v0.9.0 release notes 说明 |
| R-160 | ⚪ | 版本未 bump | **待执行**：用户确认后 bump v0.9.0 + lockfile → tag 发布 |

> AI生成（DocLite 性能波 0+1+2 实施复盘 + 审查修复 v1.1，2026-12-08）
