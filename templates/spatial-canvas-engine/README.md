# Spatial Canvas Engine

**Version:** V8.4.0  
**Type:** Data-driven interactive spatial teaching / visual storytelling template  
**Runtime:** HTML + CSS + JavaScript + Three.js

V8.4.0 separates courseware content and layout data from the rendering engine. Chapters, content-object hierarchy, relationship graph, relation paths, camera start pose and registered scene anchors are maintained in `courseware-data.js`.

## Architecture direction

The next architecture direction is panel-first spatial presentation: bird's-eye by default, horizontally arranged panel objects, ordered navigation, panel-to-panel relations, and reusable component / motion objects. See [PANEL_OBJECT_ARCHITECTURE.md](./PANEL_OBJECT_ARCHITECTURE.md). This is a design draft based on the V8.4.0 main branch; it does not claim these changes are implemented.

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

## 空间动效与预览

| 组件 | 触发方式 | 动画行为 |
| --- | --- | --- |
| 图片底座 | 点击底座展开，再次点击收回 | 图片沿插槽升起，两层衬卡依次错开角度，收回时重新叠合 |
| 关系路径 | 在对象树中选择关系示例 | 实线与虚线沿配置的路径展开，有向边的粒子沿曲线从起点移至终点 |
| 关系讲解 | 选择一条边并播放讲解 | 当前边高亮，粒子沿该边移动，镜头聚焦对应端点 |
| 章节镜头 | 在章节讲解模式切换章节 | 镜头沿平滑路径移至章节指定视角，图片章节同时展开卡片 |

在 `index.html` 的 `motion` 中可调整卡片展开速度、连线绘制时长、粒子运行周期和章节镜头时长。路径与组件位置仍由 `courseware-data.js` 定义。系统启用“减少动态效果”时，镜头、卡片和连线直接进入目标状态，方向箭头保留。

## V9.0.0 · Panel-first preview

- [Open online preview]( https://htmlpreview.github.io/?https://github.com/yeyunbingyang/code-to-visual-media/blob/design/panel-first-spatial-canvas/templates/spatial-canvas-engine/previews/v9.0.0-panel-object-preview.html )
- [Interactive HTML prototype](./previews/v9.0.0-panel-object-preview.html)
- [V9.0.0 functional specification](./V9.0.0_PANEL_OBJECT_PREVIEW.md)
- [Project memory and fixed delivery rules](./PROJECT_MEMORY.md)
- [Panel-first architecture](./PANEL_OBJECT_ARCHITECTURE.md)

The preview is an HTML/CSS/JavaScript/SVG concept prototype. It validates horizontal panel ordering, bird's-eye default presentation, navigation, component branches, relation types, pan/zoom and sample motion. It is not yet the final Three.js engine implementation.
