# Spatial Canvas Engine

**Version:** V8.1.1  
**Type:** Interactive spatial teaching / visual storytelling template  
**Runtime:** HTML + CSS + JavaScript + Three.js

Spatial Canvas Engine is a reusable 3D courseware template. Each Content Object is a special teaching page composed of reusable components. Navigation follows a three-level hierarchy: parent content object → child component → sub-object branch.

## Files

| File | Purpose |
|---|---|
| index.html | Complete interactive HTML prototype |
| FUNCTIONS.md | Full function manual, content-object model, navigation, relation patterns, and implementation boundaries |
| start.bat | Windows local preview launcher |

## Preview on Windows

Double-click start.bat. The script starts a local Python HTTP server on port 8769 and opens the browser.

Manual start:

    py -m http.server 8769 --bind 127.0.0.1

Then open:

    http://127.0.0.1:8769/

## Content Object Navigation

- Parent content objects represent complete special courseware pages.
- Child objects represent the components and content regions that compose a page.
- Sub-object branches explain the internal structure, state, or knowledge point of a child object.
- The bottom navigation follows the current hierarchy and offers sibling shortcuts.
- Child branches can be expanded or collapsed independently.
- The right panel explains the selected parent, child, or branch.
- Browse mode and chapter playback are separate: browse mode focuses on the object hierarchy; chapter playback shows previous/next chapter controls.

## Object Combination Examples

The prototype includes selectable 3D relationship examples:

1. Serial: A → B → C.
2. Branch: one parent object to multiple child objects.
3. Parallel: multiple sibling objects shown side by side.
4. Dependency: dashed, non-directional links for references or dependencies.
5. Cross-link: crossing dashed links for non-adjacent references.

## Requirements

- A modern browser with WebGL support.
- Python launcher (py) for the included Windows preview script.
- Network access on first load because Three.js r160 is loaded from jsDelivr CDN.

See FUNCTIONS.md for the full product and functional specification, including current implementation boundaries.
