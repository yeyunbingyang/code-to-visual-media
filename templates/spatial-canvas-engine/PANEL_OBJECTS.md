# Spatial Canvas Engine · Panel Object System

**目标版本：** V8.5.2  
**模块：** Panel Object System / Composition System  
**适用范围：** `templates/spatial-canvas-engine/`  
**基线：** V8.4.0

> 本文定义空间面板对象、面板内部组件、组合方式和对象行为。它扩展现有空间课件模板，不改变“观看与讲解优先”的产品定位。

---

## 1. 建设目标

V8.5.0 将项目从“已有场景对象 + 手工拼装面板”推进到“可复用面板对象 + 组件组合 + 动画预设”。

核心目标：

1. 用统一的数据结构描述面板对象及其内部内容。
2. 一个父级内容对象可以包含多个面板；一个面板可以包含多个组件和嵌套分组。
3. 面板容器、语义模板、内容组件、3D 场景对象和关系连接各自有清晰职责。
4. 面板能够复用相同的布局、视觉样式、交互和动画预设。
5. 观众仍然以浏览、聚焦、展开和讲解为主，不在本阶段引入复杂的场景编辑器。

本阶段的综合示范场景为“AI 模型评估工作台”，用于验证总览、对比、流程、指标和媒体资料五种面板组合。

## 2. 核心概念与边界

这些对象不是同义词，必须区分：

| 概念 | 职责 | 例子 |
|---|---|---|
| Content Object | 导航中的特殊课件讲解页，组织一个主题 | AI 模型评估工作台 |
| Panel Object | 空间中的内容容器，承载一组内容 | 对比面板、指标面板 |
| Component Object | 面板内部可复用的内容单元 | 标题、图片、指标卡、图表 |
| Scene Object | Three.js 场景中实际被定位、渲染、拾取的对象 | 一个模型、一个底座、一个面板组 |
| Relation Edge | 两个对象之间的语义关系记录 | 模型 A → 评估结果 |
| Motion Clip | 描述对象在某个触发条件下如何变化 | 卡片依次升起 |

### 2.1 组织层级

```text
Content Object（特殊课件讲解页）
└── Panel Object（空间面板容器）
    ├── Component Object（内容组件）
    ├── Component Object（内容组件）
    └── Group（组件分组）
        ├── Component Object
        └── Component Object
```

- 父级内容对象负责主题、讲解目标和导航归属。
- 面板对象负责空间位置、尺寸、表面、布局和内部内容。
- 组件对象负责具体信息表达。
- 场景对象负责实际三维渲染和交互拾取。
- 关系边负责表达对象之间的语义，不由线条几何体反向充当数据源。
- 动画片段负责状态变化，不应散落在每个组件的专属业务逻辑里。

## 3. 面板对象分类

### 3.1 空间容器类型 Panel Type

| 类型 | 说明 | 典型用途 |
|---|---|---|
| `ground` | 水平放置于地面的面板 | 总览、知识区域、流程和数据 |
| `vertical` | 竖直展示面板 | 海报、图片、代码、说明 |
| `floating` | 悬浮于空间中的面板 | 重点提示、独立说明 |
| `stack` | 多张面板或卡片叠放 | 文档、章节、资料层 |
| `split` | 一个容器内分成多个区域 | A/B 对比、双栏说明 |
| `grid` | 网格化子区域 | 多指标、多图片、多模块 |
| `group` | 只负责组织子对象的逻辑容器 | 把多个面板组合为一个讲解区域 |

容器类型决定空间形态和布局边界，不决定内容语义。例如，一个 `ground` 面板可以采用 overview 或 metrics 模板。

### 3.2 语义面板模板 Panel Preset

| 模板 | 主要组成 | 适用讲解 |
|---|---|---|
| `overview` | 标题、摘要、主视觉、重点标签 | 主题总览、章节开场 |
| `comparison` | 两组或多组对象、指标、差异标记 | 方案、模型、产品对比 |
| `process` | 步骤节点、方向箭头、输入输出 | 工作流程、处理管线 |
| `metrics` | 数值卡、图表、进度和结论 | 性能、统计、评估 |
| `media-gallery` | 图片、视频帧、资料卡 | 作品、素材、案例展示 |
| `timeline` | 时间节点、媒体帧、事件说明 | 历史、视频、过程变化 |
| `technical-diagram` | 代码、模块、节点、注释和连线 | 软件架构、技术原理 |
| `exploded-view` | 分层零件、标签、装配顺序 | 结构拆解、部件说明 |

语义模板是组合方案，不是新的独立渲染引擎。模板应由已有容器和组件组成。

### 3.3 面板内部组件 Component Kind

**文本与说明**
- `heading`：标题、章节标题。
- `text`：正文、摘要、说明。
- `callout`：重点提示。
- `annotation`：局部标注。
- `badge`：状态、分类、标签。
- `legend`：图例。

**媒体**
- `image`：图片。
- `video-frame`：视频画面或关键帧。
- `media-card`：媒体卡片。
- `document-card`：文档、资料卡。

**技术内容**
- `code-window`：代码窗口。
- `prompt-card`：Prompt 展示。
- `table`：表格。
- `matrix`：矩阵或特征表。
- `comparison-card`：并列对象的指标、状态和差异摘要。

**数据**
- `metric-card`：数值指标。
- `chart`：图表。
- `progress`：进度。
- `waveform`：音频波形。
- `timeline-node`：时间节点。

**流程**
- `step-card`：步骤卡片。
- `input-output`：输入与输出。
- `status-node`：状态节点。

**空间对象**
- `geometry`：基础几何体。
- `device`：设备或产品。
- `character`：人物或角色模型。
- `document-stack`：层叠文件或书本。
- `assembly-part`：拆解零件。

一个组件可以同时承担信息展示、空间展示和交互功能；分类表示其主要语义，不限制实现方式。

## 4. 组合布局

布局负责安排子对象，不负责改变其内容语义。

| 布局模式 | 行为 | 适用内容 |
|---|---|---|
| `absolute` | 使用明确的局部坐标 | 精确排版、标注、空间示意 |
| `stack` | 沿指定轴依次排列 | 卡片、步骤、文档 |
| `split` | 将可用空间分成指定区域 | 双栏、A/B 对比 |
| `grid` | 按行列组织对象 | 指标卡、图库 |
| `flow` | 按内容方向排列并换行 | 流程、模块说明 |
| `timeline` | 沿时间轴排列节点 | 时间线、视频片段 |

布局规则：

1. 面板的 `size` 定义可用空间，子对象的 `layout` 定义在该空间内如何排列。
2. 子对象可以是组件、嵌套面板或逻辑分组。
3. 嵌套层级应保持可理解；默认建议不超过三层视觉容器。
4. `absolute` 适用于确实需要精确定位的内容，不应把所有面板都写成手工坐标。
5. 组合布局不自动改变内容对象父子导航；导航层级仍由 Content Object 数据明确维护。

## 5. 对象关系与连接

继续使用现有 `relationGraph` 与 `relationLayouts` 的职责分离。

### 关系语义
- `serial`：顺序流程。
- `branch`：一对多组成。
- `parallel`：并列或并行。
- `dependency`：说明、引用或依赖。
- `cross`：跨区域关联。

### 连接表现对象
- `arrow`：方向箭头。
- `connector`：普通连接线。
- `branch-hub`：分支汇聚节点。
- `particle-flow`：沿路径移动的粒子。
- `data-stream`：表达数据传递的动态路径。
- `cross-reference`：跨面板引用线。

关系记录必须包含唯一 ID、起点、终点、关系类型、方向语义和讲解说明。空间路径可以独立调整；不要仅凭颜色或线型推断关系含义。

## 6. 交互规范

本项目是观看型空间展示模板，不是自由编辑工具。

| 行为 | 适用对象 | 规则 |
|---|---|---|
| Select | 面板、组件、3D 对象、关系边 | 单击选择并更新说明 |
| Focus | 可定位的对象 | 双击或导航选择后移动镜头 |
| Reveal | 可展开面板、卡片、分组 | 点击或讲解步骤触发 |
| Step | 流程、时间线、拆解过程 | 上一步 / 下一步 |
| Play / Pause | 动画序列、关系讲解 | 控制播放，不改变对象内容 |
| Navigate | 父级、子对象、分支 | 同步左侧树与底部快捷导航 |

默认不支持：
- 拖动对象重新排版。
- 直接在场景里编辑文字。
- 自由旋转摄影机。
- 类 CAD 的几何编辑。
- 完整的动画关键帧编辑器。

三个固定视角继续为平视、地面、鸟瞰；平移和缩放保留。

## 7. 动画预设 Motion Presets

### 7.1 入场与布局
- `fade-in`：透明度进入。
- `rise`：从低处升起。
- `slide`：沿指定方向滑入。
- `scale-in`：由小到大出现。
- `stagger`：子对象错峰进入。
- `stack-reveal`：叠层依次展开。
- `fan-out`：卡片扇形展开。

### 7.2 关系与过程
- `draw-line`：连接线沿路径绘制。
- `particle-flow`：粒子沿连接线移动。
- `node-sequence`：节点依次高亮。
- `split-apart`：对象分离。
- `assemble`：多个对象聚合。
- `explode`：零件分层拆解。
- `chart-grow`：图表增长。
- `number-count`：数值滚动。
- `wave-pulse`：波形脉冲。
- `scan-highlight`：扫描或局部高亮。

### 7.3 触发类型
- `auto`：进入场景后自动。
- `click`：用户点击。
- `chapter-enter`：进入章节。
- `chapter-step`：章节内步骤推进。
- `relation-step`：关系讲解推进。
- `hover`：鼠标悬停。
- `playback-time`：播放时间到达指定位置。

动画配置至少描述：目标对象、预设、触发器、持续时间、延迟、缓动和目标状态。优先使用统一动画控制器，避免组件各自维护互不兼容的计时逻辑。

系统应尊重 `prefers-reduced-motion`：减少动态效果时直接进入目标状态，并保留必要的方向和状态信息。

## 8. 综合示范场景

### AI 模型评估工作台

一个父级内容对象包含五个面板：

1. **Overview Panel**：主题、评估范围、摘要和重点标签。
2. **Comparison Panel**：模型 A / 模型 B 的能力和差异。
3. **Process Panel**：数据输入 → 测试 → 评分 → 结论。
4. **Metrics Panel**：响应时间、准确率、成本等指标示意。
5. **Media Gallery**：截图、样例和资料卡片。

演示顺序：

1. 总览面板进入场景。
2. 对比卡片依次升起。
3. 流程节点沿方向依次连接。
4. 指标数字和图表出现。
5. 媒体卡片展开。
6. 镜头依次聚焦各个面板。
7. 最后展示全局关系和结论。

示范数据是界面与交互验证用的虚构数据，不代表真实模型测评结果。

## 9. 数据组织与渲染职责

建议在现有课件配置顶层增加 `panelObjects`：

```js
{
  schemaVersion: 1,
  meta: {},
  chapters: [],
  contentObjects: [],
  panelObjects: [],
  relationGraph: {},
  relationLayouts: {}
}
```

- `contentObjects`：负责特殊课件讲解页与导航父子层级。
- `panelObjects`：负责面板容器、布局、样式和内部组件。
- `sceneObjects`：由引擎注册并实际渲染、拾取；数据对象通过稳定 ID 引用。
- `relationGraph`：负责关系语义和端点。
- `relationLayouts`：负责关系线的三维路径和视觉表现。
- `motion`：描述动画预设和触发配置。

不要把 Three.js Mesh 对象直接序列化到课件配置中。配置只保存稳定 ID 和纯数据；引擎负责将数据映射为几何体、材质、纹理和动画。

## 10. 与 V8.4.0 的兼容策略

V8.4.0 已有：
- 三个固定视角、平移、缩放。
- 内容对象父子树和子对象分支。
- 关系图与关系布局分离。
- 章节镜头、卡片展开、声波动画、关系路径播放。
- `courseware-data.js` 外置课件配置。

V8.5.0 采用增量扩展：
1. 不删除现有 `contentObjects`、`relationGraph`、`relationLayouts`。
2. 新增 `panelObjects`，让内容对象通过 `panelIds` 引用一个或多个面板。
3. 现有场景对象可通过 `sceneId` 引用；不强制所有组件立即迁移。
4. 当前 V8.5.0 已将 panelObjects 接入主引擎，并以现有音频输入页和模型资料页验证锚点挂载、组件渲染与动画播放；五种语义面板的完整专用渲染仍属于后续工作。
5. 后续逐步把重复的场景构建逻辑迁移到面板注册与渲染层。

## 11. 实施阶段与验收

### P0 · 对象规范与基础面板
- [x] 定义稳定 ID 与对象类型。
- [x] 定义 panel / component / group 的数据结构。
- [ ] 支持 ground、vertical、floating、split、grid、stack、group 容器。
- [x] 支持 overview、comparison、process、metrics、media-gallery 六种模板及数据工厂。
- [x] 支持一个面板内组合多个组件。
- [x] 内容对象可通过 `panelIds` 引用多个面板。
- [x] 三视角、平移、缩放、导航和观看优先原则保持 V8.4.0 原样。

### P1 · 动画与关系
- [x] 建立统一 Motion Preset 注册表。
- [x] 支持 `stagger`、`stack-reveal`、`draw-line`、`particle-flow`；`fan-out` 暂未实现。
- [x] 支持面板级默认动画与组件级动画配置，并由章节进入触发。
- [x] 支持减少动态效果（`prefers-reduced-motion`）。
- [x] 保留现有关系端点查询和逐步讲解能力。

### P2 · 专业内容对象
- [x] code-window / prompt-card 专用 2D CanvasTexture 渲染。
- [x] chart（bar / line）/ waveform / timeline-node 专用 2D 渲染。
- [ ] document-stack / exploded-view 专用渲染。
- [ ] GLB / GLTF 与模型动画评估。

### 验收标准
- 同一面板模板可通过不同数据重复实例化。
- 一个父级内容对象可包含至少三个不同面板。
- 一个面板可同时包含至少四种不同组件。
- 面板选择、聚焦、导航和说明信息保持同步。
- 组合动画可以播放、暂停、重播。
- 平视、地面、鸟瞰均可正常浏览。
- 不依赖自由旋转或对象编辑。
- 旧 V8.4.0 示例数据仍能加载。

---

## 12. 术语

| 术语 | 定义 |
|---|---|
| Panel Object | 空间内容容器 |
| Panel Preset | 由基础容器与组件组成的语义组合模板 |
| Component Object | 面板内部可复用内容单元 |
| Composition | 多个组件或面板的组织方式 |
| Scene Object | 实际三维场景对象 |
| Relation Edge | 对象间的语义关系 |
| Motion Preset | 可复用动画行为 |
| Motion Sequence | 多个动画按顺序或并行组成的讲解序列 |

**维护规则：** 新增面板或组件时，同时更新本文件、`PANEL_OBJECT_SCHEMA.md` 和示范场景；已实现与规划中的能力必须明确区分。


## 13. V8.5.2 当前引擎实现状态

本节区分“数据契约已定义”与“主引擎已经实现”，避免将 Schema 中的全部类型误认为已经具备专用渲染能力。

| 能力 | 当前状态 | 说明 |
|---|---|---|
| `panelObjects` 配置加载 | 已实现 | 由 `panel-object-engine.js` 挂载到主引擎 |
| `contentObjects.panelIds` | 已实现 | 启动校验引用；不改变导航树 |
| 既有场景锚点 `sceneId` | 已实现 | 面板组件挂载到既有场景对象 |
| 组件注册表 | 已实现 | 专用 CanvasTexture 与 assembly-part 3D 渲染器 |
| 布局计算 | 已实现基础版 | absolute、grid、split、stack、flow、timeline |
| 组件 / 分组 / 面板选择 | 已实现 | 根面板、嵌套引用、group 和组件注册到 sceneObjects |
| 六种语义面板模板 | 已实现 | overview、comparison、process、metrics、media-gallery、exploded-view |
| 嵌套 panel-ref | 已实现 | 实例挂载、命名空间 ID、循环检测、八层深度保护 |
| 3D assembly-part | 已实现基础版 | box、cylinder、sphere、cone、torus |
| Explode / assemble | 已实现 | 对直接子级 assembly-part 执行可逆 Transform 插值 |
| GLB / GLTF 专用模型 | 未实现 | 仍需独立 3D 资产加载器 |

### 当前主课件数据

- `panel-audio-summary`：挂载在 `audioPanel`，由三个步骤卡和两条连接线组成。
- `panel-model-media`：挂载在 `galleryPanel`，由两个媒体卡和一个标签组成。
- V8.5.2 额外提供独立的嵌套装配演示页，不改变原课件的教学内容。

### 当前验收边界

当前已完成模块语法检查、模板工厂校验、嵌套引用模拟挂载、循环引用拒绝，以及拆解 / 组合坐标往返测试。真实浏览器中的三视角视觉、鼠标拾取、响应式尺寸和完整交互仍需验收。

## 14. V8.5.2 模板与专业组件实现状态

V8.5.2 将模板工厂、专业组件渲染器、嵌套面板实例和装配动画作为独立模块接入主引擎：

| 模块 | 文件 | 职责 |
|---|---|---|
| Panel Template Registry | `panel-template-registry.js` | 六种模板默认值、列表和数据工厂 |
| Specialized Component Renderers | `panel-component-renderers.js` | CanvasTexture 组件和 3D assembly-part |
| Panel Object Runtime | `panel-object-engine.js` | 配置校验、嵌套实例、布局、选择和动画 |

### 六种模板

- `overview`：标题、摘要、重点标签、指标卡。
- `comparison`：两至四个对比卡片和结论提示。
- `process`：步骤卡片与自动生成的连接路径。
- `metrics`：指标卡、柱状 / 折线图、进度和结论。
- `media-gallery`：图片、视频帧、媒体卡和文档卡。
- `exploded-view`：装配分组、基础 3D 零件、拆解与重新组合动画。

### 专业组件渲染范围

已实现独立视觉渲染：heading、text、callout、badge、metric-card、comparison-card、code-window、prompt-card、table、matrix、chart、waveform、progress、image、video-frame、media-card、document-card、timeline-node、step-card；assembly-part 使用 Three.js 基础几何。

说明：
- 图片通过 `content.src`、`content.imageUrl` 或 `content.thumbnail` 加载；失败时保留占位图。
- `video-frame` 是静态视频帧 / 缩略图展示，不是视频播放器。
- 图表目前支持 bar 和 line。
- geometry、device、character、document-stack 仍使用通用卡片占位。
- assembly-part 是基础几何渲染，不是 GLB / GLTF 模型。

### 自动化验证结果

- 六种模板工厂可生成数据对象。
- 嵌套 panel-ref 创建命名空间实例，引用目标不重复挂载为根面板。
- 循环引用校验拒绝 `panel-a → panel-b → panel-a`。
- Explode / assemble 模拟测试确认零件从装配位置移动到拆解位置并返回原位置。
- 真实浏览器中的三视角视觉验收仍待完成。


## 15. V8.5.2 深层对象与装配拆解

### 嵌套面板

`panel-ref` 将一个 panel definition 实例化到父面板内部。引用节点支持：
- `panelId`：目标面板 ID。
- `layout.position`：父面板局部位置。
- `layout.width / depth` 与 `size`：实例尺寸覆盖。
- `style`：覆盖目标面板表面风格。
- `transform`：额外局部偏移、旋转和缩放。
- `motion`：引用容器自身的动画。

被引用的面板默认不再单独作为场景根节点渲染；设置 `standalone: true` 可保留独立实例。运行时使用 `parent-ref-id::child-id` 的实例路径命名，避免复用时 ID 冲突。

验证器检测缺失引用、循环引用和最大八层嵌套深度。运行时也保留递归保护。

### 装配对象

`assembly-part` 是专用 3D 零件组件，支持：
- `content.shape`：box / cylinder / sphere / cone / torus。
- `content.dimensions`：宽、高、深。
- `layout.position`：装配状态下的局部位置。
- `content.explodeOffset`：拆解偏移。
- `content.color`、`metalness`、`roughness`：材质外观。

装配分组的直接子级可以使用：
- `explode` + trigger `explode`：分离到拆解位置。
- `assemble` + trigger `assemble`：恢复装配位置。

该动画通过局部 Transform 插值实现，不包含碰撞、物理约束、机械关节或齿轮联动。嵌套装配组需要分别配置动画。

详细数据结构和运行示例见 `NESTED_ASSEMBLY.md`。
