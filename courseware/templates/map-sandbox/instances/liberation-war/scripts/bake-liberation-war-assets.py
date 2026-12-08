#!/usr/bin/env python3
"""
Offline asset baker for the Liberation War (1945-1948) 3D Spatial Courseware.
Combines Natural Earth GeoJSON vectors + AWS Mapzen Terrarium SRTM DEM tiles
to bake conformal Web-Mercator maps, real hillshade/heightmaps, interlocking
jigsaw-puzzle normal/AO textures, 1945-1948 historical railways, and 8-stage
organic territory control masks.
"""

import json
import math
import os
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# ---------------- CONFIGURATION ----------------
DEFAULT_CACHE = r"C:\Users\h2967\.gemini\antigravity\brain\5533ff80-6875-4ce0-8eef-5a09194578c8\scratch\gis_cache"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "assets"))

# Conformal Web Mercator bounds covering ALL of China + East Asia neighbors
LON_MIN, LON_MAX = 72.0, 148.0
LAT_MIN, LAT_MAX = 15.0, 55.5

W_BASE, H_BASE = 3200, 2200
W_MASK, H_MASK = 1600, 1100
W_TERR, H_TERR = 1024, 704

CHINA_ISO = {"CHN", "TWN", "HKG", "MAC"}


def merc_y(lat_deg):
    lat_rad = math.radians(max(-85.0, min(85.0, lat_deg)))
    return (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0


MERC_X0 = (LON_MIN + 180.0) / 360.0
MERC_X1 = (LON_MAX + 180.0) / 360.0
MERC_Y0 = merc_y(LAT_MAX)  # North (top)
MERC_Y1 = merc_y(LAT_MIN)  # South (bottom)


def lonlat_to_px(lon, lat, w, h):
    u = ((lon + 180.0) / 360.0 - MERC_X0) / (MERC_X1 - MERC_X0)
    v = (merc_y(lat) - MERC_Y0) / (MERC_Y1 - MERC_Y0)
    return u * w, v * h


def deg2tile(lat_deg, lon_deg, zoom):
    n = 2.0 ** zoom
    xtile = int((lon_deg + 180.0) / 360.0 * n)
    ytile = int(merc_y(lat_deg) * n)
    return xtile, ytile


def stitch_terrarium_dem(tile_dir, zoom, lon0, lat0, lon1, lat1, out_w, out_h):
    """Stitch AWS Terrarium PNG tiles into an elevation float32 grid (meters)."""
    x0, y1 = deg2tile(lat0, lon0, zoom)
    x1, y0 = deg2tile(lat1, lon1, zoom)
    nx, ny = (x1 - x0 + 1), (y1 - y0 + 1)
    mosaic = np.zeros((ny * 256, nx * 256), dtype=np.float32)

    for tx in range(x0, x1 + 1):
        for ty in range(y0, y1 + 1):
            p = os.path.join(tile_dir, f"{tx}_{ty}.png")
            if not os.path.exists(p):
                continue
            rgb = np.array(Image.open(p).convert("RGB"), dtype=np.float32)
            # Mapzen Terrarium formula: (R * 256 + G + B / 256) - 32768
            elev = (rgb[:, :, 0] * 256.0 + rgb[:, :, 1] + rgb[:, :, 2] / 256.0) - 32768.0
            ox = (tx - x0) * 256
            oy = (ty - y0) * 256
            mosaic[oy:oy + 256, ox:ox + 256] = elev

    # Crop exact Web Mercator bounding box inside mosaic
    n = 2.0 ** zoom
    fx0 = ((lon0 + 180.0) / 360.0 * n - x0) * 256.0
    fx1 = ((lon1 + 180.0) / 360.0 * n - x0) * 256.0
    fy0 = (merc_y(lat1) * n - y0) * 256.0
    fy1 = (merc_y(lat0) * n - y0) * 256.0

    ix0 = max(0, min(mosaic.shape[1] - 2, int(round(fx0))))
    ix1 = max(ix0 + 1, min(mosaic.shape[1], int(round(fx1))))
    iy0 = max(0, min(mosaic.shape[0] - 2, int(round(fy0))))
    iy1 = max(iy0 + 1, min(mosaic.shape[0], int(round(fy1))))

    cropped = mosaic[iy0:iy1, ix0:ix1]
    return cv2.resize(cropped, (out_w, out_h), interpolation=cv2.INTER_CUBIC)


def compute_hillshade(elev, z_factor=0.0022, azimuth_deg=315.0, altitude_deg=42.0):
    """Multi-directional vintage cartographic hillshade in [0, 1]."""
    dy, dx = np.gradient(elev * z_factor)
    slope = np.pi / 2.0 - np.arctan(np.hypot(dx, dy))
    aspect = np.arctan2(-dx, dy)

    def shade(az, alt):
        az_r = math.radians(az)
        alt_r = math.radians(alt)
        s = np.sin(alt_r) * np.sin(slope) + np.cos(alt_r) * np.cos(slope) * np.cos(az_r - aspect)
        return np.clip(s, 0.0, 1.0)

    # Blend NW key light + W secondary light for richer gully/ridge legibility
    h1 = shade(azimuth_deg, altitude_deg)
    h2 = shade(azimuth_deg - 45.0, altitude_deg + 10.0)
    hs = 0.68 * h1 + 0.32 * h2
    return np.clip(hs, 0.0, 1.0)


def draw_geojson_polygons(canvas, features, w, h, color, outline=None, thickness=1, filter_fn=None):
    for feat in features:
        if filter_fn and not filter_fn(feat):
            continue
        geom = feat.get("geometry")
        if not geom:
            continue
        gtype = geom["type"]
        polys = geom["coordinates"] if gtype == "MultiPolygon" else [geom["coordinates"]]
        for poly in polys:
            if not poly:
                continue
            outer = poly[0]
            pts = np.array([lonlat_to_px(lon, lat, w, h) for lon, lat in outer], dtype=np.int32)
            if len(pts) < 3:
                continue
            cv2.fillPoly(canvas, [pts], color, lineType=cv2.LINE_AA)
            if outline is not None:
                cv2.polylines(canvas, [pts], True, outline, thickness=thickness, lineType=cv2.LINE_AA)


def draw_geojson_lines(canvas, features, w, h, color, thickness=2, min_scalerank=None):
    for feat in features:
        props = feat.get("properties") or {}
        if min_scalerank is not None:
            sr = props.get("scalerank", 10)
            if sr is not None and sr > min_scalerank:
                continue
        geom = feat.get("geometry")
        if not geom:
            continue
        gtype = geom["type"]
        lines = geom["coordinates"] if gtype == "MultiLineString" else [geom["coordinates"]]
        for line in lines:
            if len(line) < 2:
                continue
            pts = np.array([lonlat_to_px(lon, lat, w, h) for lon, lat in line], dtype=np.int32)
            cv2.polylines(canvas, [pts], False, color, thickness=thickness, lineType=cv2.LINE_AA)


def draw_railway_sleeper_line(canvas, coords_lonlat, w, h, width_outer=3, dash_px=7):
    """Draw refined vintage railway track (delicate dark bed + crisp cream sleepers matching video)."""
    pts = [lonlat_to_px(lon, lat, w, h) for lon, lat in coords_lonlat]
    sampled = []
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        dist = math.hypot(x1 - x0, y1 - y0)
        steps = max(1, int(dist / 2.0))
        for s in range(steps):
            t = s / steps
            sampled.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    sampled.append(pts[-1])
    arr = np.array(sampled, dtype=np.int32)
    # Soft rail drop shadow
    cv2.polylines(canvas, [arr], False, (24, 21, 18, 125), thickness=width_outer + 2, lineType=cv2.LINE_AA)
    # Crisp dark railbed
    cv2.polylines(canvas, [arr], False, (36, 31, 26, 240), thickness=width_outer, lineType=cv2.LINE_AA)
    # Delicate alternating warm-cream sleeper dashes
    accum = 0.0
    for i in range(len(sampled) - 1):
        p0, p1 = sampled[i], sampled[i + 1]
        seg = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        if int(accum // dash_px) % 2 == 0:
            cv2.line(
                canvas,
                (int(round(p0[0])), int(round(p0[1]))),
                (int(round(p1[0])), int(round(p1[1]))),
                (236, 224, 192, 235),
                thickness=max(1, width_outer - 2),
                lineType=cv2.LINE_AA,
            )
        accum += seg


def draw_compass_rose(img_rgba, cx, cy, radius=95):
    draw = ImageDraw.Draw(img_rgba)
    col_main = (165, 184, 174, 105)
    col_soft = (165, 184, 174, 60)
    # Outer rings
    draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=col_soft, width=2)
    draw.ellipse((cx - radius * 0.72, cy - radius * 0.72, cx + radius * 0.72, cy + radius * 0.72), outline=col_soft, width=1)
    # 8-point compass star
    for k in range(8):
        ang = math.radians(k * 45 - 12)  # Slight historical map tilt
        r_tip = radius * (1.08 if k % 2 == 0 else 0.70)
        r_mid = radius * 0.16
        tip = (cx + r_tip * math.sin(ang), cy - r_tip * math.cos(ang))
        left = (cx + r_mid * math.sin(ang - 0.35), cy - r_mid * math.cos(ang - 0.35))
        right = (cx + r_mid * math.sin(ang + 0.35), cy - r_mid * math.cos(ang + 0.35))
        draw.polygon([(cx, cy), left, tip], fill=col_main)
        draw.polygon([(cx, cy), right, tip], fill=col_soft)


def bake_jigsaw_textures(out_dir, size=1024, cells=6):
    """
    Generate seamlessly tileable curved interlocking jigsaw-puzzle normal + AO maps.
    Uses smooth Bezier-like tab bumps along every horizontal and vertical edge.
    """
    seam = np.zeros((size, size), dtype=np.float32)
    cell = size / cells
    rng = np.random.default_rng(1945)

    def draw_wavy_edge(p0, p1, flip_sign, vertical=False):
        ts = np.linspace(0.0, 1.0, 96)
        pts = []
        for t in ts:
            # Base linear position
            x = p0[0] + (p1[0] - p0[0]) * t
            y = p0[1] + (p1[1] - p0[1]) * t
            # Classic jigsaw tab profile centered at t=0.5 (neck pinch + round head)
            d = (t - 0.5) / 0.16
            tab = math.exp(-d * d * 1.15) * 0.21 * cell - 0.055 * cell * math.exp(-((abs(t - 0.5) - 0.14) / 0.065) ** 2)
            # Slight organic curve so pieces feel hand-cut
            curve = 0.018 * cell * math.sin(t * math.pi)
            offset = flip_sign * (tab + curve)
            if vertical:
                x += offset
            else:
                y += offset
            pts.append((x, y))

        # Draw wrapped across tile boundaries for seamless tiling
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                arr = np.array([(int(round(px + ox)), int(round(py + oy))) for px, py in pts], dtype=np.int32)
                if arr[:, 0].max() < -10 or arr[:, 0].min() > size + 10:
                    continue
                if arr[:, 1].max() < -10 or arr[:, 1].min() > size + 10:
                    continue
                cv2.polylines(seam, [arr], False, 1.0, thickness=3, lineType=cv2.LINE_AA)

    for r in range(cells):
        for c in range(cells):
            sgn_h = 1.0 if ((r + c) % 2 == 0) else -1.0
            sgn_v = -1.0 if ((r * 3 + c) % 2 == 0) else 1.0
            draw_wavy_edge((c * cell, r * cell), ((c + 1) * cell, r * cell), sgn_h, vertical=False)
            draw_wavy_edge((c * cell, r * cell), (c * cell, (r + 1) * cell), sgn_v, vertical=True)

    # Smooth groove heightfield (1.0 flat top, dipping to 0.0 inside cut groove)
    groove = cv2.GaussianBlur(seam, (7, 7), 1.35)
    groove = np.clip(groove / max(1e-5, groove.max()), 0.0, 1.0)
    height = 1.0 - groove

    # Tangent-space normal map from wrapped heightfield
    padded = np.pad(height, 1, mode="wrap")
    gx = (padded[1:-1, 2:] - padded[1:-1, :-2]) * 0.5
    gy = (padded[2:, 1:-1] - padded[:-2, 1:-1]) * 0.5
    strength = 6.2
    nx = -gx * strength
    ny = gy * strength
    nz = np.ones_like(height)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack([
        (nx / norm * 0.5 + 0.5) * 255.0,
        (ny / norm * 0.5 + 0.5) * 255.0,
        (nz / norm * 0.5 + 0.5) * 255.0,
    ], axis=-1).astype(np.uint8)

    ao = np.clip((1.0 - groove * 0.52) * 255.0, 0, 255).astype(np.uint8)
    # Add subtle vintage archival paper grain into AO
    noise = rng.normal(0.0, 5.0, (size, size)).astype(np.float32)
    ao = np.clip(ao.astype(np.float32) + noise, 0, 255).astype(np.uint8)

    Image.fromarray(normal_rgb, "RGB").save(os.path.join(out_dir, "jigsaw_normal.png"))
    Image.fromarray(ao, "L").save(os.path.join(out_dir, "jigsaw_ao.png"))
    print("Baked jigsaw_normal.png & jigsaw_ao.png")


def bake_territory_stages(china_mask_small, out_dir):
    """
    Bake 8 historical territory control masks (1024x704) faithful to the video's
    1945.08 -> 1948.04 progression:
      R channel = Liberated area (CPC / PLA)
      B channel = Nationalist (KMT) area
      G channel = Japanese-occupied / Soviet-held Northeast neutral parchment area
    """
    w, h = W_TERR, H_TERR
    mask_f = cv2.resize(china_mask_small, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0

    # Multi-scale organic domain warp so war-map frontlines are crisp & naturally jagged (not blurry balls!)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rng = np.random.default_rng(1947)
    n1 = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (h // 10, w // 10)).astype(np.float32), (9, 9), 2.4), (w, h), interpolation=cv2.INTER_CUBIC)
    n2 = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (h // 10, w // 10)).astype(np.float32), (9, 9), 2.4), (w, h), interpolation=cv2.INTER_CUBIC)
    f1 = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (h // 3, w // 3)).astype(np.float32), (5, 5), 1.2), (w, h), interpolation=cv2.INTER_CUBIC)
    f2 = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (h // 3, w // 3)).astype(np.float32), (5, 5), 1.2), (w, h), interpolation=cv2.INTER_CUBIC)
    map_x = np.clip(xx + n1 * 13.0 + f1 * 4.2, 0, w - 1).astype(np.float32)
    map_y = np.clip(yy + n2 * 13.0 + f2 * 4.2, 0, h - 1).astype(np.float32)

    def paint_blobs(blobs):
        layer = np.zeros((h, w), dtype=np.float32)
        for item in blobs:
            if item[0] == "poly":
                pts = np.array([lonlat_to_px(lon, lat, w, h) for lon, lat in item[1]], dtype=np.int32)
                cv2.fillPoly(layer, [pts], 1.0, lineType=cv2.LINE_AA)
            elif item[0] == "ellipse":
                lon, lat, rx, ry, ang = item[1]
                cx, cy = lonlat_to_px(lon, lat, w, h)
                cv2.ellipse(layer, (int(cx), int(cy)), (int(rx), int(ry)), ang, 0, 360, 1.0, -1, lineType=cv2.LINE_AA)
        warped = cv2.remap(layer, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        # Crisp cartographic edge (smoothstep over narrow band instead of wide airbrush blur!)
        soft = cv2.GaussianBlur(warped, (5, 5), 1.0)
        return np.clip((soft - 0.36) / 0.24, 0.0, 1.0)

    # Reusable regional polygons (lon, lat)
    NE_ALL = ("poly", [(118.0, 53.5), (135.2, 48.5), (131.5, 42.3), (124.2, 39.8), (121.0, 39.0), (119.8, 40.2), (117.5, 42.5), (115.0, 48.0)])
    NE_NORTH = ("poly", [(118.0, 53.5), (135.2, 48.5), (131.5, 42.3), (126.5, 42.0), (124.0, 44.2), (120.5, 43.8), (117.5, 44.5), (115.0, 48.0)])
    NE_MOST = ("poly", [(118.0, 53.5), (135.2, 48.5), (131.5, 42.3), (124.5, 39.8), (122.0, 39.2), (119.5, 40.3), (117.2, 42.2), (115.0, 48.0)])
    CORRIDOR_JINZHOU_CC = ("poly", [(120.0, 40.2), (122.5, 40.5), (124.5, 41.7), (126.2, 43.9), (125.0, 44.3), (122.8, 42.2), (119.6, 41.0)])
    SHAANBEI = ("ellipse", (109.6, 36.8, 28, 22, -12))
    JINCHAJI = ("ellipse", (114.6, 39.4, 34, 24, -10))
    JINJILUYU = ("ellipse", (114.8, 36.4, 36, 26, 8))
    SHANDONG = ("ellipse", (118.8, 36.2, 38, 20, -8))
    SUZHONG = ("ellipse", (119.8, 33.2, 24, 18, -18))
    ZHONGYUAN = ("ellipse", (114.4, 31.8, 16, 11, -5))
    DABIE_RED = ("ellipse", (115.4, 31.3, 22, 16, -15))
    YUXI_RED = ("ellipse", (112.4, 34.1, 20, 15, 0))
    HUABEI_CONNECTED = ("poly", [(107.8, 35.8), (109.0, 39.5), (113.5, 41.5), (119.8, 41.2), (122.6, 37.3), (120.5, 33.2), (116.5, 34.3), (113.0, 35.0)])
    NORTH_VAST = ("poly", [(107.5, 35.2), (108.5, 40.8), (115.0, 43.0), (120.0, 41.0), (122.7, 37.3), (121.0, 32.5), (116.5, 33.8), (111.5, 33.8)])
    OCCUPIED_1945 = ("poly", [(110.5, 40.5), (122.5, 39.0), (122.0, 30.0), (118.5, 24.5), (113.0, 22.0), (111.0, 26.0), (112.0, 31.5), (110.0, 35.0)])

    # Small blue island pockets (cities held by KMT inside red seas)
    def punch_blue_dots(red_arr, blue_arr, city_list):
        for lon, lat, rpx in city_list:
            cx, cy = lonlat_to_px(lon, lat, w, h)
            tmp = np.zeros((h, w), dtype=np.float32)
            cv2.circle(tmp, (int(cx), int(cy)), rpx, 1.0, -1, lineType=cv2.LINE_AA)
            tmp = cv2.GaussianBlur(tmp, (7, 7), 1.8)
            red_arr = np.clip(red_arr * (1.0 - tmp), 0.0, 1.0)
            blue_arr = np.clip(blue_arr + tmp, 0.0, 1.0)
        return red_arr, blue_arr

    stages_spec = [
        # 0: 1945.08.15 Japan surrenders — scattered red liberated bases, neutral occupied east & Soviet NE, blue west/south
        ("stage_0", [SHAANBEI, ("ellipse", (114.4, 39.3, 24, 16, 0)), ("ellipse", (114.6, 36.6, 22, 16, 5)),
                     ("ellipse", (118.8, 36.4, 24, 14, -8)), ("ellipse", (119.5, 33.4, 16, 12, -12)), ZHONGYUAN],
         [NE_ALL, OCCUPIED_1945], []),

        # 1: 1945.10.30 Race to Northeast & Shangdang/Handan — KMT takes south/east cities, Soviet NE still neutral-brown, red expands in North China
        ("stage_1", [SHAANBEI, JINCHAJI, JINJILUYU, SHANDONG, SUZHONG, ZHONGYUAN, ("ellipse", (119.4, 41.2, 22, 16, 15))],
         [NE_ALL], [(116.4, 39.9, 10), (117.2, 39.1, 8), (117.0, 36.6, 8), (112.5, 37.9, 8)]),

        # 2: 1946.05-06 Siping & General Offensive starts — red holds North NE + North China, KMT controls corridor to Changchun & South
        ("stage_2", [NE_NORTH, SHAANBEI, JINCHAJI, JINJILUYU, SHANDONG, SUZHONG, ZHONGYUAN],
         [], [(116.4, 39.9, 11), (117.2, 39.1, 9), (117.0, 36.6, 9), (114.5, 38.0, 7), (112.5, 37.9, 9)]),

        # 3: 1946.10-1947.02 Peak of KMT General Offensive — Zhangjiakou lost, Zhongyuan broken out, red pockets squeezed
        ("stage_3", [NE_NORTH, SHAANBEI, ("ellipse", (114.6, 36.5, 30, 22, 8)), ("ellipse", (119.2, 36.3, 30, 17, -6)),
                     ("ellipse", (114.2, 38.8, 22, 16, -5))],
         [], [(114.88, 40.82, 14), (116.4, 39.9, 14), (117.0, 36.6, 11), (114.5, 38.0, 9), (112.5, 37.9, 10)]),

        # 4: 1947.03-05 Key-Area Offensives (Shaanbei & Shandong Menglianggu) — Yan'an briefly blue dot, red holds Shandong & NE
        ("stage_4", [NE_NORTH, ("ellipse", (109.8, 37.2, 25, 19, -8)), JINJILUYU, SHANDONG, ("ellipse", (114.4, 38.9, 25, 17, 0))],
         [], [(109.49, 36.59, 9), (116.4, 39.9, 13), (117.0, 36.6, 10), (114.5, 38.0, 9), (112.5, 37.9, 10)]),

        # 5: 1947.06-08 Crossing Yellow River & Thrust into Dabie Mountains + Chen-Xie into West Henan
        ("stage_5", [NE_NORTH, ("ellipse", (110.0, 37.2, 26, 20, 0)), HUABEI_CONNECTED, DABIE_RED, YUXI_RED],
         [], [(116.4, 39.9, 12), (117.0, 36.6, 10), (114.5, 38.0, 9), (112.5, 37.9, 9), (117.18, 34.26, 10)]),

        # 6: 1947.11 Shijiazhuang Liberated — Jin-Cha-Ji & Jin-Ji-Lu-Yu linked as one vast red heartland + NE Autumn Offensive
        ("stage_6", [NE_MOST, NORTH_VAST, DABIE_RED, YUXI_RED],
         [], [(125.32, 43.82, 9), (123.43, 41.80, 11), (121.13, 41.11, 9), (116.4, 39.9, 11), (117.0, 36.6, 9), (112.5, 37.9, 8)]),

        # 7: 1948.02-04 NE Winter Offensive complete — Only Changchun, Shenyang, Jinzhou left as tiny blue islands!
        ("stage_7", [NE_MOST, NORTH_VAST, DABIE_RED, YUXI_RED, ("ellipse", (119.5, 33.4, 22, 16, -12))],
         [], [(125.32, 43.82, 6), (123.43, 41.80, 7), (121.13, 41.11, 6), (116.4, 39.9, 10), (117.0, 36.6, 8), (112.5, 37.9, 7)]),

        # 8: 1948.09 Jinan Liberated — Shandong unified red, NE still 3 isolated blue pockets
        ("stage_8", [NE_MOST, NORTH_VAST, DABIE_RED, YUXI_RED, ("ellipse", (119.5, 33.4, 24, 18, -12)), ("ellipse", (117.0, 36.6, 20, 16, 0))],
         [], [(125.32, 43.82, 6), (123.43, 41.80, 7), (121.13, 41.11, 6), (116.4, 39.9, 10), (117.2, 39.1, 8), (112.5, 37.9, 7), (117.18, 34.26, 9)]),

        # 9: 1948.11 Liaoshen Campaign Complete — Entire Northeast solid red!
        ("stage_9", [NE_ALL, NORTH_VAST, DABIE_RED, YUXI_RED, ("ellipse", (119.5, 33.4, 26, 18, -12))],
         [], [(116.4, 39.9, 10), (117.2, 39.1, 8), (114.88, 40.82, 8), (112.5, 37.9, 7), (117.18, 34.26, 10)]),

        # 10: 1949.01 Huaihai Campaign Complete — All of North & Central Plains down to the Yangtze River red!
        ("stage_10", [NE_ALL, NORTH_VAST, ("poly", [(107.0, 34.5), (121.8, 34.5), (122.2, 31.8), (118.6, 32.1), (115.2, 30.2), (112.5, 31.2), (109.5, 33.2)])],
         [], [(116.4, 39.9, 9), (117.2, 39.1, 7), (112.5, 37.9, 6), (118.8, 32.06, 7), (114.3, 30.6, 7)]),

        # 11: 1949.02 Pingjin Campaign Complete — Peiping & Tianjin peacefully/decisively liberated, North China solid red
        ("stage_11", [NE_ALL, ("poly", [(106.5, 42.5), (122.5, 42.5), (122.2, 31.9), (118.7, 32.1), (115.0, 30.3), (111.5, 31.5), (108.5, 34.0), (106.5, 38.0)])],
         [], [(112.5, 37.9, 5), (113.3, 40.1, 5), (118.8, 32.06, 6)]),

        # 12: 1949.05 Yangtze Crossing Complete — Nanjing, Hangzhou, Shanghai, Wuhan liberated!
        ("stage_12", [NE_ALL, ("poly", [(106.5, 43.0), (123.0, 43.0), (123.0, 28.0), (118.5, 27.6), (115.5, 28.2), (112.8, 29.8), (109.2, 32.5), (106.5, 37.5)])],
         [], []),

        # 13: 1949.08 Central South (Changsha/Fuzhou) & Lanzhou Liberated — Thrust deep into Northwest & South
        ("stage_13", [NE_ALL, ("poly", [(101.5, 43.0), (123.0, 43.0), (123.0, 24.5), (118.2, 24.2), (114.5, 25.5), (111.5, 27.2), (108.2, 31.8), (102.2, 34.8), (100.2, 37.8)])],
         [], []),

        # 14: 1949.09 Suiyuan, Ningxia, Qinghai & Xinjiang Peacefully Liberated — Vast Northwest unified!
        ("stage_14", [NE_ALL, ("poly", [(73.0, 50.0), (123.0, 50.0), (123.0, 23.8), (117.5, 23.5), (113.8, 24.8), (110.5, 26.8), (106.5, 32.5), (96.0, 34.5), (73.0, 35.5)])],
         [], []),

        # 15: 1949.10 - 1951.05 Southwest, Hainan & Tibet Peacefully Liberated — Mainland & Hainan solid red, Taiwan/Penghu blue!
        ("stage_15", [("poly", [(72.5, 54.0), (136.0, 54.0), (136.0, 27.0), (119.5, 26.2), (119.2, 22.0), (112.0, 17.5), (105.0, 17.5), (72.5, 25.0)])],
         [], [(121.0, 23.7, 26), (119.5, 23.4, 8)]),
    ]

    for idx, (name, red_blobs, neutral_blobs, blue_dots) in enumerate(stages_spec):
        red = paint_blobs(red_blobs)
        neutral = paint_blobs(neutral_blobs) if neutral_blobs else np.zeros((h, w), dtype=np.float32)
        # Base China starts as KMT blue, overridden by neutral (1945 occupied/Soviet) and red (liberated)
        blue = np.clip(1.0 - neutral, 0.0, 1.0)
        blue = np.clip(blue * (1.0 - red), 0.0, 1.0)
        neutral = np.clip(neutral * (1.0 - red), 0.0, 1.0)
        if blue_dots:
            red, blue = punch_blue_dots(red, blue, blue_dots)

        # Normalize & clip strictly to China land mask
        total = np.maximum(1e-5, red + neutral + blue)
        r_ch = (red / total * mask_f * 255.0).astype(np.uint8)
        g_ch = (neutral / total * mask_f * 255.0).astype(np.uint8)
        b_ch = (blue / total * mask_f * 255.0).astype(np.uint8)
        rgb = np.stack([r_ch, g_ch, b_ch], axis=-1)
        Image.fromarray(rgb, "RGB").save(os.path.join(out_dir, f"territory_{idx}.webp"), quality=90)
    print(f"Baked {len(stages_spec)} historical territory masks (territory_0..{len(stages_spec) - 1}.webp)")


def bake_micro_dems(cache_dir, dem_out_dir):
    """Bake real SRTM micro-scale relief textures: Menglianggu 3D peaks, Shaanbei Loess gullies, Shijiazhuang double-trench fortress."""
    # 1. Menglianggu true SRTM 3D heightmap + rocky mountain albedo (centered squarely on Menglianggu massif)
    mlg_elev = stitch_terrarium_dem(
        os.path.join(cache_dir, "dem", "menglianggu_z11"),
        11, 118.14, 35.47, 118.35, 35.64, 512, 512
    )
    e_min, e_max = float(np.percentile(mlg_elev, 4)), float(np.percentile(mlg_elev, 99.5))
    norm_h = np.clip((mlg_elev - e_min) / max(1.0, e_max - e_min), 0.0, 1.0)
    # Soft circular radial falloff at borders so it blends seamlessly into Shandong basemap!
    yy, xx = np.mgrid[-1:1:512j, -1:1:512j]
    rad = np.sqrt(xx * xx + yy * yy)
    falloff = np.clip((1.0 - np.clip((rad - 0.56) / 0.42, 0.0, 1.0)) ** 1.7, 0.0, 1.0)
    height_out = (norm_h * falloff * 255.0).astype(np.uint8)
    Image.fromarray(height_out, "L").save(os.path.join(dem_out_dir, "menglianggu_height.png"))

    # Albedo texture matching video's dramatic rocky granite peaks surrounded by burnt-terracotta foothills
    mlg_hi = cv2.resize(mlg_elev, (1024, 1024), interpolation=cv2.INTER_CUBIC)
    hs = compute_hillshade(mlg_hi, z_factor=0.065, azimuth_deg=312, altitude_deg=35)
    # Local ridge crevices for crisp craggy mountain look
    ridge = np.clip(0.5 + (mlg_hi - cv2.GaussianBlur(mlg_hi, (13, 13), 3.0)) * 0.016, 0.15, 1.0)
    nh_hi = cv2.resize(norm_h, (1024, 1024), interpolation=cv2.INTER_CUBIC)
    fo_hi = cv2.resize(falloff, (1024, 1024), interpolation=cv2.INTER_CUBIC)

    # Smooth blend: terracotta valley (#bd4930) -> warm ochre slope (#a87450) -> cool silver-grey rocky peaks (#9b9890 -> #dedad0)
    rock_t = np.clip((nh_hi - 0.30) / 0.30, 0.0, 1.0)
    summit_t = np.clip((nh_hi - 0.58) / 0.32, 0.0, 1.0)
    r = (192 * (1 - rock_t) + 148 * rock_t) * (1 - summit_t) + 220 * summit_t
    g = (72 * (1 - rock_t) + 138 * rock_t) * (1 - summit_t) + 214 * summit_t
    b = (48 * (1 - rock_t) + 124 * rock_t) * (1 - summit_t) + 200 * summit_t
    shade = 0.36 + 0.56 * hs + 0.28 * ridge
    rgba = np.zeros((1024, 1024, 4), dtype=np.uint8)
    rgba[:, :, 0] = np.clip(r * shade, 0, 255).astype(np.uint8)
    rgba[:, :, 1] = np.clip(g * shade, 0, 255).astype(np.uint8)
    rgba[:, :, 2] = np.clip(b * shade, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.clip(fo_hi * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(os.path.join(dem_out_dir, "menglianggu_albedo.webp"), quality=90)

    # 2. Shaanbei Loess Plateau dendritic gully hillshade + heightmap
    sb_elev = stitch_terrarium_dem(
        os.path.join(cache_dir, "dem", "shaanbei_z9"),
        9, 108.4, 35.9, 111.4, 37.5, 1024, 1024
    )
    sb_hs = compute_hillshade(sb_elev, z_factor=0.025, azimuth_deg=310, altitude_deg=34)
    # Enhance fine gully contrast using local Laplacian (creates signature Loess Plateau tree-branch ravines!)
    lap = sb_elev - cv2.GaussianBlur(sb_elev, (15, 15), 4.0)
    gully = np.clip(0.5 + lap * 0.012, 0.15, 1.0)
    loess_shade = np.clip(sb_hs * 0.65 + gully * 0.48, 0.18, 1.0)
    yy2, xx2 = np.mgrid[-1:1:1024j, -1:1:1024j]
    fo_sb = np.clip((1.0 - np.clip((np.sqrt(xx2 * xx2 + yy2 * yy2) - 0.65) / 0.34, 0.0, 1.0)) ** 1.4, 0.0, 1.0)
    sb_rgba = np.zeros((1024, 1024, 4), dtype=np.uint8)
    # Rich terracotta-ochre loess gullies
    sb_rgba[:, :, 0] = np.clip(198 * loess_shade, 0, 255).astype(np.uint8)
    sb_rgba[:, :, 1] = np.clip(78 * loess_shade, 0, 255).astype(np.uint8)
    sb_rgba[:, :, 2] = np.clip(54 * loess_shade, 0, 255).astype(np.uint8)
    sb_rgba[:, :, 3] = np.clip(fo_sb * 235.0, 0, 255).astype(np.uint8)
    Image.fromarray(sb_rgba, "RGBA").save(os.path.join(dem_out_dir, "shaanbei_loess.webp"), quality=90)

    sb_min, sb_max = float(np.percentile(sb_elev, 2)), float(np.percentile(sb_elev, 98))
    sb_h = np.clip((sb_elev - sb_min) / max(1.0, sb_max - sb_min), 0.0, 1.0)
    sb_h512 = cv2.resize(sb_h * fo_sb, (512, 512), interpolation=cv2.INTER_AREA)
    Image.fromarray((sb_h512 * 255).astype(np.uint8), "L").save(os.path.join(dem_out_dir, "shaanbei_height.png"))

    # 3. Shijiazhuang concentric double-trench fortress texture (matching hd_14_138s.png!)
    sjz = np.zeros((1024, 1024, 4), dtype=np.uint8)
    cx, cy = 512, 512
    # Warm terracotta outer field with soft radial fade
    for r_i in range(495, 0, -1):
        alpha = int(255 * np.clip((495 - r_i) / 75.0, 0.0, 1.0))
        if r_i <= 420:
            break
        cv2.circle(sjz, (cx, cy), r_i, (186, 98, 72, alpha), 2, lineType=cv2.LINE_AA)
    cv2.circle(sjz, (cx, cy), 422, (186, 98, 72, 248), -1, lineType=cv2.LINE_AA)

    # Radial railway lines (Pinghan + Zhengtai)
    for ang_deg in [0, 90, 180, 270, 35, 145, 215, 325]:
        rad_a = math.radians(ang_deg)
        x1 = int(cx + 465 * math.cos(rad_a))
        y1 = int(cy + 465 * math.sin(rad_a))
        cv2.line(sjz, (cx, cy), (x1, y1), (72, 46, 36, 170), 3 if ang_deg % 90 == 0 else 2, lineType=cv2.LINE_AA)

    # Outer trench ring (slightly organic irregular ring + barbed wire ticks)
    pts_outer = []
    for i in range(120):
        a = i / 120.0 * 2 * math.pi
        rr = 342 + 12 * math.sin(a * 3) + 7 * math.cos(a * 5)
        pts_outer.append((int(cx + rr * math.cos(a)), int(cy + rr * math.sin(a))))
    arr_o = np.array(pts_outer, dtype=np.int32)
    cv2.polylines(sjz, [arr_o], True, (34, 24, 20, 250), 10, lineType=cv2.LINE_AA)
    cv2.polylines(sjz, [arr_o], True, (112, 74, 56, 220), 4, lineType=cv2.LINE_AA)

    # Inner blue defense core + inner ditch ring
    pts_inner = []
    for i in range(96):
        a = i / 96.0 * 2 * math.pi
        rr = 198 + 6 * math.sin(a * 4)
        pts_inner.append((int(cx + rr * math.cos(a)), int(cy + rr * math.sin(a))))
    arr_i = np.array(pts_inner, dtype=np.int32)
    cv2.fillPoly(sjz, [arr_i], (62, 114, 168, 248), lineType=cv2.LINE_AA)
    cv2.polylines(sjz, [arr_i], True, (26, 22, 20, 255), 8, lineType=cv2.LINE_AA)

    # Core inner blue sanctum (around Railway Station & Stone Bridge)
    cv2.circle(sjz, (cx, cy), 98, (46, 94, 148, 255), -1, lineType=cv2.LINE_AA)
    cv2.circle(sjz, (cx, cy), 98, (30, 56, 92, 240), 3, lineType=cv2.LINE_AA)

    Image.fromarray(sjz, "RGBA").save(os.path.join(dem_out_dir, "shijiazhuang_siege.webp"), quality=90)
    print("Baked Menglianggu DEM, Shaanbei Loess DEM, and Shijiazhuang siege textures")


def main():
    cache_dir = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CACHE
    maps_dir = os.path.join(OUT_ROOT, "maps")
    tex_dir = os.path.join(OUT_ROOT, "textures")
    dem_dir = os.path.join(OUT_ROOT, "dem")
    for d in (maps_dir, tex_dir, dem_dir):
        os.makedirs(d, exist_ok=True)

    # 1. Load Natural Earth GeoJSON
    countries_gj = json.load(open(os.path.join(cache_dir, "ne", "ne_50m_admin_0_countries.geojson"), encoding="utf-8"))
    rivers_gj = json.load(open(os.path.join(cache_dir, "ne", "ne_10m_rivers_lake_centerlines.geojson"), encoding="utf-8"))
    lakes_gj = json.load(open(os.path.join(cache_dir, "ne", "ne_10m_lakes.geojson"), encoding="utf-8"))

    # 2. Stitch Macro SRTM DEM covering complete China & East Asia
    macro_elev = stitch_terrarium_dem(
        os.path.join(cache_dir, "dem", "macro_z5"),
        5, LON_MIN, LAT_MIN, LON_MAX, LAT_MAX, W_BASE, H_BASE
    )
    macro_hs = compute_hillshade(macro_elev, z_factor=0.0024, azimuth_deg=315, altitude_deg=44)

    # Save macro China heightmap (1024x704) for subtle true-3D mountain displacement on main map
    elev_pos = np.clip(macro_elev, 0.0, 6200.0) / 6200.0
    elev_small = cv2.resize(elev_pos ** 0.72, (W_TERR, H_TERR), interpolation=cv2.INTER_AREA)

    # 3. Render complete East Asia vintage base map (RGB)
    # Deep vintage teal ocean (#334843 -> slightly lighter near coasts)
    ocean = np.zeros((H_BASE, W_BASE, 3), dtype=np.uint8)
    ocean[:, :, 0] = 52
    ocean[:, :, 1] = 74
    ocean[:, :, 2] = 68

    # Subtle bathymetry / vignette gradient on ocean
    yy, xx = np.mgrid[0:H_BASE, 0:W_BASE].astype(np.float32)
    grad = 1.0 - 0.14 * (((xx / W_BASE - 0.45) ** 2 + (yy / H_BASE - 0.48) ** 2) * 2.2)
    ocean = np.clip(ocean.astype(np.float32) * grad[:, :, None], 0, 255).astype(np.uint8)

    # Build land & China masks
    all_land_mask = np.zeros((H_BASE, W_BASE), dtype=np.uint8)
    china_mask = np.zeros((H_BASE, W_BASE), dtype=np.uint8)
    draw_geojson_polygons(all_land_mask, countries_gj["features"], W_BASE, H_BASE, 255)
    draw_geojson_polygons(
        china_mask, countries_gj["features"], W_BASE, H_BASE, 255,
        filter_fn=lambda f: f["properties"].get("ISO_A3") in CHINA_ISO
    )

    # Soft coastal shallow-water glow around land
    coast_glow = cv2.GaussianBlur(all_land_mask.astype(np.float32) / 255.0, (41, 41), 14.0)
    ocean = np.clip(ocean.astype(np.float32) + coast_glow[:, :, None] * np.array([14, 18, 15]), 0, 255).astype(np.uint8)

    # Neighboring countries: warm vintage parchment (#cfc1a5) modulated by hillshade
    base = ocean.copy()
    parchment = np.zeros_like(base, dtype=np.float32)
    parchment[:, :, 0] = 208
    parchment[:, :, 1] = 194
    parchment[:, :, 2] = 166
    # China base neutral tone (warm archival paper so shader multiply works crisply!)
    china_paper = np.zeros_like(base, dtype=np.float32)
    china_paper[:, :, 0] = 228
    china_paper[:, :, 1] = 216
    china_paper[:, :, 2] = 194

    # Apply subtle SRTM hillshade across all landmasses
    hs_mod = (0.72 + 0.38 * macro_hs)[:, :, None]
    parchment_shaded = np.clip(parchment * hs_mod, 0, 255).astype(np.uint8)
    china_shaded = np.clip(china_paper * (0.64 + 0.46 * macro_hs)[:, :, None], 0, 255).astype(np.uint8)

    land_bool = all_land_mask > 127
    china_bool = china_mask > 127
    base[land_bool] = parchment_shaded[land_bool]
    base[china_bool] = china_shaded[china_bool]

    # Crisp dark ink coastlines & international borders
    draw_geojson_polygons(base, countries_gj["features"], W_BASE, H_BASE, color=(0, 0, 0), outline=(42, 38, 32), thickness=2,
                          filter_fn=lambda f: False)  # no-op placeholder
    for feat in countries_gj["features"]:
        geom = feat.get("geometry")
        if not geom:
            continue
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        is_chn = feat["properties"].get("ISO_A3") in CHINA_ISO
        col = (34, 30, 26) if is_chn else (56, 52, 44)
        thick = 3 if is_chn else 2
        for poly in polys:
            if not poly:
                continue
            pts = np.array([lonlat_to_px(lon, lat, W_BASE, H_BASE) for lon, lat in poly[0]], dtype=np.int32)
            if len(pts) >= 3:
                cv2.polylines(base, [pts], True, col, thickness=thick, lineType=cv2.LINE_AA)

    # Subtle paper texture grain across entire map
    rng = np.random.default_rng(1945)
    grain = rng.normal(0.0, 3.2, (H_BASE, W_BASE, 1)).astype(np.float32)
    base = np.clip(base.astype(np.float32) + grain, 0, 255).astype(np.uint8)

    # Add vintage compass rose in the Philippine Sea (bottom-right)
    base_rgba = Image.fromarray(base, "RGB").convert("RGBA")
    draw_compass_rose(base_rgba, int(W_BASE * 0.87), int(H_BASE * 0.78), radius=105)
    base_rgba.convert("RGB").save(os.path.join(maps_dir, "east_asia_base.webp"), quality=90)
    print("Baked east_asia_base.webp (3200x2200)")

    # Save China land mask (1600x1100) and macro China heightmap (1024x704)
    china_mask_small = cv2.resize(china_mask, (W_MASK, H_MASK), interpolation=cv2.INTER_AREA)
    Image.fromarray(china_mask_small, "L").save(os.path.join(maps_dir, "china_land_mask.png"))
    china_h_mask = cv2.resize(china_mask, (W_TERR, H_TERR), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    Image.fromarray(np.clip(elev_small * china_h_mask * 255.0, 0, 255).astype(np.uint8), "L").save(
        os.path.join(dem_dir, "china_height.png")
    )
    print("Baked china_land_mask.png & china_height.png")

    # 4. Rivers, lakes & 1945-1948 Historical Railways Overlay (3200x2200 RGBA)
    overlay = np.zeros((H_BASE, W_BASE, 4), dtype=np.uint8)
    # Major rivers from Natural Earth 10m
    draw_geojson_lines(overlay, rivers_gj["features"], W_BASE, H_BASE, color=(78, 122, 134, 210), thickness=3, min_scalerank=6)
    draw_geojson_lines(overlay, rivers_gj["features"], W_BASE, H_BASE, color=(94, 146, 158, 235), thickness=5, min_scalerank=3)
    # Emphasize Yellow River warm ochre-gold channel (like video!)
    yellow_river = [
        (100.5, 35.5), (103.8, 36.05), (106.3, 38.5), (107.0, 40.7), (110.5, 40.5),
        (111.1, 39.2), (110.6, 37.0), (110.3, 34.6), (112.5, 34.9), (113.7, 34.9),
        (115.2, 35.3), (116.5, 36.3), (117.1, 36.75), (118.6, 37.7)
    ]
    yr_pts = np.array([lonlat_to_px(lon, lat, W_BASE, H_BASE) for lon, lat in yellow_river], dtype=np.int32)
    cv2.polylines(overlay, [yr_pts], False, (208, 166, 78, 230), thickness=6, lineType=cv2.LINE_AA)

    # Lakes (Taihu, Poyang, Dongting, Hongze, Weishan, Qinghai, etc.)
    draw_geojson_polygons(overlay, lakes_gj["features"], W_BASE, H_BASE, color=(64, 102, 114, 225), outline=(44, 68, 76, 220), thickness=1)

    # 1945-1948 Key Historical Railways (alternating black/cream sleeper lines!)
    railways = [
        # Pinghan Line (Beiping - Baoding - Shijiazhuang - Zhengzhou - Wuhan)
        [(116.40, 39.90), (115.46, 38.87), (114.51, 38.04), (114.48, 36.60), (113.88, 35.30), (113.62, 34.75), (114.05, 32.13), (114.30, 30.59)],
        # Jinpu Line (Tianjin - Jinan - Xuzhou - Bengbu - Nanjing)
        [(116.40, 39.90), (117.20, 39.13), (116.35, 37.45), (117.00, 36.65), (117.18, 34.26), (117.39, 32.92), (118.80, 32.06)],
        # Longhai Line (Lianyungang - Xuzhou - Kaifeng - Zhengzhou - Luoyang - Xi'an)
        [(119.22, 34.60), (117.18, 34.26), (114.30, 34.80), (113.62, 34.75), (112.45, 34.62), (108.94, 34.27)],
        # Jiaoji Line (Jinan - Weifang - Qingdao)
        [(117.00, 36.65), (119.16, 36.71), (120.38, 36.07)],
        # Beining Line (Beiping - Tianjin - Tangshan - Shanhaiguan - Jinzhou - Shenyang)
        [(117.20, 39.13), (118.18, 39.63), (119.76, 40.00), (121.13, 41.11), (123.43, 41.80)],
        # Zhongchang Line (Harbin - Changchun - Siping - Shenyang - Dalian)
        [(126.64, 45.75), (125.32, 43.82), (124.35, 43.17), (123.43, 41.80), (122.23, 40.66), (121.61, 38.91)],
        # Harbin - Qiqihar & Changchun - Jilin
        [(126.64, 45.75), (123.95, 47.34)],
        [(125.32, 43.82), (126.55, 43.84)],
        # Jingsui & Tongpu & Shitai Lines (Beiping - Zhangjiakou - Datong - Taiyuan - Shijiazhuang)
        [(116.40, 39.90), (114.88, 40.82), (113.30, 40.08), (112.55, 37.87), (114.51, 38.04)],
        # Huning & Zhegan & Yuehan
        [(118.80, 32.06), (121.47, 31.23), (120.15, 30.27), (115.86, 28.68), (112.94, 28.23), (114.30, 30.59)],
        [(112.94, 28.23), (112.57, 26.89), (113.26, 23.13)],
    ]
    for rail in railways:
        draw_railway_sleeper_line(overlay, rail, W_BASE, H_BASE, width_outer=3, dash_px=7)

    Image.fromarray(overlay, "RGBA").save(os.path.join(maps_dir, "rivers_railways_overlay.png"))
    print("Baked rivers_railways_overlay.png")

    # 5. Jigsaw puzzle normal & AO textures
    bake_jigsaw_textures(tex_dir, size=1024, cells=6)

    # 6. Eight historical territory control masks
    bake_territory_stages(china_mask_small, maps_dir)

    # 7. Real SRTM Micro DEMs + Shijiazhuang Siege texture
    bake_micro_dems(cache_dir, dem_dir)

    print("ALL LIBERATION WAR MAP & DEM ASSETS BAKED SUCCESSFULLY ->", OUT_ROOT)


if __name__ == "__main__":
    main()
