# V8.5.2 · Nested Panel & Exploded Assembly Guide

This document explains the two main V8.5.2 capabilities: reusable nested panel instances and reversible 3D assembly presentation.

## 1. Object hierarchy

The supported composition hierarchy is:

```text
Content Object (teaching page)
└── Panel Object (parent panel)
    ├── Component
    ├── Group
    │   ├── Component
    │   └── Assembly Group
    │       ├── Assembly Part
    │       ├── Assembly Part
    │       └── Assembly Part
    └── Panel Ref
        └── Nested Panel Instance
            └── Group / Component / Panel Ref
```

A `panel-ref` is a reference to a panel definition, not a copy of the source data. The runtime creates a separate scene instance under the parent panel.

## 2. Define reusable sub-panels

Create a panel definition that can be referenced:

```js
const driveModule = {
  id: 'drive-module',
  type: 'ground',
  title: '驱动子系统',
  size: { width: 7.7, height: 0.12, depth: 7.8 },
  layout: { mode: 'absolute' },
  style: { background: '#F4F7F5', accent: '#C18B45' },
  children: [
    {
      id: 'drive-assembly-root',
      kind: 'group',
      title: '驱动装配体',
      layout: { mode: 'absolute', position: [0, 0.285, 0] },
      children: [
        {
          id: 'drive-housing',
          kind: 'assembly-part',
          title: '主壳体',
          content: {
            shape: 'box',
            dimensions: [3.6, 0.62, 2.35],
            explodeOffset: [0, -0.18, 0],
            color: '#718C83'
          },
          layout: { position: [0, 0.48, 0] },
          motion: { enter: [] }
        }
      ]
    }
  ]
};
```

A panel can be referenced more than once. Each instance gets a unique runtime path.

## 3. Reference a sub-panel

Add a `panel-ref` to the parent panel's children:

```js
const mainAssembly = {
  id: 'main-assembly',
  type: 'ground',
  title: '设备总装',
  transform: {
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1]
  },
  size: { width: 17.2, height: 0.18, depth: 9.4 },
  layout: { mode: 'absolute' },
  children: [
    {
      id: 'drive-module-ref',
      kind: 'panel-ref',
      panelId: 'drive-module',
      title: '驱动子系统',
      layout: {
        position: [-4.2, 0.285, 0],
        width: 7.7,
        depth: 7.8
      }
    }
  ]
};
```

Reference options:

| Field | Meaning |
|---|---|
| `id` | Unique reference node ID |
| `kind` | Must be `panel-ref` |
| `panelId` | Target panel definition ID |
| `layout.position` | Local position in the parent panel |
| `layout.width / depth` | Optional nested instance size override |
| `size` | Optional width / height / depth override |
| `style` | Overrides target panel style |
| `transform` | Additional local offset, rotation and scale |
| `motion` | Optional motion clips on the reference container |

Referenced definitions are not independently mounted by default. Use `standalone: true` on the panel definition to also render it as a root panel.

## 4. Nested panel reuse and runtime IDs

Suppose a parent contains:

```js
{ id: 'drive-module-ref', kind: 'panel-ref', panelId: 'drive-module' }
```

and the referenced panel contains:

```js
{ id: 'drive-assembly-root', kind: 'group', children: [
  { id: 'drive-housing', kind: 'assembly-part' }
]}
```

The rendered component instance ID becomes:

`drive-module-ref::drive-assembly-root::drive-housing`

If the same panel definition is referenced again as `drive-module-ref-2`, its component IDs begin with that new instance path. This keeps the runtime objects independent while retaining `sourceId` metadata.

## 5. Reference validation

The validator checks:
- Missing `panelId`.
- Duplicate source IDs.
- Cyclic panel references.
- Maximum nested reference depth of eight.

Example invalid cycle:

```text
panel-a → panel-b → panel-a
```

The validator returns an error similar to:

`Cyclic panel reference detected: panel-a -> panel-b -> panel-a`

The runtime also checks its active reference stack before rendering. A bad reference is skipped rather than recursively rendered.

## 6. Build an exploded assembly

Create an `assembly-part` for each physical-looking part. Geometry is primitive-based in this version.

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

Supported shapes: `box`, `cylinder`, `sphere`, `cone`, `torus`.

- `dimensions` uses width, height and depth.
- `layout.position` is the assembled local position.
- `explodeOffset` is the displacement from the assembled position.
- The part's rest transform is captured before animation starts.

Place the parts as direct children of an assembly `group`.

## 7. Add reversible motion

Attach the motion clips to the group containing the assembly parts:

```js
{
  id: 'drive-assembly-root',
  kind: 'group',
  layout: { mode: 'absolute', position: [0, 0.285, 0] },
  motion: {
    enter: [
      { preset: 'explode', trigger: 'explode', duration: 1250, easing: 'ease-in-out' }
    ],
    emphasis: [
      { preset: 'assemble', trigger: 'assemble', duration: 1050, easing: 'ease-in-out' }
    ]
  },
  children: [ /* assembly-part nodes */ ]
}
```

Call the runtime:

```js
runtime.play('explode');
runtime.play('assemble');
runtime.reset();
```

The same group can be exploded repeatedly and assembled repeatedly. Each action starts from the appropriate rest or exploded transform.

## 8. Run the interactive preview

From this directory:

```bat
py -m http.server 8769 --bind 127.0.0.1
```

Open:

`http://127.0.0.1:8769/v8.5.2-nested-assembly-demo.html`

The demo includes:
- A parent assembly panel with two nested sub-panels.
- A drive mechanism and control unit.
- 11 primitive 3D parts.
- Explode, assemble and reset controls.
- The three fixed views: 平视、地面、鸟瞰.
- Drag-to-pan and wheel zoom.
- A hierarchy list that focuses individual runtime instances.

## 9. Current boundaries

- This is transform-based presentation animation, not a physical simulation.
- No collision detection, joint constraints, gear synchronization or rigid-body physics.
- Only direct child assembly parts are controlled by a group's explode / assemble clip.
- Nested assembly groups need their own motion clips.
- GLB / GLTF import and skeletal animation are future work.
- Panel instances are read-only composition instances; this version does not add a panel editor.
