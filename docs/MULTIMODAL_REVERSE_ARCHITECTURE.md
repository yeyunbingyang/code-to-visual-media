# 多模态逆向复原（视频/图片/代码 → 2D/2.5D/3D 课件与视频）Agent Skills 架构设计方案 v1.1

> **文档定位**：本方案面向 `code-to-visual-media` 仓库，构建一套**高保真、空间可验、可降级/升级逃生、与本项目现有模板及技能深度协同**的自动化 Agent Skills 体系。系统将任意原始素材（视频、静态图、HTML/代码文件）逆向解析为含空间结构画像的统一中间表示（`ir_spec.json`），按目标形态（互动课件 / 动画视频）与空间维度（真 3D / 真 3D 承载的 2.5D / 显式授权 2D）执行闭环复原。
>
> **对齐基线**：严格遵循 [项目协作与案例验收规则](../AGENTS.md)、[跨方向制作方法论总纲](METHODOLOGY.md) 与 [三维交互课件一模板多实例架构规范](../interactive-web/docs/ARCHITECTURE.md)。配套机器可读 Schema 见 [ir_spec.schema.json](schemas/ir_spec.schema.json)。

---

## 第 1 章：总体定位与端到端架构

### 1.1 核心目标与设计哲学

1. **输入无关化（Input Agnostic）**：无论原始材料是教学视频、设计稿/截图、还是历史 HTML/SVG/Three.js 代码，统一先抽取为结构化的**视觉、空间与行为中间表示（`ir_spec.json`）**，再进入生产管线。
2. **空间真实优先（Real 3D First）**：凡涉及空间关系、前后遮挡、透视或运镜的案例，默认在真实 3D 空间中重建对象坐标、深度与变换；纯平面素材遇未指定维度时，在规划阶段暂停交由用户二选一确认；严禁用普通 HTML/2D Canvas 伪造复杂 3D/2.5D 效果。
3. **双轨差异化生产与模板复用（Dual-Track & Template Reuse）**：明确区分「互动课件（状态驱动、可交互）」与「动画视频（时间轴驱动、帧级确定性）」的拆分粒度与渲染引擎；课件优先以 `instances/<instanceId>/` 接入仓库既有引擎，避免重复造轮子。
4. **可度量闭环复原（Verifiable Multi-View Loop）**：拒绝“盲目重试”。每轮迭代必须产出**视觉对比图 + 多视角/双窗口实测图 + 量化指标 + VLM 归因报告**，仅针对 Top-3 缺陷执行定点 Patch。
5. **技术逃生舱与分级降级（Tech Escalation & Tiered Fallback）**：面对本地环境工具链差异（零 GPU vs 本地模型）与单技术栈能力瓶颈，具备 Tier 0/1/2 自动探测降级与停滞逃生舱机制，严禁死循环烧 Token。

### 1.2 端到端架构流程图

```mermaid
flowchart TD
    IN["原始素材输入<br/>视频 .mp4/.mov · 图片 .png/.fig · 代码 .html/.jsx"] --> PRE["Stage 0 · 环境探测与外部目录初始化<br/>Tier 0/1/2 能力探测 · 建立仓库外 Run Workspace"]

    PRE --> S1["Stage 1 · asset-analyzer<br/>多模态逆向解析 + 6 维空间识别"]
    S1 --> IR["统一中间表示<br/>ir_spec.json (含 spatial_profile) + ground_truth_assets/"]

    IR --> S2["Stage 2 · blueprint-planner<br/>双轨拆分 + 3D/2D 维度判定门禁"]
    S2 --> GATE{"纯 2D 素材且<br/>用户未指定 2D?"}
    GATE -- "是 (策略 B)" --> HITL1["暂停确认 (HITL)<br/>① 升维真 3D 展板 / ② 显式授权 2D"]
    HITL1 --> ROUTE["路由至既有模板与项目技能<br/>spatial-canvas / popup-book / map-sandbox /<br/>papercraft / hd2d / lemo-* / pixelcore"]
    GATE -- "否" --> ROUTE

    ROUTE --> S3["Stage 3 · scene-builder<br/>实例数据/场景代码生成与定点 Patch"]
    S3 --> S4["Stage 4 · visual-verifier-loop<br/>Chrome 双窗口 + 三视角/多机位渲染<br/>硬指标 (SSIM/IoU/字号/对比度) + 软指标 (VLM)"]

    S4 --> PASS{"硬指标全绿<br/>且 VLM >= 88<br/>且无 P0 缺陷?"}
    PASS -- "否 · 未停滞" --> PATCH["差异归因 → 仅修 Top-3 缺陷<br/>(回归则回滚 Best-So-Far)"]
    PATCH --> S3

    PASS -- "否 · 触发停滞/瓶颈" --> ESC["Stage 5 · tech-escalator<br/>混合资产 / 升维 / 离线渲染 / 原子重拆"]
    ESC -- "升级后重试" --> S3
    ESC -- "升级仍未达标" --> HITL2["人工决策断点<br/>接受当前最优 / 替换资产 / 调整阈值"]

    PASS -- "是 · 验收通过" --> DELIV["Stage 6 · 交付与沉淀<br/>对比图与成片留仓库外 · 实例/代码按 git-edit-checkpoint 入库"]
```

### 1.3 端到端数据流说明

- **Stage 0 · 环境探测与外部目录初始化**：由 `reverse-orchestrator` 执行本地工具链分级探测（Tier 0/1/2），并在仓库外创建独立的运行工作区 `run_workspace_external`（存放抽帧、对比图、缓存与成片）。
- **Stage 1 · 多模态逆向解析与空间识别**：由 `asset-analyzer` 提取视觉元素、配色排版、运动曲线、交互意图与 **6 维空间画像（`spatial_profile`）**，输出 `ground_truth_assets/` 与通过 Schema 校验的 `ir_spec.json`。
- **Stage 2 · 双轨拆分与维度判定**：由 `blueprint-planner` 根据目标形态（课件 vs 视频）与维度判定门禁拆分原子单元（Interactive States / Video Shots），优先绑定仓库既有模板与项目技能。
- **Stage 3 & 4 · 生成、多视角渲染与闭环验证**：由 `scene-builder` 与 `visual-verifier-loop` 协作，在真实 Chrome / 无头渲染环境中执行双窗口、多视角、确定性时钟采样，由硬指标 + VLM 软指标驱动 Top-3 定点 Patch。
- **Stage 5 · 停滞检测与逃生舱**：若连续增益不足、反复回归或触发结构性瓶颈，由 `tech-escalator` 切换技术路径（混合资产、升维、离线渲染或原子重拆），最终由 HITL 兜底。
- **Stage 6 · 交付与双向沉淀**：过程对比图与成片归档于仓库外；通过验收的实例数据、模板代码或文档经 `git-edit-checkpoint` 核对后精准提交入库。

---

## 第 2 章：原始材料逆向解析与 6 维空间识别管线

### 2.1 三类输入源逆向解析矩阵

针对不同输入源，`asset-analyzer` 路由至对应子管线，所有中间文件均写入仓库外 `run_workspace_external/gt/`，最终对齐为统一的 `ir_spec.json`：

| 输入类型 | 核心解析工具（Tier 0 必通 / Tier 1 增强） | 提取的关键元数据 | 产出的基准产物（仓库外） |
| :--- | :--- | :--- | :--- |
| **视频文件** (`.mp4`, `.mov`) | **Tier 0**：FFmpeg + VLM 结构/空间分析<br>**Tier 1**：PySceneDetect + WhisperX + CoTracker | 镜头切分点、关键帧时间戳、字幕与语音节奏、物体运动轨迹与缓动曲线、机位运动与视差线索 | 关键帧序列 `kf_001.png`、镜头清单 `shots.json`、音轨对齐表 `audio_sync.json` |
| **图片 / 设计稿** (`.png`, `.jpg`, `.fig`) | **Tier 0**：VLM（结构与空间分层解析）<br>**Tier 1**：SAM2 + Depth Anything V2 + PaddleOCR | 布局网格、调色板、字体字号、前景/中景/背景图层关系、相对景深与阴影方向 | 原图基线、透明抠图 `sprites/`、深度图 `depth.png`、布局树 `layout.json` |
| **代码文件** (`.html`, `.jsx`, `.svg`) | **Tier 0**：Playwright / Chrome（无头渲染）+ ComputedStyle 提取 + AST 解析 | DOM 边界框、`z-index` / `transform3d` / WebGL 场景图状态、CSS 动画关键帧、事件监听器与交互状态 | 无头渲染基准截图、DOM 边界框 `bbox.json`、交互状态树 `states.json` |

### 2.2 6 维空间识别管线（Spatial Profile Extractor）

为解决“单看 2D `bbox` 丢失纵深与视角关系，导致复原沦为平面贴片”的问题，`asset-analyzer` 对所有输入强制执行以下 6 维空间识别，并写入 `ir_spec.json` 的 `spatial_profile` 字段：

| 维度 | 识别目标 | 典型输出值 / 数据结构 | 获取手段（Tier 0 → Tier 1） |
| :--- | :--- | :--- | :--- |
| **1. 投影与机位** | 区分透视、正交等距与纯平面；识别主视角 | `projection`: `perspective` / `orthographic_isometric` / `flat_orthographic`<br>`primary_viewpoint`: `aerial` / `ground` / `eye_level` / `isometric` | VLM 灭点与俯仰角判断；代码源直接读取相机类型与 `fov` |
| **2. 深度分层与遮挡拓扑** | 明确前后层级与谁遮挡谁 | `depth_layers`: `[{ layer, role, z }]`<br>`occlusion_graph`: `[["A", "occludes", "B"]]` | 图片用 Depth Anything V2 / VLM；视频用相邻帧光流视差；代码用 `z-index` / 场景图 Z 值 |
| **3. 相机运动分类**（视频） | 区分真 3D 运镜与平面推拉 | `camera_motion`: `static` / `pan_zoom_2d` / `orbit_dolly_3d` | 视频关键帧间前景/背景位移比（视差检测）与新侧面露出判定 |
| **4. 体块与光影立体信号** | 提取光源方向、接触阴影、多面体受光 | `lighting_cues`: `{ key_light_dir, has_contact_shadow, has_cast_shadow, volumetric_shading }` | VLM 光影归因 + 阴影几何方向提取 |
| **5. 三维坐标升维映射** | 兼顾 2D 屏幕对齐与 3D 空间建模 | 元素同时保留 `screen_bbox: [x,y,w,h]` 与 `world_transform: { position, rotation, scale }` | 由投影类型 + 深度分层 + 基准视口估算初始 3D 坐标，供 Loop 校准 |
| **6. 空间证据评级** | 为维度判定门禁提供客观依据 | `spatial_evidence`: `native_3d` / `layered_2_5d` / `flat_2d` + `confidence` | 综合 1–4 项信号打分并附文本依据 |

### 2.3 解析阶段关键工程策略

- **视频去冗余抽帧（重点服务「视频 → 课件」场景）**：不按固定 FPS 盲目抽帧，采用「场景切分 + 画面差分/光流峰值 + 讲解字幕停顿点」混合抽帧，将连续教学视频压缩为离散的**教学状态关键帧（State Keyframes）**，直接对应课件的状态机节点。
- **图片图层解耦**：在进入 2.5D/3D 还原前，优先识别可动前景与静态背景；具备 Tier 1 环境时使用 SAM2 + Depth Anything V2 剥离主体并补全背景，Tier 0 环境下优先走程序化 3D 几何建模或 `papercraft/scripts/extract_cutouts.py` 剪影提取。
- **代码文件基线固化**：在 Playwright/Chrome 中以标准双视口（`1440×900`、`1024×768`）冻结虚拟时钟渲染，获取像素级精确基准。

### 2.4 2D→3D 前置扩图提醒、分区拆解与高准确度防漏检规范

针对单张 2D 插画/等轴沙盘图复原为真实 3D 场景的任务，禁止一开始直接全图盲建，必须先完成以下 **五步前置与拆图防漏规范**：

1. **前置扩图提醒（Outpainting Gate，全园 360° 必检）**：先检查原图四边是否存在被裁切的建筑、院墙、水面或植被，以及文字/播放键水印。若目标是构建完整的 360° 可控 3D 场景且边缘存在截断，**必须主动提醒用户先进行扩图（Outpainting）**（可调用内置 Gemini 生图、浏览器 GPT / Gemini 生图或用户自备扩图），保持中心原图 100% 不动、去水印并将四边自然延展为闭环沙盘。
2. **分区切块与高倍重叠扫描（Slice-First & Tiled High-Res Scan）**：按高程台基或视觉功能区将整张原图切分为 `N` 个逻辑区块（或 3×3、重叠率 15% 防切半的高清局部切片），**先只选取 1 个核心切片**走完 P1→P2→P3 全部流程并达标后再扩建全园；盘点物体时必须基于高清局部切片逐块扫描，禁止仅凭整张缩略图单次粗扫。
3. **8×8 / 10×10 参考网格与三级粒度清单（L1/L2/L3 Inventory）**：在局部切片叠加 `8×8`（全园叠加 `10×10`）坐标网格，按三层粒度强制逐物建表，避免漏掉灵魂小件：
   - **L1 宏观骨架（100% 必全）**：地台、院墙、主建筑、水系、主桥、阶梯；
   - **L2 中观陈设（≥ 95%）**：树、假山、桌椅、伞、躺椅、水槽、灯笼、栏杆；
   - **L3 微观叙事点景（专项清点）**：瓜果茶具、蒲团折布、木桶荷花、锦鲤石蛙、白鸭丝带、卷轴与小动物；
   - 必填字段：`编号` | `物体名称` | `所属区块` | `粒度(L1-L3)` | `terrace_id / base_y`（高程台基）| `bbox_2d`（归一化视觉包围盒）| `foot_uv`（落地脚点，严禁与视觉中心混淆）| `数量` | `形态关键词` | `前后遮挡关系`。
4. **P1 → P2 防漏防错硬门禁（未通过严禁进入 P2 白模）**：
   - **漏检审计（`scripts/audit_inventory_coverage.py`）**：将清单 `bbox_2d` 涂绿后，自动聚类未覆盖的高细节前景孤岛并标红，要求 **`uncovered_count == 0`**；
   - **逐物反向投影校验与自动纠偏（`scripts/verify_reprojection.py`）**：将 P1 灰模 3D 包围盒按正交相机矩阵投回 2D 原图，要求 **平均 `mean_iou >= 0.70` 且无 `IoU < 0.45` 错位红框（`red_failed_count == 0`）**；存在偏差时通过 `--apply-fix` 将屏幕偏差 `(Δu, Δv)` 解析换算为 3D `(Δx, Δz)` 1 轮自动纠偏收敛。
5. **先灰模对位、后形态精雕、最后画风着墨**：拆图清单直接驱动第 4.5 节的三阶段解耦复原，严禁在位置与数量尚未通过 P1→P2 门禁前提前投入白模精雕或风格着色器调试。

---

## 第 3 章：课件 vs 视频双轨拆分、3D/2D 维度门禁与技术矩阵

### 3.1 互动课件 vs 动画视频：核心差异对比

| 对比维度 | 互动课件（Interactive Courseware） | 动画视频（Motion / Explainer Video） |
| :--- | :--- | :--- |
| **拆分基本单元** | **知识点 / 交互状态机（State / Step）**：如“初始讲解态 → 参数调节态 → 反馈结论态”，并映射为 `CONTEXT.md` 中的主线/分支面板 | **分镜 / 时间轴片段（Shot / Clip）**：按秒/帧切分，如 `Shot 01 (0.0s - 3.5s)` |
| **时间与控制流** | **事件驱动（Event-Driven）**：响应点击、拖拽、键盘导航与视角切换，状态可逆、可重复触发，同时支持确定性 `?t=` 采样 | **帧级确定性（Frame-Deterministic）**：给定任意帧号 `t` 与种子 `seed`，画面 100% 可复现，禁止依赖 `Date.now()` |
| **响应式与适配** | 必须通过常规桌面（`1440×900`）与较窄桌面（`1024×768`）双窗口实测，支持 `prefers-reduced-motion` | 固定画幅比例（16:9 / 9:16 / 1:1），关注构图对齐、转场流畅与音画同步 |
| **核心验收重点** | 三维坐标与多视角遮挡真实、交互无报错、空间面板字号 `>= 13px` 且对比度 `>= 4.5:1`、各状态截图与基准一致 | 关键帧构图对齐、帧间无闪烁伪影、`ffprobe` 音画封装合格、音画同步精确 |

### 3.2 3D / 2.5D / 2D 硬性维度判定门禁（Dimension Decision Gate）

为严格落实 [AGENTS.md](../AGENTS.md#案例制作与验收) 的真实 3D 红线，`blueprint-planner` 在选型前必须执行如下判定门禁：

```mermaid
flowchart TD
    S["asset-analyzer 输出<br/>spatial_profile + ir_spec"] --> Q1{"用户是否在本轮需求中<br/>明确指定采用纯 2D 形式?"}
    Q1 -- "是 (user_explicit_2d = true)" --> R2D["准入：纯 2D 渲染轨<br/>pixel2d-lit / pixelcore /<br/>map-sandbox-2d / code-art-lab / SVG / Manim"]
    Q1 -- "否 (默认遵循真实 3D 红线)" --> Q2{"spatial_profile.spatial_evidence"}
    Q2 -- "native_3d<br/>(透视/多面体/3D运镜/阴影遮挡)" --> R3D["路由：真实 3D 轨<br/>spatial-canvas / map-sandbox(3D) /<br/>scene-blocking / Three.js / R3F / Blender"]
    Q2 -- "layered_2_5d<br/>(等距/景深分层/折纸/微缩箱)" --> R25D["路由：真 3D 承载的 2.5D 轨<br/>papercraft-diorama / popup-book /<br/>hd2d-pixel-courseware / Three.js 正交相机"]
    Q2 -- "flat_2d<br/>(纯图表/公式/扁平排版)" --> PAUSE["⏸ 策略 B：规划阶段暂停确认 (HITL)<br/>向用户展示二选一："]
    PAUSE -- "选项 ①：升维复原 (默认合规)" --> R25D2["构建为真 3D 空间展板 / 立体课件<br/>(spatial-canvas-engine 面板模块)"]
    PAUSE -- "选项 ②：用户确认按 2D 复原" --> R2D
```

**门禁铁律：**
1. **2.5D 必须由真 3D 引擎承载**：本项目中的 2.5D **不是**用普通 HTML/CSS `transform` 硬凑假透视，而是使用真实 3D 场景 + 正交相机 / 受限机位 / 实体立面（如 `papercraft-diorama`、`popup-book`、`hd2d-pixel-courseware`、Three.js `OrthographicCamera`），确保 Z 轴纵深、阴影和前后遮挡在多视角下真实可验。
2. **纯平面素材采用策略 B（显式二选一确认）**：当原素材判定为 `flat_2d` 且用户未提前说明“做 2D”时，Agent 不擅自降维为 2D，也不盲目强行立体化，而是**暂停并向用户明确呈现二选一**：① 升维为真 3D 空间展板/立体课件（符合默认红线）；② 经用户本轮确认后启用纯 2D 渲染轨。

### 3.3 维度与本项目既有模板/技术栈选型矩阵

| 目标维度 | 互动课件优先模板与技术栈 | 动画视频推荐技术栈与工作台 | 适用场景与边界说明 |
| :--- | :--- | :--- | :--- |
| **真 3D 空间** (`real_3d`) | **优先复用仓库模板**：<br>• `spatial-canvas-engine`（`:8769`，多面板展厅与总导演台）<br>• `map-sandbox` 3D 引擎（`:8776`，地形/路线沙盘）<br>• `scene-blocking-studio`（`:8773`，多机位角色站位）<br>• 独立 Three.js / React Three Fiber (R3F) | • Three.js + 无头 WebGL 逐帧录制<br>• `lemo-opuscar`（`:8787`，99 种纯代码短片风格）<br>• `lemo-animi`（`:8777`，8 种手工定格短片）<br>• Blender Python (`bpy` / MCP for Blender) 离线渲染 | 立体几何、物理实验、机械/分子结构、建筑与地形沙盘、真实光影与多机位运镜。 |
| **真 3D 承载的 2.5D** (`2.5d_in_real_3d`) | **优先复用仓库模板**：<br>• `gongbi-glb-sandbox`（`:18778`，Blender 5.2 GLB + 工笔水彩三通道，**2D 国风/插画等轴沙盘首选**）<br>• `papercraft-diorama`（`:8775`，立体纸艺微缩箱）<br>• `popup-book`（`:8777`，翻页立体书）<br>• `hd2d-pixel-courseware`（`:8781`，HD-2D 像素真 3D）<br>• Three.js 正交相机（`OrthographicCamera`） | • `papercraft` 固定时钟运镜 + `capture.py`<br>• Three.js 正交相机 + Playwright 逐帧录制<br>• `lemo-opuscar` 等距/纸艺/微缩风格 | 等距视角讲解、国风插画沙盘、图层解剖、微缩剧场、纸艺折页叙事；兼顾 2.5D 清晰构图与真实三维遮挡。 |
| **显式授权 2D** (`explicit_2d`) | **仅在用户明确指定二维形式后启用**：<br>• `pixel2d-lit-courseware`（`:8783`，2D 光照像素）<br>• `map-sandbox` 2D 引擎（平面路线沙盘）<br>• `code-art-lab`（`:8771`） / HTML+SVG+GSAP / Canvas 2D | • `pixelcore`（2D 光照像素循环动画）<br>• HyperFrames / Remotion / Motion Canvas<br>• Manim（数学/几何/算法推导） | 纯平面公式推导、流程图/思维导图、明确指定二维像素或平面数据可视化的场景。 |

---

## 第 4 章：闭环复原 Loop 设计与多视角/双窗口验收标准

交互网页的逐轮复核已作为 [visual-verifier-loop](../.agents/skills/visual-verifier-loop/SKILL.md) 入库。可参看[拱桥市集真 3D 试跑手记](../interactive-web/instances/archway-market-3d/archway-market-3d-制作说明与技术地图.html)。

### 4.1 标准闭环执行流程

1. **Build（构建）**：根据 `ir_spec.json` 与上一轮 Patch 指令生成或增量修改目标实例/场景代码。
2. **Render / Capture（确定性无头渲染采样）**：
   - **2D／3D 交互网页**：通过 Chrome / Playwright 启动实际页面。首轮记录各交互状态的视口、设备像素比（DPR）、取景、时间点和输入状态，后续按同样条件截取主视角及关键局部。3D／2.5D 另按第 4.2 节检查其他视角。双桌面窗口用于检查布局、交互、键盘操作和运行时错误。
   - **每轮两组对照**：主视角与同一份原参考并排查看，找出尚存的差异。再与上一轮同一状态的截图并排查看，识别本轮变化和回归。首轮记录实际起点，从第二轮开始做前后对照。参考是视频时，对齐时间点或交互状态。原参考取景或状态无法可靠对齐时，记录缺失条件与受影响区域，标为未验证。
   - **动画视频**：注入虚拟时钟 `?t=` 逐关键帧采样，合成 Contact Sheet 与轻量预览 GIF/MP4，成片后执行 `ffprobe` 质检。
3. **Dual-Track Eval（双轨量化评估）**：
   - **硬指标（Hard Metrics，脚本自动判定）**：
     - 零运行时报错（Console Error = 0，无白屏/资源 404）
     - 主参考视角结构相似度 **SSIM** & 感知距离 **LPIPS**
     - 关键元素屏幕边界框交并比 **Layout IoU** & 主色调色差 **Delta E (CIEDE2000)**
     - **3D 多视角真实验证** & **本项目前端硬门禁**（见 4.2 节）
   - **软指标（Soft Metrics，VLM Rubric 0–100 评分）**：
     - 构图布局（25%）、元素完整性（25%）、空间透视与遮挡真实度（20%）、视觉风格与配色（15%）、文字与教学可读性（15%）。
4. **Diff Attribution（差异归因）**：将差异映射到具体代码模块、实例 JSON 参数或 3D 变换坐标，按严重度分级（`P0` 阻塞性结构／伪 3D／报错，`P1` 明显视觉与布局偏差，`P2` 细节偏差）。按本次目标选择指标，逐项核对受保护的区域或交互状态。约定画面完全一致的固定裁片才用逐像素比较，存在允许的渲染差异时按已约定的容差检查。
5. **Targeted Patch（定点修复）**：每轮最多针对 3 个优先问题做局部修改。制作手记写明证据、实际改动、回归结果和下一步优先项。达到已约定的验收标准即可交付。用完约定轮次时按第 4.3 节记录剩余差异和停滞原因。

### 4.2 3D 多视角真实验证与本项目前端硬验收门禁

为堵住“单视角 SSIM 很高但实际是 2D 平面贴片”的漏洞，同时满足 [AGENTS.md](../AGENTS.md) 的前端协作要求，所有 3D/2.5D 复原及互动课件必须额外通过以下硬门禁：

| 验收维度 | 硬性要求 | 失败定级 |
| :--- | :--- | :---: |
| **3D 多视角空间一致性** | 除主参考视角外，必须自动切换至 **鸟瞰（`aerial`）、地面（`ground`）、平视（`eye_level`）** 或相对主视角偏移 `±20°` 的侧视角，核对对象三维坐标、位移/旋转/缩放与前后遮挡关系，杜绝平面贴片穿模 | `P0` |
| **真实 Chrome 双窗口实测** | 在 **常规桌面（`1440×900`）** 与 **较窄桌面（`1024×768`）** 两种窗口尺寸下实测布局、交互与键盘导航，并保留双尺寸实测截图（存仓库外） | `P0` |
| **空间面板字号与对比度** | 屏幕实际渲染正文 `>= 13 CSS px`，文字与背景对比度 `>= 4.5:1`；鸟瞰名称与说明共用同一屏幕标注（远景可仅留名称）；检查相邻列与底部控件无遮挡溢出 | `P1`（严重遮挡为 `P0`） |
| **动效与无障碍降级** | 涉及动效时检查 `prefers-reduced-motion: reduce` 下的静态/低动态表现；修改 `spatial-canvas-engine` 动效时同步更新 `ANIMATION_STATUS.md` | `P1` |

### 4.3 防震荡与收敛保护机制

- **最大内循环次数（`max_inner_loops`）**：默认 `3 ~ 4` 轮。超限未达标则退出盲目微调，交由 `tech-escalator` 决策。
- **Best-So-Far 快照回滚**：每轮记录代码/实例快照与综合得分；若第 `k` 轮得分低于第 `k-1` 轮（负优化），立即回滚至历史最高分快照并更换策略。
- **收敛停止条件**：所有硬指标全绿（含多视角与前端门禁）**且** VLM 综合分 `>= 88`（且无 `P0` 缺陷）。

### 4.4 标准 `loop_config.yaml` 配置示例

```yaml
# visual-verifier-loop 核心配置模板 (v1.1 · code-to-visual-media 对齐版)
run_output:
  external_root: "${LOCALAPPDATA}/code-to-visual-media-runs"  # 强制仓库外输出，严禁写入仓库
  keep_best_snapshot: true

loop_policy:
  max_inner_loops: 4
  rollback_on_regression: true
  max_patch_items_per_iter: 3

acceptance_thresholds:
  hard_metrics:
    console_errors: 0
    ssim_min: 0.80                  # explicit_2d 建议 >=0.85，real_3d / 2.5d 可设为 >=0.78
    lpips_max: 0.20
    layout_iou_min: 0.85
    color_delta_e_max: 6.0
  spatial_and_ui_gates:
    require_multiview_3d_check: true
    required_viewpoints: ["primary", "aerial", "ground", "eye_level"]
    desktop_viewports: [[1440, 900], [1024, 768]]
    check_keyboard_nav: true
    check_reduced_motion: true
    min_body_font_css_px: 13
    min_contrast_ratio: 4.5
  soft_metrics:
    vlm_total_score_min: 88
    allow_p0_defects: false

stagnation_detection:
  min_score_gain_per_iter: 3.0
  consecutive_stagnant_iters: 2
  trigger_escalation_skill: "tech-escalator"
```

### 4.5 2D→3D 三阶段解耦复原（P1.0/P1/P2/P3）与 90% 综合相似度门禁

针对单张 2D 插画/沙盘向真实 3D 课件复原的场景，将复原过程强制解耦为 **P1.0 → P1 → P2 → P3** 四个阶段，避免坐标、形态与画风互相干扰：

| 阶段 | 核心关注点 | 严禁事项 | 通过门槛 |
| :--- | :--- | :--- | :--- |
| **P1.0 相机与基准台基标定** | 仅摆主台基 + 1 个主建筑灰模，与原图切片做 **50% 半透明叠影对位**，锁死 `yaw / pitch / frustum` | 未锁相机前不摆细小道具 | 主建筑与台基轮廓与原图基本重合 |
| **P1 高度还原（灰模对位）** | 物体**数量、位置、高差、朝向、前后遮挡关系** | 不上颜色/画风/勾线/水彩纹理，统一灰白或淡色分区体块 | 清单召回率 `≥ 95%`，8×8 网格落位重合度 `≥ 90%` |
| **P2 形状复原（形态精雕）** | 每件物体的精确 3D 轮廓、曲面结构、细部道具 | 仍不上最终画风滤镜，保持中性受光检视几何 | 四宫格 2× 局部微距核对达标，多视角 0 穿模 0 闪烁 |
| **P3 风格复原（渲染着墨）** | 色彩分布、平涂分染/材质、游丝勾线、宣纸肌理、时辰光影 | 不得再改动已锁定的物体位置与数量 | **综合相似度 `≥ 90%`**、Anti-Boxy 通过（见 §4.6）且 0 控制台报错 |

**90% 综合相似度计算公式（避免 2D 手绘→3D 场景下像素级 SSIM 引发假瓶颈）**：
- `综合相似度 = 0.40 × 布局数量分 + 0.30 × 形态结构分 + 0.30 × 风格色彩分`
  - **布局数量分（40%）**：`0.5 × 物体清单召回率 + 0.5 × 8×8 网格落位重合度`；
  - **形态结构分（30%）**：四宫格 2× 微距轮廓/结构评分（0–100）减去多视角穿模/闪烁扣分；
  - **风格色彩分（30%）**：`0.5 × 色彩分布一致度（基于 RGB 均值/明度 Val/近似 ΔE） + 0.5 × VLM/人工画风一致度评分`；
  - **SSIM 定位**：仅作同一技术栈内**轮次间进步趋势参考**，不作为跨 2D→3D 的绝对硬门槛。
- **每轮强制归档**：每轮评分、差异清单与改动必须写入 `<slug>-制作说明与技术地图.html` 的「还原记录」板块；为防 HTML 体积膨胀，离线 Base64 仅内嵌**关键里程碑图**（原图 + P1/P2/P3 定版 + 最终全图，控制在 ~600 KB 内），中间过程大图统一留存仓库外目录。

### 4.6 零原始建模冷启动：真三维双轨管线（AI 图生 3D 单体 + 高精 `bmesh` 构件库逐区精雕）

> **路线废弃说明**：实测验证「单视角 Camera Projection UV 投影（原 Route 3 / 1+3 混合版）」在交互旋转时存在明显的投影拉伸与建筑背后重影，**已正式废弃**，严禁再采用单视角贴图投影冒充真 3D 沙盘。

没有现成 3D 模型时，沿用 P1 锁定的坐标、尺度和朝向，**坚持真三维几何 + 程序化/独立 UV 贴图**，禁止用基础 `cube/cone/sphere` 拼凑全图：

```mermaid
flowchart TD
    A["Step 0 · 扩图补全母图"] --> B["Step 1 · 网格与 L1–L3 脚点清单"]
    B --> C["P1 · 灰模对位 + 漏检/反向投影门禁"]
    C --> D["Route 1 · 核心单体 Image-to-3D (.glb)"]
    C --> E["Route 2 · Blender 5.2 高精 bmesh 构件库 + numpy 水彩贴图"]
    D --> F["Blender 5.2 · 逐区组装并去除共面底面"]
    E --> F
    F --> G["P3 · 工笔三通道渲染与 Anti-Boxy + ≥90% 双门禁"]
```

| 路线 | 输入 | 职责与产物 |
| :--- | :--- | :--- |
| **Route 1 · 核心立体主角单体（Image-to-3D）** | L1/L2 清单中的门楼、亭台、古树、太湖石、飞瀑等高清单体裁图 | 用 Tripo3D、Hunyuan3D、Meshy 或 Rodin 等工具生成独立 3D `.glb`，在 Blender 按 P1 锁定坐标对齐组装。 |
| **Route 2 · 高精 `bmesh` 构件库逐区精雕（纯本地离线）** | P1 锁定的台基与坐标清单 | 复用 `gongbi-glb-sandbox` 已验证的 10 类 `bmesh` 精雕函数（反宇飞檐筒瓦、无底面双拱门、140+ 点叶团、斧劈叠石）+ `numpy` 打包程序化水彩贴图，逐区精雕验收。 |

**防作弊验收清单**

1. **边缘细节达标**。在相同机位的 512×512 原图与渲染图上，灰度中心差分梯度幅值均值之比须满足 `edge_detail_ratio >= 0.45`。
2. **局部纹理达标**。两图分别对 32×32 像素块计算灰度标准差均值，渲染与参考图之比须满足 `local_texture_ratio >= 0.50`。两项纹理和细节指标中任一不达标，脚本即限制形态分和风格分、重算综合分、否决 90% 门禁并提示切换真三维精雕/图生 3D 路线。
3. **主视角与柔和微旋视差 0 穿模、0 闪烁（取消强制 360° 四视角背面验收）**。从主等轴视角、柔和水平微旋（±15°~20°）与俯视检查底盘与单体接合处，用 2× 微距核对几何轮廓、遮挡和高差；仅当用户明确要求全周 360° 背面旋转时才加做背面与全周四视角验收。
4. **控制台 0 报错**。在 Chrome 双窗宽下实际加载离线 GLB 并操作视角，确认工笔三通道正常显示。
5. **离线里程碑 HTML 可复核**。将原图、P1/P2/P3 定版图与最终全图内嵌到制作说明 HTML，记录门禁实测值和多视角验收结果。

---

## 第 5 章：每次复原的强制产出规范（预览截图 + 迭代总结）

> **路径红线**：本章所有预览图、对比图、Contact Sheet、GIF/MP4 均**必须输出至仓库外 `run_workspace_external/iter_XX/`**，严禁提交到 Git 仓库。

### 5.1 预览截图生成规范

1. **主视角三联对比图（Tri-Panel Comparison）**：左为原始参考图（Ground Truth），中为本轮实际运行截图，右为可对齐区域的像素差异热力图（Diff Heatmap）。每轮复用已记录的视口、取景、时间点和交互状态，保留整图及同坐标局部裁片。第二轮起另保留上一轮与本轮的并排截图，在手记中注明受保护区域的验证结果。未能对齐的区域记录原因，并保留可辨认的对照证据。
2. **3D 多视角验证联图（Multi-View Contact Sheet，3D/2.5D 强制）**：并排展示 `Primary`、`Aerial（鸟瞰）`、`Ground（地面）`、`Eye-Level（平视）` 或 `±20° 侧视`，用于直观验证空间深度与遮挡。
3. **双窗口实测截图（Dual-Viewport Shots，课件强制）**：分别输出 `1440×900` 与 `1024×768` 下的实际 Chrome 运行截图及交互状态矩阵（`State 0 / 1 / 2...`）。
4. **视频关键帧网格与对比片段（视频强制）**：上下两行对齐原视频与复原视频关键帧（Contact Sheet），并生成左右分屏对比 GIF/MP4。

### 5.2 标准化迭代总结模板（每轮强制输出）

2D／3D 交互网页复原案例复制[离线制作手记模板](templates/reconstruction-production-notes.html)到作品目录，命名为 `<slug>-制作说明与技术地图.html`。首页记录实际模板路径、版本或提交号、实例和使用的技能，写清复用的模块与本次修改。每轮追加截图链接、主要差异、调整、保护项回归和继续或交付的依据。截图与对照图按第 5 章要求存放在仓库外，手记填写以自身目录为基准的相对链接。模板已有独立离线制作说明时，在手记中链接该说明。

使用 Pixelcore 的案例可以复用它的逐轮截帧与局部复核工具；其他引擎沿用自己的渲染和诊断方法，统一填写这份记录。

> **复原迭代报告 · Iteration #2 / 4**
> - **目标单元**：`state_02_pendulum_release` | **目标模板**：`spatial-canvas-engine`（实例 `physics-pendulum`） | **维度**：`2.5d_in_real_3d`
> - **产物目录（仓库外）**：`run_workspace_external/demo_physics_pendulum_01/iter_02/`
> - **采样基线**：`state_02_pendulum_release`，主机位、视口与 DPR 延续首轮，释放后 0.5 秒。附原参考／本轮、上一轮／本轮对照及侧视图。
> - **受保护项**：释放前停留态的标题与位置不变，核对上一轮与本轮的同坐标裁片。
> - **本轮核心改动（Top-3 Patches）**：
>   1. 修正摆球与支架的 3D `world_transform.position.z` 间距（`+0.35`），消除侧视角穿模。
>   2. 调整空间面板说明文字至 `14px` 并将背景不透明度提至 `0.92`，对比度由 `3.8:1` 提升至 `6.4:1`。
>   3. 补齐 `prefers-reduced-motion` 分支，开启减少动态效果时改为阶跃式关键姿态切换。
> - **量化评分与门禁趋势**：
>   - Iter #1：`SSIM 0.72` | `IoU 0.79` | `多视角 3D：FAIL（穿模）` | `双窗口：PASS` | `VLM 75/100`
>   - Iter #2：`SSIM 0.84 (+0.12)` | `IoU 0.90 (+0.11)` | `多视角 3D：PASS` | `双窗口：PASS` | `VLM 87/100 (+12)`
> - **剩余主要 Gap**：窄屏（`1024×768`）右下角图例与底部时间轴间距偏紧（P2）。
> - **下轮策略 / 升级状态**：增益显著（+12 分），未触发停滞告警 → **继续执行 Iter #3 微调**。

---

## 第 6 章：技术停滞检测与逃生舱机制（Escalation / Fallback）

### 6.1 逃生舱触发条件（满足任一即触发）

- **指标停滞**：连续 2 轮 VLM 综合分增益 `< 3` 分且仍低于 `88` 分。
- **反复回归**：修复 A 缺陷导致 B 缺陷恶化，连续触发 2 次 Best-So-Far 回滚。
- **P0 结构性瓶颈**：VLM 归因或空间多视角检查明确判定当前渲染引擎/纯代码几何无法表达（如复杂写实人物、手绘插画纹理、物理流体/折射、严重穿模）。

### 6.2 四类技术升级 / 逃生路径表

| 瓶颈类型 | 典型症状 | 逃生舱升级策略 | 接入技术栈 / 本项目协同工具 |
| :--- | :--- | :--- | :--- |
| **A. 美术复杂度超标** | 纯代码硬画复杂角色、手绘纹理或精细插画失真 | **混合资产接入（Hybrid Asset Injection）**：主体改用抠图立面、手工材质包或 Image-to-3D 模型 | `papercraft` `extract_cutouts.py` + `lemo-animi` 材质包；Tier 1 SAM2 + VTracer；Tier 2 Tripo/Rodin 生成 `.glb` |
| **B. 透视与遮挡失真** | 2D / CSS 3D 强行模拟纵深与运镜导致穿模或光影错乱 | **维度升级（Dimension Upgrade）**：切换至真实 WebGL 空间引擎 | 升级至 `spatial-canvas-engine` / `papercraft-diorama` / `hd2d-pixel-courseware` / Three.js R3F（启用真实 ShadowMap） |
| **C. 实时渲染画质不足** | 视频输出需要电影级光追、体积光或复杂数理动效 | **离线渲染 / 专用视频管线**：放弃实时浏览器渲染，改走离线引擎 | Blender (`bpy` / MCP for Blender)、Manim、`lemo-opuscar` / `lemo-animi` 离线管线 |
| **D. 场景复杂度失控** | 单页/单镜头独立元素过多，Patch 顾此失彼 | **原子化重拆（Atomic Re-decomposition）**：按 `CONTEXT.md` 拆分为独立面板模块/子分镜分别跑 Loop | 拆分为独立 `module-contract.js` 面板或子分镜独立验收，再由主控容器拼装 |

### 6.3 最终兜底：HITL（Human-in-the-Loop）人工决策断点

经过 1 次技术升级逃生后仍未达标时，系统**严禁无限循环**，必须挂起任务并推送「人工决策包」（含 Best-So-Far 对比图、已尝试的 2 条路径与归因），由用户选择：
1. **接受当前最优版本并交付**；
2. **人工提供/替换指定视觉资产（PNG/SVG/GLB）后继续**；
3. **人工调整 IR 参数、切换模板或放宽指定验收阈值**。

### 6.4 2D→3D 瓶颈提醒与典型技术路线切换表

当连续 **2 轮** 综合相似度增益 `< 2` 分且仍 `< 90%`，或出现下列结构性瓶颈时，**必须立即暂停并向用户发出瓶颈提醒**，按表建议切换技术路线（经用户确认后执行）：

| 实测瓶颈现象 | 根因诊断 | 推荐切换的技术路线 |
| :--- | :--- | :--- |
| 纯 Three.js 程序化几何生硬、曲面屋檐/叠石像积木 | 代码基础体素表达曲面与倒角受限 | 切换 **Blender 5.2 无头脚本建模 + NumPy 水彩纹理打包导出 GLB**（`gongbi-glb-sandbox`） |
| 2D 贴图卡片在 360° 旋转时露馅成“平面废板” | 缺少真实三维体量与多角度轮廓 | 废除贴图卡片，改为 **Blender 真实 3D 实体建模**（多层点叶团、3D 竹叶簇、斧劈峰峦） |
| 3D 模型精致但整体像“黏土玩具”与原画画风割裂 | 标准 PBR 灰黑阴影 + ACES + 粗黑反面壳 | 切换 **工笔平涂分染着色器 + 屏幕空间法线/深度 Sobel 游丝勾线 + 宣纸水彩三通道** |
| 拱门/台基在旋转时反复出现 Z-fighting 闪烁 | 拱门底面与地面共面或深度裁面过宽 | 改为 **无底面开放轮廓挤压拱门** + 紧凑正交近远裁面 + 连续 3D 颜料函数（禁用离散 `floor()` 噪声） |
| 单区块元素过多、修一处坏一处 | 一次性全图建模耦合度过高 | 退回 **原子重拆**：按 2.4 节拆分单个切片，严格跑通 P1.0→P1→P2→P3 后再拼装全图 |

---

## 第 7 章：项目级工程治理与协同规则（`code-to-visual-media` 专属）

为确保整套逆向复原体系与当前仓库无缝融合，以下 8 条规则作为全流程硬性约束执行：

### 规则 1：一模板 · 多实例 · 双栖优先原则
对齐 [interactive-web/docs/ARCHITECTURE.md](../interactive-web/docs/ARCHITECTURE.md)：复原课件优先以 `instances/<instanceId>/` 挂载到既有引擎（`spatial-canvas-engine`、`popup-book`、`map-sandbox`、`papercraft-diorama`、`hd2d-pixel-courseware`、`pixel2d-lit-courseware`），并复用 `interactive-web/shared/`（`curatorial-shell.css`、`material-presets.js`、`portal-bridge.js`、`module-contract.js`），严禁为每个案例另起一套平行引擎。

### 规则 2：现有 9 大项目技能路由协同表
`scene-builder` 与 `visual-verifier-loop` 必须优先委托与复用仓库已有技能及脚本：

| 识别到的视觉风格 / 目标任务 | 委托的项目技能 | 可直接复用的内置脚本 / 能力 |
| :--- | :--- | :--- |
| 立体纸艺 / 折纸 / 剪纸微缩 | [papercraft](../.agents/skills/papercraft/SKILL.md) | `capture.py`, `measure.py`, `ab_sheet.py`, `extract_cutouts.py` |
| 2D 国风/插画 → Blender GLB 工笔 3D 沙盘 | [gongbi-glb-sandbox](../.agents/skills/gongbi-glb-sandbox/SKILL.md) / [jiangnan-garden-glb](../.agents/skills/jiangnan-garden-glb/SKILL.md) | Blender 5.2 无头建模导出、工笔三通道渲染、`scripts/calc_similarity.py`、四宫格 2× 微距对照 |
| 8 种手工材质定格动画 / 课件材质 | [lemo-animi](../.agents/skills/lemo-animi/SKILL.md) | `styles/<id>/` 材质底纹与定格规范 |
| 99 种纯代码驱动短片（零视频模型） | [lemo-opuscar](../.agents/skills/lemo-opuscar/SKILL.md) | 风格检索与纯代码渲染管线（`:8787`） |
| 像素静帧 / 无缝循环 / 2D 光照像素 | [pixelcore](../.agents/skills/pixelcore/SKILL.md) / [pixel2d-lit-courseware](../.agents/skills/pixel2d-lit-courseware/SKILL.md) | `shot.mjs`, `record.mjs`, `round.mjs`, `selftest.mjs` |
| HD-2D 像素风真 3D 课件 | [hd2d-pixel-courseware](../.agents/skills/hd2d-pixel-courseware/SKILL.md) | 8–12fps 定格节奏与 24×32 角色引擎 |
| 3D 角色站位 / 多镜头分镜预演 | [scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md) | 多机位站位与骨骼微调工作台（`:8773`） |
| 空间面板 UI / 排版 / 动效 / 三方案对比 | [impeccable](../.agents/skills/impeccable/SKILL.md) | 视觉与交互验收规则 |
| 代码审查 / 检查点 / 提交核对 | [check](../.agents/skills/check/SKILL.md) + `git-edit-checkpoint` | 变更核对与精准提交门禁 |

### 规则 3：前端与空间面板刚性验收规范
互动课件与网页形态复原一律受第 4.2 节约束：真实 Chrome 双窗口（`1440×900` / `1024×768`）+ 键盘导航 + 三视角 + `prefers-reduced-motion` + 正文 `>= 13 CSS px` 且对比度 `>= 4.5:1`。

### 规则 4：产物存放与仓库洁净红线
- **仓库外（`run_workspace_external`）**：原始素材副本、抽帧、`ground_truth_assets/`、每轮 Loop 对比图/Diff 热力图/双窗口实测图、预览 GIF/MP4、模型权重缓存与离线渲染成片。
- **仓库内**：仅提交验收通过的模板实例数据、引擎代码、文档与技能定义；方向级大体积二进制共享素材入 `<direction>/assets/` 并受 `.gitignore` 保护。

### 规则 5：工具链三级探测与零 GPU 降级（Tiered Toolchain）
- **Tier 0（必通底座 · 零 GPU）**：FFmpeg + Chrome/Playwright + 仓库内置验证脚本 + VLM（保证任何开发机开箱即跑通端到端闭环）。
- **Tier 1（本地增强 · 可选）**：PySceneDetect、WhisperX、PaddleOCR、Depth Anything V2、SAM2、Blender (`bpy`)。
- **Tier 2（外部逃生 · 需授权）**：Tripo/Rodin Image-to-3D、云端视频补帧等，仅在逃生舱触发且经用户确认后启用。

### 规则 6：确定性时钟、种子与本地端口契约
所有复原产物须声明并支持虚拟时钟参数（`?t=` 或 `window.__setTime(t)`）、固定随机种子（`?seed=`）与显式字体/DPR 配置；本地服务优先复用既有模板端口（避开已占用的 `8765`、`8769–8787` 冲突），并保持 `portal-bridge.js` 的跨模板返回兼容。

### 规则 7：素材版权、许可核查与双向沉淀
- `ir_spec.json` 必须记录 `provenance_and_license`（原始素材来源及复用上游技能的许可条款，如 `lemo-animi` CC BY-NC 4.0、`lemo-opuscar` 多层许可、Remotion/Blender 许可约束）。
- 遵循 [METHODOLOGY.md](METHODOLOGY.md)：单次验证留仓库外；通用案例沉淀为 `instances/<id>/`；同一复原流程经 **2 个以上真实案例验证**后正式入库 `.agents/skills/` 并在 `README.md` 登记。

### 规则 8：Git 检查点与验收后提交门禁
修改仓库文件前必须执行 `git-edit-checkpoint` 核对目标路径；任务通过全部验收后按路径精准暂存并自动创建本地提交（不混入无关改动），推送远端与改写历史需用户明确授权。

---

## 第 8 章：Agent Skills 目录结构、统一中间表示与分阶段路线图

### 8.1 Agent Skills 模块化目录结构（规划目标）

经 Pilot 验证后，按以下结构沉淀入 `.agents/skills/`（1 主控 + 5 子 Skill）：

```text
.agents/skills/
├── reverse-orchestrator/        # [主控] Tier 0/1/2 探测、状态机调度、仓库外产物归档、HITL 断点
│   ├── SKILL.md
│   └── workflow_state.schema.json
├── asset-analyzer/              # [子Skill 1] 多模态逆向解析 + 6 维空间识别 → ir_spec.json
│   ├── SKILL.md
│   └── scripts/ (ffmpeg_keyframes.py, spatial_probe.py, dom_dump.mjs)
├── blueprint-planner/           # [子Skill 2] 双轨拆分 + 3D/2D 门禁（策略 B）+ 既有模板/技能路由
│   ├── SKILL.md
│   └── tech_matrix.yaml
├── scene-builder/               # [子Skill 3] 实例/场景代码生成与 Top-3 定点 Patch
│   ├── SKILL.md
│   └── templates/
├── visual-verifier-loop/        # [子Skill 4] Chrome 双窗口 + 多视角渲染、指标计算、对比图与总结
│   ├── SKILL.md
│   └── scripts/ (capture_multiview.mjs, calc_metrics.py, make_diff_panel.py)
└── tech-escalator/              # [子Skill 5] 停滞检测、混合资产/升维/离线渲染逃生舱
    ├── SKILL.md
    └── escalation_rules.yaml
```

### 8.2 统一中间表示（`ir_spec.json`）典型样例：视频 → 2D 交互课件（显式授权 2D）

完整校验规则定义在 [docs/schemas/ir_spec.schema.json](schemas/ir_spec.schema.json)。以下为首个主战场景 **「教学视频 → 显式授权 2D 交互课件」** 的核心骨架（当目标维度为 `real_3d` / `2.5d_in_real_3d` 时，元素还须补充 `world_transform` 与多视角 `required_viewpoints`）：

```json
{
  "schema_version": "1.1.0",
  "project_id": "pilot_video_to_2d_courseware",
  "run_workspace_external": "D:/visual-media-runs/pilot_video_to_2d_courseware",
  "provenance_and_license": {
    "source_type": "video",
    "source_path_external": "D:/raw-sources/lesson_demo.mp4",
    "source_license": "internal_teaching_material",
    "upstream_skill_licenses": ["MIT"]
  },
  "spatial_profile": {
    "projection": "flat_orthographic",
    "primary_viewpoint": "front_flat",
    "camera_motion": "static",
    "spatial_evidence": "flat_2d",
    "confidence": 0.94,
    "lighting_cues": {
      "key_light_dir": "flat_ambient",
      "has_contact_shadow": false,
      "has_cast_shadow": false,
      "volumetric_shading": false
    },
    "depth_layers": [
      { "layer": 0, "role": "canvas_background", "z": 0.0 },
      { "layer": 1, "role": "interactive_diagram", "z": 1.0 },
      { "layer": 2, "role": "annotation_hud", "z": 2.0 }
    ],
    "occlusion_graph": [
      ["annotation_hud", "occludes", "canvas_background"]
    ]
  },
  "dimension_decision": {
    "user_explicit_2d": true,
    "hitl_flat_2d_policy": "pause_and_ask_user",
    "hitl_resolution": "user_confirmed_2d",
    "target_mode": "interactive_courseware",
    "target_dimension": "explicit_2d",
    "recommended_stack": "html_svg_gsap",
    "target_template": "interactive-web/templates/Pixel Art/pixel2d-lit-courseware",
    "instance_id": "lesson-demo-2d",
    "delegated_skills": ["impeccable"]
  },
  "canvas_spec": {
    "width": 1440,
    "height": 900,
    "aspect_ratio": "16:9",
    "bg_color": "#0f172a"
  },
  "determinism": {
    "seed": 42,
    "virtual_clock_param": "t",
    "fps": 30,
    "viewport_presets": [[1440, 900], [1024, 768]],
    "reduced_motion_supported": true
  },
  "verification_profile": {
    "required_viewpoints": ["primary"],
    "check_double_viewport": true,
    "min_body_font_px": 13,
    "min_contrast_ratio": 4.5,
    "vlm_score_min": 88,
    "allow_p0_defects": false
  },
  "units": [
    {
      "unit_id": "state_01_intro",
      "type": "interactive_state",
      "source_timestamp_sec": [2.4, 8.0],
      "ground_truth_ref": "gt/kf_001.png",
      "elements": [
        {
          "id": "pivot",
          "role": "anchor",
          "screen_bbox": [700, 140, 40, 40],
          "depth_layer": 1,
          "asset_mode": "procedural_code"
        },
        {
          "id": "bob",
          "role": "draggable_object",
          "screen_bbox": [880, 460, 64, 64],
          "depth_layer": 1,
          "asset_mode": "procedural_code"
        }
      ],
      "interactions": [
        { "trigger": "drag(bob)", "effect": "update_angle_and_potential_energy_bar" }
      ]
    }
  ]
}
```

### 8.3 分阶段推进路线图（聚焦「视频 → 2D 交互课件」首战 Pilot）

- **Phase 1（已完成）**：定稿 v1.1 架构文档与 `docs/schemas/ir_spec.schema.json`，补齐 6 维空间识别、策略 B 维度门禁与 8 条项目治理规则。
- **Phase 2（下一步 · 视频到 2D 课件解析与验收脚手架）**：围绕「教学视频 → 显式授权 2D 交互课件」落地 Tier 0 最小工具链——FFmpeg 关键帧提取、空间画像与状态切分 Prompt 模板、以及复用 `pixelcore/papercraft` 思路的 `visual-verifier-loop` 评测脚本（Chrome 双窗口状态矩阵截图 + 三联对比图/Diff 热力图 + SSIM/Layout IoU + 字号/对比度检查）。
- **Phase 3（端到端 Pilot 实战）**：选取 1–2 段真实教学视频，在仓库外运行目录跑通完整的 `Video → ir_spec.json (user_explicit_2d=true) → 2D 交互课件（HTML/SVG/GSAP 或 pixel2d-lit-courseware / map-sandbox-2d）→ 双窗口与状态矩阵闭环验收` 流程，并将通过验收的实例沉淀入库。
- **Phase 4（扩展与技能正式入库）**：基于 2 个以上实测案例（含 2D 与 3D/2.5D 案例）的经验，将稳定的 6 个技能（`reverse-orchestrator` 等）正式写入 `.agents/skills/` 并在根 `README.md` 与方向 `README.md` 登记。
