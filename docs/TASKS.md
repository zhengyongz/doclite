# DocLite 问题清单（TASKS）

> **本文件是项目问题的唯一事实源。** 任何 Agent（星辰 / WorkBuddy / 人）在开始工作前必须先读本文件。
> 状态变更必须立即回写本文件，不允许只在对话或 commit message 里口头提及。
> 审查报告原文归档在 `docs/reviews/`，本文件只保留可执行条目。

## 状态字典

| 状态 | 含义 | 下一步责任方 |
|---|---|---|
| `待修` | 已确认存在，未开始 | 星辰 |
| `进行中` | 正在修改 | 星辰 |
| `待验` | 代码已改，等待冒烟/真机验证 | 星辰 → 人 |
| `已修` | 已验证修复，标注关闭版本 | — |
| `已知限制` | 判定不修，记原因 | — |
| `已搁置` | 暂不做，记原因 | — |

## 优先级字典

| 标记 | 含义 |
|---|---|
| 🔴 | 高 —— 安全、数据损坏、核心功能不可用，或已承诺发版前必修 |
| 🟡 | 中 —— 功能缺陷、体验问题、一致性风险 |
| ⚪ | 低 —— 清理项、一致性、可选加固 |

## ID 规则

`R-xxx` 审查意见与测试发现 · `B-xxx` 手动测试/用户反馈 · `T-xxx` 开发过程中的技术债 · `V-xxx` 验证缺口

---

## 一、汇总看板

> 数字由 `npm run status` 统计生成，与下方条目一一对应。

| 维度 | 数量 |
|---|---|
| 总条目 | **202** |
| ├ R-xxx 审查意见 | 160 |
| ├ B-xxx 用户反馈 | 25 |
| ├ T-xxx 技术债 | 8 |
| └ V-xxx 验证缺口 | 9 |
| 🔴 高 | 17（+ B 段 25 项按 🔴 计；B-025 已修） |
| 🟡 中 | 101 |
| ⚪ 低 | 58 |

| 状态 | 数量 |
|---|---|
| 已修 | 129 |
| 已知限制 | 10 |
| 已搁置 | 1 |
| **未闭环（待修 59 + 待验 3）** | **62** |

**未闭环分布**：🔴 0 · 🟡 35 · ⚪ 27

### 未闭环高优先级（当前 0 项）

> 2026-11-09：B-020 经用户真机复核闭环；当轮新报 B-021~B-024 三修一登记，无新增 🔴 遗留。
> 2026-11-10：workbuddy 审查 v0.8.3 实测复现两个渲染时序缺陷（R-108 H1/R-109 M1），连同配套 8 项同轮修入；R-110 为内存取舍列已知限制；发版排查发现 CI 冒烟步骤无显示环境从未绿过（R-119）一并修入。无新增 🔴 未闭环。
> 2026-11-13：v0.8.3 真机（macOS V-005 清晰度、B-021 图片）确认；新报 Windows 两问：侧栏遮挡目录（R-120，已修）、PDF 100% 模糊（R-121，排查中；11-16 确认为设备问题已搁置、校准已回退）。
> 2026-11-16：R-121 用户用其他 PDF 软件对标确认系设备问题（1366×768 低分屏 + 集显），已搁置；新报 Windows「打开方式」菜单名过长（R-122，已修 description 缩短）。
> 2026-11-25：v0.8.4 Windows 真机四项反馈全处理——控制条让路 R-128（上轮只护了目录面板，被挡的是控制条按钮）、顶部紧凑 R-129、安装器强制刷新菜单名 R-130、差量升级机制说明 R-131（待下一版验证）；顺带 L4 环境鲁棒性 R-132。
> 2026-11-25（二）：v0.8.5 审查（workbuddy 可见窗口实测）抓到死区 H1（目录打开态「目录」按钮悬停不收起，R-133）等 6 项，全部修入：热区 max(20%,336)、XLSX/PPTX 补 guard、L4 补 E4 真实几何断言、--header-h 49px、卸载双 hive。
> 2026-11-26：用户 Windows 真机确认 V-008 四项全过（侧栏让路/顶部紧凑/菜单名/差量升级）；V-005（macOS 清晰度，此前已确认）与 V-007 一并闭环；R-131 差量机制经 v0.8.4→v0.8.5 实测实证。剩余待验仅 V-003（macOS 签名）、V-006（缩放逐页目视）。
> 2026-12-08：用户批准性能波 0+1+2 全量落地（方案见 PERF_OPTIMIZATION_REPORT.md）：补登 R-141（上轮分析发现的崩溃孤儿泄漏，本轮落地低风险版）、R-142（截图链质量劣化，printToPDF 矢量替换后根治）；新增 R-143~R-147 五项实测——XLSX 万行表 DOM 220109→881（-99.6%）、RSS 增量 1651→86MB（-95%）；converters bundle 2.2→1.4MB（删 jspdf+html2canvas）；MD 解析进 Worker（总时长持平，主线程解冻）；冒烟 105→107（新 C5 矢量断言）；V-009 登记大文档真机滚动收益待验。已修 110→116，未闭环 60→62（🔴 0）。
> 2026-12-08（二）：workbuddy 审查性能报告（Obsidian `检查doclite-性能优化报告审查.md`，MediaBox 实测标定）抓到 H1：PPTX→PDF 页型 7.5×10in 竖版（landscape:true 会交换自定义宽高，波2 引入的可见退化）等 12 项，同轮修复 9 项：R-149 页型 13.333×7.5 portrait+补 C6 断言（16:9 宽高比 1.75~1.80）、R-150 真删依赖+lockfile、R-151 reload 退避、R-152 临时文件 mkdtemp+0600+wx、R-153 pdfjs 文本提取断言+C6/C7 页型、R-155~158 口径/进度/时间戳；R-154（metrics 多次采样）留波 3、R-159 列已知限制（嵌入位图保持源分辨率）、R-160 bump 留发版末步。冒烟 107→110/110（+3 断言全绿）。已修 116→125，未闭环 62→64（🔴 0）。
> 2026-12-08（三）：用户确认发版，R-160 闭环——bump v0.9.0（npm version 同步 lockfile）→ 推 master CI 三平台绿（mac job 首次被 GitHub 平台取消，空提交 9ca3afe 重触发后全绿）→ tag v0.9.0 发布。已修 125→126，未闭环 64→63（🔴 0）。
> 2026-12-09：用户升级测试受阻
> 2026-12-09（四）：v0.9.1 发布——R-161 限流回退（ec0a9fa）→ R-139 关于卡片 + bump（355d648）→ CI 三平台绿 → tag v0.9.1 一次通过，16 资产齐全（本次无 mac runner 取消事故）：https://github.com/zhengyongz/doclite/releases/tag/v0.9.1。本版内容：检查更新限流回退（最新版发现不再受 API 限额影响）+ 侧栏「关于」卡片（邮箱/主页/中英文）。
> 2026-12-09（三）：用户确认发 v0.9.1 并补充 R-139（关于说明，中英文）随版实施——侧栏新增「关于」卡片（邮箱 sdzyz@hotmail.com、主页 github.com/zhengyongz，点击经 openExternal 白名单跳转；mailto 规范形态放行），i18n 6 键中英文完备，L4 新增 A13 断言；冒烟 120→121/121。R-139 → v0.9.1。同版 bump：npm version 0.9.1。
> 2026-12-09（二）：R-161/B-025 按 A+B+C 方案修复完成——checkViaLatestYml 备用通道（API 失败回退 latest.yml 直链+镜像轮询，限额耗尽仍能发现新版并下载）、403/429 限流退避（X-RateLimit-Reset 精确时刻+封顶 1h、rateLimitSkip 不自扩窗口）、双通道全失败文案带 HH:MM 恢复时刻；L2 新增 parseLatestYml 6 例+源码断言 4 条，冒烟 110→120/120；官方与 2/3 镜像 latest.yml 实测 200 OK（ghproxy.net 临时 500 无碍，官方直连居首）。R-161/B-025 转 v0.9.1，待用户确认发版。——「检查过于频繁，请稍后再试」反复出现（停十几分钟重启仍现）。诊断：GitHub 匿名 API 限额 60 次/小时/出口 IP 按自然小时整点重置（非滑动窗口），用户当日反复启动旧版 v0.8.5（旧版每次启动 3s 必联网检查）+手动重试耗尽配额；本机实测限额正常、latest.yml 直链 200 OK，产品侧两处缺陷：①检查链路单点依赖 GitHub API 未回退 latest.yml；②403/429 不写节流时间戳（R-158 fail-open 副作用）且文案不说明「每小时重置」。登记 B-025（用户反馈）/R-161（检查链路 latest.yml 回退 + 限流退避 + 文案带恢复时刻），拍板按 A+B+C 修复发 v0.9.1。
> 2026-12-08（四）：v0.9.0 发布事故与恢复——Build and Release 首跑 mac job 又被 GitHub 平台取消（win/linux 成功且已上传 9 资产，release 半成品暴露给自动更新链路）；处置：删远端 tag 重推同 SHA 触发整跑（softprops 按 tag 匹配同一 release，已有资产幂等覆盖），二跑三平台全绿，**16 资产补齐**（macOS dmg/zip×2架构 + blockmap + latest-mac.yml）。经验：macOS runner 拥挤时段排队取消会中断 release，重推 tag 是恢复手段，下次发布前注意。
> 2026-11-29：用户 macOS 真机反馈三项——①v0.8.5 顶部紧凑改善不明显，用户裁决暂不再投入（R-129 备注补记）；②缺「关于」说明（邮箱/主页/许可），用户要求下一版完成（R-139）；③macOS 点升级调浏览器手动挑文件——核查系 v0.6.0 起既定设计（无 Developer ID 签名，zip 自动替换必被 Gatekeeper 拦，从无应用内自动更新），同日用户拍板方案 A：应用内下载 DMG + 完成后自动打开挂载（D-042，R-140 与 R-139 同版实施）。新增 2 条待修，未闭环 58→60（🔴 0）。

### 未闭环中优先级（35 项，按主题归类）

| 主题 | 条目 | 数量 |
|---|---|---|
| 升级链路安全与健壮性 | R-023、R-033、R-034、R-035、R-036、R-037 | 6 |
| Markdown 查看功能 | R-029、R-030、R-031、R-032 | 4 |
| 性能与内存 | R-038、R-039、R-040、R-041、R-043、R-044、R-046、R-141、R-154 | 9 |
| 依赖与供应链 | R-053、R-054 | 2 |
| 验证缺口 | V-003、V-006、V-009 | 3 |
| 开发技术债 | T-001、T-002、T-003、T-005、T-006 | 5 |
| 清理项 | R-049 | 1 |
| v0.8.2 审查发现（worker/组件安全/测试） | R-097、R-099、R-100、R-101 | 4 |

### 未闭环低优先级（28 项）

R-056、R-057、R-058、R-060、R-061、R-070、R-080、R-081、R-082、R-083、R-084、R-085、R-086、R-087、R-088、R-089、R-090、R-091、R-092、R-093、R-094、R-102、R-103、R-104、R-105、R-106、R-107 + V-009（⚪，另记：大 MD 打开总时长优化属 R-146 后续，见 PERF_OPTIMIZATION_REPORT.md 波 3 建议）

> 其中 **R-033 / R-034 / R-037** 虽列 🟡，实为升级链路安全项（渲染层可指定任意路径 / 任意剪贴板内容 / 无大小校验），**建议提到 🔴**（见 Q-005）。

---

## 二、🔴 高优先级

| ID | 来源 | 问题 | 定位 | 状态 | 关闭版本 | 备注 |
|---|---|---|---|---|---|---|
| R-001 | 审查 v0.5.0 H1 | 渲染层回传写盘构成持久化 XSS 通道 | `electron/converters-component.cjs` | 已修 | v0.5.1 | 已加文件名白名单 `ALLOWED_FILES` + `converters.js` 哈希校验 |
| R-002 | 审查 v0.5.0 H1 | macOS 产物未签名（非 ad-hoc），首次启动大概率"已损坏" | `build/afterPack.cjs` / `release.yml` | 已修 | v0.7.0 | ad-hoc 重签 `codesign --force --deep --sign -`；**未公证**，见 R-003 |
| R-003 | 审查 v0.6.0 H2 | macOS 未做 Apple Developer ID 签名与公证 | `release.yml` | 已知限制 | — | 需 Apple 开发者账号（$99/年）。未公证 → 用户须右键打开或 `xattr -cr`。**决策见 STATE.md D-008** |
| R-004 | 审查 三项修复 H1 | 20% 热区固定蒙层导致左 1/5 区域滚轮/触摸滚动完全失效 | `src/App.jsx` | 已修 | v0.8.1 | 已删蒙层，改窗口级 `mousemove` 判定 `clientX <= innerWidth*0.2` |
| R-005 | 审查 三项修复 H2 | 中文副标题含「：、，」或超 40 字时，原 bug 原样复现 | `src/utils/converters.js:836` | 已修 | v0.8.1 | `looksLikeTitleLine` 放宽为只挡「。！？；」，长度 1..60 |
| R-006 | 审查 三项修复 M1 | `subtitleActive` 无窗口上限，中文短行把状态带进正文，误删正文大写英文行 | `src/utils/converters.js:919` | 已修 | v0.8.1 | 改为「标题后 3 行」有限窗口 `postHeading = 3` |
| R-007 | 审查 三项修复 M2 | 中文章名副标题被并进正文首段，非独立段落 | `src/utils/converters.js` | 已修 | v0.8.1 | 窗口内中文短标题用 `flushPara` 包裹独立成段 |
| R-008 | 审查 三项修复 M3 | macOS 手动更新面板无「重新检查」，侧栏「检查更新」一直重开旧面板 | `src/components/UpdateDialog.jsx` | 已修 | v0.8.1 | `openDialog` 在 error 态也自动重新检查 |
| R-009 | 审查 三项修复 M4 | macOS 英文界面更新说明仍插入整段中文 | `electron/updater.cjs:196` | 已修 | v0.8.1 | 主进程不再拼中文说明，只下发 `manualDownload` 标记 |
| R-010 | 审查 i18n H1 | 英文界面下组件安装/卸载失败整段显示中文，绕过翻译层 | `src/components/ConvertPanel.jsx` | 已修 | v0.8.0 | `{compError}` 改 `{ts(compError)}` |
| R-011 | 审查 i18n H2 | 中文界面 AZW3 章节渲染失败显示原始 key | `src/i18n.jsx:118` | 已修 | v0.8.0 | zh 字典补 `renderer.azw.sectionFailed` |
| R-012 | 审查 v0.6.0 H1 | 组件 zip 三平台重复上传，zip 与 sha256 可能来自不同 job | `.github/workflows/release.yml` | 已修 | v0.7.0 | Pack converters 步骤加 `if: matrix.platform == 'linux'` |
| R-013 | 审查 项目审查 #5 | Electron 安全加固不全：缺 sandbox / CSP / 窗口拦截 | `electron/main.cjs` | 已修 | v0.2.0 | 已开 `sandbox: true`、`setWindowOpenHandler`、`will-navigate`、index.html CSP |
| R-096 | L4 端到端 2026-11-07 | 组件 bundle 内联的 pdfjs 与主应用是两个模块实例、从未配置 workerSrc → 应用内 PDF 转 Word/PNG/AZW3 全部抛 `No "GlobalWorkerOptions.workerSrc" specified.`（组件拆分 v0.5.0 起即坏） | `src/utils/converters.js` + `vite.config.converters.js` + `build/pack-converters.cjs` | 已修 | v0.8.2 | worker 随组件 assets 发布（构建期复制 + 打包硬校验），方案见 STATE.md D-036；L4 C 段真实链路验证 |
| R-108 | 审查 v0.8.3 H1 | 缩放时在途渲染把旧倍率 canvas 回填缓存，那一页永久又小又糊不自愈（实测 40 页 PDF 首轮 4/4 全中，等待 2.6s 仍驻留） | `PdfRenderer.jsx` | 已修 | v0.8.3 | 渲染代际 genRef（缩放/换文件/dpr 变化即换代，提交前双重校验丢弃）+ dataset.renderKey 纹底重渲；方案见 STATE D-041；L4 C10 断言护网 |
| R-123 | 审查 v0.8.4 H1 | R-120「悬目录即收起」是死代码：侧栏 z-40 展开后把 toc 整个盖住，单数 elementFromPoint 恒命中侧栏自身、onToc 恒 false，setSidebarOpen(false) 从不执行，目录遮挡未修复（真实可见窗口实测） | `src/App.jsx` | 已修 | v0.8.4 | 展开态改用命中栈 `elementsFromPoint`（被 z-40 盖住的 toc 仍在栈内）判定；L4 新增 E 段集成断言（R-125）护网 |
| R-133 | 审查 v0.8.5 H1 | 目录面板打开时控制条移到 x≥256，「目录」按钮中心 ~305 落在热区 20%（1440=288）与侧栏 320+16 之间的死区 [288,336]：被侧栏盖住但 onMove 直接 return，悬停永不收起（可见窗口真实 azw3 实测） | `src/App.jsx` | 已修 | v0.8.5 | 展开态热区下限取 max(20%, 336)；收起态维持 B-018 左 20% 语义不变。L4 新增 E4 断言（真实 azw3 目录打开态悬死区按钮收起） |

---

## 三、🟡 中优先级

| ID | 来源 | 问题 | 定位 | 状态 | 关闭版本 | 备注 |
|---|---|---|---|---|---|---|
| R-014 | 审查 v0.5.0 M1 | `converters:install` 无并发互斥，双下载写同一文件 + installSession 覆盖致 Promise 悬挂 | `electron/converters-component.cjs` | 已修 | v0.5.1 | 模块级 `installing` 布尔互斥 |
| R-015 | 审查 v0.5.0 M2 | 组件版本与主程序可错配，`minAppVersion` 写入但从不校验 | `electron/converters-component.cjs` | 已修 | v0.5.1 | 已校验 `minAppVersion` 兼容性 |
| R-016 | 审查 v0.5.0 M3 | sha256 拿不到就跳过校验 + 解压无上限 → zip 炸弹 DoS | `electron/converters-component.cjs` | 已修 | v0.5.1 | 强制校验 sha256（缺失即中止）+ 三级上限 |
| R-017 | 审查 v0.5.0 M4 | 解压失败错误信息误导 + unzip-result 返回值语义失真 | `electron/converters-component.cjs` | 已修 | v0.5.1 | — |
| R-018 | 审查 v0.6.0 M1 | 组件更新后当前会话不生效：界面显示新版本，跑的仍是旧 bundle | `src/utils/convertersLoader.js` | 已修 | v0.7.0 | 新增 `resetConvertersApi()` + `?v=版本` 破缓存 |
| R-019 | 审查 v0.6.0 M2 | `.xls` 转换无组件版本门槛，旧组件下必然失败 | `src/components/ConvertPanel.jsx` | 已修 | v0.7.0 | `outdated && ext==='.xls'` 禁用导出 |
| R-020 | 审查 v0.6.0 M3 | `release.yml` 的 `contents: write` 未收敛到上传步骤 | `.github/workflows/release.yml` | 已修 | v0.7.0 | 去掉 job 级 GH_TOKEN，仅上传步骤注入 |
| R-021 | 审查 v0.6.0 M4 | macOS 更新弹窗文案与行为不匹配（显示 zip、点下载变错误页） | `src/components/UpdateDialog.jsx` | 已修 | v0.8.1 | 改「前往下载」引导 |
| R-022 | 审查 v0.6.0 M5 | macOS 关窗后 `open-file` 向已销毁窗口发消息 | `electron/main.cjs` | 已修 | v0.7.0 | `isDestroyed()` 判断 + `closed` 监听置空 |
| R-023 | 审查 v0.6.0 M6 | 升级校验的「期望哈希」本身也走镜像，size 交叉核对挡不住同尺寸替换 | `electron/updater.cjs` | 待修 | — | **信任根问题**，需从可信源取 sha256 或引入签名 |
| R-024 | 审查 i18n M1 | 升级链路错误/进度文案大面积未收录，`UpdateDialog` 用 `t()` 而非 `ts()` | `src/components/UpdateDialog.jsx` | 已修 | v0.8.0 | 改 `ts(errorMsg)` + 补规则 |
| R-025 | 审查 i18n M2 | `useUpdater.js` 整文件未接入 i18n，3 个备好英文键成死键 | `src/hooks/useUpdater.js` | 已修 | v0.8.0 | 接入 `useI18n` |
| R-026 | 审查 i18n M3 | 切换语言后已「捕获成中文」的文案不跟着变（含真实闭包 bug） | `src/App.jsx` | 已修 | v0.8.0 | 改用 `tRef.current` |
| R-027 | 审查 i18n M4 | `<html lang>` 不随语言切换（a11y） | `src/i18n.jsx:472` | 已修 | v0.8.0 | `document.documentElement.lang` 随语言 |
| R-028 | 审查 i18n M5 | 英文缺 key 时静默回退中文，无告警无守卫 | `src/i18n.jsx:392` | 已修 | v0.8.0 | DEV 下 `console.warn` |
| R-029 | 审查 md功能 M1 | 超大 Markdown 无阈值降级：主线程同步解析 + 全量 DOM 渲染 | `src/components/renderers/MdRenderer.jsx` | 待修 | — | 触发需主动打开超大 MD，失败形态为可感知卡顿 |
| R-030 | 审查 md功能 M2 | 非 UTF-8 文件的错误提示永远不可达，实际表现为静默乱码 | `src/components/renderers/MdRenderer.jsx` | 待修 | — | — |
| R-031 | 审查 md功能 M3 | Markdown 内的链接点击后毫无反应 | `src/components/renderers/MdRenderer.jsx` | 待修 | — | — |
| R-032 | 审查 md功能 M4 | 快速切换文件时渲染竞态，可能显示上一个文件的内容 | `src/components/renderers/MdRenderer.jsx` | 待修 | — | — |
| R-033 | 审查 自动升级 H1 | `updater:open-installer` 未限定目标路径，可打开渲染层传入的任意路径 | `electron/updater.cjs` | 待修 | — | **安全项，建议提到 🔴** |
| R-034 | 审查 自动升级 M1 | `updater:copy-install-cmd` 未校验入参，剪贴板内容可被渲染层任意指定 | `electron/updater.cjs` | 待修 | — | 安全项 |
| R-035 | 审查 自动升级 M2 | 快速双击「下载更新」把 UI 误切 error 态（下载实际仍在进行） | `src/components/UpdateDialog.jsx` | 待修 | — | — |
| R-036 | 审查 自动升级 M3 | 手动检查绕过缓存且按钮无防抖，易触发 GitHub API 限额 | `src/components/UpdateDialog.jsx` | 待修 | — | 60 次/小时/IP |
| R-037 | 审查 自动升级 M4 | 响应无 content-length 时大小校验被跳过，磁盘可被无限写入 | `electron/updater.cjs` | 待修 | — | 安全项 |
| R-038 | 审查 项目审查 #7 | `pdfToDocx` 提取文字未记录 `x` 坐标，`groupTextByLine` 内排序形同虚设 | `src/utils/converters.js:486` | 待修 | — | 多栏/交错文本可能错序 |
| R-039 | 审查 项目审查 #9 | PPT 解析逻辑在 `PptxRenderer.jsx` 与 `converters.js` 重复实现两份 | `src/components/renderers/PptxRenderer.jsx` | 待修 | — | 建议抽公共模块 |
| R-040 | 审查 项目审查 #10 | `PdfRenderer` 加载时逐页 `getPage` 取高度，上千页首屏前卡很久 | `src/components/renderers/PdfRenderer.jsx` | 待修 | — | 可只取第 1 页高度近似 |
| R-041 | 审查 项目审查 #1 | 转换时内存峰值高：所有页 canvas 攒在内存 + base64 再涨 33%，长文档易 OOM | `src/utils/converters.js` | 待修 | — | — |
| R-042 | 审查 项目审查 #2 | Excel 大表 `Math.max(...rows.map())` 行数超 10 万抛 RangeError | `src/utils/converters.js:132` | 已修 | v0.4.2 | 已改 reduce 循环 |
| R-043 | 审查 项目审查 #3 | `Azw3Renderer` 封面 blob URL 泄漏（清理 effect 捕获首次渲染的 null） | `src/components/renderers/Azw3Renderer.jsx` | 待修 | — | — |
| R-044 | 审查 项目审查 #6 | 异步任务无取消机制，切文件时旧 Promise 不 abort，状态竞态 + objectURL 泄漏 | 多处渲染器 | 待修 | — | — |
| R-045 | 审查 项目审查 #4 | `Azw3Renderer` 用 `dangerouslySetInnerHTML` 渲染电子书 HTML 未消毒 | `src/components/renderers/Azw3Renderer.jsx:319` | 已修 | v0.2.0 | 已引入 DOMPurify 消毒 |
| R-046 | 审查 项目审查 #8 | Office→PDF 转换未接 `onProgress`，只有 spinner 无百分比 | `src/utils/converters.js` | 待修 | — | 体验不一致 |
| R-047 | 审查 项目审查 #11 | `FileContext` Provider value 每次渲染新建对象，所有消费组件重渲染 | `src/context/FileContext.jsx:72` | 已修 | v0.2.0 | 已用 `useMemo` 包裹 |
| R-048 | 审查 项目审查 #12 | `DocxRenderer` 用 50ms×20 轮询等 ref 出现 | `src/components/renderers/DocxRenderer.jsx:43` | 已修 | v0.2.0 | 已改 `useLayoutEffect` |
| R-049 | 审查 项目审查 #16 | `converters.js` 文件头注释未列出 PDF→MOBI/AZW3 转换路径 | `src/utils/converters.js` | 待修 | — | 文档同步 |
| R-050 | 审查 三项修复 L5 | 副标题过滤窗口不跨页（标题在页尾、副标题在次页顶部会漏） | `src/utils/converters.js` | 已知限制 | — | 预存在；修复需把状态提到页循环外 |
| R-051 | 审查 三项修复 L6 | 英文副标题含冒号/Title Case（`How an Economy Grows`）不识别 | `src/utils/converters.js` | 已知限制 | — | 放宽会提高误删正文风险，**决策见 STATE.md D-006** |
| R-052 | 审查 i18n L2 | 导出物内容仍含中文（`— 第 N 页 —`、`<h1>目录</h1>`、`creator: 'DocLite 生成'`） | `src/utils/converters.js` | 已知限制 | — | 需把 lang 传进转换器，成本不低 |
| R-053 | 审查 v0.6.0 L5 | `xlsx@0.18.5` 是 npm 最后一版，存在 CVE-2023-30533 / CVE-2024-22363 | `package.json:45` | 待修 | — | 修复版只在 SheetJS 官方 CDN；.xls 支持扩大了 BIFF 解析面 |
| R-054 | 审查 v0.6.0 L6 | `actions/*@v4`、`softprops/action-gh-release@v2` 用可变 tag，发版 job 持写权限 | `.github/workflows/release.yml` | 待修 | — | 建议 pin 到 commit SHA |
| R-097 | 审查 v0.8.2 M2 | 系统级/deb 组件不读取 `minAppVersion`，新组件可装旧版应用 | `electron/converters-component.cjs:176-198` | 待修 | — | `readComponentInfo` 读 minAppVersion 标记 compatible，状态过滤 + UI 提示；D-036 措辞需修正 |
| R-098 | 审查 v0.8.2 M3 | 旧组件缺 worker 时报原始英文错误，PDF 转换未前置拦截 | `src/components/ConvertPanel.jsx` + `src/i18n.jsx` | 已修 | v0.8.2 | 已做 `.pdf` 过时门槛（to-docx/png/azw3 禁用）+ ts() worker 报错映射；余「workerOk 主进程探测」可 0.8.3 补 |
| R-099 | 审查 v0.8.2 M4 | `manifest.files` 只写不校验，安装后还写成数字 | `electron/converters-component.cjs:137-165,335` | 待修 | — | 校验清单与键集合一致；写回保留数组或改 `fileCount` |
| R-100 | 审查 v0.8.2 M5 | `assets/../converters.js` 可绕过脚本哈希覆盖（`..` 归一化） | `electron/converters-component.cjs:55-60,231` | 待修 | — | 拒绝 `.`/`..` 段 + 归一目标去重 + 受保护文件最后写 |
| R-101 | 审查 v0.8.2 M1+M6 | L4 C2 空断言；CI 不跑 L4/xvfb，R-096 类缺陷无回归门禁 | `integration-app.cjs:348`、`ci.yml` | 待修 | — | CI worker 存在性门禁已在 v0.8.2 完成；余：去 C2 短路 + xvfb L4 |
| R-109 | 审查 v0.8.3 M1 | 缩放按比例保持滚动位置是空操作：zoomRef 渲染期就更新，effect 读 oldZ 恒等于新值（实测 ratio=1.000 应 1.2，连点放大三次漂移 ≈3 页） | `PdfRenderer.jsx` | 已修 | v0.8.3 | 渲染期只做纯派生，补偿用 appliedRef 真实旧值（实测 2061→2473 比例 1.200）；见 STATE D-041；L4 C11 断言护网 |
| R-110 | 审查 v0.8.3 M2 | dpr=2 时 zoom≥150% 被封顶 3 压回 0.75，「任意缩放不糊」注释/说明失真 | `PdfRenderer.jsx` | 已知限制 | — | 取舍写入 D-039（约144MB vs 256MB 峰值）；提高到 MAX=4+驻留 4~5 换页数留 0.9.0 评估 |
| R-111 | 审查 v0.8.3 M3 | `DPR` 模块级常量只读一次：Retina→外接 1080p 换屏/改系统缩放后清晰度修复失效 | `PdfRenderer.jsx` | 已修 | v0.8.3 | dpr 改 state + matchMedia 监听，变化即按新 targetScale 重渲；见 STATE D-041 |
| R-112 | 审查 v0.8.3 M4 | 无任何缩放行为自动化测试，H1/M1 因此逸过 97/97 全绿 | `integration-app.cjs` | 已修 | v0.8.3 | 新增 L4 D 段：合成多页 PDF→滚中段→连点两次放大→断言缓冲倍率/显示宽度/滚动比例（C10/C11） |
| R-119 | 发版排查 2026-11-10 | CI linux job 的冒烟步骤（V-004）自加入以来从未绿过：runner 无 X/Wayland，Electron ozone 初始化退出（Missing X server）→ L3 必红 | `scripts/smoke/run.mjs` cleanEnv | 已修 | v0.8.3 | 无显示环境自动注入 `ELECTRON_OZONE_PLATFORM_HINT=headless`（本地有显示不受影响）；两种环境 L1-L3 均 69/69 实测 |
| R-124 | 审查 v0.8.4 M1 | R-120 把命中测试前移到展开态且每次 mousemove 执行，回退 R-115 省计算边界（60~120Hz elementFromPoint 强制布局），还加在恒 false 判断上 | `src/App.jsx` | 已修 | v0.8.4 | 命中测试移回展开态分支内；命中栈 `elementsFromPoint` 仅展开态构造。33ms 节流在 v0.8.5 轮移除（R-128）：会丢掉进入让路区的最后一个 mousemove，指针停住则悬停不收起；热区内命中栈频率可接受 |
| R-125 | 审查 v0.8.4 M2 | B 段 smoke 用 md（无 toc）覆盖不到 R-120 新分支，缺「azw3 目录+展开侧栏+悬 toc」集成断言 → 全绿但功能无效 | `integration-app.cjs` | 已修 | v0.8.4 | 新增 L4 E 段：注入 data-toc-panel 探针→热区触发展开→悬 toc 命中栈含被盖 toc 收起→收起态悬 toc 不弹（E1/E2/E3） |
| R-128 | 用户反馈 v0.8.4 #4 | 侧栏遮挡依旧：上轮只保护了目录面板（data-toc-panel），被挡的实际是「目录/章节/上一章/下一章」控制条——按钮无让路标记，点不到 | `src/App.jsx` + `Azw3Renderer.jsx` | 已修 | v0.8.5 | 控制条与目录面板都标 data-immersive-guard；App 让路选择器统一 GUARD=[data-toc-panel],[data-immersive-guard]（展开态命中栈/收起态单数），并移除 33ms 节流防丢尾 |
| R-129 | 用户反馈 v0.8.4 #3 | 顶部四层横条（系统标题栏+应用名/语言+文件名/缩放+目录/章节控制条）在 1366×768 小屏占比过高，正文只剩约1/3 | `Header.jsx` + `PreviewToolbar.jsx` + `Azw3Renderer.jsx` | 已修 | v0.8.5 | Header py-3→py-2 且副标题与主名同行（hidden md:inline）；PreviewToolbar py-2→py-1.5；控制条 py-2→py-1.5、按钮 py-1.5→py-1、gap-3→gap-2。**2026-11-29 用户真机复验：改善不明显，暂时不再做处理**（再压缩需合并层级/砍信息行，属布局重构，非间距微调可解） |
| R-130 | 用户反馈 v0.8.4 #2 | 升级 v0.8.4 后右键「打开方式」仍显示旧长名（exe FileDescription 已短，但 Explorer/注册表缓存旧值） | `build/installer.nsh`（新增） | 已修 | v0.8.5 | NSIS customInstall 显式写 Applications\DocLite.exe 的 FriendlyAppName（Explorer 显示名优先级最高）+ 默认值，广播 SHCNE_ASSOCCHANGED 立即刷新；卸载时清理 |
| R-131 | 用户反馈 v0.8.4 #1 | v0.8.3→v0.8.4 全量升级而非差量 | 升级机制 | 已知限制 | — | electron-updater NSIS 差量需本地有上一版安装包缓存（packageCache）做差分基线；v0.8.3 为手动安装无基线 → 本次全量属机制预期。经应用内更新装上 v0.8.4 后，下一起更新将走差量（blockmap 已随版发布）。**2026-11-26 用户实测 v0.8.4→v0.8.5 应用内更新走差量成功（V-008④），机制实证** |
| R-134 | 审查 v0.8.5 M1 | XLSX Sheet 页签条与 PPTX 底部翻页导航未标 data-immersive-guard，侧栏展开时同样被盖住点不到 | `XlsxRenderer.jsx` + `PptxRenderer.jsx` | 已修 | v0.8.5 | 两处容器补 data-immersive-guard，GUARD 选择器无需改 |
| R-135 | 审查 v0.8.5 M2 | L4 只测 data-toc-panel 探针，data-immersive-guard 无行为断言——真实控制条几何（272-338）整段失效也能 104/104 全绿（与 v0.8.3/84 两轮教训同源） | `integration-app.cjs` | 已修 | v0.8.5 | 新增 E4：真实 azw3 打开目录面板→展开侧栏→悬死区内「目录」按钮→断言收起（同时守住 R-133/R-134 几何） |
| R-136 | 审查 v0.8.5 M3 | 版本号仍 0.8.4，verify 警告 tag 已存在；不 bump 重打会覆盖 v0.8.4 产物、更新链路版本错乱 | `package.json` + lockfile | 已修 | v0.8.5 | 发版流程 bump 0.8.5 + lockfile 同步（随修复一并提交） |
| R-120 | 用户反馈 v0.8.3 Win | 鼠标移到左边缘滑出侧栏，已打开文件的目录面板被侧栏遮挡，无法点击目录（低分辨率屏幕更明显；审查 L4 边界） | `src/App.jsx` | 已修 | v0.8.4 | 侧栏已打开态命中测试：指针悬在 data-toc-panel 上即收起让位（收起态悬目录不弹已是 B-023）；命中仍限 x≤20% 热区 |
| R-121 | 用户反馈 v0.8.3 Win | Windows 打开 PDF 100% 不清晰、150% 反而清晰（与 B-024「越放大越糊」相反） | `PdfRenderer.jsx` | 已搁置 | — | 排查：①系统缩放 100% 排除 dpr 错位；②本地 `--force-device-scale-factor=1` 实证 1x 渲染锐利；③用户用其他 PDF 软件打开同样模糊 → **确系设备问题**（1366×768 低分屏 + Intel HD 集显），DocLite 无责。用户确认暂不再优化 |
| R-122 | 用户反馈 v0.8.3 Win | Windows 右键「打开方式」里应用描述过长（轻快文档工具箱-Word/Excel/PPT/PDF 本地预览与格式转换），要求去掉副标题 | `package.json` description | 已修 | v0.8.4 | description 由 electron-builder 写入 exe 的 FileDescription（即 Windows「打开方式」显示），改为短名「轻快文档工具箱」；app 主名（标题/开始菜单/i18n）本就是短名，无其他影响 |
| R-139 | 用户反馈 v0.8.5 macOS | 应用无「关于」说明：联系邮箱（sdzyz@hotmail.com）、主页（github.com/zhengyongz）、版本/许可等信息均无处可查 | `Sidebar.jsx` + i18n | 已修 | v0.9.1 | 用户拍板随 v0.9.1 发布（12-09）。侧栏版本卡片下方新增「关于」卡片：联系邮箱（click → mailto，主进程 open-external 白名单扩展规范形态 mailto:）、主页（click → github.com/zhengyongz）、开源免费+本地处理说明；文案中英文完整收录（i18n 6 键 × zh/en）；L4 新增 A13 断言（卡片存在+邮箱/主页可见） |
| R-140 | 用户反馈 v0.8.5 macOS | 点升级调出浏览器手工挑文件下载——期望尽量免手动。核查：v0.6.0 起 macOS 即为手动引导设计（无 Developer ID 签名，zip 自动替换必被 Gatekeeper 拦），从无应用内自动更新，用户记忆的免手动系 Windows/Linux 体验 | `electron/updater.cjs` + `UpdateDialog.jsx` | 待修 | — | **已拍板方案 A（STATE.md D-042）**：应用内下载 DMG（镜像轮询+sha256，darwin 资产改选 DMG）+ 完成后自动打开挂载，用户仅剩拖拽一步；与 R-139 同版实施 |
| R-141 | 性能分析 2026-12-08 | 主进程崩溃（如 SIGSEGV）后 Chromium 子进程群孤儿泄漏：实测 11 个子进程共 1.1-1.3GB RSS 滞留且缓慢增长（renderer 孤儿 7 分钟 570→618MB），是本机 swap 长期满载的帮凶嫌疑 | `electron/main.cjs` | 待修 | — | 本轮（12-08）落地**低风险版**：render-process-gone 自动 reload（崩溃白屏自愈）+ process exit 时销毁全部窗口（缩短子进程群生存窗口）。主进程自身 SIGSEGV 场景无法进程内自救，完整修复需 watchdog（误杀/常驻成本权衡）或换壳（波 5 原生层 PDEATHSIG），随波 3/5 评估 |
| R-142 | 性能分析 2026-12-08 | docx/xlsx/pptx→PDF 截图链质量劣化：产物为整页 JPEG 图片型 PDF（不可搜索、不可选中、体积约为文本型 10 倍） | `electron/print-pdf.cjs`（新增）+ `src/utils/converters.js` | 已修 | v0.9.0 | printToPDF 矢量替换：Office→HTML→主进程 Chromium printToPDF，文字可选可搜；jsPDF+html2canvas 依赖链整体移除（converters bundle 2.2→1.4MB）；「高清导出」复选框随光栅档位概念一并移除；L4 新增 C5 断言（合法 PDF + FlateDecode 文本流 + 无 DCTDecode 整页 JPEG）钉死矢量特性 |
| R-143 | 性能波0（用户拍板 12-08） | 优化前无任何可复现的性能基线，一切倍数均为估算；防止「优化不存在的瓶颈」与收益不可验证 | `scripts/metrics.mjs` + `scripts/metrics-run.cjs` | 已修 | v0.9.0 | 基线落地：metrics/baseline-v0.8.5.json（启动 846ms / idle 591MB / 四格式大样本打开耗时+RSS+DOM 计数；场景序 pdf→docx→xlsx→md，md 大债务置尾防污染，expose-gc 助推）；此后每版对比（perf-wave0-2.json 已产出） |
| R-144 | 性能波1（workbuddy 方案 B/C/F/K1） | 零风险四小项：①DOCX 全量 DOM 视口外仍参与布局；②XlsxRenderer maxCols 每次 render 全表全行遍历；③PDF handleScroll 每帧 O(n) 全页扫描；④启动 3s 后每次联网检查更新 | `src/index.css` + `XlsxRenderer.jsx` + `PdfRenderer.jsx` + `updater.cjs` | 已修 | v0.9.0 | ①.docx-page content-visibility:auto+contain-intrinsic-size（打印态强制 visible）；②maxCols useMemo；③页高前缀和 + 二分 O(log n)（语义与旧扫描一致）；④自动检查 24h 节流（userData/autocheck.json，手动检查不受影响）。三项小改合计约 45 行 |
| R-145 | 性能波2（workbuddy 方案 G 改良） | XlsxRenderer 全量渲染：万行×20列表格创建 22 万 DOM 节点，实测打开 3.8~31.5s（内存受限环境波动大）、RSS 增量最高 1651MB | `src/components/renderers/XlsxRenderer.jsx` | 已修 | v0.9.0 | 行虚拟化 windowing（裁定否决行级 content-visibility：长文本行高不符会跳动）：估高 32px 起步 + 渲染行实测高度渐进校准（与 PdfRenderer 页高前缀和同构），上下各 10 行缓冲，占位 tr 撑总高。实测 DOM 220109→881（-99.6%）、RSS 增量 1651→86MB（-95%）、打开 31.5→2.5s |
| R-146 | 性能波2（workbuddy 方案 H 改良 + E-2） | ①大 MD marked.parse+DOMPurify 同步阻塞主线程数百 ms（2M 字符上限场景）UI 冻结；②PptxRenderer 显式 arrayBuffer() 再喂 JSZip 多一份文件级副本 | `src/components/renderers/MdRenderer.jsx` + `src/utils/mdWorker.js`（新增）+ `PptxRenderer.jsx` | 已修 | v0.9.0 | ①marked 进 Web Worker（单例+seq 竞态守卫，DOMPurify 需 DOM 留主线程）；主线程解冻。实测提示：总耗时持平（15.4→15.2s）——瓶颈在 12 万 DOM 挂载而非解析，总时长优化（虚拟化/分块首屏）系后续波次建议，非牺牲项；②JSZip 直吃 File 省一份副本 |
| R-147 | 性能波2（workbuddy 方案 D 收敛） | 旧截图链 toDataURL base64 膨胀（+33% 内存峰值）——随 R-142 截图链删除已消亡；pdf→png/azw3 路径剩余 canvas.toDataURL 为小 canvas（≤600px 压缩图）非热点 | `src/utils/converters.js` | 已修 | v0.9.0 | 判定：旧方案 D 的主要目标体随 R-142 整体消失，剩余小 canvas 用途保留 toDataURL（引入 toBlob 改造收益趋零）；关闭为已修（随 R-142） |
| R-149 | 审查 v0.9.0 H1（性能报告审查） | PPTX→PDF 输出 7.5×10in 竖版：Chromium printToPDF 在 landscape:true 时会**交换**自定义 pageSize 宽高，旧写法 {10,7.5}+landscape 与 .slide 960×540（16:9）不匹配——波2 重构引入的可见退化（旧截图链 jsPDF format:[960,540] 是 16:9） | `src/utils/converters.js` pptxToPdf | 已修 | v0.9.0 | 改 portrait + {13.333,7.5}（MediaBox 960×540pt 与幻灯片 1:1，workbuddy MediaBox 实测标定）；**补 C6 断言**：产物 MediaBox 宽高比 ∈ 1.75~1.80，页型交换/错配类回归钉死 |
| R-150 | 审查 v0.9.0 M1 | 性能波2 报告称「jsPDF+html2canvas 从依赖链整体移除（反而删两个）」，但 package.json manifest 仍保留两个依赖，npm ci 照装 | `package.json` + lockfile | 已修 | v0.9.0 | npm uninstall 真删并同步 package-lock.json（代码本就无引用，源码仅剩历史注释）；converters-component.cjs / vite.config.converters.js 注释同步 |
| R-151 | 审查 v0.9.0 M2 | 渲染进程崩溃自动 reload（R-141 低风险版）无上限无退避：渲染器 bug 文档可触发「崩溃→reload→崩溃」无限循环烧 CPU 刷日志 | `electron/main.cjs` | 已修 | v0.9.0 | reload 退避：5 分钟窗口内最多 2 次，超过即停并记日志；reason==='killed'（正常退出/系统杀进程）跳过恢复 |
| R-152 | 审查 v0.9.0 M3 | printToPDF 临时 HTML 落 /tmp：PID+序号路径可预测（symlink 预占位可覆盖任意文件）+ 默认 0644 权限（同机其他用户转换窗口内可读用户文档全文） | `electron/print-pdf.cjs` | 已修 | v0.9.0 | 三重加固：mkdtemp 随机子目录 + 0o600 + 'wx'（必须新建，双保险防跟随 symlink）+ finally 删整个目录 |
| R-153 | 审查 v0.9.0 M4 | C5 断言不证明「文本可选」（FlateDecode 只是压缩流，图片流也可 Flate）且只覆盖 docx；正常 docx 含照片时矢量 PDF 也会出现 DCTDecode，该判据会误判合法产物 | `scripts/smoke/integration-app.cjs` | 已修 | v0.9.0 | 补真判据：pdfjs legacy（主进程）提取产物首页文本断言命中 VectorSmokeMarker；FlateDecode/DCTDecode 判据注明纯文本 fixture 专属；C6 pptx / C7 xlsx 页型断言补齐格式覆盖 |
| R-154 | 审查 v0.9.0 M5 | metrics 每场景单次采样（n=1），基线 XLSX 有 3.8s vs 31.5s 的 8× 波动，耗时/RSS 结论不稳（DOM 计数为确定性指标可信） | `scripts/metrics-run.cjs` | 待修 | — | 波 3 改造：每场景 3 次取中位并注明口径；报告 v1.1 已把耗时/内存倍数标注为波动口径 |
| R-155 | 审查 v0.9.0 L1 | 性能报告写冒烟 107/107 与审查环境实跑数字不一致，误导对照基线 | PERF_OPTIMIZATION_REPORT.md | 已修 | v0.9.0 | 报告 v1.1 修订：审查修复后本机实跑 **110/110**（C5 增强 3 条 + C6/C7），全链数字以 .smoke-report 实测为准 |
| R-156 | 审查 v0.9.0 L2 | 报告「纯优化改动约 400 行」与提交统计（25 文件 +1828/−357，代码约 +1200）不符 | PERF_OPTIMIZATION_REPORT.md | 已修 | v0.9.0 | 报告头部改为完整口径：主体提交统计 + 代码/文档分类说明 |
| R-157 | 审查 v0.9.0 L3 | htmlToPdfViaPrint 固定从 1/stageCount 起报进度，xlsx/docx 前置阶段已报到 N−1，用户看到进度从 ~99% 跳回 50%/33% | `src/utils/converters.js` | 已修 | v0.9.0 | helper 只在完成时上报终值，起始进度由调用方逐项上报，进度条不再倒退 |
| R-158 | 审查 v0.9.0 L4 | 自动更新节流在 check() 之前写时间戳：网络失败也算「已检查」，24h 内不再提示新版 | `electron/updater.cjs` | 已修 | v0.9.0 | 时间戳仅在 r.ok 时落盘——检查失败下次启动仍会重试 |
| R-159 | 审查 v0.9.0 L5 | 「矢量恒定最高质量」表述对低分辨率嵌入位图不成立（旧高清档的整页 2× 光栅化不再适用，嵌入图保持源分辨率） | 文档表述 | 已知限制 | — | 表述修正：**文字与矢量内容无损；嵌入位图保持源分辨率**。随 v0.9.0 release notes 说明（高清导出选项退役的功能语义边界） |
| R-160 | 审查 v0.9.0 L6 | 版本未 bump：package.json 仍 0.8.5，verify 警告 tag 已存在 | `package.json` + lockfile | 已修 | v0.9.0 | 2026-12-08 用户确认发版后执行：npm version 0.9.0（package.json + lockfile 同步）→ 推 master CI 绿 → tag v0.9.0 |
| R-161 | 用户反馈 v0.9.0 升级受阻（B-025）| 检查更新 403/429（GitHub 匿名 API 限额 60 次/小时/出口 IP，自然小时整点重置）时：①检查链路单点依赖 API，未回退无配额限制的 latest.yml 直链；②R-158 修复后 403 也不写节流时间戳，旧版每次启动 3s 白耗配额；③文案「请稍后再试」误导（实际每小时重置，未告知恢复时刻） | `electron/updater.cjs` | 已修 | v0.9.1 | 方案 A+B+C 全量落地（12-09）：**A** `checkViaLatestYml` 备用通道——API 失败/限额时按官方直连+3 镜像依次拉 `latest(-mac).yml`（复用 DOWNLOAD_SOURCES），`parseLatestYml` 纯函数解析版本/资产（linux 按 `doclite_<v>_amd64.deb` 命名规则拼装+sha256 校验链保持），限额耗尽也能发现新版并下载；**B** 403/429 挂 `rateLimitResetMs`（X-RateLimit-Reset 头，兑底封顶 1h）→ 窗口内检查直接走备用通道不白耗配额，`rateLimitSkip` 不延长窗口（防自扩 bug）；**C** 双通道全失败时限流场景显示「每小时重置，约 HH:MM 恢复」。L2 新增 10 断言（parseLatestYml 6 + 源码级 4），冒烟 110→**120/120**；官方+2 镜像 latest.yml 实测 200 OK |

---

## 四、⚪ 低优先级

| ID | 来源 | 问题 | 定位 | 状态 | 关闭版本 | 备注 |
|---|---|---|---|---|---|---|
| R-055 | 审查 v0.5.0 L1 | `clean.includes('..')` 过严，合法文件名含 `..`（如 `a..b.js`）被误拒 | `electron/converters-component.cjs:93` | 已修 | v0.5.1 | 已改白名单方案，自然消失 |
| R-056 | 审查 v0.5.0 L2 | `img-src ... file:` 放宽疑无必要 | `index.html:8` | 待修 | — | 组件无图片资产，DOMPurify 亦拒绝 |
| R-057 | 审查 v0.5.0 L3 | 卸载只删 `converters` 目录，不清 `.installing` 残留与 zip | `electron/converters-component.cjs` | 待修 | — | — |
| R-058 | 审查 v0.5.0 L4 | 「更新组件」按钮不比对版本、装完无完成反馈；`uninstall` 无 UI 入口（死路径） | `src/components/ConvertPanel.jsx` | 待修 | — | — |
| R-059 | 审查 v0.5.0 L5 | 每次 ConvertPanel 挂载都触发 3 目录磁盘 IO | `src/useConverters.js:12` | 已知限制 | — | IO 廉价，非必改 |
| R-060 | 审查 v0.5.0 L6 | `electron:dev` 每次串行跑两条 vite build（组件构建十几秒起） | `package.json:12` | 待修 | — | 建议加 `DOCLITE_SKIP_CONVERTERS=1` |
| R-061 | 审查 v0.5.0 L7 | Recommends 追加正则只匹配单行；xz9 重压缩约 4 分钟 | `build/pack-converters.cjs:87` | 待修 | — | 优化项非缺陷 |
| R-062 | 审查 v0.6.0 L1 | 沉浸态侧栏 DOM 仍在、可被 Tab 聚焦，读屏会读到 | `src/App.jsx:76` | 已修 | v0.7.0 | 已加 `aria-hidden` + `inert` |
| R-063 | 审查 v0.6.0 L2 | 注释写「透明热区不挡点击」，实际会吃掉最左 8px 点击 | `src/index.css:177` | 已修 | v0.7.0 | 注释已如实说明 |
| R-064 | 审查 v0.6.0 L3 | 浮层侧栏半透明无 backdrop-filter，下方文档文字透出形成重影 | `src/index.css:167` | 已修 | v0.7.0 | 侧栏改不透明 |
| R-065 | 审查 v0.6.0 L4 | `top-14` 写死 56px，与 Header 强耦合 | `src/App.jsx:95` | 已修 | v0.7.0 | 已改 `top-[var(--header-h)]` |
| R-066 | 审查 v0.6.0 L7 | CI 只读，`GH_TOKEN` 其实用不上 | `.github/workflows/ci.yml:23` | 已修 | v0.7.0 | 已删 |
| R-067 | 审查 三项修复 L1 | `RELEASE_URL` 渲染层硬编码第二份仓库地址 | `src/components/UpdateDialog.jsx:37` | 已修 | v0.8.1 | 改用主进程下发的 `releasePageUrl` |
| R-068 | 审查 三项修复 L2 | 点「前往下载」只开浏览器不关弹窗 | `src/components/UpdateDialog.jsx:37` | 已修 | v0.8.1 | 已补 `setOpen(false)` |
| R-069 | 审查 三项修复 L3 | `isMacManual` 用宽正则匹配 | `src/components/UpdateDialog.jsx:36` | 已修 | v0.8.1 | 收窄为 `=== true` 或固定前缀正则 |
| R-070 | 审查 三项修复 L4 | `flushSubtitle()` 空数组时残留 `null` | `src/utils/converters.js:924` | 待修 | — | 不影响逻辑，只影响可读性 |
| R-071 | 审查 三项修复 L7 | 单字中文标题（如「序」）不满足 `length >= 2` | `src/utils/converters.js` | 已修 | v0.8.1 | 长度下限放到 1 |
| R-072 | 审查 三项修复 L8 | DEVLOG 写「构建 + 冒烟通过」但无 macOS 真机验证 | `DEVLOG.md` | 已修 | v0.8.1 | 措辞已修正 |
| R-073 | 审查 i18n L1 | 两条中文错误未收录，会拼进英文前缀 | `src/utils/convertersLoader.js:16` | 已修 | v0.8.0 | 已补字典键 |
| R-074 | 审查 i18n L3 | 文件头注释写 `src/i18n.js`（实际 `.jsx`）；import 置于文件中部 | `src/i18n.jsx:1` | 已修 | v0.8.0 | 已归位 |
| R-075 | 审查 i18n L4 | 字典值里存 HTML 片段，长期是维护/注入隐患 | `src/i18n.jsx:251` | 已修 | v0.8.0 | 已改纯文本 |
| R-076 | 审查 i18n L5 | `aria-label="Switch language"` 未说切到哪种语言，无 `aria-pressed` | `src/components/Header.jsx:24` | 已修 | v0.8.0 | 已改动态说明 |
| R-077 | 审查 i18n L6 | 英文 README 顶部引导语仍为中文 | `README.en-US.md:14` | 已修 | v0.8.0 | 已改 |
| R-078 | 审查 i18n L7 | 只看 `navigator.language`，未看 `navigator.languages` | `src/i18n.jsx:15` | 已修 | v0.8.0 | 已优先 `navigator.languages` |
| R-079 | 审查 i18n L8 | 用了 `t` 但依赖数组不含 `t`（刻意为之，需注释防后人"顺手加上"） | 各渲染器 / `useConverters.js` | 已修 | v0.8.0 | 已补注释说明 |
| R-080 | 审查 自动升级 L1 | `compareVersions` 对预发布号处理粗糙 | `electron/updater.cjs` | 待修 | — | — |
| R-081 | 审查 自动升级 L2 | macOS `activate` 重建窗口后，updater 推送发往已销毁旧窗口 | `electron/updater.cjs` | 待修 | — | — |
| R-082 | 审查 自动升级 L3 | 响应头取值依赖单元素数组隐式转换 | `electron/updater.cjs` | 待修 | — | — |
| R-083 | 审查 自动升级 L4 | 下载目录旧版本安装包不清理 | `electron/updater.cjs` | 待修 | — | — |
| R-084 | 审查 自动升级 L5 | 冒烟截图写入 `__dirname/..`，打包环境下不可写 | `electron/main.cjs` | 待修 | — | — |
| R-085 | 审查 自动升级 L6 | 杂项一致性 | 多处 | 待修 | — | 详见原报告 |
| R-086 | 审查 自动升级 L7 | 无哈希完整性校验 | `electron/updater.cjs` | 待修 | — | 与 R-023 同源，见 D-007 |
| R-087 | 审查 md功能 L1 | `--no-sandbox` 加注方式脆弱，注释与代码已不一致 | `electron/main.cjs` | 待修 | — | — |
| R-088 | 审查 md功能 L2 | 双扩展名接入不完整（关联注册 / 文案 / README） | 多处 | 待修 | — | — |
| R-089 | 审查 md功能 L3 | 侧边栏「支持的格式」出现两条重复 MD 徽标 | `src/components/Sidebar.jsx` | 待修 | — | — |
| R-090 | 审查 md功能 L4 | MD 内的页内锚点跳转失效 | `src/components/renderers/MdRenderer.jsx` | 待修 | — | — |
| R-091 | 审查 md功能 L5 | DEVLOG 结构错位，出现两个 `> AI生成` 标记 | `DEVLOG.md` | 待修 | — | — |
| R-092 | 审查 md功能 L6 | `style` 属性默认放行，可做视觉覆盖 | DOMPurify 配置 | 待修 | — | 可选收紧 |
| R-093 | 审查 项目审查 #13 | 死代码：`MIME_MAP`、`formatSize`、`downloadMobi`、`linearSections`、`pdfjsLibGetPage` 等 | 多处 | 待修 | — | `downloadMobi` 仍在（`mobiWriter.js:1019`） |
| R-094 | 审查 项目审查 #14 | `ErrorToast` 内层 `setTimeout(clearError, 300)` 未纳入清理 | `src/components/ErrorToast.jsx` | 待修 | — | 影响极小 |
| R-095 | 审查 项目审查 #15 | `main.cjs` 未处理 macOS `open-file` 事件 | `electron/main.cjs` | 已修 | v0.6.0 | 已移至模块顶层注册 |
| R-102 | 审查 v0.8.2 L1 | 静态 `import pdfjs` 破坏「重依赖函数内动态 import」设计 | `src/utils/converters.js:28` | 待修 | — | 顶层只算 `WORKER_URL`，转换函数内 import 后再设 workerSrc |
| R-103 | 审查 v0.8.2 L3+L6 | 「27 项断言」实为 25 项；「复用 main.cjs」实为手工建窗 | `DEVLOG.md`、`scripts/smoke/integration-app.cjs` | 待修 | — | 修正文档；抽 `createMainWindow()` 供测试复用 |
| R-104 | 审查 v0.8.2 L2+L4+L5 | L4 只测 PDF→AZW3 未覆盖 DOCX/PNG；normCJK 覆盖不全；pdfWin 窗口泄漏 | `scripts/smoke/integration-app.cjs` | 待修 | — | 各加 1 条魔数断言；NFKC 先行；`try/finally destroy` |
| R-105 | 审查 v0.8.2 L7+L8 | smoke 触发真实 GitHub 请求；release.yml job 级 `contents: write` 仍在 | `integration-app.cjs`、`release.yml` | 待修 | — | `registerUpdater` 加 `autoCheck` 开关；上传拆独立 job |
| R-106 | 审查 v0.8.2 L9 | `pack-converters.cjs` 对 `assets/**` 递归收任意文件，未来 Vite 吐字体/图片会悄悄进包 | `build/pack-converters.cjs:32-44` | 待修 | — | 只收 `pdf.worker.min.mjs` 或按扩展名白名单（.mjs/.js/.wasm） |
| R-107 | 用户反馈 B-022 | 真 AZW3(KF8) 输出未实现（当前为 MOBI6 容器 + .mobi 扩展名） | `src/utils/mobiWriter.js` | 待修 | — | KF8 需 skeleton/FDST/RESC/双 MOBI 结构，工作量独立成轮；Kindle/文石对 MOBI6 支持完好；是否值得做待用户拍板（0.9.0 评估） |
| R-113 | 审查 v0.8.3 L1 | DEVLOG 第 10 节仍描述 dpr 初版方案（RENDER_SCALE 随 dpr、驻留 20→12），实际已是按缩放重渲 + 动态 8/12/20 | `DEVLOG.md` | 已修 | v0.8.3 | 第 10 节改为最终实现，另补第 11 节记录本轮审查修复 |
| R-114 | 审查 v0.8.3 L2 | 画布固定 px 宽只有父级 maxWidth，窗口窄于页面时横向溢出出滚动条 | `PdfRenderer.jsx` | 已修 | v0.8.3 | canvas 加 `maxWidth:100%`，窄窗收缩到容器宽 |
| R-115 | 审查 v0.8.3 L3 | elementFromPoint 在 mousemove 高频（贴边拖动 60~120Hz）强制样式/布局计算 | `src/App.jsx` | 已修 | v0.8.3 | 各件打开态跳过命中测试只保持打开（语义不变），见 STATE D-040 修订 |
| R-116 | 审查 v0.8.3 L7 | 换文件旧 `pdfDoc` 只被覆盖引用，无 destroy（预存在） | `PdfRenderer.jsx` | 已修 | v0.8.3 | 换文件与卸载时 `pdfDoc.destroy()`；换文件同时换代作废旧文档在途渲染 |
| R-117 | 审查 v0.8.3 L8 | 驻留驱逐按页号最小优先：向上滚动恰好先删即将进入视口的页，小驻留上限（8）下来回重渲（预存在） | `PdfRenderer.jsx` | 已修 | v0.8.3 | 驱逐改「离可见区最远优先」+ 释放前置零 canvas 尺寸 |
| R-118 | 审查 v0.8.3 L5+L6 | C9 靠固定 350ms 等待判 naturalWidth，慢机假红；L1 正则绑死变量名，改名即误红 | `integration-app.cjs`、`run.mjs` | 已修 | v0.8.3 | C9 改图片解码轮询（100ms×5 最多 2s）；L1 放宽为只认 padStart(5) 写法，产物侧由 C9 守护 |
| R-126 | 审查 v0.8.4 L1 | R-122 覆盖安装/增量更新时 Windows「打开方式」可能仍缓存旧长名；deb control Description 随 description 变短 | 发布流程 | 已修 | v0.8.4 | release notes 提示「若打开方式仍显示旧长名，请重新关联默认程序」；deb 功能说明由 desktop.Comment 承载（独立字段） |
| R-127 | 审查 v0.8.4 L2 | 文档仍留「R-121 scaleFactor 校准已修待 V-007」陈旧陈述，与「已搁置/已回退」矛盾 | 文档 | 已修 | v0.8.4 | 已更新 11-13 条目与操作手册状态段为 11-16 结论（R-121 设备问题已搁置、校准已回退） |
| R-132 | 发版排查 2026-11-25 | L4 在 swap 满载的 7.6G 机上 printToPDF 稳定红（viz CopyOutput 共享内存反序列化失败 → Printing failed）；E 段在 D 段后曾致渲染进程 OOM 假红 | `integration-app.cjs` | 已修 | v0.8.5 | GPU 开关仅无显示环境加（有显示保留渲染路径）；printToPDF 失败自动重试一次；E 段移至 B 段后（md 态内存最低）；探针用后即删 |
| R-137 | 审查 v0.8.5 L1 | --header-h 48px vs Header 实际 49px（漏算 border-b 1px），侧栏顶边盖 Header 底边框 1px（仅视觉） | `src/index.css` | 已修 | v0.8.5 | 改 49px 并注明口径（py-2 16 + h-8 32 + border 1）；旧 3.5rem 同样差 1px 属既有偏差 |
| R-138 | 审查 v0.8.5 L2 | installer.nsh：①SHChangeNotify 与 electron-builder 模板广播重复；②customUnInstall 只清当前 hive，跨 per-user/per-machine 覆盖时另一 hive 残留；③V-008 差量验证的版本对写错 | `build/installer.nsh` + 文档 | 已修 | v0.8.5 | ①保留并注释（自足性）；②卸载改双 hive 清理（HKCU+HKLM）；③V-008 改为 v0.8.4→v0.8.5 应用内差量 |

---

## 五、🔴 用户反馈 / 手动测试发现

| ID | 来源 | 问题 | 定位 | 状态 | 关闭版本 | 备注 |
|---|---|---|---|---|---|---|
| B-001 | 2026-09-09 | PDF 转 mobi 后文石 TAB10C 无法打开 | MOBI 生成器 | 已修 | v0.2.0 | 新增 Kindle Paperwhite 验证通过 |
| B-002 | 2026-09-09 | 转换后章节排序乱 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-003 | 2026-09-09 | 转换后文字折行 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-004 | 2026-09-09 | 乱码 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-005 | 2026-09-09 | 脚本残留（HTML 标签未转义） | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-006 | 2026-09-09 | 文字没有排满行 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-007 | 2026-09-09 | 目录中多出「故事引申、现实链接」等条目 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-008 | 2026-09-09 | 点击章节不能跳转到对应页面 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-009 | 2026-09-21 | Kindle 目录多出「高风险投资」行且带跳转 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-010 | 2026-09-21 | 每章节跳转页面都有「how grows and why」 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-011 | 2026-09-21 | Kindle 中图片全部丢失（大量空白页） | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-012 | 2026-09-21 | PC 端打开 PPT 布局错乱 + 图片红叉 | `PptxRenderer.jsx` | 已修 | v0.2.0 | — |
| B-013 | 2026-09-21 | 文石可打开但点目录提示「how grows and why」 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-014 | 2026-09-21 | 文石点「目录」不列出目录 | MOBI 生成器 | 已修 | v0.2.0 | — |
| B-015 | 2026-09-21 | PC 端打开 PPT 布局错乱 + 无文字 | `PptxRenderer.jsx` | 已修 | v0.2.0 | — |
| B-016 | 2026-09-21 | `test_ppt.pptx` 是空白文件 | PPT 解析 | 已修 | v0.2.0 | — |
| B-017 | 2026-11-05 | AZW3/MOBI 每章出现「HOW AN ECONOMY GROWS AND WHY IT CRASHES」 | `src/utils/converters.js` | 已修 | v0.8.1 | 副标题过滤状态机重构 |
| B-018 | 2026-11-05 | 沉浸热区仅 8px，要求改为左 20% | `src/App.jsx` | 已修 | v0.8.1 | 最终改窗口级 mousemove（R-004） |
| B-019 | 2026-11-05 | macOS 升级弹窗报错「macOS 暂不支持自动更新」 | `src/components/UpdateDialog.jsx` | 已修 | v0.8.1 | 改「前往下载」引导 |
| B-020 | 2026-11-05 | 用户反馈三项修复后**端到端仍需真机复核** | 全链路 | 已修 | v0.8.2 | **V-002**；2026-11-09 用户真机确认英文副标题已消失 |
| B-021 | 2026-11-09 | 转 MOBI 后正文图片全部消失只剩封面（真机/应用内均复现） | `src/utils/converters.js` + `Azw3Renderer.jsx` | 已修 | v0.8.3 | 双根因：① `<img recindex>` 未按 MOBI 规范 5 位补零（Kindle/文石不认；v8 修复曾存在未入库脚本，converters 重写时丢失）；② DOMPurify 默认正则剥掉 foliate 生成的 blob: img src（应用内预览无图）。L4 C9 断言护网（提取+补零+加载全链） |
| B-022 | 2026-11-09 | 只能转 MOBI 不能转 AZW3 | `src/utils/converters.js` | 已知限制 | — | 输出本就是 MOBI6 容器（.mobi 扩展名是文石/Kindle 能开的前提）；真 AZW3=KF8 需独立生成器，见 R-107 |
| B-023 | 2026-11-09 | 含目录文件，鼠标移到目录位置被沉浸侧栏浮层遮挡 | `src/App.jsx` + `Azw3Renderer.jsx` | 已修 | v0.8.3 | 目录面板标 `data-toc-panel`，热区 mousemove 做 DOM 命中测试让路 |
| B-024 | 2026-11-09 | macOS 打开 PDF 清晰度低（Retina 模糊；后续确认 Linux 同现、全平台同因） | `PdfRenderer.jsx` | 已修 | v0.8.3 | 按「缩放×dpr」重新渲染（废弃 CSS transform 拉伸），封顶 3 的取舍见 D-039/R-110；审查发现的渲染时序双缺陷 R-108/R-109、dpr 动态响应 R-111 一并修入；真机确认见 V-005/V-006 |
| B-025 | 2026-12-09 | 升级 v0.9.0 前点检查更新弹「检查过于频繁，请稍后再试」，停十几分钟重启 DocLite 仍出现 | GitHub API 匿名限额 | 已修 | v0.9.1 | 根因：限额 60 次/小时/出口 IP **按自然小时整点重置**（非 10 分钟滑动），用户反复启动旧版 v0.8.5（每次启动 3s 必检查）+ 重试耗尽配额；当日反复测试加剧。修 R-161（latest.yml 回退后限额不再挡升级）；当下升级路径：releases 页直连下载（不走 API）或整点配额重置后再检查 |

---

## 六、🟡 开发过程中的技术债

| ID | 问题 | 定位 | 状态 | 备注 |
|---|---|---|---|---|
| T-001 | macOS 语言包未裁剪（Electron Framework Resources 的 `*.lproj` 约 54M–57M） | `build/afterPack.cjs` | 待修 | afterPack 已加 darwin 分支裁剪，需验证实际减重 |
| T-002 | `icon.icns` 缺 1024×1024 母版 | `build/icon.png` | 待修 | 需重制 |
| T-003 | 转换组件未在 macOS 真机验证 | `electron/converters-component.cjs` | 待修 | — |
| T-004 | `.doc` / `.ppt` 不支持（无纯 JS 渲染库） | — | 已知限制 | 二进制文本提取方案本期不实施 |
| T-005 | macOS hiddenInset + vibrancy 效果未真机验收 | `electron/main.cjs` | 待修 | 需 macOS 真机 |
| T-006 | `converters.js` 单文件 2.2MB，dev 构建十几秒起 | 构建链 | 待修 | 与 R-060 同源 |
| T-008 | CI 每次重下 Electron 二进制（~100MB/平台/架构）+ winCodeSign + nsis 工具链 | `.github/workflows/` | 已修 | v0.8.2 | ci.yml 与 release.yml 均加 `actions/cache@v4` 缓存 `~/.cache/electron` 与 `~/.cache/electron-builder` |
| T-007 | 测试脚本散落在 `.temp/`（被 gitignore），每次重写 | `.temp/` | 已修 | v0.8.2 | 已建 `scripts/smoke/` 四层套件 + `scripts/project-status.mjs` + `scripts/verify.mjs`，全部入库 |

---

## 七、🟡 验证缺口

| ID | 缺口 | 影响 | 状态 | 备注 |
|---|---|---|---|---|
| V-001 | 无自动化测试，`package.json` 无 `test` script | AI 无法自证修改正确，每轮必须人肉验证 | 已修 | v0.8.2 | 已建 `npm run smoke`（L1 静态 / L2 逻辑 / L3 组件安全 / L4 集成）+ `npm run verify`；见 `docs/smoke/README.md` |
| V-002 | 三项问题修复仅单元样例验证，无源 PDF 端到端 | B-017 的真实闭环未确认 | 已修 | v0.8.2 | 2026-11-09 用户真机样本确认（英文副标题已消失）；本地 L4 C 段 2026-11-07 已过 |
| V-003 | macOS `ad-hoc` 重签与 `.lproj` 裁剪未在 macOS CI/真机验证 | macOS 产物正确性未知 | 待验 | — |
| V-004 | CI 不跑冒烟，只验构建 | 功能坏掉要等发版才暴露 | 已修 | v0.8.2 | ci.yml 的 linux job 加 `Smoke test (L1-L3)` 步骤 |
| V-005 | B-024 的 retina 渲染修复未在 macOS 真机验证 | macOS 清晰度实际效果未知 | 已修 | v0.8.3 | 2026-11-13 用户 macOS 真机确认清晰度完成；Linux 200% 缩放机 dpr=2 亦由 L4 C10 实证缓冲=物理像素 |
| V-006 | PDF 缩放后未逐页目视确认无「大小不一/留边缝」 | R-108 陈旧画布的用户可见形态（页面比占位窄、居中留缝） | 待验 | 用户升级 v0.8.3 后在不同缩放档位翻几页确认；L4 C10 已在自动化层守护 |
| V-007 | Windows 真机：R-121 的 100% 模糊 + R-120 侧栏目录遮挡 | Windows 两问的最终结论 | 已修 | v0.8.5 | 模糊部分 11-16 确认系设备问题（R-121 搁置）；侧栏部分经 v0.8.5 V-008①（含死区场景）真机验证闭环 |
| V-008 | Windows 真机：R-128 控制条让路 + R-129 顶部紧凑 + R-130 菜单名刷新 + 差量升级 | v0.8.5 四项 Windows 改动待验 | 已修 | v0.8.5 | 2026-11-26 用户 Windows 真机确认**四项全部通过**：①侧栏让路（含目录打开态死区）②顶部紧凑 ③「打开方式」短名 ④v0.8.4→v0.8.5 应用内更新走 blockmap 差量（R-131 机制实证） |
| V-009 | 性能波 0-2 的用户可见收益待真机/真实文档确认 | 大样本为合成文档：①500+ 页真实 DOCX 的 content-visibility 滚动收益；②万行真实 XLSX 的行高校准滚动稳定性（合成数据行高均匀）；③大 MD 打开期间 UI 不冻结（Worker 收益，metrics 只测了总时长） | 待验 | — | 用户升级 v0.9.0 后用真实文档滚动体验；自动化基线见 metrics/ 目录 |

---

## 八、复查方式

```bash
# 未闭环问题（按优先级排序）
grep -E "待修|进行中|待验" docs/TASKS.md

# 统计各状态数量
grep -oE "待修|进行中|待验|已修|已知限制|已搁置" docs/TASKS.md | sort | uniq -c

# 某文件的全部相关问题
grep "converters.js" docs/TASKS.md
```

> **维护规则**：星辰修完一项 → 立即把该行状态改 `待验` → 验证通过改 `已修` 并填关闭版本 → 在 commit message 末尾写 `Closes: R-0xx`。
> WorkBuddy 审查时新增的问题 → 追加到对应优先级表格 → **审查报告原文存 `docs/reviews/`**。
