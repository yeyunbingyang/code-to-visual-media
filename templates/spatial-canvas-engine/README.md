# Spatial Canvas Engine

**Current engine baseline:** V8.4.0  
**Next system specification:** V8.5.0 · Panel Object System  
**Type:** Data-driven interactive spatial teaching / visual storytelling template  
**Runtime:** HTML + CSS + JavaScript + Three.js

V8.4.0 separates courseware content and layout data from the rendering engine. Chapters, content-object hierarchy, relationship graph, relation paths, camera start pose and registered scene anchors are maintained in `courseware-data.js`.

The V8.5.0 work introduces a reusable panel-object model: content pages reference spatial panels; panels contain reusable components and nested groups; composition layouts and motion presets are described as data. The current demo is an isolated preview of the proposed system and does not replace the V8.4.0 production template.

## Files

| File | Purpose |
|---|---|
| `index.html` | V8.4.0 Three.js renderer, camera, navigation, interaction and animation engine |
| `courseware-data.js` | V8.4.0 courseware metadata, chapters, content objects, relations and layout |
| `COURSEWARE_SCHEMA.md` | V8.4.0 configuration schema and editing guide |
| `FUNCTIONS.md` | Current template product and functional specification |
| `PANEL_OBJECTS.md` | V8.5.0 panel object taxonomy, composition, interaction and motion specification |
| `PANEL_OBJECT_SCHEMA.md` | V8.5.0 panel object data contract and examples |\n| `panel-object.schema.json` | Machine-readable JSON Schema for V8.5.0 panel configuration |
| `panel-object-demo.html` | Standalone composite panel-object preview |
| `start.bat` | Windows local preview launcher |

## Preview

### Current V8.4.0 template

Double-click `start.bat`. The script starts a local Python HTTP server on port 8769 and opens the browser.

Manual start:

```bat
py -m http.server 8769 --bind 127.0.0.1
```

Open `http://127.0.0.1:8769/`. Keep `index.html` and `courseware-data.js` in the same directory.

### V8.5.0 panel-object concept preview

Serve this directory with a local HTTP server and open:

```text
http://127.0.0.1:8769/panel-object-demo.html
```

The preview demonstrates five panel presets: overview, comparison, process, metrics and media gallery. It includes panel selection, object inspection, sequential reveal animation, three fixed camera views, pan and zoom.

The demo loads Three.js r160 from jsDelivr, so the first launch requires network access.

## V8.5.0 object model

- **Content Object:** a special teaching page and navigation parent.
- **Panel Object:** a spatial content container with transform, size, layout and style.
- **Component Object:** reusable content inside a panel, such as heading, image, metric or step card.
- **Scene Object:** the actual Three.js object registered for rendering, selection and focus.
- **Relation Edge:** semantic relationship between objects.
- **Motion Clip:** a reusable animated behavior with a trigger and timing.

A content object may reference multiple panels. A panel may contain multiple components or nested groups. Panel-internal composition does not automatically become navigation hierarchy; navigation remains explicitly defined by `contentObjects`.

## Current V8.4.0 capabilities

- Three fixed camera views: front, ground 45°, and bird's-eye.
- Mouse drag pan and wheel zoom; no free orbit.
- Parent content objects, child components and sub-object branches.
- Relationship graph with serial, branch, parallel, dependency and cross-link examples.
- Camera focus, chapter navigation, card reveal, sound-wave pulse and relation playback.

## V8.5.0 implementation boundary

The panel-object documentation and preview define the next data model and interaction direction. They do not claim that the production engine already supports every schema field or preset. Initial implementation should focus on panel containers, reusable components, five panel presets and a shared motion registry.

See `PANEL_OBJECTS.md` for the product specification, `PANEL_OBJECT_SCHEMA.md` for the data contract, and `panel-object.schema.json` for machine validation.