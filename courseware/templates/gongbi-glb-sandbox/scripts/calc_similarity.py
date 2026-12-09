#!/usr/bin/env python3
"""
2D -> 3D 复原综合相似度与瓶颈检测脚本 (gongbi-glb-sandbox)

公式（严格遵循 docs/MULTIMODAL_REVERSE_ARCHITECTURE.md 第 4.5 节）:
  综合相似度 = 0.40 * 布局数量分 + 0.30 * 形态结构分 + 0.30 * 风格色彩分
  其中:
    - 布局数量分 = 0.5 * 清单召回率 + 0.5 * 8x8 网格落位重合度 (可由 --inventory 或 --layout-score 提供)
    - 形态结构分 = 2x 微距轮廓/结构评分 - 多视角穿模扣分 (由 --shape-score 提供)
    - 风格色彩分 = 0.5 * 色彩分布一致度(自动基于 RGB/明度 Val/近似 ΔE 计算) + 0.5 * VLM/人工画风评分
    - SSIM 仅作为同一技术栈内轮次间趋势参考，不作为 2D 手绘 -> 3D 模型的绝对硬门槛。
"""

import argparse
import json
import math
import os
import sys
import numpy as np
from PIL import Image


def load_rgb_array(path, target_size=None):
    img = Image.open(path).convert("RGB")
    if target_size is not None:
        img = img.resize(target_size, Image.Resampling.LANCZOS)
    return np.asarray(img, dtype=np.float32)


def compute_ssim_trend(ref_arr, ren_arr):
    """Lightweight global/windowed luminance SSIM for intra-stack round-to-round trend reference."""
    g1 = ref_arr.mean(axis=2)
    g2 = ren_arr.mean(axis=2)
    c1 = (0.01 * 255.0) ** 2
    c2 = (0.03 * 255.0) ** 2

    # 8x8 block-averaged SSIM for fast, zero-dependency trend signal
    h, w = g1.shape
    bh, bw = max(1, h // 8), max(1, w // 8)
    scores = []
    for i in range(8):
        for j in range(8):
            b1 = g1[i * bh : (i + 1) * bh, j * bw : (j + 1) * bw]
            b2 = g2[i * bh : (i + 1) * bh, j * bw : (j + 1) * bw]
            if b1.size == 0:
                continue
            mu1, mu2 = b1.mean(), b2.mean()
            var1, var2 = b1.var(), b2.var()
            cov = ((b1 - mu1) * (b2 - mu2)).mean()
            num = (2 * mu1 * mu2 + c1) * (2 * cov + c2)
            den = (mu1 * mu1 + mu2 * mu2 + c1) * (var1 + var2 + c2)
            scores.append(float(num / max(den, 1e-8)))
    return float(np.mean(scores)) if scores else 0.0


def rgb_to_approx_lab(rgb_0_255):
    """Convert mean sRGB [0..255] to CIE Lab for approximate perceptual Delta-E."""
    srgb = np.clip(rgb_0_255 / 255.0, 0.0, 1.0)
    lin = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    x = lin[0] * 0.4124564 + lin[1] * 0.3575761 + lin[2] * 0.1804375
    y = lin[0] * 0.2126729 + lin[1] * 0.7151522 + lin[2] * 0.0721750
    z = lin[0] * 0.0193339 + lin[1] * 0.1191920 + lin[2] * 0.9503041
    xyz = np.array([x / 0.95047, y / 1.00000, z / 1.08883])

    def f(t):
        return t ** (1.0 / 3.0) if t > 0.008856 else 7.787 * t + 16.0 / 116.0

    fx, fy, fz = f(xyz[0]), f(xyz[1]), f(xyz[2])
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b = 200.0 * (fy - fz)
    return np.array([L, a, b], dtype=np.float32)


def compute_color_metrics(ref_arr, ren_arr):
    ref_rgb = ref_arr.mean(axis=(0, 1))
    ren_rgb = ren_arr.mean(axis=(0, 1))
    ref_val = float(ref_arr.max(axis=2).mean())
    ren_val = float(ren_arr.max(axis=2).mean())

    lab1 = rgb_to_approx_lab(ref_rgb)
    lab2 = rgb_to_approx_lab(ren_rgb)
    delta_e = float(np.linalg.norm(lab1 - lab2))

    # Color consistency score [0..100]: Delta-E <= 4 -> ~95+, Delta-E = 25 -> ~50
    val_diff = abs(ref_val - ren_val)
    de_score = max(0.0, 100.0 - delta_e * 2.2)
    val_score = max(0.0, 100.0 - val_diff * 1.4)
    color_score = round(0.65 * de_score + 0.35 * val_score, 2)

    return {
        "ref_rgb": [round(float(c), 1) for c in ref_rgb],
        "render_rgb": [round(float(c), 1) for c in ren_rgb],
        "ref_val": round(ref_val, 1),
        "render_val": round(ren_val, 1),
        "approx_delta_e": round(delta_e, 2),
        "color_distribution_score": color_score,
    }


def compute_detail_and_texture_metrics(ref_arr, ren_arr):
    """用 512×512 RGB 图像评估边缘细节与局部纹理。"""
    def measure(rgb_arr):
        gray = rgb_arr.mean(axis=2, dtype=np.float64)

        # 在内部像素上求中心差分，两轴使用同一像素范围。
        dx = (gray[1:-1, 2:] - gray[1:-1, :-2]) * 0.5
        dy = (gray[2:, 1:-1] - gray[:-2, 1:-1]) * 0.5
        edge_density = float(np.hypot(dx, dy).mean())

        blocks = gray.reshape(16, 32, 16, 32)
        local_std = float(blocks.std(axis=(1, 3)).mean())
        return edge_density, local_std

    ref_edge_density, ref_local_std = measure(ref_arr)
    ren_edge_density, ren_local_std = measure(ren_arr)
    edge_detail_ratio = ren_edge_density / max(ref_edge_density, 1e-5)
    local_texture_ratio = ren_local_std / max(ref_local_std, 1e-5)
    anti_boxy_passed = (edge_detail_ratio >= 0.45) and (local_texture_ratio >= 0.50)
    return {
        "ref_edge_density": ref_edge_density,
        "ren_edge_density": ren_edge_density,
        "edge_detail_ratio": edge_detail_ratio,
        "ref_local_std": ref_local_std,
        "ren_local_std": ren_local_std,
        "local_texture_ratio": local_texture_ratio,
        "anti_boxy_passed": anti_boxy_passed,
    }


def score_from_inventory(inv_path):
    with open(inv_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    items = data.get("objects", [])
    if not items:
        return None
    total = len(items)
    present = sum(1 for it in items if it.get("present", False))
    aligned = sum(float(it.get("grid_overlap", 1.0 if it.get("present", False) else 0.0)) for it in items)
    recall = (present / total) * 100.0
    grid_match = (aligned / total) * 100.0
    return {
        "total_objects": total,
        "present_objects": present,
        "recall_pct": round(recall, 2),
        "grid_overlap_pct": round(grid_match, 2),
        "layout_score": round(0.5 * recall + 0.5 * grid_match, 2),
    }


def check_bottleneck(prev_scores, current_total):
    if len(prev_scores) < 2 or current_total >= 90.0:
        return False, "未触发瓶颈告警"
    g1 = prev_scores[-1] - prev_scores[-2]
    g2 = current_total - prev_scores[-1]
    if g1 < 2.0 and g2 < 2.0:
        return True, (
            f"连续 2 轮综合相似度增益 < 2 分（上轮 {g1:+.2f}，本轮 {g2:+.2f}）且当前 {current_total:.2f} < 90.0，"
            "建议立即暂停并评估切换技术路线（如纯代码 -> Blender 5.2 GLB / PBR -> 工笔三通道 / 原子重拆）。"
        )
    return False, f"增益正常（本轮 {g2:+.2f} 分）"


def main():
    parser = argparse.ArgumentParser(description="2D->3D 复原综合相似度（90% 门禁）与瓶颈检测脚本")
    parser.add_argument("--ref", required=True, help="原始 2D 参考图或切片裁切路径")
    parser.add_argument("--render", required=True, help="本轮 3D 渲染截图路径")
    parser.add_argument("--inventory", default=None, help="可选：物体清单 JSON（含 objects[].present 与 grid_overlap）")
    parser.add_argument("--layout-score", type=float, default=None, help="布局与数量分 (0-100)，若提供 --inventory 可自动计算")
    parser.add_argument("--shape-score", type=float, default=85.0, help="形态结构分 (0-100，基于 2x 微距与多视角零穿模)")
    parser.add_argument("--style-vlm-score", type=float, default=None, help="VLM/人工画风一致度评分 (0-100)，缺省时沿用色彩分布分")
    parser.add_argument("--prev-scores", default="", help="可选：历史轮次综合分，逗号分隔（如 76.5,78.0）用于瓶颈检测")
    parser.add_argument("--out", default=None, help="可选：将 JSON 评估报告写入指定路径")
    args = parser.parse_args()

    ref_arr = load_rgb_array(args.ref, target_size=(512, 512))
    ren_arr = load_rgb_array(args.render, target_size=(512, 512))

    color_info = compute_color_metrics(ref_arr, ren_arr)
    ssim_trend = round(compute_ssim_trend(ref_arr, ren_arr), 4)

    inv_info = score_from_inventory(args.inventory) if args.inventory else None
    if args.layout_score is not None:
        layout_score = float(args.layout_score)
    elif inv_info is not None:
        layout_score = inv_info["layout_score"]
    else:
        layout_score = 90.0

    shape_score = float(args.shape_score)
    style_vlm = float(args.style_vlm_score) if args.style_vlm_score is not None else color_info["color_distribution_score"]
    style_score = round(0.5 * color_info["color_distribution_score"] + 0.5 * style_vlm, 2)

    detail_info = compute_detail_and_texture_metrics(ref_arr, ren_arr)
    edge_detail_ratio = detail_info["edge_detail_ratio"]
    local_texture_ratio = detail_info["local_texture_ratio"]
    anti_boxy_passed = detail_info["anti_boxy_passed"]
    if not anti_boxy_passed:
        shape_score = min(shape_score, round(edge_detail_ratio * 145.0, 2))
        style_score = min(style_score, round(local_texture_ratio * 140.0, 2))

    total_score = round(0.40 * layout_score + 0.30 * shape_score + 0.30 * style_score, 2)
    passed_gate = anti_boxy_passed and total_score >= 90.0

    prev_list = [float(x.strip()) for x in args.prev_scores.split(",") if x.strip()]
    if anti_boxy_passed:
        bottleneck, bottleneck_reason = check_bottleneck(prev_list, total_score)
    else:
        bottleneck = True
        bottleneck_reason = (
            f"触发 Anti-Boxy 低模/缺贴图拦截（edge_detail_ratio={edge_detail_ratio:.6f}，"
            f"local_texture_ratio={local_texture_ratio:.6f}）。"
            "建议切换真三维精雕路线：Blender 5.2 高精 bmesh 构件库 + numpy 水彩贴图逐区精雕，或 AI 图生 3D 单体组装。"
        )

    report = {
        "ref_image": os.path.abspath(args.ref),
        "render_image": os.path.abspath(args.render),
        "scores": {
            "layout_and_count_40pct": round(layout_score, 2),
            "shape_and_morphology_30pct": round(shape_score, 2),
            "style_and_color_30pct": style_score,
            "total_similarity_score": total_score,
        },
        "gate_90_passed": passed_gate,
        "bottleneck_alert": bottleneck,
        "bottleneck_reason": bottleneck_reason,
        "ssim_trend_reference_only": ssim_trend,
        "color_metrics": color_info,
        "inventory_summary": inv_info,
        "detail_and_texture_metrics": detail_info,
        "anti_boxy_passed": anti_boxy_passed,
    }

    text = json.dumps(report, ensure_ascii=False, indent=2)
    print(text)
    if args.out:
        os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(text + "\n")


if __name__ == "__main__":
    main()
