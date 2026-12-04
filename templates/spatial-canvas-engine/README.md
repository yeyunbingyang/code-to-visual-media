# Spatial Canvas Engine

**Current engine:** V8.5.0 · Panel Object System integrated  
**Compatibility baseline:** V8.4.0  
**Config version:** 1.1.0  
**Runtime:** HTML + CSS + JavaScript + Three.js

Spatial Canvas Engine is a data-driven spatial teaching and visual storytelling template. It separates courseware content, navigation hierarchy, panel composition, scene objects, semantic relationships and motion configuration.

V8.5.0 adds a reusable panel-object runtime to the existing V8.4.0 engine. The integration is additive: existing content-object navigation, relation graph, chapter camera movement and the three fixed camera views remain in place.

## Files

| File | Purpose |
|---|---|
| `index.html` | Main viewer, Three.js scene, navigation, camera, selection and V8.5 runtime integration |
| `courseware-data.js` | Courseware metadata, chapters, content objects, panel objects, relations and layout |
| `panel-object-engine.js` | Panel validator, layout engine, component registry, panel renderer and motion controller |
| `panel-object.schema.json` | Machine-readable JSON Schema for panel configuration |
| `PANEL_OBJECTS.md` | Panel taxonomy, component kinds, composition, interaction and motion specification |
| `PANEL_OBJECT_SCHEMA.md` | Panel data contract and configuration examples |
| `PANEL_OBJECT_ENGINE.md` | Runtime architecture, API, implementation status and limitations |
| `COURSEWARE_SCHEMA.md` | Existing V8.4 courseware schema and editing guide |
| `FUNCTIONS.md` | Template product and functional specification |
| `panel-object-demo.html` | Standalone panel composition concept preview |
| `start.bat` | Windows local preview launcher |

## Preview

### Integrated V8.5.0 engine

Double-click `start.bat`, or run:

```bat
py -m http.server 8769 --bind 127.0.0.1
```

Open `http://127.0.0.1:8769/`.

Keep `index.html`, `courseware-data.js` and `panel-object-engine.js` in the same directory. Three.js r160 is loaded from a CDN, so the first launch requires network access.

### Standalone panel concept

Open `http://127.0.0.1:8769/panel-object-demo.html` to view the separate five-preset concept demonstration.

### Single-file integrated preview

Open `v8.5-integrated-preview.html` to preview the integrated V8.5.0 engine without needing the two local JavaScript data/runtime files. The file embeds `courseware-data.js` and `panel-object-engine.js`; Three.js is still loaded from the CDN.

## V8.5.0 integrated sample

The main courseware currently integrates two panel objects:

- **音频输入链路** — three step cards and two animated connector paths, attached to the existing audio knowledge panel.
- **模型资料展示** — two media cards and a badge, attached to the existing media gallery panel.

Panel components are registered into the existing scene-object selection and focus system. Selecting a component updates the current inspector with its title, description, parent panel and component ID.

## Object model

- **Content Object:** a special teaching page and navigation parent.
- **Panel Object:** a spatial content container with transform, size, layout and style.
- **Component Object:** reusable content inside a panel.
- **Scene Object:** the actual Three.js object registered for rendering, selection and focus.
- **Relation Edge:** semantic relationship between objects.
- **Motion Clip:** reusable animated behavior with a trigger and timing.

A content object may reference multiple panels through `panelIds`. A panel may contain multiple components or nested groups. Panel-internal composition does not automatically become navigation hierarchy; navigation remains explicitly defined by `contentObjects`.

## Preserved V8.4 capabilities

- Three fixed camera views: 平视、地面（约 45°）、鸟瞰。
- Mouse drag pan and wheel zoom; no free orbit.
- Parent content objects, child components and sub-object branches.
- Relation graph with serial, branch, parallel, dependency and cross-link examples.
- Chapter navigation, object focus, card reveal, sound-wave animation and relation playback.

## Implementation boundary

The integrated runtime currently includes:

- Panel config validation and content-object `panelIds` validation.
- Existing scene-anchor attachment through `sceneId`.
- Shared component registry and reusable card renderer.
- Absolute, grid, split, stack, flow and timeline layout calculations.
- Selectable and focusable panel components.
- `rise`, `fade-in`, `slide`, `scale-in`, `stagger`, `stack-reveal`, `draw-line` and `particle-flow` motion.
- Pause, resume, reset and reduced-motion handling.

Schema support is broader than the current renderer. Dedicated image/video, code, chart, waveform, GLTF, advanced panel-ref rendering and the remaining motion presets are future work. See `PANEL_OBJECT_ENGINE.md` for exact implementation status.

## Compatibility

V8.4.0 courseware without a `panelObjects` array continues to use the original loading and rendering path. The existing `contentObjects`, `relationGraph` and `relationLayouts` are not replaced.
