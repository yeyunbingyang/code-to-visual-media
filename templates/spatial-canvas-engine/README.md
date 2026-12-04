# Spatial Canvas Engine

**Current engine:** V8.5.2 · Nested Panels + Exploded Assembly  
**Compatibility baseline:** V8.4.0  
**Config version:** 1.2.0  
**Runtime:** HTML + CSS + JavaScript + Three.js

Spatial Canvas Engine is a data-driven spatial teaching and visual storytelling template. It separates courseware navigation, content hierarchy, panel composition, semantic relationships, 3D scene objects and motion.

V8.5.2 adds reusable nested panel instances, reference-cycle validation, primitive 3D assembly parts and reversible explode / assemble motion. The presentation-first interaction model is retained: three fixed camera presets, drag-to-pan and wheel zoom. It does not introduce free camera orbit or object editing.

## Preview

### Main integrated courseware

- **Single-file preview:** open `v8.5-integrated-preview.html`. The local data, panel registry, component renderers and panel runtime are embedded. Three.js is loaded from a CDN.
- **Multi-file viewer:** run `start.bat`, or execute:

```bat
py -m http.server 8769 --bind 127.0.0.1
```

Open `http://127.0.0.1:8769/`.

### V8.5.2 nested assembly demo

Open `v8.5.2-nested-assembly-demo.html` through the same local server. It demonstrates:

- Parent panel → nested panel references → component groups → 3D assembly parts.
- Two reusable nested subassemblies.
- Explode, assemble and reset controls.
- Exactly three camera presets: 平视、地面、鸟瞰.
- Drag-to-pan and wheel zoom.
- Object hierarchy selection and focus.

The demo loads the local template, renderer and engine modules plus Three.js from a CDN. Do not open it using `file://`; use the local HTTP server.

## Files

| File | Purpose |
|---|---|
| `index.html` | Main viewer, Three.js scene, navigation, fixed camera views and V8.5.2 runtime integration |
| `courseware-data.js` | Courseware metadata, chapters, content hierarchy, relations and panel data |
| `panel-template-registry.js` | Six semantic panel templates and data-to-panel factory |
| `panel-component-renderers.js` | CanvasTexture renderers and primitive 3D assembly-part renderer |
| `panel-object-engine.js` | Validation, nested panel resolution, layout, selection registration and motion |
| `panel-object.schema.json` | Machine-readable JSON Schema |
| `PANEL_OBJECTS.md` | Panel taxonomy, composition, interaction and motion specification |
| `PANEL_OBJECT_SCHEMA.md` | Panel data contract and schema examples |
| `PANEL_OBJECT_ENGINE.md` | Runtime architecture, APIs and implementation status |
| `PANEL_TEMPLATES.md` | Six reusable template definitions |
| `NESTED_ASSEMBLY.md` | Nested panel and exploded assembly implementation guide |
| `v8.5-integrated-preview.html` | Single-file integrated main viewer |
| `v8.5.2-nested-assembly-demo.html` | Interactive nested assembly demonstration |
| `panel-object-demo.html` | Earlier panel composition concept reference |
| `start.bat` | Windows local preview launcher |

## Six panel templates

| Preset | Purpose |
|---|---|
| `overview` | Heading, summary, tags and key metrics |
| `comparison` | Comparison cards and conclusion |
| `process` | Ordered steps and directional connectors |
| `metrics` | Metrics, charts, progress and insight |
| `media-gallery` | Images, video frames and document cards |
| `exploded-view` | Assembly groups, 3D parts and reversible explode / assemble motion |

Create an assembly panel from data:

```js
const assembly = SpatialPanelEngine.createPanelFromPreset('exploded-view', {
  id: 'drive-module',
  title: '驱动子系统',
  parts: [
    {
      id: 'housing',
      title: '主壳体',
      shape: 'box',
      dimensions: [3.6, 0.62, 2.35],
      position: [0, 0.48, 0],
      explodeOffset: [0, -0.18, 0]
    },
    {
      id: 'rotor',
      title: '转子',
      shape: 'cylinder',
      dimensions: [1.08, 0.72, 1.08],
      position: [0, 1.35, 0],
      explodeOffset: [0, 1.55, 0]
    }
  ]
});
```

## Nested panel references

A parent panel can include a `panel-ref` node pointing to another panel definition. The target panel is instantiated inside the reference node's local position and size. Referenced panels are not rendered again as independent scene roots unless `standalone: true`.

Instance IDs are namespaced, for example:

`drive-module-ref::drive-module-assembly-root::drive-module-part-housing`

This allows one panel definition to be reused by multiple parents without runtime ID collisions. Cyclic references are rejected during validation. Maximum reference nesting depth is eight.

See `NESTED_ASSEMBLY.md` for full configuration and runtime details.

## Reversible assembly motion

A group containing direct child `assembly-part` nodes can register:

- `explode` with trigger `explode`
- `assemble` with trigger `assemble`

The runtime stores each part's assembled position and its local `content.explodeOffset`. Explode interpolates from assembled to exploded positions; assemble interpolates in reverse. Parts without an explicit offset receive a calculated outward offset.

```js
runtime.play('explode');
runtime.play('assemble');
runtime.reset();
```

This is a transform-based presentation animation, not a physics simulation or mechanical constraint solver.

## Preserved capabilities

- Three fixed camera views: 平视、地面（约 45°）、鸟瞰.
- Drag-to-pan and wheel zoom; no free orbit.
- Parent / child / branch content navigation.
- Semantic relation graph and relation layouts.
- Chapter navigation and panel motion.
- Existing V8.4.0 courseware without `panelObjects` remains compatible.

## Current limitations

- Assembly parts use primitive Three.js geometry: box, cylinder, sphere, cone and torus.
- GLB / GLTF import, skeletal animation, mechanical joints and physics constraints are not implemented.
- Explode / assemble targets are direct child assembly parts of a group; deeply nested assembly groups need their own motion clips.
- `video-frame` remains a static thumbnail/frame, not a video player.
- Nested panels are composition instances, not independently editable scene documents.
- Full real-browser visual acceptance across all three camera presets and responsive sizes remains outstanding.

See `PANEL_OBJECT_ENGINE.md`, `PANEL_TEMPLATES.md` and `NESTED_ASSEMBLY.md` for implementation details.
