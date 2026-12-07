#!/usr/bin/env python3
"""
Pack assets/liberation-war textures into a compact WebP data-URI JS bundle
(assets/liberation-war/offline-bundle.js) loaded ONLY when the user opens
index.html directly via file:// protocol (where Chrome blocks WebGL TextureLoader
CORS requests on local files). Over http://127.0.0.1:8769/ this file is not loaded.
"""

import base64
import io
import json
import os
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSET_ROOT = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "assets", "liberation-war"))
OUT_JS = os.path.join(ASSET_ROOT, "offline-bundle.js")

# Resize caps for compact offline bundle while keeping crisp visual fidelity
MAX_DIM = {
    "maps/east_asia_base.webp": (2048, 1408, 82, False),
    "maps/rivers_railways_overlay.png": (2048, 1408, 86, False),
    "maps/china_land_mask.png": (1024, 704, 85, False),
    "textures/jigsaw_ao.png": (512, 512, 82, False),
    "textures/jigsaw_normal.png": (512, 512, 86, False),
    "dem/china_height.png": (512, 352, 88, True),
    "dem/shaanbei_loess.webp": (768, 768, 82, False),
    "dem/shaanbei_height.png": (384, 384, 86, True),
    "dem/menglianggu_albedo.webp": (768, 768, 82, False),
    "dem/menglianggu_height.png": (384, 384, 88, True),
    "dem/shijiazhuang_siege.webp": (768, 768, 84, False),
}


def encode_file(rel_path, abs_path):
    img = Image.open(abs_path)
    buf = io.BytesIO()
    if rel_path in MAX_DIM:
        w, h, q, lossless = MAX_DIM[rel_path]
        if img.size != (w, h):
            img = img.resize((w, h), Image.Resampling.LANCZOS)
        if lossless:
            img.save(buf, format="PNG", optimize=True)
            mime = "image/png"
        else:
            img.save(buf, format="WEBP", quality=q, method=5)
            mime = "image/webp"
    else:
        ext = os.path.splitext(abs_path)[1].lower()
        if ext == ".webp":
            with open(abs_path, "rb") as f:
                raw = f.read()
            return "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
        img.save(buf, format="WEBP", quality=86, method=5)
        mime = "image/webp"
    return f"data:{mime};base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def main():
    assets = {}
    for root, _, files in os.walk(ASSET_ROOT):
        for fn in sorted(files):
            if not fn.lower().endswith((".webp", ".png")):
                continue
            abs_p = os.path.join(root, fn)
            rel_p = os.path.relpath(abs_p, ASSET_ROOT).replace("\\", "/")
            assets[rel_p] = encode_file(rel_p, abs_p)

    payload = (
        "/* Auto-generated file:// fallback texture bundle for Liberation War 3D space */\n"
        "window.LIBERATION_WAR_INLINE_ASSETS = "
        + json.dumps(assets, separators=(",", ":"))
        + ";\n"
    )
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write(payload)
    size_kb = os.path.getsize(OUT_JS) / 1024.0
    print(f"Packed {len(assets)} textures into {OUT_JS} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
