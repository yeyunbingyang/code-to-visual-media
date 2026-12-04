# Spatial Canvas Engine · V8.5.2 Runtime

**Status:** Nested panel instances and transform-based exploded assembly implemented  
**Config version:** 1.2.0  
**Compatibility baseline:** V8.4.0

## 1. Runtime architecture

V8.5.2 extends the V8.4 scene engine and V8.5.1 panel runtime. The original viewer remains responsible for scene construction, camera presets, navigation, relation graph and chapter flow.

```text
courseware-data.js
  ├── contentObjects
  │     └── panelIds
  ├── panelObjects
  │     ├── panel definitions
  │     ├── component / group nodes
  │     └── panel-ref instances
  └── relationGraph / relationLayouts

panel-template-registry.js
  ├── six semantic panel templates
  └── createPanelFromPreset()

panel-component-renderers.js
  ├── CanvasTexture component renderers
  └── primitive 3D assembly-part renderer

panel-object-engine.js
  ├── config validation
  ├── panel-reference graph / cycle validation
  ├── layout engine
  ├── nested panel instance resolver
  ├── component registry
  ├── scene object registration
  └── motion controller
```

Load order in `index.html`:

1. Three.js r160
2. `courseware-data.js`
3. `panel-template-registry.js`
4. `panel-component-renderers.js`
5. `panel-object-engine.js`
6. Existing scene bootstrap

## 2. Data responsibilities

| Data | Responsibility |
|---|---|
| `contentObjects` | Teaching-page hierarchy, child objects and navigation |
| `contentObjects[].panelIds` | Links a teaching page to one or more panel definitions |
| `panelObjects` | Panel container, transform, size, layout, style and children |
| `group` node | Logical component grouping and nested component layout |
| `panel-ref` node | Instantiates another panel definition inside a parent panel |
| `assembly-part` node | A primitive 3D part with rest transform and explode offset |
| `sceneObjects` | Runtime Three.js objects available to the existing selection / focus system |
| `relationGraph` | Semantic relationships between content and scene objects |

Panel composition does not automatically create left-navigation items. Navigation remains explicitly defined by `contentObjects`.

## 3. Nested panel references

A panel can reference another panel definition through a child node:

```js
{
  id: 'drive-module-ref',
  kind: 'panel-ref',
  panelId: 'drive-module',
  title: '驱动子系统',
  layout: {
    position: [-3.5, 0.285, 0],
    width: 7.5,
    depth: 7
  },
  style: {
    background: '#F4F7F5',
    accent: '#C18B45'
  }
}
```

The target panel is rendered as an instance inside the reference group:
- The reference node's `layout.position` determines the instance location.
- `layout.width` and `layout.depth` override the target panel size.
- `size` can override the target panel dimensions.
- `style` merges over the target panel style.
- `transform.position` is an additional local offset; rotation and scale are applied to the reference group.
- A non-`group` target receives a nested panel surface. A target of type `group` is a logical container without a board surface.

### Reuse and identity

Referenced panel definitions are embedded by default and are not rendered as independent scene roots. Set `standalone: true` on a target panel if it must also appear as a root panel.

Each nested instance receives a namespaced runtime ID. Example:

`drive-module-ref::drive-module-assembly-root::drive-module-part-housing`

The source definition ID remains available as `sourceId` in runtime metadata. Reusing one definition in two parent locations creates two independent scene instances.

### Safety validation

- Missing target panel IDs are errors.
- Cyclic references are errors, e.g. `panel-a -> panel-b -> panel-a`.
- Maximum reference nesting depth is eight.
- The runtime repeats the cycle/depth guard during rendering to prevent runaway recursion even if invalid data bypasses validation.

## 4. Groups and component hierarchy

A `group` node contains child nodes and can carry its own layout, transform, style, interaction and motion configuration.

```js
{
  id: 'drive-assembly',
  kind: 'group',
  title: '驱动装配体',
  layout: { mode: 'absolute', position: [0, 0.285, 0] },
  children: [
    { id: 'drive-housing', kind: 'assembly-part', ... },
    { id: 'drive-rotor', kind: 'assembly-part', ... }
  ]
}
```

Groups are registered in the runtime metadata and scene-object registry. Component and group IDs in the source configuration must be unique across all panel definitions. Nested instances are namespaced at runtime.

## 5. Primitive 3D assembly parts

The specialized `assembly-part` renderer creates actual Three.js geometry rather than a 2D card texture.

Supported `content.shape` values:

| Shape | Three.js geometry |
|---|---|
| `box` | BoxGeometry |
| `cylinder` | CylinderGeometry |
| `sphere` | SphereGeometry |
| `cone` | ConeGeometry |
| `torus` | TorusGeometry |

Part data:

```js
{
  id: 'drive-rotor',
  kind: 'assembly-part',
  title: '转子组件',
  content: {
    shape: 'cylinder',
    dimensions: [1.08, 0.72, 1.08],
    explodeOffset: [0, 1.55, 0],
    color: '#C18B45',
    metalness: 0.28,
    roughness: 0.42
  },
  layout: { position: [0, 1.35, 0] },
  motion: { enter: [] }
}
```

- `dimensions` is `[width, height, depth]`.
- `layout.position` is the assembled local position.
- `content.explodeOffset` is the local displacement applied when exploded.
- If the offset is omitted, the runtime calculates an outward displacement based on the part position.
- The runtime stores the assembled position before motion so the reset transform remains stable.

## 6. Explode and assemble motion

The motion controller implements two reversible presets:

| Preset | Trigger | Behavior |
|---|---|---|
| `explode` | `explode` | Interpolate direct child assembly parts from rest positions to exploded positions |
| `assemble` | `assemble` | Interpolate the same parts from exploded positions back to rest positions |

Attach both clips to the assembly group:

```js
motion: {
  enter: [
    { preset: 'explode', trigger: 'explode', duration: 1250, easing: 'ease-in-out' }
  ],
  emphasis: [
    { preset: 'assemble', trigger: 'assemble', duration: 1050, easing: 'ease-in-out' }
  ]
}
```

Runtime controls:

```js
runtime.play('explode');
runtime.play('assemble');
runtime.reset();
```

If the opposite action is triggered before the current animation completes, the active clip for that assembly group is cancelled and the new action takes control.

The animation uses transform interpolation. It does not calculate collisions, mechanical constraints, joints, gears or physics. Only direct child `assembly-part` groups of the group carrying the clip are collected; nested assembly groups should carry their own clips.

The runtime honors `prefers-reduced-motion` by completing the requested transform immediately.

## 7. Layout and rendering

Current layout modes:
- `absolute`: use each node's local `layout.position`.
- `grid`: arrange nodes in rows and columns.
- `split`: arrange nodes in equal columns.
- `stack`: arrange nodes along a primary axis.
- `flow`: wrap nodes into rows.
- `timeline`: arrange nodes along a horizontal axis.

Specialized 2D renderers remain available for headings, text, callouts, badges, metrics, comparisons, code, tables, charts, waveforms, progress, media, timeline and steps. Assembly parts use 3D primitives.

## 8. Public API

```js
const presets = SpatialPanelEngine.getPanelPresets();

const panel = SpatialPanelEngine.createPanelFromPreset('exploded-view', {
  id: 'drive-module',
  title: '驱动子系统'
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

runtime.getPanels();
runtime.getObject('drive-module-ref::drive-module-part-housing');
runtime.getDiagnostics();
runtime.play('explode');
runtime.play('assemble');
runtime.pause();
runtime.resume();
runtime.reset();
runtime.destroy();
```

The integrated viewer also exposes:
- `getPanelObjects()`
- `getPanelObjectDiagnostics()`
- `playPanelMotion(trigger, context)`
- `pausePanelMotion()`
- `resumePanelMotion()`

Root panel objects, panel references, groups and individual components are registered in the scene-object registry for selection and focus. Namespaced IDs identify embedded instances.

## 9. Compatibility and limitations

- V8.4.0 courseware without `panelObjects` remains on the legacy path.
- Existing content navigation, relation graph, chapter camera movement and three fixed camera views remain.
- `panel-ref` is now rendered; it is no longer a deferred placeholder.
- Primitive assembly geometry is implemented. GLB/GLTF import, skeletal animation, joints and physics constraints are not.
- Nested panel references are composition instances, not independently editable scene documents.
- Real video playback remains unimplemented; `video-frame` is a static frame/thumbnail.
- Full visual browser acceptance across all three camera views and responsive sizes remains outstanding.

## 10. Validation performed

- JavaScript syntax checked for the engine, template registry, component renderer and main viewer inline script.
- JSON Schema parses successfully.
- All six template factories generate panel data.
- Nested panel reference smoke test confirms one root panel and embedded child panel instances.
- Explode and assemble smoke test confirms parts reach their exploded transforms and return to their exact assembled positions.
- Cyclic reference test rejects `panel-a -> panel-b -> panel-a`.
- Full real-browser visual and pointer interaction acceptance is still required.
