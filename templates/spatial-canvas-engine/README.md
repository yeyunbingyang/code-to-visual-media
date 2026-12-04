# Spatial Canvas Engine

**Version:** V8.4.0  
**Type:** Data-driven interactive spatial teaching / visual storytelling template  
**Runtime:** HTML + CSS + JavaScript + Three.js

V8.4.0 separates courseware content and layout data from the rendering engine. Chapters, content-object hierarchy, relationship graph, relation paths, camera start pose and registered scene anchors are maintained in `courseware-data.js`.

## Files

| File | Purpose |
|---|---|
| `index.html` | Three.js renderer, camera, navigation, interaction and animation engine |
| `courseware-data.js` | Courseware metadata, chapters, content objects, relations and layout |
| `COURSEWARE_SCHEMA.md` | Configuration schema and editing guide |
| `FUNCTIONS.md` | Full product and functional specification |
| `start.bat` | Windows local preview launcher |

## Preview on Windows

Double-click `start.bat`. The script starts a local Python HTTP server on port 8769 and opens the browser.

Manual start:

```bat
py -m http.server 8769 --bind 127.0.0.1
```

Open `http://127.0.0.1:8769/`. Keep `index.html` and `courseware-data.js` in the same directory.

## Configurable

- Courseware metadata and initial navigation state.
- Chapter titles, teaching text, order, focus target and camera settings.
- Parent content objects, child components and sub-object branches.
- Relationship types, semantic edges, endpoints and teaching explanations.
- Relation path coordinates, labels, line styles, arrowheads and hubs.
- Initial camera pose and registered panels, modules, cards and chapter axis layout.

## Engine responsibilities

Three.js scene construction, registered component geometry, materials, lighting, raycasting, camera transitions, selection, animation loops and UI behavior remain in `index.html`.

V8.4.0 is data-driven for the current registered scene components; it is not yet a generic 3D scene editor or a GLB/GLTF asset manager.

## Requirements

- A modern browser with WebGL support.
- Python launcher (`py`) for the Windows preview script.
- Network access on first load because Three.js r160 is loaded from jsDelivr CDN.

See `COURSEWARE_SCHEMA.md` for configuration fields and `FUNCTIONS.md` for the complete functional specification.
