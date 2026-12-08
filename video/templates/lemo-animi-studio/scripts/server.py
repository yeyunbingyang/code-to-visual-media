#!/usr/bin/env python3
"""Local preview & guide server for Lemo-Animi Studio (port 8777)."""

from __future__ import annotations

import argparse
import http.server
import json
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
import urllib.parse
from pathlib import Path

STUDIO_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = STUDIO_DIR.parent.parent.parent
SKILL_DIR = REPO_ROOT / ".agents" / "skills" / "lemo-animi"
STYLES_DIR = SKILL_DIR / "styles"
SKILL_SCRIPTS_DIR = SKILL_DIR / "scripts"

VALID_SIZES = {"landscape", "portrait", "square"}
VALID_LANGS = {"zh", "en"}

COURSEWARE_GUIDE = {
    "clay": {
        "material": "油性黏土 / 软陶雕塑",
        "scenarios": ["物理/生物拟人教具", "低龄科普主角立牌", "立体圆润地貌与实验道具"],
        "tip": "适合高辨识度角色与夸张动作反馈，建议在课件中配合暖柔主光与柔和接触阴影。",
        "primary_ref": "ref/texture.jpg",
    },
    "papercraft": {
        "material": "卡纸剪刻 / 纸雕灯箱",
        "scenarios": ["立体书多层知识面板", "历史/地理分层沙盘", "逆光剪影与景深舞台"],
        "tip": "可与本仓库 papercraft-diorama 模板联动，用前后分层与暖背光强化空间纵深。",
        "primary_ref": "ref/layer.png",
    },
    "tin": {
        "material": "复古印花铁皮 / 发条金属",
        "scenarios": ["机械传动与齿轮原理", "工业历史教具展品", "节拍型步骤状态演示"],
        "tip": "金属印刷纹理与轻微顿挫节奏极适合表达机械结构、齿轮啮合与开关状态。",
        "primary_ref": "ref/character.png",
    },
    "felt": {
        "material": "戳戳乐羊毛毡 / 毛绒织感",
        "scenarios": ["启蒙故事交互绘本", "情绪与自然节气场景", "暖灯冷夜氛围教学卡片"],
        "tip": "柔和纤维质感降低视觉压迫感，适合讲故事型课件与低龄交互引导界面。",
        "primary_ref": "ref/texture.jpg",
    },
    "cardboard": {
        "material": "瓦楞纸板 / 胶带马克笔",
        "scenarios": ["创客与工程搭建实验箱", "手工原型结构拆解", "趣味物理装置模型"],
        "tip": "天然带有手工实验与原型搭建感，适合 STEM 创客课程和可拆卸结构讲解。",
        "primary_ref": "ref/texture.jpg",
    },
    "wood": {
        "material": "清漆木雕 / 关节木偶",
        "scenarios": ["力学滑轮杠杆木质教具", "古典建筑构件与榫卯", "关节运动学演示模型"],
        "tip": "清晰的关节分区与温润木纹适合展示受力、力臂、转动轴与古典器械结构。",
        "primary_ref": "ref/bg_wide.jpg",
    },
    "crochet": {
        "material": "毛线钩织 / 糖果色编织",
        "scenarios": ["生物细胞与微观结构编织", "生态群落微缩沙盘", "轻松明快的互动知识地图"],
        "tip": "色彩明亮且细节丰富，适合把抽象生物/生态结构具象化为可点击微缩模型。",
        "primary_ref": "ref/bg_wide.jpg",
    },
    "fabric": {
        "material": "花布拼布 / 纽扣针脚",
        "scenarios": ["民俗地理与田园地图", "布艺角色与路线演进板", "温暖人文主题互动课件"],
        "tip": "自带拼布地图（bg_map.jpg）与缝线层次，适合人文、地理与路线讲解课件。",
        "primary_ref": "ref/bg_map.jpg",
    },
}

ASSET_LABELS = {
    "poster.jpg": ("风格海报", "opaque", "video"),
    "ref/bg_wide.jpg": ("全景空背景", "opaque", "video"),
    "ref/bg_mid.jpg": ("中景空背景", "opaque", "video"),
    "ref/bg_close.jpg": ("近景空背景", "opaque", "video"),
    "ref/bg_map.jpg": ("拼布地图底图", "opaque", "courseware"),
    "ref/character.png": ("角色透明立绘", "transparent", "both"),
    "ref/sheet8.png": ("8 格动作序列", "transparent", "video"),
    "ref/sheet8_top.png": ("8 格俯视动作", "transparent", "video"),
    "ref/sheet4.png": ("4 格表情特写", "transparent", "video"),
    "ref/sheet4_full.png": ("4 格全身特写", "transparent", "video"),
    "ref/prop.png": ("透明道具素材", "transparent", "courseware"),
    "ref/prop_body.png": ("道具主体组件", "transparent", "courseware"),
    "ref/prop_bubble.png": ("气泡道具素材", "transparent", "courseware"),
    "ref/prop_weedbent.png": ("水草道具素材", "transparent", "courseware"),
    "ref/fx.png": ("特效序列贴片", "transparent", "video"),
    "ref/layer.png": ("纸艺分层剪影", "transparent", "courseware"),
    "ref/texture.jpg": ("材质表面底纹", "opaque", "courseware"),
}


def load_styles() -> list[dict]:
    items = []
    if not STYLES_DIR.exists():
        return items
    for style_dir in sorted(STYLES_DIR.iterdir()):
        if not style_dir.is_dir() or style_dir.name.startswith("_"):
            continue
        meta_path = style_dir / "style.json"
        if not meta_path.exists():
            continue
        data = json.loads(meta_path.read_text(encoding="utf-8"))
        sid = data.get("id", style_dir.name)
        gallery = []
        poster = style_dir / "poster.jpg"
        if poster.exists():
            gallery.append({
                "rel": "poster.jpg",
                "url": f"/styles-assets/{sid}/poster.jpg",
                "label": ASSET_LABELS["poster.jpg"][0],
                "kind": ASSET_LABELS["poster.jpg"][1],
                "usage": ASSET_LABELS["poster.jpg"][2],
            })
        ref_dir = style_dir / "ref"
        if ref_dir.exists():
            order = list(ASSET_LABELS.keys())
            ref_files = sorted(
                ref_dir.iterdir(),
                key=lambda p: order.index(f"ref/{p.name}") if f"ref/{p.name}" in order else 999,
            )
            for f in ref_files:
                if not f.is_file() or f.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                    continue
                rel = f"ref/{f.name}"
                label, kind, usage = ASSET_LABELS.get(rel, (f.stem, "transparent" if f.suffix.lower() == ".png" else "opaque", "both"))
                gallery.append({
                    "rel": rel,
                    "url": f"/styles-assets/{sid}/{rel}",
                    "label": label,
                    "kind": kind,
                    "usage": usage,
                })

        thumb = f"/styles-assets/{sid}/poster.jpg" if poster.exists() else (
            gallery[0]["url"] if gallery else ""
        )
        cw = COURSEWARE_GUIDE.get(sid, {
            "material": data.get("name", sid),
            "scenarios": ["交互式课件材质与道具"],
            "tip": "参考 STYLE.md 与 style.json 统一课件材质与打光。",
            "primary_ref": "ref/character.png",
        })
        items.append({
            "id": sid,
            "num": data.get("num", 99),
            "name": data.get("name", sid),
            "en": data.get("en", sid),
            "line": data.get("line", ""),
            "line_en": data.get("line_en", ""),
            "best": data.get("best", {}),
            "good_for": data.get("good_for", []),
            "bad_for": data.get("bad_for", []),
            "preset": {
                "on": data.get("preset", {}).get("on", 2),
                "sat": data.get("preset", {}).get("grade", {}).get("sat", 1.0),
                "bloom": data.get("preset", {}).get("grade", {}).get("bloom", 0),
                "shadow": data.get("preset", {}).get("shadow", {}).get("kind", "contact"),
            },
            "music": {
                "desc": data.get("music", {}).get("desc", ""),
                "bpm": data.get("music", {}).get("bpm", []),
            },
            "thumb": thumb,
            "gallery": gallery,
            "courseware": cw,
            "paths": {
                "styleMd": f".agents/skills/lemo-animi/styles/{sid}/STYLE.md",
                "styleJson": f".agents/skills/lemo-animi/styles/{sid}/style.json",
                "promptsDir": f".agents/skills/lemo-animi/styles/{sid}/prompts/",
                "primaryRef": f".agents/skills/lemo-animi/styles/{sid}/{cw['primary_ref']}",
            },
        })
    items.sort(key=lambda x: x["num"])
    return items


def is_inside_repo(target: Path) -> bool:
    try:
        target.resolve().relative_to(REPO_ROOT.resolve())
        return True
    except ValueError:
        return False


class StudioHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STUDIO_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:
        sys.stdout.write(f"[studio] {self.address_string()} - {format % args}\n")

    def _send_json(self, code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/styles":
            default_root = str(Path(tempfile.gettempdir()) / "lemo-animi-films")
            self._send_json(200, {
                "ok": True,
                "defaultOutputRoot": default_root,
                "styles": load_styles(),
            })
            return

        if parsed.path.startswith("/styles-assets/"):
            rel = urllib.parse.unquote(parsed.path[len("/styles-assets/"):])
            candidate = (STYLES_DIR / rel).resolve()
            try:
                candidate.relative_to(STYLES_DIR.resolve())
            except ValueError:
                self.send_error(403, "Forbidden")
                return
            if not candidate.is_file():
                self.send_error(404, "Asset not found")
                return
            ctype, _ = mimetypes.guess_type(str(candidate))
            data = candidate.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", ctype or "application/octet-stream")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=3600")
            self.end_headers()
            self.wfile.write(data)
            return

        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/init-film":
            self.send_error(404, "Not found")
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception as exc:
            self._send_json(400, {"ok": False, "error": f"无效 JSON 请求：{exc}"})
            return

        style = str(body.get("style", "clay")).strip()
        name = re.sub(r"[^a-zA-Z0-9_-]", "-", str(body.get("name", "my-film")).strip()) or "my-film"
        try:
            dur = int(body.get("dur", 40))
        except ValueError:
            dur = 40
        dur = max(20, min(120, dur))
        size = str(body.get("size", "landscape")).strip()
        lang = str(body.get("lang", "zh")).strip()
        out_raw = str(body.get("outputDir", "")).strip()

        valid_styles = {s["id"] for s in load_styles()}
        if style not in valid_styles:
            self._send_json(400, {"ok": False, "error": f"未知风格 ID：{style}"})
            return
        if size not in VALID_SIZES:
            self._send_json(400, {"ok": False, "error": f"无效画幅：{size}"})
            return
        if lang not in VALID_LANGS:
            self._send_json(400, {"ok": False, "error": f"无效语言：{lang}"})
            return

        out_path = Path(out_raw) if out_raw else (Path(tempfile.gettempdir()) / "lemo-animi-films" / name)
        if is_inside_repo(out_path):
            self._send_json(400, {"ok": False, "error": "按仓库规范，影片工程目录必须位于仓库之外，请更换输出目录。"})
            return

        env = os.environ.copy()
        env["PYTHONUTF8"] = "1"
        env["PYTHONIOENCODING"] = "utf-8"

        cmd = [
            sys.executable,
            "-X",
            "utf8",
            str(SKILL_SCRIPTS_DIR / "init_film.py"),
            str(out_path),
            "--style",
            style,
            "--dur",
            str(dur),
            "--size",
            size,
            "--name",
            name,
            "--lang",
            lang,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", env=env)
        if proc.returncode != 0:
            self._send_json(500, {
                "ok": False,
                "error": proc.stderr.strip() or proc.stdout.strip() or "init_film.py 执行失败",
            })
            return

        created = sorted(p.name for p in out_path.iterdir()) if out_path.exists() else []
        self._send_json(200, {
            "ok": True,
            "outputDir": str(out_path),
            "files": created,
            "stdout": proc.stdout.strip(),
            "promptHint": f"用 lemo-animi 做一支 {dur} 秒、{size} 画幅、{style} 风格的定格动画短片，工作目录使用 {out_path}，故事主题：<填写你的故事>",
        })


def main() -> None:
    parser = argparse.ArgumentParser(description="Lemo-Animi Studio local server")
    parser.add_argument("--port", type=int, default=8777)
    parser.add_argument("--bind", default="127.0.0.1")
    args = parser.parse_args()

    server = http.server.ThreadingHTTPServer((args.bind, args.port), StudioHandler)
    print(f"Lemo-Animi Studio running at http://{args.bind}:{args.port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
