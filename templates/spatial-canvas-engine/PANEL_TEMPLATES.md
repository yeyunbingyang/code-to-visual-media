# Spatial Canvas Engine · V8.5.2 Panel Template Catalog

**Runtime module:** `panel-template-registry.js`  
**Public API:** `window.SpatialPanelTemplates` and `SpatialPanelEngine.createPanelFromPreset()`  
**Template count:** 6 implemented templates

Templates provide semantic panel composition, default size, layout and style tokens. The factory returns plain JSON-compatible data; the Panel Object Runtime creates Three.js objects.

## 1. Template catalog

| Preset | Purpose | Default layout |
|---|---|---|
| `overview` | Introduce a topic and summarize its scope | Absolute, two-column composition |
| `comparison` | Compare two or more alternatives | Split, two columns |
| `process` | Explain ordered steps and flow direction | Absolute, four-column composition |
| `metrics` | Present key values and trends | Absolute, three-column composition |
| `media-gallery` | Arrange images, frames and documents | Grid, two columns |
| `exploded-view` | Present a 3D assembly and reversible part separation | Absolute, assembly group |

### Overview · 主题总览

Generated composition:
- Heading with optional eyebrow.
- Summary text.
- Up to three metric cards.
- Key-tag badge.

Options: `title`, `description`, `summary`, `eyebrow`, `metrics: [{ label, value, unit, description, trend }]`, `tags: string[]`.

### Comparison · 并列对比

Generated composition:
- Two to four comparison cards.
- One conclusion callout.

Options: `items: [{ id, label, value, unit, description, metrics, status, highlight }]`, `conclusion`.

### Process · 流程讲解

Generated composition:
- Up to six numbered step cards.
- Directional connector paths between adjacent steps.
- Staggered entry and line-drawing motion.

Options: `steps: [{ title, description, text, status }]`.

### Metrics · 数据指标

Generated composition:
- Up to three metric cards.
- One bar or line chart.
- One progress card.
- One insight callout.

Options: `metrics`, `chartType: 'bar' | 'line'`, `chartData: number[] | [{ label, value }]`, `chartLabels`, `chartTitle`, `chartCaption`, `progress`, `insight`.

### Media Gallery · 媒体展览

Generated composition:
- Up to six media cards in a two-column grid.
- Each item can use `image`, `video-frame`, `media-card` or `document-card`.

Options: `items: [{ id, kind, title, description, text, src, imageUrl, alt, caption, mediaType, duration }]`.

`video-frame` is a static frame/thumbnail presentation, not a video player. Remote images may fail due to network or cross-origin restrictions; a placeholder is retained.

### Exploded View · 装配拆解

Generated composition:
- One assembly group.
- A list of primitive 3D `assembly-part` nodes.
- Per-part assembled positions and explode offsets.
- Reversible `explode` and `assemble` motion clips on the group.

Options:
- `assemblyTitle`: group title.
- `parts: [{ id, title, shape, dimensions, position, explodeOffset, color, metalness, roughness }]`.
- `duration`: animation duration in milliseconds.
- `showCaption`: whether to add an explanatory callout.
- `conclusion`: optional callout text.

Supported shapes:
- `box`
- `cylinder`
- `sphere`
- `cone`
- `torus`

Each part uses:
- `dimensions: [width, height, depth]`
- `position: [x, y, z]`
- `explodeOffset: [dx, dy, dz]`

Offsets are local to the containing assembly group. If an offset is omitted, the runtime calculates an outward offset from the part's position.

Example:

```js
const panel = SpatialPanelEngine.createPanelFromPreset('exploded-view', {
  id: 'drive-module',
  title: '驱动子系统',
  parts: [
    {
      id: 'housing',
      title: '主壳体',
      shape: 'box',
      dimensions: [3.6, 0.62, 2.35],
      position: [0, 0.48, 0],
      explodeOffset: [0, -0.18, 0],
      color: '#718C83'
    },
    {
      id: 'rotor',
      title: '转子组件',
      shape: 'cylinder',
      dimensions: [1.08, 0.72, 1.08],
      position: [0, 1.35, 0],
      explodeOffset: [0, 1.55, 0],
      color: '#C18B45'
    }
  ]
});
```

The generated assembly group includes:
- `motion.enter`: `explode`, trigger `explode`.
- `motion.emphasis`: `assemble`, trigger `assemble`.

The factory does not create a physics-based assembly. It defines rest transforms and presentation offsets.

## 2. Public API

### List templates

```js
SpatialPanelEngine.getPanelPresets();
SpatialPanelTemplates.getPresets();
```

Each record contains `id`, `label`, `description`, `componentKinds` and `implemented`.

### Create a panel

```js
const panel = SpatialPanelEngine.createPanelFromPreset('process', {
  id: 'audio-processing',
  title: '音频处理流程',
  chapter: 2,
  steps: [
    { title: '输入', description: '接收音频数据' },
    { title: '分析', description: '提取特征' },
    { title: '识别', description: '生成文本结果' },
    { title: '输出', description: '返回识别内容' }
  ]
});
```

### Override defaults

The factory merges caller values over template defaults. Supported overrides include:
- `type`, `title`, `description`, `sceneId`, `chapter`, `standalone`
- `transform`, `size`, `layout`, `style`
- `interaction`, `motion`
- `children`: provide a complete custom component tree instead of generated children

## 3. Template and renderer boundaries

- Template factories generate data only; they do not access or mutate the Three.js scene.
- Every panel and component ID must be unique in the source configuration.
- A panel referenced by another panel is embedded by default; set `standalone: true` to also render it as an independent root.
- `assembly-part` uses primitive Three.js geometry. GLB/GLTF import and mechanical joints are not included.
- Explode / assemble motion targets direct child assembly parts of the group carrying the motion clip.
- Nested assembly groups should own their own explode / assemble clips.
- Chart and metric values are displayed as supplied. Sample defaults are illustrative.
- The viewer remains presentation-first: no object dragging, text editing or free camera orbit is added.
