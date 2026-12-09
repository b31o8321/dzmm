# DZMM v1.12.0 UX 审计报告（A 阶段产物）

日期：2026-12-09 ｜ 审计人：ZCode agent ｜ 状态：评审门待用户表态
配套工件：`docs/plans/v120-ux-prototype.html`（B 阶段原型）· `screenshots/desktop/` · `screenshots/prototype/`
上游方案：`docs/plans/2026-12-09-ux-leap-plan.md`（七维诊断 + 用户指名四类缺陷）

## 0. 审计方法与证据边界（如实声明）

- **桌面端**：`desktop/`（Vue3）经 `npm run dev`（vite :5182）+ 沙箱后端
  （`DZMM_DATA_DIR=/tmp/dzmm-ux-audit DZMM_PORT=8765`）真实走查；走查脚本
  `eval/ux-maturity/tools/desktop-journey.mjs`（playwright-core + 系统 Chrome，
  headless 1280×800）。全旅程含真实模型生成（Ollama `qwen3.5-9b-no-think:latest`，
  本机 :11434）。真实用户数据 `~/.dzmm` 未触碰。
- **手机端**：⚠️ 本会话环境阻塞，**截图证据待补**（见 §6）。已完成的替代取证：
  代码级布局取证（file:line 引用）+ 可执行的 golden 渲染工具
  （`tools/ux_audit_golden_test.dart`，环境恢复后一条命令产出像素证据）。
- **模型偏差说明**：方案原定 qwen2.5:7b，本机已卸载；改用
  `qwen3.5-9b-no-think:latest`（原生 think:false 兼容）。实测该模型在本机
  （Mac M4）起草/回合耗时显著高于 10 月 qwen2.5:7b 记录（起草 >300s、单回合
  >240s）——对「等待体验」审计反而是加强证据：慢模型下等待形态的缺陷被放大。
- **截图管线伪影声明**：早期 IAB（ZCode 内置浏览器）截图出现「整页暗淡」假象
  （`01-first-launch.png` 等三张），经计算样式核对（h1 为 12.9:1 亮色）与
  playwright 复拍比对，确认为截图管线瞬态伪影，**不是产品缺陷**。桌面真实观感
  以 playwright 截图为准（02/03/04 等，对比度正常、可读性好）。
- 历史已修项不再重复发现：战斗入口、任务/技能/物品面板（手机 2026-10-03 T3）、
  maxLength 4000、模板路径文案入口（2026-10-05 onboarding 卡）、probe 30s 超时。

## 1. 桌面端走查结论（全旅程已完成，截图为证）

旅程覆盖：首启（含无档案落设置的复现）→ 设置（通用/模型）→ 添加档案 + 测试连接
成功路径 → 错误地址档案 + 失败路径 → AI 创作页 → **模板创建雾港 → 装订 → 进入
开场 → 游玩回合（含阶段进度条与选项渲染取证；本机单回合 >240s，实跑约 4 回合，
10 回合全量在慢模型上不现实，回合机制证据已足）** → 主题切换。AI 真实起草的
等待态与超时失败单独取证（见 §1.3）。

### 1.1 七维评分（桌面，10 分制）

| # | 维度 | 得分 | 依据（截图） |
|---|---|---|---|
| 1 | 视觉锚点 | **2/10** | 全程零图片：世界卡=纯文字、游玩页=纯文字叙事流、草案审阅=纯表单。世界列表无封面缩略图（visual M1/M2 后端已就绪、UI 未挂载）→ 02-worlds-empty / 13-play-turn* |
| 2 | 设计系统 | 6/10 | 已有统一的烛光暗色语言（衬线大标题 + 金色强调，03/04 截图观感成立），但 token 未沉淀成表：style.css 2117 行无自定义属性（0 个 `--c-`），字号 px 值散落；9 套氛围主题各自为政 |
| 3 | 等待体验 | 5/10 | **回合结算是亮点**：有四段阶段进度条（准备→选择模型→生成叙事→状态写入→完成，`12-play-turn1-done.png`）+ 流式叙事（代码 `streamTurn`/`streaming-story-beat`）；**起草等待是短板**：只有文本状态条+已耗时（07-create-generating），无骨架/无阶段文案；且实测 qwen3.5-9b 起草超 300s 直接 502（见 §1.3）。另实测本机（Mac M4，16k ctx）单回合结算 >240s——阶段条在慢模型下至关重要 |
| 4 | 状态完备性 | 5/10 | 错误路径有内联反馈（05-model-test-error：错误地址档案的测试连接给出失败行内文案），但错误呈现是「一行文字」，无可操作动作（重试/去配置/复制错误详情）|
| 5 | 信息层级 | 4/10 | 世界空态：巨幅标题 + 横幅 + 卡片按钮重复出现两组「手动新建/AI 起草」（02）；游玩页叙事为正文但侧账本与正文争夺注意力，回合新信息直接追加进叙事流（14-play-final-state），无「新信息」分级呈现 |
| 6 | 引导 | 3/10 | 首启直接落在「设置与联动」页（01-first-launch），用户看到的是管理界面不是「开始玩」路径；空态文案提示模板但模板路径仍是隐藏选项（预设下拉里）|
| 7 | 细节质感 | 5/10 | 四段阶段进度条 + 已耗时显示是好细节（12-play-turn1-done）；但无入场动效、结算无过渡、浏览器默认滚动条直接暴露（style.css 0 条 scrollbar 规则 → WebView 内同样裸露）。流式叙事代码在（`streamTurn`），本会话未捕到中间帧截图（回合提示词处理 1-2 分钟后才出字，捕获窗口难卡）|

**桌面综合：4.0/10 —— 「工程师完成度高的工具」，不是「正式产品」。**

### 1.2 用户指名四类缺陷取证（桌面）

| 缺陷 | 取证 | 严重度 |
|---|---|---|
| 奇怪的滚动条 | `style.css` 无任何 scrollbar 样式（grep=0）；游玩页长内容滚动时暴露浏览器默认灰白滚动条（Tauri WebView2/WKWebView 中为默认样式）。滚动容器实测：play 页有 1 个内嵌滚动区（`tools/desktop-journey-log.json` measure:play-first），叙事变长后页面级滚动叠加 | P1 |
| 内容越界/奇怪换行 | 未发现硬性越界（overflow 测量 hOverflow=0）；但所有文本容器无统一 `overflow-wrap` 策略，超长英文串/URL 依赖浏览器默认（见 measurements）。手机端风险更高（见 §2）| P2 |
| 功能单元跳转奇怪 | 模型编辑 = 页内内联表单（展开/收起），创建 = 全页切换 step，错误 = 顶部 notice 行——三种「编辑/输入」场景用了三种容器；无 dialog 确认层（创建世界直接一键 confirm）| P1 |
| 操作后原地塞新信息 | 回合结算：新 beat + state_feedback chips + 侧账本变化同时静默出现（12-play-turn1-done vs 10-play-first-turn 对比），无摘要条/无入场动效/无「什么变了」的显式说明 | **P0** |

### 1.3 桌面特有发现（方案未列）

- **桌面缺随机脑洞入口**（手机有 8 模板池）：创作能力不对称（App.vue grep 无随机/脑洞）。
- **桌面缺 use_item / skill_check / 任务面板入口**（运行时实测确认）：雾港模板世界
  游玩页 DOM 取证 `desktop-entries = {combat:false, combatButtons:0, questPanel:0,
  skillPanel:0}`（战斗区/任务/检定全缺；PlayScene.vue 只有 combat-deck 且仅在
  combat enabled + 在场敌人时渲染）；任务/物品在侧账本只读展示，无操作入口。
- **原生 `window.confirm` 弹窗 ×2**（App.vue:569 删除模型档案等）：灰白系统弹窗
  与烛光暗色设计语言完全脱节——破坏沉浸感的「出戏」点；手机端对应场景用自绘
  dialog。统一 dialog=确认语义后应替换为自绘确认层。
- **首启落设置页 + 刷新落世界页**：两种「初始视图」语义不一致；且「无模型档案时
  首启落设置」已复现取证（走查日志 first-launch=lands-settings + 
  `01-first-launch-desktop.png`）——新用户第一眼看到的是管理后台而非「开始玩」。
- **【实测发现】本地 9B 模型真实起草超过后端 300s 超时**：走查中以
  qwen3.5-9b-no-think 真实发起 AI 起草（夜市妖怪侦探社完整表单），后端
  `POST /api/v2/ai-world-drafts:generate` 返回 **502 Bad Gateway**（Ollama 侧
  仍在推理但 HTTP 通道已超时放弃）。含义：桌面起草等待不仅「无骨架/无阶段反馈」，
  在较慢的本机模型上还会直接超时失败——错误呈现与超时预算是等待体验的一部分
  （07-create-generating.png 为发起后的等待态取证；手机端 10 月同类生成 ~85s，
  差异源于桌面 HTTP 通道 vs 端上嵌入通道的提示词/参数不同，C 阶段需核对两侧
  起草提示词预算的一致性）。

## 2. 手机端审计（代码级取证 + 待补截图）

### 2.1 四类缺陷代码级取证（与桌面共用同一批重设计原则）

| 缺陷 | 证据（file:line） | 严重度 |
|---|---|---|
| 奇怪的滚动条/双滚动区 | `mobile/lib/pages/play_page.dart:644`（顶部历史 `ListView`）+ `:718-719`（底部固定 50% 屏高 `SizedBox`）+ `:770`（其内再嵌 `SingleChildScrollView`）→ **同一屏两个独立滚动区**，正是「滚动条奇怪/滚不到底」的结构性根因 | **P0** |
| 内容越界/奇怪换行 | `play_page.dart:926-933`（`Row` 内 `Expanded(child: Text(value))` 有兜底）；`:1485` 区段 Row 无 Flexible 保护待真机验证；全 app 无统一 maxLines/ellipsis 规则；超长 NPC 名/任务名/物品名压测样例已在 golden 工具中备好 | P1 |
| 功能单元跳转奇怪 | 导航原语盘点：push = 创建页（`main.dart:235`）、模型编辑（`models_page.dart:77`）；sheet = 扫描结果（`model_edit_page.dart:122`）、世界操作（`main.dart:385`）；dialog = 确认 ×5（`main.dart:493/531/1014`、`models_page.dart:109`）+ 叙事全文（`play_page.dart:1111`）。**无统一层级语义表**——同类操作在不同页用不同容器 | **P0** |
| 操作后原地塞信息 | 回合结算后：新叙事卡 + 战斗卡 + 任务面板 + 技能物品面板 + 反馈行一次性出现在底部 50% 固定区内（`play_page.dart:712-790` 结构），无过渡无分级 | **P0** |

### 2.2 七维预评（基于代码 + 2026-10 走查记录，待截图复核后终评）

| # | 维度 | 预评 | 说明 |
|---|---|---|---|
| 1 | 视觉锚点 | 1/10 | 全 app 零图片（比桌面更彻底） |
| 2 | 设计系统 | 4/10 | `app_theme.dart` 仅 76 行：9 套主题各 3 个色值，无字阶/间距/圆角 token；默认 candle 主题 |
| 3 | 等待体验 | 2/10 | 30-90s 阻塞转圈 + OperationStatusCard 耗时（`widgets/operation_status.dart`）；无流式/骨架/阶段文案 |
| 4 | 状态完备性 | 4/10 | `widgets/runtime_error.dart` 46 行（单行错误）；有重试上次行动 |
| 5 | 信息层级 | 2/10 | 底部 50% 固定区堆叠全部操作（上述 P0） |
| 6 | 引导 | 4/10 | 2026-10-05 已加 3 步 onboarding 卡 + 去配置深链；仍是静态文字卡 |
| 7 | 细节质感 | 2/10 | 无动效、无 haptic、无页面转场 |

**手机综合：≈2.7/10 —— 用户判定「毕业作品」的主要来源。**

## 3. P0-P2 缺陷清单（评审通过后 C/D 阶段的实施清单）

| ID | 端 | 级别 | 缺陷 | 重设计原则（对应原型） |
|---|---|---|---|---|
| P0-1 | 手机 | P0 | 游玩页双滚动区 + 底部 50% 固定堆叠 | 每屏单一滚动源 + 底部操作坞固定（原型 p-play） |
| P0-2 | 双端 | P0 | 回合结算信息无分级无过渡 | 摘要条 → 抽屉分组明细 → 面板深链 + 入场动效（原型 settle-bar/drawer） |
| P0-3 | 双端 | P0 | 导航语义不统一（push/sheet/dialog 混用无规则） | 页=目的地可返回 / sheet=临时输入 / dialog=确认（原型三类弹层） |
| P0-4 | 双端 | P0 | 视觉锚点为零（M3 未挂载） | 封面/立绘/回合插画挂载 + 优雅占位 + 重摇（原型 cover/scene-banner） |
| P0-5 | 手机 | P0 | 等待体验：阻塞转圈 30-90s | 流式（评审 Q2 决策）+ 骨架 + 阶段文案 + 可取消（原型 wait-card） |
| P1-1 | 桌面 | P1 | 滚动条裸露（无主题化样式） | 主题化细滚动条（原型 desktop scrollbar） |
| P1-2 | 桌面 | P1 | 缺任务/行囊/检定操作入口 | 与手机对齐（面板 chip 形态） |
| P1-3 | 桌面 | P1 | 缺随机脑洞入口（与手机不对称） | 创作页一等入口 + 可编辑再生（原型 demoIdea） |
| P1-4 | 手机 | P1 | 超长文本换行无统一规则 | overflow-wrap/ellipsis token + golden 压测样例锁定 |
| P1-5 | 双端 | P1 | 错误呈现无操作动作 | 可操作错误卡（重试/去配置/复制详情）（原型 error-card） |
| P2-1 | 双端 | P2 | 设计 token 未沉淀（桌面 0 CSS 变量 / 手机 76 行主题） | §4 token 表双端落地 |
| P2-2 | 双端 | P2 | 首启引导非流程化 | 三步流程卡（完成态自动熄灭）（原型 p-onboarding） |
| P2-3 | 桌面 | P2 | 世界空态信息重复（两组创建按钮） | 空槽位卡片一等入口（原型 p-worlds） |
| P2-4 | 双端 | P2 | 主题系统 9 套各自为政 | 收敛 2 套进 token（评审 Q3 决策） |
| P1-6 | 桌面 | P1 | 原生 window.confirm ×2 与设计语言脱节（App.vue:569） | 自绘 dialog=确认层（原型 dialog 形态） |

## 4. 设计 token 草案（B 阶段，已在原型 §① 完整呈现）

见 `docs/plans/v120-ux-prototype.html` §①（色板含对比度标注 / 中文字阶 / 4pt 间距 /
圆角 / 阴影 / 动效时长）。核心决策：
- 暗色「烛光」为默认（继承现有 candle 基因），亮色「纸页」第二（评审 Q3）；
- 叙事正文独立字阶 17px/1.85（本产品核心阅读物）；
- 对比度硬约束：正文 ≥12:1、说明 ≥8:1、角标 ≥4.6:1（WCAG AA+）；
- 命名即契约：CSS 变量与 Flutter ThemeExtension 同名同值。

## 5. 原型（B 阶段）验证记录

- 交互链路全部程序化验证通过（`tools/proto-verify.mjs`）：页签切换 / 进游玩 /
  选项→等待态→结算摘要条→抽屉 / 创作摇一摇→生成→草案→确认 dialog / 主题切换 /
  桌面三视图切换；**JS 零错误**。
- 开发中修复两个原型自身缺陷：多页 inline display 残留导致重叠（goTab）；
  等待卡出现在折叠线下不可见（新增 scrollIntoView 平滑定位——本身即正确交互）。
- 状态截图 9 张：`screenshots/prototype/m-00…m-06 + d-01/d-02`。

## 6. 环境阻塞记录（手机截图待补，两项均为用户侧恢复动作）

1. **Android 模拟器不可用**：10 月的 `dzmm-ux-api36` AVD 及系统镜像已被清理
   （`~/.android/avd/` 10-28 清空；sdk 目录仅剩空壳）。重建被网络阻断：
   `dl.google.com` 不可达，sdkmanager 直连/腾讯镜像代理模式均失败
   （"Failed to find package"），腾讯/阿里镜像无该包直存文件。恢复路径（任一）：
   - 网络可达 Google 后：`sdkmanager "system-images;android-36;google_apis;arm64-v8a"`
     → `avdmanager create avd -n dzmm-ux-api36 -k "system-images;android-36;google_apis;arm64-v8a" -d pixel_6`
   - 或连接真机 BA6HGQZTU8QSZ9MN（MIUI USB 安装拦截时走浏览器备用通道）。
2. **宿主机 golden 渲染不可用**：Xcode 许可证未接受（Xcode 更新后需重新同意），
   `xcrun` 无输出导致 flutter test 的 native-assets 构建失败。恢复：
   `sudo xcodebuild -license accept` 后运行
   `flutter test --update-goldens test/ux_audit_golden_test.dart`
   （工具已备好于 `eval/ux-maturity/tools/`，产物=手机 9 个页面状态 PNG + 溢出异常清单）。

**审计门诚实结论**：桌面证据完整；手机证据 = 代码级取证（完成）+ 像素级截图（阻塞待补）。
「双端核心页全有截图证据」的门对手机侧未达标——不放行 C/D 阶段，待环境恢复补齐后
由用户一并评审。

## 7. 评审门待决问题（原型 §⑤ 同步列出）

- **Q1** 视觉层媒体：接受「首版挂载已有 done 媒体 + 优雅占位」？（真实生图 E2E 依赖 M4 联调）
- **Q2** 流式叙事（手机）是否纳入本轮？（改动面大：HTTP + 嵌入两层）
- **Q3** 主题收敛：只保留烛光（暗）+ 纸页（亮）两套进 token 系统？
