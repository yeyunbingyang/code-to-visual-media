# Spatial Canvas Engine

**Current engine:** V8.5.1 · Panel Template System + Specialized Component Renderers  
**Compatibility baseline:** V8.4.0  
**Config version:** 1.1.0  
**Runtime:** HTML + CSS + JavaScript + Three.js

Spatial Canvas Engine is a data-driven spatial teaching and visual storytelling template. It separates courseware content, navigation hierarchy, panel composition, scene objects, semantic relationships and motion configuration.

V8.5.1 extends the integrated V8.5.0 panel runtime with five reusable panel templates and dedicated visual renderers for common teaching components. The update is additive: the original content-object navigation, relation graph, chapter flow and three fixed camera views remain in place.

## Files

| File | Purpose |
|---|---|
| `index.html` | Main viewer, Three.js scene, navigation, camera, selection and V8.5.1 integration |
| `courseware-data.js` | Courseware metadata, chapters, content objects, panel objects, relations and layout |
| `panel-template-registry.js` | Five semantic panel templates, default tokens and data-to-panel factory |
| `panel-component-renderers.js` | Specialized CanvasTexture renderers for metrics, comparison, code, tables, charts, waveforms and media |
| `panel-object-engine.js` | Panel validator, layout engine, component registry, panel renderer and motion controller |
| `panel-object.schema.json` | Machine-readable JSON Schema for panel configuration |
| `PANEL_OBJECTS.md` | Panel taxonomy, component kinds, composition, interaction and motion specification |
| `PANEL_OBJECT_SCHEMA.md` | Panel data contract and configuration examples |
| `PANEL_OBJECT_ENGINE.md` | Runtime architecture, API, implementation status and limitations |
| `PANEL_TEMPLATES.md` | Five template definitions, generated component structures and API examples |
| `README.md` | Project entry point and preview instructions |
| `panel-object-demo.html` | Earlier standalone panel-composition concept reference |
| `v8.5-integrated-preview.html` | Single-file integrated viewer with data, template registry, renderers and runtime embedded |
| `start.bat` | Windows local preview launcher |

## Preview

### Integrated V8.5.1 engine

Open `v8.5-integrated-preview.html` for a single-file preview. It embeds `courseware-data.js`, `panel-template-registry.js`, `panel-component-renderers.js` and `panel-object-engine.js`. Three.js is still loaded from the CDN, so network access is required.

For the maintainable multi-file version, double-click `start.bat`, or run:

```bat
py -m http.server 8769 --bind 127.0.0.1
```

Open `http://127.0.0.1:8769/`.

Keep all local JavaScript files in this directory. The main viewer loads the data first, then the template registry, component renderers and panel runtime.

### Earlier panel concept

Open `http://127.0.0.1:8769/panel-object-demo.html` to view the original five-preset visual concept. It is a design reference and is not the acceptance test for the V8.5.1 runtime.

## V8.5.1 panel templates

Five reusable templates are registered in `SpatialPanelTemplates`:

| Template | Composition | Main component kinds |
|---|---|---|
| `overview` | Heading, summary, tags and key metrics | heading, text, badge, metric-card |
| `comparison` | Two or more comparison subjects and conclusion | comparison-card, table, callout |
| `process` | Ordered steps and directional connectors | step-card, connector, status-node |
| `metrics` | Metric cards, chart, progress and insight | metric-card, chart, progress, callout |
| `media-gallery` | Images, video frames and document cards | image, video-frame, media-card, document-card |

Create a panel from a preset:

```js
const panel = SpatialPanelEngine.createPanelFromPreset('comparison', {
  id: 'model-comparison',
  title: '模型能力对比',
  items: [
    { id: 'model-a', label: '模型 A', value: '92', unit: '分', metrics: ['速度 · 高'] },
    { id: 'model-b', label: '模型 B', value: '88', unit: '分', metrics: ['稳定性 · 高'] }
  ],
  conclusion: '根据目标任务选择合适方案。'
});
```

The factory returns plain JSON-compatible panel data. It does not mutate the scene. The normal panel runtime remains responsible for rendering, selection, focus and animation.

## Specialized component renderers

V8.5.1 provides distinct visual treatments for:

- **Information:** heading, text, callout, badge and annotation.
- **Comparison and metrics:** comparison-card, metric-card and progress.
- **Technical:** code-window, prompt-card, table and matrix.
- **Data visualization:** bar/line chart and waveform.
- **Media:** image, video-frame, media-card and document-card.
- **Teaching sequence:** step-card and timeline-node.

Images can use `content.src`, `content.imageUrl` or `content.thumbnail`. If a remote image fails to load or cannot be drawn because of cross-origin restrictions, the renderer retains its local placeholder. `video-frame` is a static frame/thumbnail presentation, not a video player.

Geometry, device, character, document-stack and assembly-part are still generic visual placeholders; dedicated GLB/GLTF and 3D asset renderers are not included in this pass.

## Preserved V8.4 capabilities

- Three fixed camera views: 平视、地面（约 45°）、鸟瞰。
- Mouse drag pan and wheel zoom; no free orbit.
- Parent content objects, child components and sub-object branches.
- Relation graph with serial, branch, parallel, dependency and cross-link examples.
- Chapter navigation, object focus, card reveal, sound-wave animation and relation playback.

## Runtime capabilities in V8.5.1

- Panel config validation and `contentObjects[].panelIds` validation.
- Five reusable panel templates with default size, layout and style tokens.
- Data-to-panel factory: `createPanelFromPreset(preset, options)`.
- Existing scene-anchor attachment through `sceneId`.
- Shared component registry with specialized CanvasTexture renderers.
- Layout calculation: absolute, grid, split, stack, flow and timeline.
- Component selection, focus and inspector integration.
- Motion: rise, fade-in, slide, scale-in, stagger, stack-reveal, draw-line and particle-flow.
- Pause/resume/reset API and reduced-motion handling.

## Implementation boundary

The five templates and their data factories are implemented. Dedicated 2D renderers are available for the component kinds listed above. The following remain future work:

- Nested `panel-ref` rendering and cyclic-reference validation.
- Real video playback and media timeline synchronization.
- Dedicated GLB/GLTF, character, device and exploded-view rendering.
- Advanced motion presets such as fan-out, number-count, chart-grow, wave-pulse and scan-highlight.
- Full visual browser acceptance across all camera views and screen sizes.

See `PANEL_OBJECT_ENGINE.md` and `PANEL_TEMPLATES.md` for exact implementation status and API details.

## Compatibility

V8.4.0 courseware without a `panelObjects` array continues to use the original loading and rendering path. Existing `contentObjects`, `relationGraph`, `relationLayouts`, camera presets, pan, zoom and chapter navigation are not replaced.
