#!/usr/bin/env python3
"""
Generate unified 2.5D vintage paper-cutout sticker sprites for the Liberation War
3D spatial courseware (assets/liberation-war/sprites/*.webp).
Every sprite has crisp ink linework, warm painted shading, a die-cut white
sticker halo, and a red/blue faction outer rim — and can be hot-swapped anytime
by dropping custom PNG/WebP files with the same filenames into sprites/.
"""

import math
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SPRITE_DIR = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "assets", "sprites"))
os.makedirs(SPRITE_DIR, exist_ok=True)

INK = (44, 34, 28, 255)
RED_RIM = (176, 38, 30, 255)
BLUE_RIM = (34, 82, 146, 255)
GOLD_RIM = (182, 134, 62, 255)
WHITE_HALO = (252, 248, 238, 255)


def add_sticker_border(img_rgba, rim_color, white_px=10, rim_px=5):
    """Add authentic die-cut white paper sticker outline + faction rim glow."""
    arr = np.array(img_rgba)
    alpha = arr[:, :, 3]
    k_white = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (white_px * 2 + 1, white_px * 2 + 1))
    k_rim = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, ((white_px + rim_px) * 2 + 1, (white_px + rim_px) * 2 + 1))

    mask_white = cv2.dilate(alpha, k_white)
    mask_rim = cv2.dilate(alpha, k_rim)
    mask_rim = cv2.GaussianBlur(mask_rim, (3, 3), 0.7)
    mask_white = cv2.GaussianBlur(mask_white, (3, 3), 0.5)

    h, w = alpha.shape
    out = np.zeros((h, w, 4), dtype=np.uint8)

    # Layer 1: Faction outer rim
    for c in range(3):
        out[:, :, c] = rim_color[c]
    out[:, :, 3] = mask_rim

    # Layer 2: Die-cut white sticker paper
    white_layer = np.zeros((h, w, 4), dtype=np.uint8)
    for c in range(3):
        white_layer[:, :, c] = WHITE_HALO[c]
    white_layer[:, :, 3] = mask_white

    base = Image.fromarray(out, "RGBA")
    base.alpha_composite(Image.fromarray(white_layer, "RGBA"))
    base.alpha_composite(img_rgba)
    return base


def draw_person(draw, cx, base_y, scale=1.0, faction="red",
                glasses=False, bald=False, greatcoat=False,
                binoculars=False, pointing=False, rifle=False, stride=False):
    """Draw a stylized vintage cartoon soldier/commander at 2x supersampled resolution."""
    s = scale
    coat_col = (176, 152, 118, 255) if faction == "red" else (154, 142, 98, 255)
    coat_dark = (142, 120, 90, 255) if faction == "red" else (120, 110, 74, 255)
    if greatcoat:
        coat_col = (146, 126, 98, 255) if faction == "red" else (130, 116, 82, 255)
    cap_col = (158, 138, 106, 255) if faction == "red" else (126, 118, 84, 255)
    skin = (242, 206, 168, 255)
    boots = (68, 52, 42, 255)
    belt = (96, 66, 44, 255)
    lw = max(3, int(6 * s))

    # Legs & boots
    leg_spread = int(28 * s) if stride else int(18 * s)
    draw.rounded_rectangle((cx - leg_spread - int(16*s), base_y - int(86*s), cx - leg_spread + int(16*s), base_y - int(18*s)),
                           radius=int(8*s), fill=coat_dark, outline=INK, width=lw)
    draw.rounded_rectangle((cx + leg_spread - int(16*s), base_y - int(86*s), cx + leg_spread + int(16*s), base_y - int(18*s)),
                           radius=int(8*s), fill=coat_col, outline=INK, width=lw)
    # Boots
    draw.rounded_rectangle((cx - leg_spread - int(20*s), base_y - int(30*s), cx - leg_spread + int(18*s), base_y),
                           radius=int(8*s), fill=boots, outline=INK, width=lw)
    draw.rounded_rectangle((cx + leg_spread - int(16*s), base_y - int(30*s), cx + leg_spread + int(22*s), base_y),
                           radius=int(8*s), fill=boots, outline=INK, width=lw)

    # Torso / tunic or greatcoat
    torso_top = base_y - int(218 * s)
    torso_bot = base_y - int((64 if greatcoat else 82) * s)
    tw = int(52 * s)
    draw.rounded_rectangle((cx - tw, torso_top, cx + tw, torso_bot), radius=int(18*s), fill=coat_col, outline=INK, width=lw)
    # Center lapel & buttons
    draw.line((cx, torso_top + int(18*s), cx, torso_bot - int(6*s)), fill=INK, width=max(2, int(4*s)))
    # Belt & cross strap
    belt_y = base_y - int(124 * s)
    draw.rectangle((cx - tw + 2, belt_y - int(8*s), cx + tw - 2, belt_y + int(8*s)), fill=belt, outline=INK, width=max(2, int(4*s)))
    draw.line((cx - tw + int(12*s), torso_top + int(8*s), cx + tw - int(12*s), belt_y), fill=belt, width=max(3, int(8*s)))
    # Pockets
    for px in (cx - int(28*s), cx + int(28*s)):
        draw.rounded_rectangle((px - int(14*s), torso_top + int(32*s), px + int(14*s), torso_top + int(58*s)),
                               radius=int(4*s), fill=coat_dark, outline=INK, width=max(2, int(3*s)))

    # Arms
    if pointing:
        # Right arm extended pointing right
        draw.line((cx + tw - int(6*s), torso_top + int(28*s), cx + tw + int(56*s), torso_top + int(18*s)),
                  fill=INK, width=int(26*s))
        draw.line((cx + tw - int(6*s), torso_top + int(28*s), cx + tw + int(52*s), torso_top + int(18*s)),
                  fill=coat_col, width=int(16*s))
        draw.ellipse((cx + tw + int(44*s), torso_top + int(6*s), cx + tw + int(68*s), torso_top + int(30*s)),
                     fill=skin, outline=INK, width=max(2, int(4*s)))
    else:
        draw.rounded_rectangle((cx + tw - int(12*s), torso_top + int(16*s), cx + tw + int(16*s), torso_top + int(98*s)),
                               radius=int(10*s), fill=coat_col, outline=INK, width=lw)
    draw.rounded_rectangle((cx - tw - int(16*s), torso_top + int(16*s), cx - tw + int(12*s), torso_top + int(98*s)),
                           radius=int(10*s), fill=coat_dark, outline=INK, width=lw)

    # Rifle silhouette for infantry
    if rifle:
        draw.line((cx - int(32*s), torso_top + int(76*s), cx + int(68*s), torso_top - int(12*s)),
                  fill=(74, 52, 36, 255), width=max(4, int(10*s)))
        draw.line((cx + int(24*s), torso_top + int(28*s), cx + int(84*s), torso_top - int(26*s)),
                  fill=(62, 66, 70, 255), width=max(3, int(6*s)))

    # Head
    hy = torso_top - int(42 * s)
    hr = int(42 * s)
    draw.ellipse((cx - hr, hy - hr, cx + hr, hy + hr), fill=skin, outline=INK, width=lw)

    # Eyes & expression
    if binoculars:
        draw.rounded_rectangle((cx - int(34*s), hy - int(16*s), cx - int(4*s), hy + int(10*s)),
                               radius=int(6*s), fill=(52, 56, 60, 255), outline=INK, width=max(2, int(4*s)))
        draw.rounded_rectangle((cx + int(4*s), hy - int(16*s), cx + int(34*s), hy + int(10*s)),
                               radius=int(6*s), fill=(52, 56, 60, 255), outline=INK, width=max(2, int(4*s)))
    else:
        for ex in (cx - int(14*s), cx + int(14*s)):
            draw.ellipse((ex - int(4*s), hy - int(6*s), ex + int(4*s), hy + int(4*s)), fill=INK)
        if glasses:
            draw.ellipse((cx - int(26*s), hy - int(14*s), cx - int(2*s), hy + int(10*s)), outline=INK, width=max(2, int(4*s)))
            draw.ellipse((cx + int(2*s), hy - int(14*s), cx + int(26*s), hy + int(10*s)), outline=INK, width=max(2, int(4*s)))
            draw.line((cx - int(2*s), hy - int(2*s), cx + int(2*s), hy - int(2*s)), fill=INK, width=max(2, int(3*s)))
        # Mouth
        draw.arc((cx - int(12*s), hy + int(12*s), cx + int(12*s), hy + int(26*s)), 15, 165, fill=INK, width=max(2, int(4*s)))

    # Military cap (unless bald Chiang)
    if not bald:
        cap_y = hy - int(22 * s)
        draw.rounded_rectangle((cx - hr - int(4*s), cap_y - int(34*s), cx + hr + int(4*s), cap_y + int(6*s)),
                               radius=int(14*s), fill=cap_col, outline=INK, width=lw)
        # Visor brim
        draw.rounded_rectangle((cx - hr + int(4*s), cap_y - int(2*s), cx + hr + int(14*s), cap_y + int(12*s)),
                               radius=int(6*s), fill=(76, 68, 56, 255), outline=INK, width=max(2, int(4*s)))
        # Cap emblem badge
        badge_col = RED_RIM if faction == "red" else (238, 242, 248, 255)
        draw.ellipse((cx - int(7*s), cap_y - int(20*s), cx + int(7*s), cap_y - int(6*s)), fill=badge_col, outline=INK, width=2)


def make_commander_sprite(filename, faction, **kwargs):
    W, H = 512, 640
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    draw_person(d, W // 2, H - 64, scale=1.55, faction=faction, **kwargs)
    rim = RED_RIM if faction == "red" else BLUE_RIM
    out = add_sticker_border(img, rim_color=rim, white_px=14, rim_px=7)
    out = out.resize((256, 320), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_infantry_cluster(filename, faction):
    W, H = 640, 512
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 3 overlapping soldiers in formation
    draw_person(d, 200, 410, scale=1.05, faction=faction, rifle=True, stride=True)
    draw_person(d, 435, 415, scale=1.05, faction=faction, rifle=True, stride=True)
    draw_person(d, 318, 448, scale=1.18, faction=faction, rifle=True, stride=True)
    rim = RED_RIM if faction == "red" else BLUE_RIM
    out = add_sticker_border(img, rim_color=rim, white_px=13, rim_px=6)
    out = out.resize((320, 256), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_artillery(filename, faction):
    W, H = 560, 420
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    body = (92, 98, 86, 255) if faction == "red" else (78, 88, 96, 255)
    # Trail legs
    d.line((130, 325, 290, 255), fill=INK, width=22)
    d.line((130, 325, 290, 255), fill=body, width=12)
    # Gun barrel angled up-right
    d.line((235, 240, 475, 155), fill=INK, width=32)
    d.line((235, 240, 470, 157), fill=(116, 122, 112, 255), width=20)
    # Shield plate
    d.polygon([(270, 165), (322, 165), (312, 275), (260, 275)], fill=body, outline=INK)
    d.line([(270, 165), (322, 165), (312, 275), (260, 275), (270, 165)], fill=INK, width=8)
    # Spoked wheel
    wx, wy, wr = 278, 286, 62
    d.ellipse((wx - wr, wy - wr, wx + wr, wy + wr), fill=(86, 74, 58, 255), outline=INK, width=10)
    d.ellipse((wx - 42, wy - 42, wx + 42, wy + 42), fill=(0, 0, 0, 0), outline=INK, width=6)
    for k in range(6):
        a = k * math.pi / 3
        d.line((wx, wy, wx + int(52 * math.cos(a)), wy + int(52 * math.sin(a))), fill=INK, width=6)
    rim = RED_RIM if faction == "red" else BLUE_RIM
    out = add_sticker_border(img, rim_color=rim, white_px=13, rim_px=6).resize((280, 210), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_boats(filename):
    """Wooden junk sailboats crossing Bohai Sea / Yellow River."""
    W, H = 640, 480
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for bx, by, sc in [(190, 250, 0.85), (410, 260, 0.88), (305, 365, 1.05)]:
        # Hull
        hull = [
            (bx - int(105*sc), by - int(12*sc)),
            (bx + int(105*sc), by - int(16*sc)),
            (bx + int(76*sc), by + int(34*sc)),
            (bx - int(80*sc), by + int(34*sc)),
        ]
        d.polygon(hull, fill=(134, 92, 54, 255), outline=INK)
        d.line(hull + [hull[0]], fill=INK, width=7)
        # Mast & battened Chinese junk sail
        d.line((bx - int(8*sc), by - int(12*sc), bx - int(8*sc), by - int(155*sc)), fill=INK, width=8)
        sail = [
            (bx - int(6*sc), by - int(146*sc)),
            (bx + int(78*sc), by - int(126*sc)),
            (bx + int(88*sc), by - int(32*sc)),
            (bx - int(6*sc), by - int(26*sc)),
        ]
        d.polygon(sail, fill=(246, 236, 210, 255), outline=INK)
        d.line(sail + [sail[0]], fill=INK, width=6)
        for ry in (0.3, 0.55, 0.8):
            y_b = int(by - (140 - ry * 110) * sc)
            d.line((bx - int(4*sc), y_b, bx + int(80*sc), y_b + int(6*sc)), fill=(160, 128, 86, 255), width=4)
    out = add_sticker_border(img, rim_color=RED_RIM, white_px=13, rim_px=6).resize((320, 240), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_us_ships(filename):
    W, H = 640, 420
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for bx, by, sc in [(230, 215, 0.85), (370, 305, 1.0)]:
        hull = [(bx - int(145*sc), by), (bx + int(155*sc), by - int(10*sc)),
                (bx + int(120*sc), by + int(42*sc)), (bx - int(128*sc), by + int(42*sc))]
        d.polygon(hull, fill=(104, 118, 134, 255), outline=INK)
        d.line(hull + [hull[0]], fill=INK, width=7)
        d.rectangle((bx - int(62*sc), by - int(46*sc), bx + int(48*sc), by), fill=(138, 150, 162, 255), outline=INK, width=6)
        d.rectangle((bx - int(18*sc), by - int(84*sc), bx + int(22*sc), by - int(44*sc)), fill=(94, 108, 122, 255), outline=INK, width=6)
    out = add_sticker_border(img, rim_color=BLUE_RIM, white_px=13, rim_px=6).resize((320, 210), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_militia_cart(filename):
    """Yinan civilian support wheelbarrow column."""
    W, H = 640, 460
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Civilian pushing wooden wheelbarrow
    draw_person(d, 210, 390, scale=1.1, faction="red", stride=True)
    # Wheelbarrow frame & grain sacks
    d.ellipse((355, 295, 465, 405), fill=(122, 86, 52, 255), outline=INK, width=9)
    d.ellipse((375, 315, 445, 385), fill=(0, 0, 0, 0), outline=INK, width=5)
    d.rounded_rectangle((285, 240, 425, 325), radius=24, fill=(224, 204, 156, 255), outline=INK, width=7)
    d.rounded_rectangle((315, 200, 415, 265), radius=20, fill=(214, 192, 142, 255), outline=INK, width=7)
    d.line((235, 305, 410, 350), fill=(112, 78, 46, 255), width=14)
    out = add_sticker_border(img, rim_color=RED_RIM, white_px=13, rim_px=6).resize((320, 230), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_yanan_pagoda(filename):
    """Iconic golden Yan'an Baota Hill landmark matching the video's silhouette."""
    W, H = 640, 420
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Layered warm loess hill silhouette
    hill = [(70, 345), (155, 255), (275, 210), (370, 212), (485, 265), (570, 345)]
    d.polygon(hill, fill=(216, 178, 108, 255), outline=INK)
    d.line(hill + [hill[0]], fill=INK, width=7)
    # Cave dwellings (yaodong) arches along hillside
    for kx in (190, 240, 395, 445):
        d.pieslice((kx - 16, 285, kx + 16, 325), 180, 360, fill=(134, 96, 54, 255), outline=INK, width=4)
    # 9-story octagonal pagoda on summit
    cx = 320
    for tier in range(7):
        y0 = 212 - tier * 20
        tw = 30 - tier * 2.5
        d.rectangle((cx - tw, y0 - 18, cx + tw, y0), fill=(242, 216, 148, 255), outline=INK, width=4)
        d.polygon([(cx - tw - 8, y0 - 16), (cx + tw + 8, y0 - 16), (cx + tw, y0 - 24), (cx - tw, y0 - 24)],
                  fill=(182, 134, 62, 255), outline=INK)
    # Spire
    d.polygon([(cx - 8, 72), (cx + 8, 72), (cx, 44)], fill=(182, 134, 62, 255), outline=INK)
    out = add_sticker_border(img, rim_color=GOLD_RIM, white_px=13, rim_px=5).resize((320, 210), Image.Resampling.LANCZOS)
    out.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_shijiazhuang_buildings():
    # 1. Railway station
    W, H = 640, 420
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle((110, 175, 530, 345), fill=(232, 222, 198, 255), outline=INK, width=8)
    d.polygon([(92, 178), (155, 115), (485, 115), (548, 178)], fill=(116, 98, 86, 255), outline=INK)
    d.line([(92, 178), (155, 115), (485, 115), (548, 178), (92, 178)], fill=INK, width=8)
    # Central clock gable
    d.polygon([(255, 175), (320, 78), (385, 175)], fill=(216, 204, 178, 255), outline=INK)
    d.line([(255, 175), (320, 78), (385, 175)], fill=INK, width=7)
    d.ellipse((300, 118, 340, 158), fill=(248, 244, 232, 255), outline=INK, width=5)
    # Arched windows
    for wx in range(155, 500, 56):
        d.rounded_rectangle((wx - 14, 215, wx + 14, 265), radius=12, fill=(76, 86, 96, 255), outline=INK, width=4)
    d.rounded_rectangle((284, 268, 356, 345), radius=24, fill=(68, 56, 48, 255), outline=INK, width=6)
    add_sticker_border(img, rim_color=BLUE_RIM, white_px=12, rim_px=5).resize((320, 210), Image.Resampling.LANCZOS).save(
        os.path.join(SPRITE_DIR, "landmark_shijiazhuang_station.webp"), quality=92
    )

    # 2. Great Stone Bridge (大石桥)
    img2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(img2)
    d2.rectangle((95, 200, 545, 335), fill=(224, 214, 192, 255), outline=INK, width=8)
    # Parapet railing
    for px in range(110, 540, 28):
        d2.rectangle((px, 182, px + 14, 204), fill=(238, 230, 212, 255), outline=INK, width=3)
    # 5 stone bridge arches
    for ax in range(145, 515, 86):
        d2.pieslice((ax - 32, 255, ax + 32, 375), 180, 360, fill=(68, 84, 98, 255), outline=INK, width=6)
    add_sticker_border(img2, rim_color=BLUE_RIM, white_px=12, rim_px=5).resize((320, 210), Image.Resampling.LANCZOS).save(
        os.path.join(SPRITE_DIR, "landmark_shijiazhuang_bridge.webp"), quality=92
    )


def main():
    # Commanders (12 key historical figures)
    make_commander_sprite("cmd_mao.webp", "red", greatcoat=True)
    make_commander_sprite("cmd_chiang.webp", "blue", bald=True, greatcoat=True)
    make_commander_sprite("cmd_linbiao.webp", "red", greatcoat=True)
    make_commander_sprite("cmd_duyuming.webp", "blue", greatcoat=True)
    make_commander_sprite("cmd_liubocheng.webp", "red", glasses=True, pointing=True)
    make_commander_sprite("cmd_chenyi.webp", "red", pointing=True)
    make_commander_sprite("cmd_pengdehuai.webp", "red", pointing=True)
    make_commander_sprite("cmd_huzongnan.webp", "blue", greatcoat=True)
    make_commander_sprite("cmd_zhanglingfu.webp", "blue", binoculars=True)
    make_commander_sprite("cmd_nierongzhen.webp", "red", glasses=True)
    make_commander_sprite("cmd_lixiannian.webp", "red", stride=True)
    make_commander_sprite("cmd_chengeng.webp", "red", glasses=True, stride=True)

    # Troops, artillery, boats, ships, militia
    make_infantry_cluster("unit_red_infantry.webp", "red")
    make_infantry_cluster("unit_blue_infantry.webp", "blue")
    make_artillery("unit_red_artillery.webp", "red")
    make_artillery("unit_blue_artillery.webp", "blue")
    make_boats("unit_red_boats.webp")
    make_us_ships("unit_us_ships.webp")
    make_militia_cart("unit_militia_cart.webp")

    # Landmarks
    make_yanan_pagoda("landmark_yanan_pagoda.webp")
    make_shijiazhuang_buildings()

    # Additional 1948-1949 battle & founding sprites
    make_red_tank("unit_red_tank.webp")
    make_kmt_ship("unit_kmt_ship.webp")
    make_parade_plane("unit_plane_parade.webp")
    make_tiananmen("landmark_tiananmen.webp")
    make_prc_flag("flag_prc.webp")

    print(f"Baked {len(os.listdir(SPRITE_DIR))} 2.5D vintage sticker sprites -> {SPRITE_DIR}")


def make_red_tank(filename):
    """Hero Tank No. 102 ('Gongchen' / 功臣号) vintage sticker sprite."""
    img = Image.new("RGBA", (640, 480), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    olive = (108, 122, 74, 255)
    olive_dark = (74, 86, 52, 255)
    track = (58, 52, 46, 255)
    wheel = (138, 130, 108, 255)
    # Treads
    d.rounded_rectangle((110, 290, 520, 390), radius=42, fill=track, outline=INK, width=8)
    for wx in range(155, 485, 62):
        d.ellipse((wx - 24, 316, wx + 24, 364), fill=wheel, outline=INK, width=5)
        d.ellipse((wx - 8, 332, wx + 8, 348), fill=track)
    # Armored hull
    d.polygon([(125, 296), (170, 232), (465, 232), (515, 296)], fill=olive, outline=INK, width=8)
    d.line((150, 266, 485, 266), fill=olive_dark, width=6)
    # Turret
    d.rounded_rectangle((225, 162, 395, 236), radius=24, fill=olive, outline=INK, width=8)
    d.rounded_rectangle((265, 142, 330, 166), radius=8, fill=olive_dark, outline=INK, width=6)
    # Main gun barrel pointing right
    d.polygon([(390, 186), (558, 178), (558, 198), (390, 206)], fill=olive_dark, outline=INK, width=6)
    # Red star & 102 emblem
    d.ellipse((288, 180, 326, 218), fill=(192, 42, 34, 255), outline=INK, width=4)
    # Red battle pennant
    d.line((252, 146, 252, 96), fill=INK, width=5)
    d.polygon([(252, 98), (320, 114), (252, 130)], fill=(196, 38, 30, 255), outline=INK, width=4)
    final = add_sticker_border(img, RED_RIM, white_px=12, rim_px=6).resize((384, 288), Image.Resampling.LANCZOS)
    final.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_kmt_ship(filename):
    """Cruiser Chongqing / Nationalist naval vessel sticker sprite."""
    img = Image.new("RGBA", (640, 460), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    hull = (120, 134, 148, 255)
    hull_dark = (82, 94, 108, 255)
    deck = (156, 166, 176, 255)
    # Water ripple
    d.ellipse((78, 330, 562, 386), fill=(74, 118, 146, 160))
    # Warship hull
    d.polygon([(95, 286), (545, 286), (512, 354), (126, 354)], fill=hull, outline=INK, width=8)
    d.line((112, 322, 528, 322), fill=hull_dark, width=7)
    # Superstructure & bridge
    d.rectangle((210, 218, 420, 286), fill=deck, outline=INK, width=7)
    d.rectangle((260, 162, 350, 218), fill=hull, outline=INK, width=7)
    # Twin funnels & mast
    d.rectangle((365, 172, 396, 220), fill=hull_dark, outline=INK, width=6)
    d.line((296, 162, 296, 102), fill=INK, width=6)
    d.line((268, 128, 324, 128), fill=INK, width=5)
    # Forward turret
    d.rounded_rectangle((146, 254, 198, 286), radius=10, fill=hull_dark, outline=INK, width=6)
    d.line((150, 266, 104, 254), fill=INK, width=7)
    final = add_sticker_border(img, BLUE_RIM, white_px=12, rim_px=6).resize((384, 276), Image.Resampling.LANCZOS)
    final.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_parade_plane(filename):
    """1949 Founding Ceremony parade aircraft sticker sprite."""
    img = Image.new("RGBA", (560, 420), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    body = (118, 134, 112, 255)
    wing = (94, 110, 90, 255)
    # Fuselage
    d.polygon([(92, 216), (456, 188), (476, 206), (452, 226), (92, 232)], fill=body, outline=INK, width=7)
    # Main wings
    d.polygon([(220, 198), (336, 98), (376, 112), (298, 206)], fill=wing, outline=INK, width=7)
    d.polygon([(224, 224), (324, 318), (366, 304), (298, 218)], fill=wing, outline=INK, width=7)
    # Tail & cockpit
    d.polygon([(92, 214), (132, 148), (162, 154), (134, 218)], fill=wing, outline=INK, width=6)
    d.ellipse((288, 188, 344, 210), fill=(210, 230, 238, 255), outline=INK, width=5)
    # Red star roundels
    d.ellipse((308, 132, 336, 160), fill=(196, 38, 30, 255), outline=INK, width=3)
    d.ellipse((302, 260, 330, 288), fill=(196, 38, 30, 255), outline=INK, width=3)
    final = add_sticker_border(img, GOLD_RIM, white_px=10, rim_px=5).resize((336, 252), Image.Resampling.LANCZOS)
    final.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_tiananmen(filename):
    """Tiananmen Rostrum (天安门城楼) landmark paper-cutout sprite."""
    img = Image.new("RGBA", (760, 520), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    wall_red = (176, 44, 36, 255)
    wall_dark = (138, 30, 26, 255)
    roof_gold = (224, 174, 62, 255)
    roof_shade = (182, 134, 42, 255)
    marble = (242, 236, 222, 255)
    # Crimson base wall
    d.rectangle((70, 288, 690, 444), fill=wall_red, outline=INK, width=8)
    # Five arched gateways
    for gx in (156, 258, 380, 502, 604):
        w_arch = 36 if gx == 380 else 26
        h_arch = 84 if gx == 380 else 66
        d.pieslice((gx - w_arch, 444 - h_arch - w_arch, gx + w_arch, 444 - h_arch + w_arch), 180, 360, fill=(44, 32, 28, 255))
        d.rectangle((gx - w_arch, 444 - h_arch, gx + w_arch, 444), fill=(44, 32, 28, 255))
    # Marble balustrade
    d.rectangle((66, 274, 694, 294), fill=marble, outline=INK, width=6)
    # Upper hall columns
    d.rectangle((146, 198, 614, 276), fill=wall_dark, outline=INK, width=7)
    for cx in range(178, 590, 46):
        d.rectangle((cx - 6, 202, cx + 6, 274), fill=wall_red, outline=INK, width=3)
    # Double-eave imperial golden roofs
    d.polygon([(112, 204), (156, 162), (604, 162), (648, 204)], fill=roof_gold, outline=INK, width=7)
    d.polygon([(156, 162), (218, 102), (542, 102), (604, 162)], fill=roof_gold, outline=INK, width=8)
    d.line((216, 104, 544, 104), fill=roof_shade, width=10)
    # Red lanterns & central portrait plaque
    d.rectangle((352, 304, 408, 358), fill=(246, 232, 204, 255), outline=GOLD_RIM, width=5)
    for lx in (130, 210, 290, 470, 550, 630):
        d.ellipse((lx - 11, 206, lx + 11, 228), fill=(224, 44, 32, 255), outline=GOLD_RIM, width=3)
    final = add_sticker_border(img, GOLD_RIM, white_px=12, rim_px=6).resize((456, 312), Image.Resampling.LANCZOS)
    final.save(os.path.join(SPRITE_DIR, filename), quality=92)


def make_prc_flag(filename):
    """Five-star Red Flag (五星红旗) crisp texture."""
    img = Image.new("RGBA", (360, 240), (206, 34, 28, 255))
    d = ImageDraw.Draw(img)
    gold = (250, 216, 58, 255)

    def draw_star(cx, cy, r_out, angle_deg=0):
        pts = []
        r_in = r_out * 0.382
        for i in range(10):
            a = math.radians(-90 + angle_deg + i * 36)
            r = r_out if i % 2 == 0 else r_in
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
        d.polygon(pts, fill=gold)

    draw_star(68, 66, 32, 0)
    for sx, sy, ang in [(122, 34, 22), (142, 60, 45), (140, 94, 0), (118, 118, 22)]:
        draw_star(sx, sy, 11, ang)
    img.save(os.path.join(SPRITE_DIR, filename), quality=95)


if __name__ == "__main__":
    main()
