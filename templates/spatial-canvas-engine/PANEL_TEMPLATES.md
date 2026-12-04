# Spatial Canvas Engine · V8.5.1 Panel Template Catalog

**Runtime module:** `panel-template-registry.js`  
**Public API:** `window.SpatialPanelTemplates` and `SpatialPanelEngine.createPanelFromPreset()`  
**Template count:** 5 implemented templates

This catalog defines reusable semantic panel compositions. A template is not a new scene renderer: it supplies default size, layout, style tokens and a data-to-component factory. The existing Panel Object Runtime renders the returned plain data.

## 1. Template catalog

| Preset | Purpose | Default layout | Default size (W × D) |
|---|---|---|---:|
| `overview` | Open a topic and explain its scope | absolute, 2 columns | 12 × 6 |
| `comparison` | Compare two or more alternatives | split, 2 columns | 13 × 6.4 |
| `process` | Explain ordered steps and flow direction | absolute, 4-column composition | 14 × 5 |
| `metrics` | Present key values and trends | absolute, 3-column composition | 14 × 7 |
| `media-gallery` | Arrange images, frames and documents | grid, 2 columns | 12 × 7 |

### Overview · 主题总览

Generated composition:
- Heading with an optional eyebrow label.
- Summary text.
- Up to three metric cards.
- One key-tag badge.

Options:
- `title`, `description`, `summary`, `eyebrow`
- `metrics: [{ label, value, unit, description, trend }]`
- `tags: string[]`

### Comparison · 并列对比

Generated composition:
- Two to four comparison cards.
- One conclusion callout.

Options:
- `items: [{ id, label, value, unit, description, metrics, status, highlight }]`
- `conclusion`

The comparison renderer supports a headline value, unit, descriptive text and up to three short comparison tags per card.

### Process · 流程讲解

Generated composition:
- One step card per supplied step (up to six).
- Directional connector paths between adjacent steps.
- Staggered step entry and line-drawing animation.

Options:
- `steps: [{ title, description, text, status }]`

Connector geometry is generated from the step positions. It is a visual path inside the panel; semantic relationships remain the responsibility of `relationGraph`.

### Metrics · 数据指标

Generated composition:
- Up to three metric cards.
- One bar or line chart.
- One progress card.
- One insight callout.

Options:
- `metrics: [{ label, value, unit, description, trend }]`
- `chartType: 'bar' | 'line'`
- `chartData: number[] | [{ label, value }]`
- `chartLabels: string[]`
- `chartTitle`, `chartCaption`, `progress`, `insight`

Chart data is illustrative unless the courseware supplies measured values. The renderer does not infer or calculate missing business metrics.

### Media Gallery · 媒体展览

Generated composition:
- Up to six media cards in a two-column grid.
- Each item can use an image, video-frame, media-card or document-card renderer.

Options:
- `items: [{ id, kind, title, description, text, src, imageUrl, alt, caption, mediaType, duration }]`

`video-frame` displays a static frame or thumbnail. It does not play video. Images are loaded asynchronously from `src` / `imageUrl` / `thumbnail`; if loading fails, the placeholder remains visible.

## 2. Public API

### List templates

```js
SpatialPanelEngine.getPanelPresets();
// or
SpatialPanelTemplates.getPresets();
```

Each record includes `id`, `label`, `description`, `componentKinds` and `implemented`.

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

The result is a plain object. Add it to `SPATIAL_COURSEWARE_CONFIG.panelObjects` and reference it from the parent content object:

```js
contentObjects: [{
  id: 'audio-processing-page',
  label: '音频处理',
  panelIds: ['audio-processing']
}]
```

### Override defaults

The factory merges caller values over template defaults. Supported top-level overrides include:

- `type`, `title`, `description`, `sceneId`, `chapter`
- `transform`, `size`, `layout`, `style`
- `interaction`, `motion`
- `children`: provide a complete custom component tree instead of generated children

For a panel already stored in courseware data, the runtime calls `resolvePanelPreset(panel)` to fill missing size, layout and style values without replacing explicit values.

## 3. Component renderer catalog

The renderer module is loaded before `panel-object-engine.js` and registers specialized CanvasTexture renderers.

| Component kind | Rendering behavior |
|---|---|
| `heading` | Large section title and eyebrow |
| `text` | Wrapped explanatory text |
| `callout` | Accent rail and emphasized explanation |
| `badge` | Filled label / category chip |
| `metric-card` | Large value, unit and supporting text |
| `comparison-card` | Comparison value, description and tags |
| `code-window` / `prompt-card` | Dark code/prompt surface with line numbers |
| `table` / `matrix` | Header and cell grid |
| `chart` | Bar or line chart |
| `waveform` | Sample-based or illustrative waveform |
| `progress` | Percentage and progress bar |
| `image` / `media-card` / `video-frame` | Media frame with optional remote image |
| `timeline-node` | Timeline marker, date and explanation |
| `step-card` | Numbered step and description |

Other registered kinds currently use the shared fallback card renderer. In particular, `geometry`, `device`, `character`, `document-stack` and `assembly-part` do not yet load dedicated 3D assets.

## 4. Data and safety boundaries

- Template factories generate data only; they do not access or mutate the Three.js scene.
- All generated IDs are prefixed with the panel ID. Give each panel a unique ID.
- Template defaults can be overridden by explicit panel configuration.
- Connectors are visual paths; they do not replace semantic relation records.
- Chart and metric values are displayed as supplied. Sample defaults are illustrative.
- Remote images may fail due to network or cross-origin restrictions; a local placeholder is retained.
- A video frame is not a video player.
- The viewer remains presentation-first: no object dragging, text editing or free camera orbit is added.

## 5. Acceptance coverage in V8.5.1

- Five template factories create plain panel data.
- Generated panels pass the panel configuration validator.
- A smoke mount of all five templates produces five panel roots, 23 selectable components and 26 motion clips.
- The main courseware continues to use its existing two panel objects; template examples are available through the factory API for reuse in additional content pages.
- Real-browser visual acceptance across all three camera presets and responsive sizes remains outstanding.
