# Spatial Canvas Engine

**Version:** V8.0-F.1  
**Type:** Interactive spatial teaching / visual storytelling template  
**Runtime:** HTML + CSS + JavaScript + Three.js

Spatial Canvas Engine is a reusable 3D canvas template for interactive lessons, visual explanations, and spatial storytelling. It combines a continuous 3D world with fixed camera views, structured navigation, chapter-based storytelling, reusable scene objects, and click-driven interactions.

## Files

| File | Purpose |
|---|---|
| `index.html` | Complete interactive HTML prototype |
| `FUNCTIONS.md` | Full template function manual, concepts, interaction rules, architecture, and implementation boundaries |
| `start.bat` | Windows local preview launcher |

## Preview on Windows

Double-click `start.bat`. The script starts a local Python HTTP server on port `8769` and opens the browser.

Manual start:

```powershell
py -m http.server 8769 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:8769/
```

## Requirements

- A modern browser with WebGL support.
- Python launcher (`py`) for the included Windows preview script.
- Network access on first load because Three.js r160 is loaded from jsDelivr CDN.

## Main Capabilities

- Continuous 3D spatial canvas with ground plane, grid, perspective, and depth cues.
- Three fixed camera views: Front, Ground (45°), and Bird's-eye.
- Pan, zoom, object selection, focus, and camera-history return.
- Chapter, Knowledge, and Components navigation.
- Left, Bottom, Both, and Hidden navigation layouts.
- Scroll narrative and click-through chapter navigation.
- Reusable ground panels, vertical cards, pedestals, 3D geometry, labels, and chapter axis.
- Camera transitions, sound-wave animation, and expandable image cards.

See [FUNCTIONS.md](./FUNCTIONS.md) for the full conceptual and functional specification, including what is implemented now and what remains a future extension.
