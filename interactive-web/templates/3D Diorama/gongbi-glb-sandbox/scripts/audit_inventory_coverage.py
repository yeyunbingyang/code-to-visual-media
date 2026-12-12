#!/usr/bin/env python3
"""
2D -> 3D 清单覆盖率与漏检孤岛审计脚本 (gongbi-glb-sandbox)

原理:
  1. 读取原图与 inventory.json（含 objects[].bbox_2d = [x1, y1, x2, y2] 归一化坐标）；
  2. 将所有已登记物体的 bbox_2d 涂为已覆盖掩码；
  3. 计算原图灰度中心差分梯度密度与局部对比度，过滤掉外围低频宣纸雾与空白水面；
  4. 在 24x16 细网格上对“高细节但未被任何 bbox_2d 覆盖”的单元进行 4-邻域连通块聚类，
     输出疑似漏检物体的红框候选区域（Uncovered Blobs），供人工或模型 5 秒补漏。
"""

import argparse
import json
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def compute_detail_map(rgb_arr: np.ndarray) -> np.ndarray:
    gray = (
        0.299 * rgb_arr[:, :, 0]
        + 0.587 * rgb_arr[:, :, 1]
        + 0.114 * rgb_arr[:, :, 2]
    ).astype(np.float32)
    gx = np.abs(gray[:, 2:] - gray[:, :-2])[1:-1, :]
    gy = np.abs(gray[2:, :] - gray[:-2, :])[:, 1:-1]
    out = np.zeros_like(gray)
    out[1:-1, 1:-1] = np.sqrt(gx * gx + gy * gy)
    return out


def cluster_uncovered_cells(flags: np.ndarray, min_cells: int = 2):
    rows, cols = flags.shape
    visited = np.zeros_like(flags, dtype=bool)
    blobs = []
    for r in range(rows):
        for c in range(cols):
            if not flags[r, c] or visited[r, c]:
                continue
            q = deque([(r, c)])
            visited[r, c] = True
            cells = []
            while q:
                cr, cc = q.popleft()
                cells.append((cr, cc))
                for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nr, nc = cr + dr, cc + dc
                    if 0 <= nr < rows and 0 <= nc < cols and flags[nr, nc] and not visited[nr, nc]:
                        visited[nr, nc] = True
                        q.append((nr, nc))
            if len(cells) >= min_cells:
                rs = [p[0] for p in cells]
                cs = [p[1] for p in cells]
                blobs.append({
                    "cell_count": len(cells),
                    "grid_bounds": [min(cs), min(rs), max(cs) + 1, max(rs) + 1],
                    "bbox_2d": [
                        round(min(cs) / cols, 4),
                        round(min(rs) / rows, 4),
                        round((max(cs) + 1) / cols, 4),
                        round((max(rs) + 1) / rows, 4),
                    ],
                })
    blobs.sort(key=lambda b: b["cell_count"], reverse=True)
    return blobs


def main():
    parser = argparse.ArgumentParser(description="2D->3D 清单覆盖率与未覆盖前景孤岛（漏检）审计脚本")
    parser.add_argument("--ref", required=True, help="原始 2D 参考图路径（建议为扩图后母图）")
    parser.add_argument("--inventory", required=True, help="物体清单 JSON（含 objects[].bbox_2d）")
    parser.add_argument("--edge-thresh", type=float, default=16.5, help="前景高细节梯度均值阈值（默认 16.5，自动过滤宣纸雾与纯水面）")
    parser.add_argument("--min-cells", type=int, default=2, help="判定为漏检孤岛的最小连通细格数（默认 2）")
    parser.add_argument("--grid-cols", type=int, default=24, help="细网格列数（默认 24）")
    parser.add_argument("--grid-rows", type=int, default=16, help="细网格行数（默认 16）")
    parser.add_argument("--out-img", default=None, help="输出可视化红/绿框审计图路径")
    parser.add_argument("--out-json", default=None, help="输出结构化 JSON 审计报告路径")
    args = parser.parse_args()

    img = Image.open(args.ref).convert("RGB")
    w, h = img.size
    rgb = np.asarray(img, dtype=np.float32)
    detail = compute_detail_map(rgb)

    with open(args.inventory, "r", encoding="utf-8") as f:
        inv = json.load(f)
    objects = inv.get("objects", [])

    covered = np.zeros((h, w), dtype=bool)
    valid_boxes = 0
    for obj in objects:
        bb = obj.get("bbox_2d")
        if not bb or len(bb) != 4:
            continue
        valid_boxes += 1
        x1 = max(0, min(w, int(round(bb[0] * w))))
        y1 = max(0, min(h, int(round(bb[1] * h))))
        x2 = max(0, min(w, int(round(bb[2] * w))))
        y2 = max(0, min(h, int(round(bb[3] * h))))
        if x2 > x1 and y2 > y1:
            covered[y1:y2, x1:x2] = True

    cols, rows = args.grid_cols, args.grid_rows
    uncovered_flags = np.zeros((rows, cols), dtype=bool)
    fg_cells = 0
    fg_covered_cells = 0

    for r in range(rows):
        y0, y1 = int(r * h / rows), int((r + 1) * h / rows)
        for c in range(cols):
            x0, x1 = int(c * w / cols), int((c + 1) * w / cols)
            cell_detail = float(detail[y0:y1, x0:x1].mean())
            if cell_detail >= args.edge_thresh:
                fg_cells += 1
                cov_ratio = float(covered[y0:y1, x0:x1].mean())
                if cov_ratio >= 0.45:
                    fg_covered_cells += 1
                else:
                    uncovered_flags[r, c] = True

    blobs = cluster_uncovered_cells(uncovered_flags, min_cells=args.min_cells)
    fg_coverage_pct = round((fg_covered_cells / max(fg_cells, 1)) * 100.0, 2)
    gate_passed = (len(blobs) == 0) and (valid_boxes > 0)

    if args.out_img:
        os.makedirs(os.path.dirname(os.path.abspath(args.out_img)), exist_ok=True)
        vis = img.copy().convert("RGBA")
        ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(ov)
        try:
            font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 13)
            bfont = ImageFont.truetype("C:/Windows/Fonts/msyhbd.ttc", 14)
        except Exception:
            font = ImageFont.load_default()
            bfont = font

        for obj in objects:
            bb = obj.get("bbox_2d")
            if not bb or len(bb) != 4:
                continue
            x1, y1, x2, y2 = int(bb[0] * w), int(bb[1] * h), int(bb[2] * w), int(bb[3] * h)
            draw.rectangle([x1, y1, x2, y2], fill=(45, 165, 105, 42), outline=(30, 145, 85, 200), width=2)
            draw.text((x1 + 3, y1 + 2), str(obj.get("id", "")), fill=(18, 95, 55, 240), font=font)
            foot = obj.get("foot_uv")
            if foot and len(foot) == 2:
                fx, fy = int(foot[0] * w), int(foot[1] * h)
                draw.ellipse([fx - 4, fy - 4, fx + 4, fy + 4], fill=(20, 120, 220, 245), outline=(255, 255, 255, 255), width=1)

        for idx, blob in enumerate(blobs, start=1):
            bb = blob["bbox_2d"]
            x1, y1, x2, y2 = int(bb[0] * w), int(bb[1] * h), int(bb[2] * w), int(bb[3] * h)
            draw.rectangle([x1, y1, x2, y2], fill=(225, 35, 35, 82), outline=(225, 20, 20, 250), width=3)
            tag = f"MISSING #{idx}"
            draw.rectangle([x1, max(0, y1 - 20), x1 + 96, y1], fill=(215, 25, 25, 235))
            draw.text((x1 + 4, max(0, y1 - 18)), tag, fill=(255, 255, 255, 255), font=bfont)

        Image.alpha_composite(vis, ov).convert("RGB").save(args.out_img)

    report = {
        "ref_image": os.path.abspath(args.ref),
        "inventory": os.path.abspath(args.inventory),
        "registered_objects_with_bbox": valid_boxes,
        "foreground_high_detail_cells": fg_cells,
        "foreground_coverage_pct": fg_coverage_pct,
        "uncovered_count": len(blobs),
        "coverage_gate_passed": gate_passed,
        "uncovered_blobs": blobs,
    }
    text = json.dumps(report, ensure_ascii=False, indent=2)
    print(text)
    if args.out_json:
        os.makedirs(os.path.dirname(os.path.abspath(args.out_json)), exist_ok=True)
        with open(args.out_json, "w", encoding="utf-8") as f:
            f.write(text + "\n")


if __name__ == "__main__":
    main()
