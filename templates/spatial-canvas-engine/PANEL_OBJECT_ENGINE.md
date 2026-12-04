# Spatial Canvas Engine · V8.5.1 Panel Runtime

**Status:** Integrated panel runtime with five reusable templates and specialized component renderers  
**Config version:** 1.1.0  
**Compatibility baseline:** V8.4.0

## 1. Runtime architecture

The V8.4.0 scene engine remains responsible for the Three.js scene, camera, chapter navigation, content-object tree, relation graph and legacy scene objects. V8.5.1 adds reusable panel templates and component renderers without replacing those systems.

```text
courseware-data.js
  ├── contentObjects
  │     └── panelIds
  ├── panelObjects
  │     ├── Panel Object
  │     ├── Component Objects
  │     └── Motion Clips
  └── relationGraph / relationLayouts

panel-template-registry.js
  ├── five semantic templates
  ├── default size / layout / style
  └── createPanelFromPreset()

panel-component-renderers.js
  └── specialized CanvasTexture renderers

index.html
  ├── existing V8.4 scene and navigation
  ├── existing sceneObjects
  └── SpatialPanelEngine.mount()
        ├── Config Validator
        ├── Layout Engine
        ├── Component Registry
        ├── Panel Renderer
        └── Motion Controller
```

Load order in `index.html`:

1. Three.js r160
2. `courseware-data.js`
3. `panel-template-registry.js`
4. `panel-component-renderers.js`
5. `panel-object-engine.js`
6. Existing V8.4 scene bootstrap

A panel with `sceneId` attaches to the matching existing `sceneObjects[sceneId].group`. Panels without an anchor are created as standalone scene roots.

## 2. Data responsibilities

| Data | Responsibility |
|---|---|
| `contentObjects` | Teaching-page hierarchy, child objects and navigation |
| `contentObjects[].panelIds` | Links a teaching page to one or more panel objects |
| `panelObjects` | Panel container, transform, size, layout, style and children |
| `panelObjects[].children` | Reusable components, nested groups and connector paths |
| `sceneObjects` | Runtime Three.js objects that can be selected and focused |
| `relationGraph` | Semantic object relationships |
| `relationLayouts` | Three-dimensional paths and relationship presentation |

Panel composition does not automatically become left-navigation structure. Navigation remains explicitly defined by `contentObjects`.

## 3. Panel template registry

`panel-template-registry.js` exposes `window.SpatialPanelTemplates`. The main runtime forwards the factory and template list through `window.SpatialPanelEngine`.

Five implemented templates:

| Preset | Default composition |
|---|---|
| `overview` | Heading, summary, up to three metrics and tags |
| `comparison` | Two to four comparison cards and a conclusion callout |
| `process` | Up to six numbered steps and generated connector paths |
| `metrics` | Up to three metrics, a bar/line chart, progress and insight |
| `media-gallery` | Up to six media items in a two-column grid |

Example:

```js
const panel = SpatialPanelEngine.createPanelFromPreset('comparison', {
  id: 'model-comparison',
  title: '模型能力对比',
  items: [
    { id: 'a', label: '模型 A', value: '92', unit: '分', metrics: ['速度 · 高'] },
    { id: 'b', label: '模型 B', value: '88', unit: '分', metrics: ['稳定性 · 高'] }
  ],
  conclusion: '根据目标任务选择合适方案。'
});
```

The factory returns plain data. It does not create Three.js objects or mutate the scene. See `PANEL_TEMPLATES.md` for all options and generated component structures.

## 4. Component registry and renderers

The runtime registers custom renderers from `window.SpatialPanelRenderers`. V8.5.1 includes specialized CanvasTexture rendering for:

- Heading, text, callout, badge and annotation.
- Metric and comparison cards.
- Code windows and prompt cards.
- Table and matrix.
- Bar and line charts.
- Waveforms and progress bars.
- Image, video-frame, media and document cards.
- Numbered step cards and timeline nodes.

Media components accept `content.src`, `content.imageUrl` or `content.thumbnail`. Image loading is asynchronous. If loading fails or cross-origin restrictions prevent drawing, the local placeholder remains.

`video-frame` is a static thumbnail/frame presentation, not a video player. Geometry, device, character, document-stack and assembly-part remain generic card placeholders; dedicated GLB/GLTF rendering is not included.

## 5. Layout engine

Current layout modes:

- `absolute`: use each component's local `layout.position`.
- `grid`: arrange components in rows and columns.
- `split`: arrange components in equal columns.
- `stack`: arrange components along a primary axis.
- `flow`: wrap components into rows.
- `timeline`: arrange components along a horizontal axis.

Component layout supports `position`, `width`, `depth`, `span` and `order`. Position can be `[x,z]` or `[x,y,z]`, relative to the panel anchor.

Template defaults are merged by `resolvePanelPreset(panel)`. Explicit values in courseware data take precedence over defaults.

## 6. Motion controller

Implemented motion presets:

- `rise`
- `fade-in`
- `slide`
- `scale-in`
- `stagger`
- `stack-reveal`
- `draw-line`
- `particle-flow`

Motion clips support `auto` and `chapter-enter` triggers in this pass. The controller exposes play, update, pause, resume and reset. It respects `prefers-reduced-motion` by completing matching clips immediately.

Other schema presets such as `fan-out`, `number-count`, `chart-grow`, `wave-pulse` and `scan-highlight` remain reserved and are not claimed as implemented.

## 7. Public API

```js
const presets = SpatialPanelEngine.getPanelPresets();

const panel = SpatialPanelEngine.createPanelFromPreset('process', {
  id: 'audio-processing',
  title: '音频处理流程',
  steps: [
    { title: '输入', description: '接收音频数据' },
    { title: '分析', description: '提取特征' },
    { title: '识别', description: '生成文本结果' },
    { title: '输出', description: '返回识别内容' }
  ]
});

const validation = SpatialPanelEngine.validateConfig(coursewareConfig);

const runtime = SpatialPanelEngine.mount({
  THREE,
  scene,
  renderer,
  config: coursewareConfig,
  sceneObjects,
  registerSceneObject(id, record) {
    sceneObjects[id] = record;
  }
});

runtime.play('chapter-enter', { chapter: 0 });
runtime.update(performance.now());
runtime.getPanels();
runtime.getObject('panel-audio-input');
runtime.getDiagnostics();
runtime.pause();
runtime.resume();
runtime.reset();
```

The integrated page also exposes:

- `getPanelObjects()`
- `getPanelObjectDiagnostics()`
- `playPanelMotion(trigger, context)`
- `pausePanelMotion()`
- `resumePanelMotion()`

## 8. Compatibility and limitations

- V8.4.0 courseware without `panelObjects` continues through the legacy loading path.
- Existing content navigation, relation graph, chapter camera movement and the three fixed camera views remain in place.
- The current main courseware sample still contains two panel instances; all five templates are available through the factory API for new pages.
- Nested groups render child components. `panel-ref` is validated but nested-panel rendering is deferred.
- The renderer uses 2D CanvasTexture surfaces on 3D cards; it is not yet a full 3D asset pipeline.
- Real video playback, GLB/GLTF models, advanced exploded-view geometry and several advanced motion presets remain future work.
- Full visual browser acceptance across all three camera views and responsive sizes remains outstanding.

## 9. Validation performed

- JavaScript syntax checked for `index.html` inline script and all four local data/template/renderer/runtime modules.
- JSON Schema parses successfully.
- Five template factories generate panel data that passes configuration validation with no errors or warnings.
- Mocked runtime mount of all five templates confirms five panel roots, 23 rendered components and 26 motion clips.
- Existing main courseware configuration remains compatible and its two panel anchors are retained.

A full real-browser visual and interaction test is still required before the pull request is marked ready for review.
