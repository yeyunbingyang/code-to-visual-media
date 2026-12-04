# Spatial Canvas Engine · Panel Object Schema

**Schema:** `panel-object.schema.json`（文档定义）  
**Schema version:** 1  
**Target engine:** V8.5.2  
**Compatibility baseline:** V8.4.0

本文定义 `panelObjects` 的数据字段和验证约束。它是课件配置的数据契约，不是可视化编辑器规格。

## 1. 顶层扩展

在现有 `SPATIAL_COURSEWARE_CONFIG` 中增量增加：

```js
{
  schemaVersion: 1,
  configVersion: '1.2.0',
  meta: {},
  initialState: {},
  camera: {},
  layout: {},
  chapters: [],
  contentObjects: [],
  panelObjects: [],
  relationExamples: {},
  relationGraph: {},
  relationLayouts: {}
}
```

现有字段保持原职责。V8.4.0 数据没有 `panelObjects` 时，按旧版路径加载，不应因为字段缺失而失败。

## 2. 面板对象结构

```js
{
  id: 'panel-overview',
  type: 'ground',
  preset: 'overview',
  title: '项目总览',
  sceneId: 'panel-overview-scene',
  transform: {
    position: [0, 0.08, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1]
  },
  size: { width: 10, height: 0.18, depth: 6 },
  layout: {
    mode: 'grid',
    columns: 2,
    gap: 0.24,
    padding: 0.35,
    align: 'start'
  },
  style: {
    surface: 'matte',
    background: '#F4F7F5',
    border: '#B8C8C1',
    accent: '#218F80'
  },
  interaction: {
    selectable: true,
    focusable: true,
    revealable: false
  },
  motion: {
    enter: [{
      preset: 'rise',
      trigger: 'chapter-enter',
      duration: 700,
      delay: 0,
      easing: 'ease-out'
    }]
  },
  children: []
}
```

## 3. 字段定义

### 3.1 Panel Object

| 字段 | 类型 | 必需 | 说明 |
|---|---|---:|---|
| `id` | string | 是 | 全局稳定 ID |
| `type` | enum | 是 | ground / vertical / floating / stack / split / grid / group |
| `preset` | enum | 否 | overview / comparison / process / metrics / media-gallery / timeline / technical-diagram / exploded-view |
| `title` | string | 是 | 可读标题 |
| `sceneId` | string | 否 | 关联已注册场景对象 |
| `chapter` | number | 否 | 章节进入动画所属章节索引 |
| `description` | string | 否 | 面板说明 |
| `transform` | object | 是 | 世界位置、旋转、缩放 |
| `size` | object | group 可省略 | 面板宽、高、深 |
| `layout` | object | 否 | 子对象排列方式 |
| `style` | object | 否 | 表面和视觉 token |
| `content` | object | 否 | 面板自身说明内容 |
| `interaction` | object | 否 | 可选择、聚焦、展开等能力 |
| `motion` | object | 否 | 进入、强调、退出动画 |
| `children` | array | 是 | 组件、子面板或分组 |

### 3.2 Transform

位置、旋转、缩放均使用三元素数组：
- `position`：三元素坐标 [x, y, z]。指定 `sceneId` 时表示相对场景锚点的局部位置；未指定 `sceneId` 时表示世界位置。
- `rotation`：弧度 [x, y, z]。
- `scale`：缩放 [x, y, z]，缺省为 [1, 1, 1]。

### 3.3 Layout

| 字段 | 类型 | 说明 |
|---|---|---|
| `mode` | enum | absolute / stack / split / grid / flow / timeline |
| `direction` | enum | horizontal / vertical / depth |
| `columns` | number | grid 列数 |
| `rows` | number | grid 行数 |
| `gap` | number | 子对象间距 |
| `padding` | number | 内边距 |
| `align` | enum | start / center / end / stretch |
| `justify` | enum | start / center / end / space-between |
| `areas` | array | split 布局区域定义 |
| `position` | number[] | 子组件局部坐标 `[x,z]` 或 `[x,y,z]` |
| `width` / `depth` | number | 子组件尺寸覆盖 |
| `itemWidth` / `itemDepth` | number | 自动布局的默认单元尺寸 |
| `span` | number | 网格跨列数 |
| `order` | number | 自动布局顺序 |

### 3.4 Component Object

```js
{
  id: 'metric-latency',
  kind: 'metric-card',
  title: '响应时间',
  content: {
    value: '1.24',
    unit: 's',
    description: '示意数据'
  },
  layout: {
    span: 1,
    order: 1
  },
  style: {
    accent: '#218F80',
    emphasis: 'high'
  },
  interaction: {
    selectable: true,
    focusable: true
  },
  motion: {
    enter: [{
      preset: 'scale-in',
      trigger: 'chapter-step',
      duration: 520,
      delay: 120,
      easing: 'back-out'
    }]
  }
}
```

组件 `kind` 首批允许：
`heading`, `text`, `callout`, `annotation`, `badge`, `legend`, `image`, `video-frame`, `media-card`, `document-card`, `code-window`, `prompt-card`, `table`, `matrix`, `metric-card`, `chart`, `progress`, `waveform`, `timeline-node`, `step-card`, `input-output`, `status-node`, `geometry`, `device`, `character`, `document-stack`, `assembly-part`, `comparison-card`, `connector`, `arrow`, `branch-hub`, `particle-flow`, `data-stream`, `cross-reference`.

### 3.5 Nested Group / Panel

面板的 `children` 可包含：
- `kind: 'component'`：具体内容组件。
- `kind: 'group'`：逻辑分组，可继续包含 children。
- `kind: 'panel-ref'`：引用另一个独立 Panel Object 的 ID。

引用使用 `panelId`，不得复制一份独立对象后造成 ID 冲突。当前运行时会校验目标面板是否存在，但 `panel-ref` 的嵌套挂载与循环引用检测仍未完成。

### 3.6 Motion

动画配置使用声明式数据：

```js
{
  enter: [{
    preset: 'stagger',
    trigger: 'chapter-enter',
    duration: 900,
    delay: 0,
    easing: 'ease-out',
    target: 'children'
  }],
  emphasis: [],
  exit: []
}
```

触发器：
`auto`, `click`, `chapter-enter`, `chapter-step`, `relation-step`, `hover`, `playback-time`。

预设：
`fade-in`, `rise`, `slide`, `scale-in`, `stagger`, `stack-reveal`, `fan-out`, `draw-line`, `particle-flow`, `node-sequence`, `split-apart`, `assemble`, `explode`, `chart-grow`, `number-count`, `wave-pulse`, `scan-highlight`。

`duration` 与 `delay` 单位为毫秒。当前主引擎已实现 `rise`、`fade-in`、`slide`、`scale-in`、`stagger`、`stack-reveal`、`draw-line`、`particle-flow`；其他预设仅保留在数据契约中，运行时会给出未实现诊断，不会伪装成已播放。

## 4. 内容对象如何引用面板

在现有父级内容对象上增量增加 `panelIds`：

```js
{
  id: 'ai-evaluation-workbench',
  label: 'AI 模型评估工作台',
  kind: 'page',
  focus: 'panel-overview-scene',
  panelIds: [
    'panel-overview',
    'panel-comparison',
    'panel-process',
    'panel-metrics',
    'panel-media'
  ],
  children: []
}
```

导航仍然由 `contentObjects` 决定。面板的 `children` 是面板内部的组合结构，不自动变成左侧导航节点；只有明确写入 `contentObjects.children` 的节点才进入父子导航。

## 5. 完整示例

```js
const PANEL_OBJECTS = [
  {
    id: 'panel-overview',
    type: 'ground',
    preset: 'overview',
    title: 'AI 模型评估工作台',
    sceneId: 'panel-overview-scene',
    transform: { position: [-7, 0.08, -4], rotation: [0, 0, 0], scale: [1, 1, 1] },
    size: { width: 9, height: 0.18, depth: 5.5 },
    layout: { mode: 'grid', columns: 2, gap: 0.25, padding: 0.35 },
    style: { surface: 'matte', background: '#F4F7F5', accent: '#218F80' },
    interaction: { selectable: true, focusable: true, revealable: false },
    motion: { enter: [{ preset: 'rise', trigger: 'chapter-enter', duration: 700 }] },
    children: [
      { id: 'overview-title', kind: 'heading', title: '模型评估', content: { text: '能力、成本与响应速度' } },
      { id: 'overview-summary', kind: 'text', content: { text: '通过统一测试流程观察模型表现。' } },
      { id: 'overview-status', kind: 'badge', content: { text: '演示数据' } }
    ]
  },
  {
    id: 'panel-comparison',
    type: 'split',
    preset: 'comparison',
    title: '模型对比',
    sceneId: 'panel-comparison-scene',
    transform: { position: [4, 0.08, -4], rotation: [0, 0, 0], scale: [1, 1, 1] },
    size: { width: 10, height: 0.18, depth: 5.5 },
    layout: { mode: 'split', direction: 'horizontal', gap: 0.35, padding: 0.3, areas: ['model-a', 'model-b'] },
    style: { surface: 'matte', background: '#F4F7F5', accent: '#7469A4' },
    interaction: { selectable: true, focusable: true },
    motion: { enter: [{ preset: 'stagger', trigger: 'chapter-step', duration: 850, target: 'children' }] },
    children: [
      { id: 'model-a', kind: 'group', title: '模型 A', children: [
        { id: 'model-a-score', kind: 'metric-card', content: { value: '92', unit: '/100', description: '示意评分' } }
      ]},
      { id: 'model-b', kind: 'group', title: '模型 B', children: [
        { id: 'model-b-score', kind: 'metric-card', content: { value: '88', unit: '/100', description: '示意评分' } }
      ]}
    ]
  }
];
```

## 6. 校验规则

启动校验器至少检查：

1. `id` 在全局范围唯一。
2. 所有 `panelIds` 均能找到对应面板。
3. `panel-ref.panelId` 均存在，且不存在循环引用。
4. `type`、`preset`、`kind`、`layout.mode` 均为允许值。
5. `transform` 数组必须是三个有限数值。
6. 尺寸、间距、持续时间不得为负数。
7. `relationGraph` 的端点必须引用有效场景对象或可映射对象。
8. 动画预设未注册时应给出诊断，不得误报播放成功。
9. 未提供 `panelObjects` 的 V8.4.0 课件仍应走旧版兼容路径。
10. 嵌套层级和引用图必须有限且无循环。

## 7. 首批实现边界

本 Schema 描述目标数据契约。V8.5.0 首批引擎实现应优先支持：
- ground / vertical / floating / split / grid / stack / group。
- heading / text / image / metric-card / step-card / annotation / badge。
- overview / comparison / process / metrics / media-gallery。
- rise / fade-in / stagger / draw-line / particle-flow / number-count 的基础播放。

timeline、waveform、code-window、复杂图表、GLB/GLTF、完整关键帧编辑器属于后续阶段。Schema 中出现字段不等于当前引擎已经实现对应渲染能力。


## 8. V8.5.0 主引擎运行时说明

`panel-object-engine.js` 提供配置校验、布局计算、组件注册表、面板渲染和统一动画控制。主页面通过 `sceneId` 将新面板挂载到已有场景锚点，组件对象随后注册到既有 `sceneObjects`，复用现有点击拾取、说明面板和相机聚焦。

当前示例配置版本为 `1.2.0`，包含两个面板对象：
- `panel-audio-summary`：三个步骤卡、两条连接线。
- `panel-model-media`：两个媒体卡、一个标签。

**重要：** Schema 允许的类型范围大于当前专用渲染范围。GLB / GLTF、真实视频播放、物理约束和高级机械动画仍未实现。完整实现状态见 `PANEL_OBJECT_ENGINE.md`。


## 9. V8.5.2 模板工厂与专业组件字段

模板注册由 `panel-template-registry.js` 提供，主引擎通过 `SpatialPanelEngine.createPanelFromPreset(preset, options)` 暴露数据工厂。

当前可直接创建的模板：
- `overview`
- `comparison`
- `process`
- `metrics`
- `media-gallery`
- `exploded-view`

工厂返回普通 JSON 数据，不创建 Three.js 对象。可以将返回值加入 `panelObjects`，再由父级 `contentObjects[].panelIds` 引用。

组件内容字段包括：
- 代码：`code`、`prompt`、`language`
- 表格：`headers`、`rows`
- 图表：`chartType`（bar / line）、`data`、`values`、`labels`
- 波形：`samples`
- 指标：`value`、`unit`、`trend`、`status`、`metrics`
- 媒体：`src`、`imageUrl`、`thumbnail`、`alt`、`caption`、`mediaType`、`duration`
- 时间线：`date`、`time`

渲染能力边界：
- `image`、`media-card` 和 `video-frame` 可加载静态图片；`video-frame` 不播放视频。
- `chart` 目前只实现 bar / line 两种图形。
- `geometry`、`device`、`character`、`document-stack` 仍使用通用卡片渲染。
- `assembly-part` 支持 box、cylinder、sphere、cone、torus 五种基础几何。
- 嵌套 `panel-ref` 已实现实例挂载和循环引用检测；GLB / GLTF 仍未实现。


## 10. V8.5.2 嵌套面板与装配字段

### Panel definition

- `standalone: boolean`：面板被其他面板引用时，是否仍作为独立场景根节点渲染。默认不独立渲染。

### panel-ref node

`panel-ref` 可引用其他 panel definition，除 `id`、`kind`、`panelId`、`title`、`layout` 外，还支持：
- `transform`：局部位置偏移、旋转和缩放。
- `size`：实例宽、高、深覆盖。
- `style`：嵌套面板表面样式覆盖。
- `motion`：引用容器自身的动画。
- `interaction`、`description`：交互元数据与说明。

运行时将实例 ID 命名为 `ref-node-id::child-node-id`，同一面板定义可多处复用。引用图必须无环，最大嵌套深度为 8。

### group node

`group` 除 `id`、`kind`、`layout`、`children` 外，支持 `motion`、`style`、`interaction`、`description` 和 `transform`。

### assembly-part content

- `shape`：box / cylinder / sphere / cone / torus。
- `dimensions`：三维尺寸 [width, height, depth]。
- `explodeOffset`：拆解时的局部位移 [dx, dy, dz]。
- `color`：零件颜色。
- `metalness`、`roughness`：材质参数，范围 0–1。

### Motion

`motionPreset` 中的 `explode` 与 `assemble` 已由 V8.5.2 运行时实现。对应触发器新增 `explode` 和 `assemble`。两者必须绑定到包含直接子级 assembly-part 的 group 节点。

该能力为 Transform 插值，不代表物理模拟或 GLB / GLTF 模型动画。
