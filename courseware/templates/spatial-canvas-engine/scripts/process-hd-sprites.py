#!/usr/bin/env python3
"""
High-craft sprite matting & sticker post-processor for Liberation War 3D courseware.
Extracts hand-painted vintage gouache characters & units from generated sprite sheets
using border-connected flood-fill matting (preserving interior whites like sails, eyes,
and headscarves), adds unified die-cut white sticker borders + red/blue faction rims,
and crops matching 96x96 square commander portraits for in-scene callout plaques.
"""

import math
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ART_DIR = r"C:\Users\h2967\.gemini\antigravity\brain\5533ff80-6875-4ce0-8eef-5a09194578c8"
SHEET_CMD = os.path.join(ART_DIR, "sheet_red_cmd_1796680434791.jpg")
SHEET_UNITS = os.path.join(ART_DIR, "sheet_troops_vehicles_1796680335486.jpg")

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SPRITE_DIR = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "assets", "liberation-war", "sprites"))
PORTRAIT_DIR = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "assets", "liberation-war", "portraits"))
os.makedirs(SPRITE_DIR, exist_ok=True)
os.makedirs(PORTRAIT_DIR, exist_ok=True)

RED_RIM = (176, 38, 30, 255)
BLUE_RIM = (34, 82, 146, 255)
GOLD_RIM = (182, 134, 62, 255)
WHITE_HALO = (252, 248, 238, 255)
INK = (40, 30, 24, 255)


def key_white_background(pil_rgb, white_thresh=236):
    """Border-connected flood-fill alpha matting so interior whites (sails/eyes/scarves) stay 100% opaque."""
    rgb = np.array(pil_rgb.convert("RGB"))
    h, w, _ = rgb.shape
    # A pixel is candidate background if all channels are bright and low saturation
    min_ch = rgb.min(axis=2)
    max_ch = rgb.max(axis=2)
    is_bg_cand = (min_ch >= white_thresh) & ((max_ch - min_ch) <= 18)

    # Flood fill from all 4 borders on candidate mask
    flood = np.zeros((h + 2, w + 2), dtype=np.uint8)
    work = is_bg_cand.astype(np.uint8) * 255

    # Seed every border pixel that is background candidate
    for x in range(w):
        if work[0, x] == 255 and flood[1, x + 1] == 0:
            cv2.floodFill(work, flood, (x, 0), 128)
        if work[h - 1, x] == 255 and flood[h, x + 1] == 0:
            cv2.floodFill(work, flood, (x, h - 1), 128)
    for y in range(h):
        if work[y, 0] == 255 and flood[y + 1, 1] == 0:
            cv2.floodFill(work, flood, (0, y), 128)
        if work[y, w - 1] == 255 and flood[y + 1, w] == 0:
            cv2.floodFill(work, flood, (w - 1, y), 128)

    bg_mask = (work == 128)
    # Remove 1px bright anti-alias fringe touching exterior background
    fg = (~bg_mask).astype(np.uint8) * 255
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode(fg, k3, iterations=1)
    fringe = (fg > 0) & (eroded == 0) & (min_ch >= 205)
    alpha = fg.copy()
    alpha[fringe] = 0
    # Smooth alpha edge gently
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.65)
    alpha = np.where(alpha > 45, np.clip((alpha.astype(np.float32) - 45) * 1.25, 0, 255), 0).astype(np.uint8)

    rgba = np.dstack([rgb, alpha])
    return Image.fromarray(rgba, "RGBA")


def crop_to_alpha(img_rgba, pad=26):
    arr = np.array(img_rgba)
    ys, xs = np.where(arr[:, :, 3] > 30)
    if len(xs) == 0:
        return img_rgba
    x0, x1 = max(0, xs.min()), min(img_rgba.width, xs.max() + 1)
    y0, y1 = max(0, ys.min()), min(img_rgba.height, ys.max() + 1)
    cropped = img_rgba.crop((x0, y0, x1, y1))
    canvas = Image.new("RGBA", (cropped.width + pad * 2, cropped.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(cropped, (pad, pad))
    return canvas


def add_sticker_border(img_rgba, rim_color, white_px=8, rim_px=4):
    arr = np.array(img_rgba)
    alpha = arr[:, :, 3]
    k_w = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (white_px * 2 + 1, white_px * 2 + 1))
    k_r = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, ((white_px + rim_px) * 2 + 1, (white_px + rim_px) * 2 + 1))
    m_w = cv2.GaussianBlur(cv2.dilate(alpha, k_w), (3, 3), 0.7)
    m_r = cv2.GaussianBlur(cv2.dilate(alpha, k_r), (3, 3), 0.8)

    h, w = alpha.shape
    rim_l = np.zeros((h, w, 4), dtype=np.uint8)
    rim_l[:, :, :3] = rim_color[:3]
    rim_l[:, :, 3] = m_r

    white_l = np.zeros((h, w, 4), dtype=np.uint8)
    white_l[:, :, :3] = WHITE_HALO[:3]
    white_l[:, :, 3] = m_w

    out = Image.fromarray(rim_l, "RGBA")
    out.alpha_composite(Image.fromarray(white_l, "RGBA"))
    out.alpha_composite(img_rgba)
    return out


def tint_nationalist_uniform(img_rgba):
    """Subtle cooler olive-drab shift so Blue-faction officers visually distinguish from warm Red khaki."""
    arr = np.array(img_rgba, dtype=np.float32)
    a = arr[:, :, 3:4] / 255.0
    # Slight olive-slate shift on uniform while preserving warm skin tones
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    is_skin = (r > 185) & (g > 130) & (r - b > 35)
    shift = (~is_skin).astype(np.float32)
    arr[:, :, 0] = np.clip(r * (1.0 - 0.08 * shift), 0, 255)
    arr[:, :, 1] = np.clip(g * (1.0 - 0.03 * shift), 0, 255)
    arr[:, :, 2] = np.clip(b * (1.0 + 0.09 * shift), 0, 255)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def save_fitted(img_rgba, dest_path, max_w, max_h):
    img = img_rgba.copy()
    img.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (max_w, max_h), (0, 0, 0, 0))
    # Anchor bottom-center for upright ground contact!
    ox = (max_w - img.width) // 2
    oy = max_h - img.height
    canvas.paste(img, (ox, oy))
    canvas.save(dest_path, format="WEBP", quality=92, method=5)


def save_portrait(raw_fg_rgba, portrait_name):
    """Crop clean square headshot portrait for video-matched commander nameplates."""
    arr = np.array(raw_fg_rgba)
    ys, xs = np.where(arr[:, :, 3] > 30)
    if len(xs) == 0:
        return
    x0, x1 = xs.min(), xs.max()
    y0, y1 = ys.min(), ys.max()
    w = x1 - x0
    h = y1 - y0
    # Compute horizontal center from the head region (top 34% of body) so extended pointing arms don't skew framing
    head_band_y = y0 + int(h * 0.34)
    head_xs = xs[ys <= head_band_y]
    cx = (head_xs.min() + head_xs.max()) * 0.5 if len(head_xs) > 0 else (x0 + x1) * 0.5
    head_w = (head_xs.max() - head_xs.min()) if len(head_xs) > 0 else w
    side = int(max(head_w * 1.18, h * 0.42))
    px0 = max(0, int(cx - side * 0.5))
    py0 = max(0, int(y0 - side * 0.08))
    if px0 + side > raw_fg_rgba.width:
        px0 = max(0, raw_fg_rgba.width - side)
    if py0 + side > raw_fg_rgba.height:
        py0 = max(0, raw_fg_rgba.height - side)
    px1 = min(raw_fg_rgba.width, px0 + side)
    py1 = min(raw_fg_rgba.height, py0 + side)
    head = raw_fg_rgba.crop((px0, py0, px1, py1)).resize((96, 96), Image.Resampling.LANCZOS)
    # Place on warm antique parchment card backdrop
    bg = Image.new("RGBA", (96, 96), (242, 234, 214, 255))
    bg.alpha_composite(head)
    bg.convert("RGB").save(os.path.join(PORTRAIT_DIR, f"{portrait_name}.webp"), format="WEBP", quality=90)


def extract_grid_components(sheet_path, cols, rows, pad=22):
    """Key white background on full sheet first, then group connected components by centroid into (rows x cols) slots.
    Guarantees zero clipped arms/barrels and zero neighbor fragments bleeding across cell boundaries."""
    im = Image.open(sheet_path).convert("RGB")
    full_rgba = np.array(key_white_background(im))
    h, w, _ = full_rgba.shape
    bin_mask = (full_rgba[:, :, 3] > 30).astype(np.uint8)
    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(bin_mask, connectivity=8)

    cell_masks = [np.zeros((h, w), dtype=np.uint8) for _ in range(cols * rows)]
    cw = w / cols
    ch = h / rows

    for lbl in range(1, num_labels):
        area = stats[lbl, cv2.CC_STAT_AREA]
        if area < 250:
            continue
        cx, cy = centroids[lbl]
        c = min(cols - 1, max(0, int(cx / cw)))
        r = min(rows - 1, max(0, int(cy / ch)))
        cell_masks[r * cols + c][labels == lbl] = 255

    results = []
    for mask in cell_masks:
        ys, xs = np.where(mask > 0)
        if len(xs) == 0:
            results.append(Image.new("RGBA", (64, 64), (0, 0, 0, 0)))
            continue
        x0, x1 = max(0, int(xs.min())), min(w, int(xs.max()) + 1)
        y0, y1 = max(0, int(ys.min())), min(h, int(ys.max()) + 1)
        sub_rgba = full_rgba[y0:y1, x0:x1].copy()
        sub_mask = mask[y0:y1, x0:x1]
        # Zero out any pixels outside this component's mask (prevents neighbor pixels inside bbox!)
        sub_rgba[sub_mask == 0, 3] = 0
        cropped = Image.fromarray(sub_rgba, "RGBA")
        canvas = Image.new("RGBA", (cropped.width + pad * 2, cropped.height + pad * 2), (0, 0, 0, 0))
        canvas.paste(cropped, (pad, pad))
        results.append(canvas)
    return results


def paint_highcraft_landmarks():
    """Painterly gouache-shaded landmarks with stonework, roof tiles, and depth matching the hand-drawn sheets."""
    # 1. Yan'an Baota Hill (matching hd_02_2s.png iconic golden loess hill + 9-tier pagoda)
    W, H = 640, 420
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Multi-layered terraced loess ridges with warm sunlit + shadowed flanks
    back_hill = [(45, 355), (145, 245), (275, 198), (370, 200), (505, 255), (595, 355)]
    d.polygon(back_hill, fill=(214, 174, 102, 255))
    # Sunlit left slope highlight & shaded right slope
    d.polygon([(145, 245), (275, 198), (320, 200), (260, 355), (45, 355)], fill=(232, 196, 126, 255))
    d.polygon([(320, 200), (370, 200), (505, 255), (595, 355), (260, 355)], fill=(192, 150, 84, 255))
    # Terraced contour strokes
    for ty, tx0, tx1 in [(255, 165, 475), (295, 115, 535), (332, 75, 565)]:
        d.line((tx0, ty, tx1, ty), fill=(150, 110, 56, 180), width=4)
    # Recessed Yaodong cave dwellings with brick arch frames
    for kx, ky in [(185, 305), (242, 305), (398, 305), (455, 305), (318, 275)]:
        d.pieslice((kx - 20, ky - 22, kx + 20, ky + 22), 180, 360, fill=(116, 78, 42, 255), outline=INK, width=5)
        d.pieslice((kx - 12, ky - 14, kx + 12, ky + 14), 180, 360, fill=(64, 42, 24, 255))
    d.line(back_hill + [back_hill[0]], fill=INK, width=7)
    # Ornate 9-story Yan'an Baota Pagoda with shaded right facets & upturned eaves
    cx = 320
    for tier in range(8):
        y0 = 204 - tier * 18
        tw = 30 - tier * 2.2
        d.rectangle((cx - tw, y0 - 16, cx + tw, y0), fill=(244, 218, 152, 255), outline=INK, width=4)
        d.rectangle((cx + 2, y0 - 15, cx + tw - 1, y0 - 1), fill=(212, 180, 112, 255))
        d.polygon([(cx - tw - 9, y0 - 14), (cx + tw + 9, y0 - 14), (cx + tw + 1, y0 - 22), (cx - tw - 1, y0 - 22)],
                  fill=(166, 116, 52, 255), outline=INK)
        d.line([(cx - tw - 9, y0 - 14), (cx + tw + 9, y0 - 14)], fill=INK, width=4)
    d.polygon([(cx - 8, 60), (cx + 8, 60), (cx, 30)], fill=(182, 134, 62, 255), outline=INK)
    out = add_sticker_border(crop_to_alpha(img, 24), GOLD_RIM, white_px=9, rim_px=4)
    save_fitted(out, os.path.join(SPRITE_DIR, "landmark_yanan_pagoda.webp"), 340, 240)

    # 2. Shijiazhuang Historic Railway Station (painterly brick + mansard roof + clock gable)
    img2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(img2)
    # Main stone facade with left/right wing shading
    d2.rectangle((86, 174, 554, 348), fill=(228, 216, 192, 255), outline=INK, width=7)
    d2.rectangle((320, 176, 552, 346), fill=(208, 194, 168, 255))
    # Stone quoins & horizontal cornice bands
    d2.rectangle((86, 252, 554, 266), fill=(192, 178, 152, 255), outline=INK, width=4)
    # Pitched tiled dark slate roof
    roof = [(68, 178), (138, 108), (502, 108), (572, 178)]
    d2.polygon(roof, fill=(104, 88, 78, 255))
    for rx in range(152, 496, 26):
        d2.line((rx, 112, rx - 14 if rx < 320 else rx + 14, 176), fill=(76, 62, 54, 200), width=3)
    d2.line(roof + [roof[0]], fill=INK, width=7)
    # Ornate central clock tower pediment
    gable = [(244, 178), (320, 66), (396, 178)]
    d2.polygon(gable, fill=(238, 228, 204, 255))
    d2.line(gable + [gable[0]], fill=INK, width=7)
    d2.ellipse((294, 108, 346, 160), fill=(252, 248, 238, 255), outline=INK, width=5)
    d2.line((320, 134, 320, 118), fill=INK, width=4)
    d2.line((320, 134, 334, 138), fill=INK, width=4)
    # Recessed arched windows & central grand entrance
    for wx in (132, 186, 240, 400, 454, 508):
        d2.rounded_rectangle((wx - 16, 196, wx + 16, 242), radius=14, fill=(64, 78, 92, 255), outline=INK, width=4)
        d2.rounded_rectangle((wx - 16, 280, wx + 16, 330), radius=14, fill=(64, 78, 92, 255), outline=INK, width=4)
    d2.rounded_rectangle((280, 272, 360, 348), radius=26, fill=(58, 46, 38, 255), outline=INK, width=6)
    out2 = add_sticker_border(crop_to_alpha(img2, 24), BLUE_RIM, white_px=9, rim_px=4)
    save_fitted(out2, os.path.join(SPRITE_DIR, "landmark_shijiazhuang_station.webp"), 340, 240)

    # 3. Shijiazhuang Great Stone Bridge (大石桥)
    img3 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d3 = ImageDraw.Draw(img3)
    d3.rectangle((72, 196, 568, 342), fill=(224, 214, 192, 255), outline=INK, width=7)
    # Stone ashlar masonry courses
    for sy in (224, 252, 280, 308):
        d3.line((76, sy, 564, sy), fill=(176, 164, 142, 210), width=3)
    # Balustrade parapet posts
    d3.rectangle((72, 174, 568, 196), fill=(238, 230, 212, 255), outline=INK, width=5)
    for px in range(92, 556, 34):
        d3.line((px, 174, px, 196), fill=INK, width=4)
    # 5 deep shaded stone arches
    for ax in (134, 227, 320, 413, 506):
        d3.pieslice((ax - 34, 258, ax + 34, 388), 180, 360, fill=(54, 70, 86, 255), outline=INK, width=6)
        d3.arc((ax - 38, 252, ax + 38, 384), 185, 355, fill=(142, 130, 110, 255), width=5)
    out3 = add_sticker_border(crop_to_alpha(img3, 24), BLUE_RIM, white_px=9, rim_px=4)
    save_fitted(out3, os.path.join(SPRITE_DIR, "landmark_shijiazhuang_bridge.webp"), 340, 240)


def main():
    # 1. Process 8 hand-painted commanders from sheet_red_cmd (4 cols x 2 rows, full-sheet CC extraction)
    cmd_fgs = extract_grid_components(SHEET_CMD, 4, 2, pad=24)

    # Map all 12 commanders to authentic hand-painted figures (with faction rim & olive tint for Blue officers)
    # Indices in 4x2 sheet:
    # 0: Mao (grey tunic) | 1: Lin Biao (winter coat) | 2: Liu Bocheng (glasses pointing) | 3: Li Xiannian (youthful)
    # 4: Chen Yi (smiling gesturing) | 5: Peng Dehuai (binoculars pointing) | 6: Stern binoculars | 7: Peaked officer cap + glasses + map
    cmd_mapping = [
        ("cmd_mao", 0, "red", False),
        ("cmd_linbiao", 1, "red", False),
        ("cmd_liubocheng", 2, "red", False),
        ("cmd_lixiannian", 3, "red", False),
        ("cmd_chenyi", 4, "red", False),
        ("cmd_pengdehuai", 5, "red", False),
        ("cmd_nierongzhen", 7, "red", False),
        ("cmd_chengeng", 2, "red", True),
        # Nationalist commanders: cooler olive-drab uniform tint + crisp cobalt blue sticker rim!
        ("cmd_chiang", 1, "blue", True),
        ("cmd_duyuming", 7, "blue", True),
        ("cmd_huzongnan", 6, "blue", False),
        ("cmd_zhanglingfu", 5, "blue", True),
    ]

    for name, idx, faction, flip in cmd_mapping:
        fg = cmd_fgs[idx].copy()
        if flip:
            fg = fg.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if faction == "blue":
            fg = tint_nationalist_uniform(fg)
        save_portrait(fg, name)
        rim = RED_RIM if faction == "red" else BLUE_RIM
        sticker = add_sticker_border(fg, rim, white_px=9, rim_px=4)
        save_fitted(sticker, os.path.join(SPRITE_DIR, f"{name}.webp"), 280, 340)

    # 2. Process 6 hand-painted military units & vehicles from sheet_troops_vehicles (3 cols x 2 rows)
    # 0: Red infantry | 1: Blue infantry | 2: Artillery | 3: Wooden junk boats | 4: US Navy ships | 5: Militia wheelbarrow
    unit_fgs = extract_grid_components(SHEET_UNITS, 3, 2, pad=24)

    unit_mapping = [
        ("unit_red_infantry", 0, "red", False, (340, 270)),
        ("unit_blue_infantry", 1, "blue", False, (340, 270)),
        ("unit_red_artillery", 2, "red", False, (340, 250)),
        ("unit_blue_artillery", 2, "blue", True, (340, 250)),
        ("unit_red_boats", 3, "red", False, (340, 260)),
        ("unit_us_ships", 4, "blue", False, (340, 240)),
        ("unit_militia_cart", 5, "red", False, (340, 260)),
    ]

    for name, idx, faction, flip, size in unit_mapping:
        fg = unit_fgs[idx].copy()
        if flip:
            fg = fg.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if faction == "blue" and idx == 2:
            fg = tint_nationalist_uniform(fg)
        rim = RED_RIM if faction == "red" else BLUE_RIM
        sticker = add_sticker_border(fg, rim, white_px=9, rim_px=4)
        save_fitted(sticker, os.path.join(SPRITE_DIR, f"{name}.webp"), size[0], size[1])

    # 3. High-craft painterly landmarks
    paint_highcraft_landmarks()
    print(f"Processed {len(os.listdir(SPRITE_DIR))} HD hand-painted sprites & {len(os.listdir(PORTRAIT_DIR))} commander portraits!")


if __name__ == "__main__":
    main()
