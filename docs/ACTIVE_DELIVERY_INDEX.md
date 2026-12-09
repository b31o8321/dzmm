# DZMM 活跃交付索引

## 2026-12-09 v1.12.0 UX 跃升 — A 审计 + B 设计原型（评审门已到，等用户表态）

- 触发：用户二次判定手机+Mac「不像正式 app，像毕业作品」；方案
  `docs/plans/2026-12-09-ux-leap-plan.md`（design-led：先工件评审，后动代码）
- **A 审计** → `eval/ux-maturity/audit.md`：桌面全旅程真实走查完成
  （playwright+Chrome，沙箱数据目录，qwen3.5-9b-no-think 真实起草+游玩），
  截图 `eval/ux-maturity/screenshots/desktop/`；四类指名缺陷取证：手机游玩页
  双滚动区（play_page.dart:644/718/770）、结算信息无分级、导航语义混用、
  视觉零锚点为 P0；桌面另见原生 window.confirm 出戏、缺随机脑洞/检定入口
- ⚠️ 手机像素截图待补（两项环境阻塞，audit.md §6 有恢复命令）：
  ① 模拟器镜像 10-28 被清理 + dl.google.com 不可达 + 国内镜像无包；
  ② Xcode 许可证未接受挡住 flutter test。golden 渲染工具已备好
  （`eval/ux-maturity/tools/ux_audit_golden_test.dart`）
- **B 设计** → `docs/plans/v120-ux-prototype.html`：设计 token（烛光暗+纸页亮，
  对比度 AA+ 硬约束，叙事 17px/1.85 独立字阶）+ 可点击原型（手机 5 页 +
  桌面 3 视图）；交互链路程序化验证零 JS 错误；状态截图 9 张
  `screenshots/prototype/`；呈现 M3 挂载形态/流式等待/结算摘要条+抽屉/
  统一弹层语义/超长中文+emoji 压测样例
- **评审门（停止点）**：用户已表态（2026-12-09）——**生图暂不考虑，本期聚焦
  交互界面改造**（Q1 关闭：媒体位仅交付优雅占位，挂载后置）；待确认 Q2 流式
  叙事是否入本轮、Q3 主题是否收敛两套，及 C/D 开工授权 → 通过后才进入实现
- 本轮零产品代码改动；audit/原型/工具均为新增工件

## 2026-10-03 手机 App 六小时对抗成熟度冲刺（终态）

- 分支 main @ 1009530（已推送）；flutter 38 绿 / analyze 清洁 / backend 254 绿
- T0 对照矩阵：eval/mobile-maturity/gap-matrix.{json,md}——手机唯一落后项=战斗入口；use_item/技能/任务两端共缺
- T1 敌意轮：adversarial-r1-report.json——4 场景新回归测试（ADV1-4）全过；真机项受阻降级 widget 覆盖
- T2 走查：usability-walkthrough.md——模板路径不可见（P1）、模拟器地址噪音（P2）
- T3 修复：1009530——游玩页新增战斗卡/任务面板/检定与物品面板/反馈行/maxLength；
  后端 run snapshot 保留 outcomes + presentation 下发 skills/quests/resource_effects（d678db6）
- T4 复测：adversarial-r2-report.json——T1 场景 5 过 1 受阻（无真机）；T0 四缺口全闭
- 未修遗留：流式叙事（P2）、选项匹配提示（P2）、创作草案进程级持久化（P1 独立工程）、
  模板路径文案（P1）、真机装机复测（APK 就绪：adb install -r -t mobile/build/app/outputs/flutter-apk/app-release.apk）

## 2026-10-11 ComfyUI 视觉层 v1.11.0 — M1+M2 后端闭环（进行中）

- 决策已定（29a9941）：ComfyUI 独立项目，DZMM 仅作 API 消费者；视频不做；风格可设置
- M1 管线+设置 ✅ 269396d：VisualSettings JSON 持久化 + VisualService（并发1队列/to_thread）
  + visual_media 表（alembic 0016）+ 六端点（settings/status/generate/tasks/media 服务）
  + 路径穿越防护；backend 277 全绿
- M2 触发闭环 ✅ 2ec0d81：after_compose 批量（封面+主角+≤4立绘+≤3场景，auto_* 门控）
  + scene_for_turn（在场 NPC 基准立绘→img2img 基准图链）+ 手动插画端点
  + turns/choices/stream 三入口挂接（幂等门控）+ heroes 主角降级 + media 列表 API
  - 失败标记策略：registry 状态即真相（无 done 行=可重摇），不回写 definition
- 待办 M3：UI 挂载（桌面 Vue + 手机 Flutter：角色卡图/游玩页插画横幅/列表封面/设置页视觉分区）
- 待办 M4：真机联调——需用户 ComfyUI --listen + 工作流 JSON 或先用内置 SDXL 模板
- 未验证范围：真实 ComfyUI 端到端生图（mock HTTP 边界验证）；回合自动触发的在线联调
