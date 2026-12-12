#!/usr/bin/env python3
"""
2D -> 3D 逐物体反向投影 IoU 校验与解析坐标自动纠偏脚本 (gongbi-glb-sandbox)

原理:
  1. 读取原图、inventory.json（含 objects[].bbox_2d / foot_uv / base_y）及 3D 场景包围盒清单 bboxes_3d.json；
  2. 使用与 Three.js 正交相机完全一致的投影矩阵（frustum, aspect, yaw, pitch, target），
     将每个 3D 物体的 8 个世界坐标顶点（Three.js Y-up: [x, y, z]）反向投影回 2D 屏幕，生成 reproj_bbox_2d；
  3. 逐物体计算 IoU 与中心像素偏移 center_err_px，按阈值标色：
       - 绿色: IoU >= 0.65 且 center_err_px <= 18px
       - 黄色: 0.45 <= IoU < 0.65
       - 红色: IoU < 0.45 或缺失（阻断进入 P2 白模）
  4. 利用解析正交逆投影将每个偏差物体的屏幕偏移 (du, dv) 自动换算为 3D 世界坐标修正量 (dx, dz)，
     可通过 --apply-fix 直接输出修正后的清单，实现 P1 灰模 1 轮闭环收敛。
"""

import argparse
import copy
import json
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def project_3d_point_to_uv(pt, frustum, aspect, yaw, pitch, target):
    """Project Three.js world point (x, y, z) -> normalized screen (u, v) where (0,0) is top-left."""
    x = pt[0] - target[0]
    y = pt[1] - target[1]
    z = pt[2] - target[2]
    cy, sy = math.cos(yaw), math.sin(yaw)
    sp, cp = math.sin(pitch), math.cos(pitch)
    u_world = cy * x - sy * z
    v_down = sy * sp * x + cy * sp * z - cp * y
    u = u_world / (frustum * aspect) + 0.5
    v = v_down / frustum + 0.5
    return u, v


def screen_delta_to_world_dxz(du, dv, frustum, aspect, yaw, pitch):
    """Exact inverse of screen delta (du, dv in normalized [0..1]) to ground-plane (dx, dz)."""
    du_w = du * (frustum * aspect)
    dv_w = dv * frustum
    cy, sy = math.cos(yaw), math.sin(yaw)
    sp = math.sin(pitch)
    dx = (cy * sp * du_w + sy * dv_w) / sp
    dz = (-sy * sp * du_w + cy * dv_w) / sp
    return dx, dz


def compute_iou(a, b):
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    area_a = max(0.0, a[2] - a[0]) * max(0.0, a[3] - a[1])
    area_b = max(0.0, b[2] - b[0]) * max(0.0, b[3] - b[1])
    union = area_a + area_b - inter
    return float(inter / union) if union > 1e-8 else 0.0


def corners_from_bbox3d(entry):
    if "corners" in entry and len(entry["corners"]) >= 8:
        return entry["corners"]
    mn = entry["min"]
    mx = entry["max"]
    return [
        [mn[0], mn[1], mn[2]], [mx[0], mn[1], mn[2]],
        [mn[0], mx[1], mn[2]], [mx[0], mx[1], mn[2]],
        [mn[0], mn[1], mx[2]], [mx[0], mn[1], mx[2]],
        [mn[0], mx[1], mx[2]], [mx[0], mx[1], mx[2]],
    ]


def main():
    parser = argparse.ArgumentParser(description="2D->3D 逐物体反向投影 IoU 校验与坐标自动纠偏脚本")
    parser.add_argument("--ref", required=True, help="原始 2D 参考图路径")
    parser.add_argument("--inventory", required=True, help="物体清单 JSON（含 objects[].bbox_2d）")
    parser.add_argument("--bboxes-3d", required=True, help="3D 物体包围盒 JSON（含 objects.{id: {min, max}} 或 list）")
    parser.add_argument("--frustum", type=float, default=24.0, help="正交相机 frustumSize（默认 24.0）")
    parser.add_argument("--yaw", type=float, default=0.72, help="相机 yaw 弧度（默认 0.72）")
    parser.add_argument("--pitch", type=float, default=0.56, help="相机 pitch 弧度（默认 0.56）")
    parser.add_argument("--target", default="0,0,0", help="相机 target (x,y,z)，默认 0,0,0")
    parser.add_argument("--out-img", default=None, help="输出绿/黄/红反向投影对比叠图路径")
    parser.add_argument("--out-json", default=None, help="输出 JSON 报告路径")
    parser.add_argument("--apply-fix", default=None, help="可选：输出自动纠偏后的 bboxes_3d JSON 路径")
    args = parser.parse_args()

    img = Image.open(args.ref).convert("RGB")
    w, h = img.size
    aspect = w / float(h)
    target = [float(v.strip()) for v in args.target.split(",")]

    with open(args.inventory, "r", encoding="utf-8") as f:
        inv = json.load(f)
    with open(args.bboxes_3d, "r", encoding="utf-8") as f:
        b3_raw = json.load(f)

    b3_map = {}
    if isinstance(b3_raw.get("objects"), dict):
        b3_map = b3_raw["objects"]
    elif isinstance(b3_raw.get("objects"), list):
        for item in b3_raw["objects"]:
            b3_map[item["id"]] = item

    results = []
    auto_patches = {}
    ious = []
    red_count = 0
    yellow_count = 0

    for obj in inv.get("objects", []):
        oid = obj.get("id")
        gt_bb = obj.get("bbox_2d")
        if not gt_bb or len(gt_bb) != 4:
            continue
        if oid not in b3_map:
            red_count += 1
            ious.append(0.0)
            results.append({"id": oid, "name": obj.get("name", ""), "status": "RED_MISSING", "iou": 0.0, "center_err_px": 999.0})
            continue

        corners = corners_from_bbox3d(b3_map[oid])
        uvs = [project_3d_point_to_uv(c, args.frustum, aspect, args.yaw, args.pitch, target) for c in corners]
        us = [p[0] for p in uvs]
        vs = [p[1] for p in uvs]
        rep_bb = [round(min(us), 4), round(min(vs), 4), round(max(us), 4), round(max(vs), 4)]

        iou = round(compute_iou(gt_bb, rep_bb), 4)
        ious.append(iou)
        gt_cx, gt_cy = (gt_bb[0] + gt_bb[2]) * 0.5, (gt_bb[1] + gt_bb[3]) * 0.5
        rp_cx, rp_cy = (rep_bb[0] + rep_bb[2]) * 0.5, (rep_bb[1] + rep_bb[3]) * 0.5
        err_px = round(math.hypot((gt_cx - rp_cx) * w, (gt_cy - rp_cy) * h), 2)

        if iou >= 0.65 and err_px <= 18.0:
            status = "GREEN_PASS"
        elif iou >= 0.45:
            status = "YELLOW_DRIFT"
            yellow_count += 1
        else:
            status = "RED_FAIL"
            red_count += 1

        du = gt_cx - rp_cx
        dv = gt_cy - rp_cy
        dx, dz = screen_delta_to_world_dxz(du, dv, args.frustum, aspect, args.yaw, args.pitch)
        rec = {
            "id": oid,
            "name": obj.get("name", ""),
            "status": status,
            "iou": iou,
            "center_err_px": err_px,
            "gt_bbox_2d": gt_bb,
            "reproj_bbox_2d": rep_bb,
        }
        if status != "GREEN_PASS":
            patch = {"dx": round(dx, 4), "dz": round(dz, 4)}
            rec["auto_fix_delta"] = patch
            auto_patches[oid] = patch
        results.append(rec)

    mean_iou = round(float(np.mean(ious)), 4) if ious else 0.0
    gate_passed = (mean_iou >= 0.70) and (red_count == 0) and (len(ious) > 0)

    if args.out_img:
        os.makedirs(os.path.dirname(os.path.abspath(args.out_img)), exist_ok=True)
        vis = img.copy().convert("RGBA")
        ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(ov)
        try:
            font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 13)
        except Exception:
            font = ImageFont.load_default()

        for rec in results:
            gt_bb = rec.get("gt_bbox_2d")
            rp_bb = rec.get("reproj_bbox_2d")
            st = rec["status"]
            if gt_bb:
                gx1, gy1, gx2, gy2 = int(gt_bb[0]*w), int(gt_bb[1]*h), int(gt_bb[2]*w), int(gt_bb[3]*h)
                draw.rectangle([gx1, gy1, gx2, gy2], outline=(40, 120, 235, 190), width=1)
            if rp_bb:
                rx1, ry1, rx2, ry2 = int(rp_bb[0]*w), int(rp_bb[1]*h), int(rp_bb[2]*w), int(rp_bb[3]*h)
                if st == "GREEN_PASS":
                    col = (28, 165, 90, 235)
                    fill = (28, 165, 90, 35)
                elif st == "YELLOW_DRIFT":
                    col = (225, 155, 15, 240)
                    fill = (225, 155, 15, 55)
                else:
                    col = (225, 30, 30, 250)
                    fill = (225, 30, 30, 75)
                draw.rectangle([rx1, ry1, rx2, ry2], fill=fill, outline=col, width=2)
                draw.text((rx1 + 3, ry1 + 2), f"{rec['id']} IoU={rec['iou']:.2f}", fill=col, font=font)

        Image.alpha_composite(vis, ov).convert("RGB").save(args.out_img)

    if args.apply_fix:
        fixed = copy.deepcopy(b3_raw)
        if isinstance(fixed.get("objects"), dict):
            for oid, patch in auto_patches.items():
                if oid in fixed["objects"]:
                    ent = fixed["objects"][oid]
                    ent["min"][0] = round(ent["min"][0] + patch["dx"], 4)
                    ent["max"][0] = round(ent["max"][0] + patch["dx"], 4)
                    ent["min"][2] = round(ent["min"][2] + patch["dz"], 4)
                    ent["max"][2] = round(ent["max"][2] + patch["dz"], 4)
        os.makedirs(os.path.dirname(os.path.abspath(args.apply_fix)), exist_ok=True)
        with open(args.apply_fix, "w", encoding="utf-8") as f:
            json.dump(fixed, f, ensure_ascii=False, indent=2)

    report = {
        "ref_image": os.path.abspath(args.ref),
        "evaluated_objects": len(ious),
        "mean_iou": mean_iou,
        "yellow_drift_count": yellow_count,
        "red_failed_count": red_count,
        "p1_to_p2_gate_passed": gate_passed,
        "auto_fix_patches": auto_patches,
        "objects": results,
    }
    text = json.dumps(report, ensure_ascii=False, indent=2)
    print(text)
    if args.out_json:
        os.makedirs(os.path.dirname(os.path.abspath(args.out_json)), exist_ok=True)
        with open(args.out_json, "w", encoding="utf-8") as f:
            f.write(text + "\n")


if __name__ == "__main__":
    main()
