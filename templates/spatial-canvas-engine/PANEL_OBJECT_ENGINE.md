# Spatial Canvas Engine · V8.5.0 Panel Runtime

**Status:** Integrated into the main V8.4.0 scene runtime as an additive layer  
**Config version:** 1.1.0  
**Runtime file:** `panel-object-engine.js`

## 1. Runtime architecture

The existing scene engine remains responsible for the Three.js scene, camera, chapter navigation, content-object tree, relation graph and legacy scene objects. V8.5 adds a panel-object layer without replacing those systems.

```text
courseware-data.js
  ├── contentObjects
  │     └── panelIds ──────────────┐
  ├── panelObjects                │
  │     ├── Panel Object           │
  │     │     ├── Component        │
  │     │     ├── Component        │
  │     │     └── Group            │
  │     └── Motion Clips           │
  └── relationGraph / relationLayouts
                                │
index.html                      │
  ├── existing V8.4 scene        │
  ├── existing sceneObjects      │
  └── SpatialPanelEngine.mount ◀─┘
        ├── Config Validator
        ├── Layout Engine
        ├── Component Registry
        ├── Panel Renderer
        └── Motion Controller
```

Load order in `index.html`:

1. Three.js r160
2. `courseware-data.js`
3. `panel-object-engine.js`
4. Existing V8.4 scene bootstrap

A panel with `sceneId` attaches to the matching existing `sceneObjects[sceneId].group`. This allows panels to enrich existing spatial areas without recreating or replacing their base geometry.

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

Panel composition is not automatically added to the left navigation. Navigation remains explicitly defined by `contentObjects`.

## 3. Runtime modules

### Config Validator

Checks panel IDs and component IDs for uniqueness, validates panel types, layout modes, component kinds and motion preset names, and checks every `panelIds` reference. Runtime mounting additionally checks whether a referenced `sceneId` exists.

### Layout Engine

Current layout modes:

- `absolute`: use each component's local `layout.position`.
- `grid`: arrange components in rows and columns.
- `split`: arrange components in equal columns.
- `stack`: arrange components along a primary axis.
- `flow`: wrap components into rows.
- `timeline`: arrange components along a horizontal axis.

Component layout supports `position`, `width`, `depth`, `span` and `order`. A position can be `[x,z]` or `[x,y,z]`, relative to the panel anchor.

### Component Registry

The registry provides a shared rendering entry point and allows custom renderers to be registered. The first runtime pass uses a reusable card renderer for common content kinds and a dedicated path renderer for connectors.

Current visual kinds include heading, text, callout, annotation, badge, legend, image, media-card, document-card, code-window, prompt-card, table, matrix, metric-card, chart, progress, waveform, timeline-node, step-card, input-output, status-node and spatial-object placeholders.

The presence of a kind in the schema does not mean it already has a specialized renderer. Specialized media, chart, waveform, GLTF and geometry renderers remain future work.

### Panel Renderer

- Attaches panels to existing scene anchors through `sceneId`.
- Can create a basic standalone panel container when no anchor is supplied.
- Creates component meshes and text textures from plain data.
- Registers rendered components in the existing `sceneObjects` map.
- Makes components selectable and focusable through the existing pointer and camera system.
- Uses the existing inspector to show component title, description, panel name and component ID.

### Motion Controller

The first runtime pass implements:

- `rise`
- `fade-in`
- `slide`
- `scale-in`
- `stagger`
- `stack-reveal`
- `draw-line`
- `particle-flow`

Other schema presets remain reserved and produce a diagnostic warning rather than pretending to play. Motion clips support `auto` and `chapter-enter` triggers in this pass. The controller exposes play, update, pause, resume and reset. It respects `prefers-reduced-motion` by completing matching clips immediately.

## 4. Public API

The runtime is available as `window.SpatialPanelEngine`.

```js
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

runtime.pause();
runtime.resume();
runtime.reset();

runtime.getPanels();
runtime.getObject('panel-audio-input');
runtime.getDiagnostics();
```

The integrated page exposes these helpers through `window.SpatialCanvasV8`:

- `getPanelObjects()`
- `getPanelObjectDiagnostics()`
- `playPanelMotion(trigger, context)`
- `pausePanelMotion()`
- `resumePanelMotion()`

## 5. Integrated sample data

The current courseware sample uses config version 1.1.0 and integrates two panels:

| Content Object | Panel | Composition |
|---|---|---|
| 音频输入链路 | `panel-audio-summary` | Three step cards and two animated connectors |
| 模型资料展示 | `panel-model-media` | Two media cards and one badge |

The panels attach to the existing `audioPanel` and `galleryPanel` scene anchors. Existing sound-source, barrier, LLM, Claude and Gemini scene objects remain in place.

## 6. Compatibility and limitations

- V8.4.0 courseware without `panelObjects` continues through the existing loader.
- Existing content navigation, three camera presets, pan, zoom and relation playback remain owned by the legacy scene engine.
- The current sample demonstrates two panel objects, not all eight semantic presets.
- Nested groups can render child components; `panel-ref` is validated but its nested-panel rendering is deferred.
- Component kinds currently share a generic visual card renderer except connectors. Dedicated image, video, code, chart, waveform and 3D asset renderers are not included yet.
- `fan-out`, `number-count`, `chart-grow`, `wave-pulse`, `scan-highlight` and other reserved presets are not implemented in this pass.
- The engine remains a viewing and presentation runtime, not a scene editor.

## 7. Validation performed

- JavaScript syntax checked for `index.html`, `courseware-data.js` and `panel-object-engine.js`.
- JSON Schema parsed successfully.
- Panel config validation returned no errors or warnings.
- Both panel anchors and content-object `panelIds` references were checked against the current courseware data.

A full visual browser test is still required for final rendering and interaction acceptance.
