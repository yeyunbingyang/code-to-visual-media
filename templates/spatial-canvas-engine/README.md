# Spatial Canvas Engine

**Current direction:** Panel-first Spatial Presentation  
**Current prototype:** V9.1.0 · Component / Motion / Panel Object Library  
**Runtime baseline:** HTML + CSS + JavaScript + SVG + Three.js (existing engine)

Spatial Canvas Engine is a visual presentation system centered on high-quality panel objects. It organizes horizontally arranged panels in a bird's-eye-first canvas, with reusable visual components and coordinated motion presets.

The current priority is not data-driven layout or a generic editor. It is to build a curated asset library:

**Visual Components → Motion Presets → Curated Panel Objects**

## Product principles

- Bird's-eye is the default: a readable, PPT-like horizontal presentation.
- Panel objects are the primary units of the final presentation and main navigation.
- Components are reusable visual building blocks inside panel objects.
- Motion presets coordinate actions across multiple components.
- Ground view is reserved for special spatial demonstrations; front view is rarely used.
- The product is for viewing, explaining and presenting—not general-purpose 3D modeling.

## V9.1.0 · Component & Panel Object Library

- [Online preview](https://htmlpreview.github.io/?https://github.com/yeyunbingyang/code-to-visual-media/blob/design/panel-first-spatial-canvas/templates/spatial-canvas-engine/previews/v9.1.0-component-panel-library.html)
- [Interactive HTML prototype](./previews/v9.1.0-component-panel-library.html)
- [Full specification](./V9.1.0_COMPONENT_PANEL_LIBRARY.md)
- [Project memory](./PROJECT_MEMORY.md)
- [Panel-first architecture](./PANEL_OBJECT_ARCHITECTURE.md)

The prototype includes:
- 20 visual components in five categories.
- Six reusable cross-component motion presets.
- Six curated panel-object examples.
- Component inspection, category filtering and motion previews.

This is an interactive HTML concept prototype. It validates the visual asset library and composition direction; it does not claim that all components have been integrated into the production Three.js engine.

## Earlier baseline

V8.4.0 remains the existing main-branch engine baseline. It contains the original Three.js scene, courseware configuration and interaction implementation. The V9 work branch explores the panel-first presentation direction without merging into main.

## Repository

- Repository: yeyunbingyang/code-to-visual-media
- Current work branch: design/panel-first-spatial-canvas
- Do not merge this branch into main without explicit approval.

## Fixed delivery requirements

Every iteration must include:
1. A complete Markdown specification.
2. A standalone, directly runnable HTML prototype attachment.
3. An online preview link, with availability stated honestly.
4. Repository, branch, file paths and commit identifiers.
