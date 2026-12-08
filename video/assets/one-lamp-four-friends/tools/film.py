"""在三维舞台中定位黏土画格、站台道具和灯轴，按每两帧一格输出。"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import functools
import json
import math
from pathlib import Path
import subprocess

import cv2
import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 1920, 1080
OUT = ROOT / "out"
ROLES = ("nuo-nuo", "guga", "doro", "fibi")
GRID = {
    **{name: (1, 4) for name in ROLES},
    "guga-crank": (2, 4),
    "nuo-inspect": (2, 4),
    "doro-wedge": (2, 4),
    "fibi-pin": (2, 4),
    "fibi-map": (2, 4),
    "guga-payoff": (2, 2),
    "nuo-payoff": (2, 2),
    "clip-and-map": (1, 3),
    "lamp-glow": (2, 4),
    "repair-insert": (2, 2),
}
SHOTS = (
    ("station", 0, 6, "斜前方全景", 1.64, -0.10),
    ("side", 6, 12, "摇柄侧面中景", 1.20, 0.14),
    ("low", 12, 18, "贴地近景", 0.75, 0.22),
    ("reverse", 18, 22.33, "齿轮反侧", 1.25, -0.17),
    ("insert", 22.33, 26, "轴孔特写", 1.10, 0.10),
    ("lamp", 26, 33, "灯罩近景", 1.03, 0.16),
    ("return", 33, 40, "站台尾镜", 1.88, -0.08),
)


@dataclass
class View:
    """带俯仰的透视相机。所有图层沿实际相机距离排序。"""

    height: float
    pitch: float

    def __post_init__(self):
        cos_pitch = math.cos(self.pitch)
        sin_pitch = math.sin(self.pitch)
        self.right = np.array([1.0, 0.0, 0.0])
        self.up = np.array([0.0, cos_pitch, sin_pitch])
        self.forward = np.array([0.0, -sin_pitch, cos_pitch])
        self.eye = np.array([0.0, self.height, 0.0])
        self.focal = WIDTH * .79

    def at_depth(self, x, y, depth):
        ray = self.forward + self.right * ((x - .5) * WIDTH / self.focal)
        ray += self.up * ((.5 - y) * HEIGHT / self.focal)
        return self.eye + ray * depth

    def floor(self, x, y):
        ray = self.at_depth(x, y, 1) - self.eye
        return self.eye - ray * (self.height / ray[1])

    def project(self, point):
        direction = point - self.eye
        depth = float(direction @ self.forward)
        x = WIDTH * .5 + self.focal * (direction @ self.right) / depth
        y = HEIGHT * .5 - self.focal * (direction @ self.up) / depth
        return float(x), float(y), depth


@dataclass
class Object:
    """舞台对象包含世界坐标、相机方向与实际尺寸。"""

    view: View
    position: np.ndarray
    image: Image.Image
    height: float
    width: float | None = None
    angle: float = 0
    opacity: float = 1
    shadow: bool = False
    yaw: float = 0

    def draw(self, frame):
        x, y, depth = self.view.project(self.position)
        height = max(1, round(self.height * self.view.focal / depth))
        width = max(1, round(self.width * self.view.focal / depth)) if self.width else max(
            1, round(height * self.image.width / self.image.height)
        )
        if self.shadow:
            shadow(frame, round(x), round(y), width)
        sprite = scaled(self.image, width, height)
        if self.yaw:
            sprite, left, top = self.project_surface(sprite)
        else:
            left, top = x - sprite.width / 2, y - sprite.height
        if self.angle:
            expanded = sprite.rotate(self.angle, resample=Image.Resampling.BICUBIC, expand=True)
            left -= (expanded.width - sprite.width) / 2
            top -= expanded.height - sprite.height
            sprite = expanded
        if self.opacity < .995:
            sprite = sprite.copy()
            sprite.putalpha(sprite.getchannel("A").point(lambda v: round(v * self.opacity)))
        frame.alpha_composite(sprite, (round(left), round(top)))

    def project_surface(self, sprite):
        """将带材质的平面围绕世界纵轴旋转后再次投影。"""
        direction = np.array([math.cos(self.yaw), 0, math.sin(self.yaw)])
        vertical = np.array([0, self.height, 0])
        half_width = (self.width or self.height * sprite.width / sprite.height) * .5
        half = direction * half_width
        bottom_left, bottom_right = self.position - half, self.position + half
        corners = (bottom_left + vertical, bottom_right + vertical, bottom_right, bottom_left)
        projected = np.float32([self.view.project(point)[:2] for point in corners])
        left, top = np.floor(projected.min(axis=0))
        right, bottom = np.ceil(projected.max(axis=0))
        target = projected - np.float32([left, top])
        input_corners = np.float32(((0, 0), (sprite.width - 1, 0),
                                    (sprite.width - 1, sprite.height - 1), (0, sprite.height - 1)))
        transform = cv2.getPerspectiveTransform(input_corners, target)
        pixels = cv2.warpPerspective(np.array(sprite), transform, (max(1, int(right - left)), max(1, int(bottom - top))))
        return Image.fromarray(pixels), left, top


def shadow(frame, x, y, width):
    """按角色落点给照片地板添加接触阴影。"""
    radius = max(5, round(width * .42))
    height = max(5, radius // 5)
    xx, yy = np.meshgrid(np.linspace(-2, 2, radius * 2), np.linspace(-2, 2, height * 2))
    alpha = np.uint8(99 * np.exp(-(xx * xx + yy * yy)))
    patch = Image.new("RGBA", (2 * radius, 2 * height), (48, 38, 36))
    patch.putalpha(Image.fromarray(alpha))
    frame.alpha_composite(patch, (x - radius, y - height + 2))



# 图片对象不可哈希，使用稳定的画格键缓存缩放结果。
def scaled(source, width, height):
    return resize_sprite(POINTERS[id(source)], width, height)


@functools.lru_cache(maxsize=240)
def resize_sprite(key, width, height):
    return SPRITES[key].resize((width, height), Image.Resampling.LANCZOS)


def asset_path(name):
    directory = "preview" if name in (*ROLES, "station") else "src"
    filename = "reverse" if name == "insert" else name
    return ROOT / directory / f"{filename}.png"


def crop_cell(cell, clean_islands=True):
    """按透明轮廓裁切并清理外围微小断片。"""
    rgba = np.array(cell)
    alpha = rgba[:, :, 3]
    if clean_islands:
        _, labels, stats, _ = cv2.connectedComponentsWithStats(np.uint8(alpha >= 70))
        if stats.shape[0] > 1:
            area = stats[1:, cv2.CC_STAT_AREA]
            solid = np.isin(labels, np.flatnonzero(area >= max(35, area.max() * .005)) + 1)
            boundary = cv2.dilate(np.uint8(solid), np.ones((7, 7), dtype=np.uint8))
            rgba[:, :, 3] *= boundary
    result = Image.fromarray(rgba)
    bounds = result.getchannel("A").getbbox()
    if bounds is None:
        raise ValueError("画格里找不到可见素材")
    return result.crop(bounds)


def load_assets():
    for name, (rows, columns) in GRID.items():
        art = Image.open(asset_path(name)).convert("RGBA")
        for index in range(rows * columns):
            row, column = divmod(index, columns)
            box = (
                column * art.width // columns, row * art.height // rows,
                (column + 1) * art.width // columns, (row + 1) * art.height // rows
            )
            try:
                cell = crop_cell(art.crop(box), name != "lamp-glow")
            except ValueError:
                if name == "lamp-glow":
                    continue
                raise ValueError(f"{name} 第 {index + 1} 格没有可用图像") from None
            SPRITES[name, index] = cell
            POINTERS[id(cell)] = (name, index)


def smooth(start, end, t):
    value = min(1, max(0, (t - start) / (end - start)))
    return value * value * (3 - 2 * value)


def key(t, thresholds):
    return sum(t >= stamp for stamp in thresholds)


def puppet(view, sheet, index, x, y, size, dx=0, dz=0, lift=0, lean=0):
    floor = view.floor(x, y)
    depth = view.project(floor)[2]
    position = floor + np.array([dx, lift, dz])
    if sheet in ROLES:
        factor = 1
    else:
        base = np.median([image.height for (name, _), image in SPRITES.items() if name == sheet])
        factor = np.clip(SPRITES[sheet, index].height / base, .77, 1.23)
    return Object(view, position, SPRITES[sheet, index],
                  size * HEIGHT / view.focal * depth * factor, angle=lean, shadow=True)


def prop(view, sheet, index, x, y, size, depth=3.3, opacity=1, angle=0, yaw=0):
    return Object(view, view.at_depth(x, y, depth), SPRITES[sheet, index],
                  size * HEIGHT / view.focal * depth, angle=angle, opacity=opacity, yaw=yaw)


@functools.lru_cache(maxsize=120)
def backdrop(name, grade):
    art = Image.open(asset_path(name)).convert("RGB")
    if name == "insert":
        art = art.crop((int(art.width * .31), int(art.height * .27), art.width, art.height)).filter(ImageFilter.GaussianBlur(13))
    clean = ImageOps.fit(art, (WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    colors = np.asarray(clean, dtype=np.float32)
    if name not in ("return", "lamp-lit"):
        factor = (.86 - grade * .19, .88 - grade * .16, .95 - grade * .10)
    else:
        factor = (.90, .89, .91)
    colors *= factor
    pixels = np.uint8(np.clip(colors, 0, 255))
    if name == "side":
        mask = crank_mask()
        pixels = cv2.inpaint(pixels, cv2.dilate(mask, np.ones((9, 9), dtype=np.uint8)), 5, cv2.INPAINT_TELEA)
    return Image.fromarray(pixels).convert("RGBA")


def wide(view, t, finale=False):
    roles = ("nuo-nuo", "guga", "doro", "fibi")
    if finale:
        # 尾镜从站台侧面俯拍，四人的落脚点随站台前缘的透视向内排列。
        xs, ys = (.21, .38, .55, .72), (.67, .73, .78, .81)
    else:
        xs, ys = (.14, .31, .48, .66), (.69, .75, .80, .82)
    cast = []
    for i, (role, x, y) in enumerate(zip(roles, xs, ys)):
        size = (.37, .37, .36, .40)[i]
        if role == "fibi":
            thresholds = (33.58, 34.33, 35.08, 35.91, 36.58, 37.91, 38.42) if finale else (
                .83, 1.33, 1.95, 2.66, 3.33, 4.08, 4.66)
            map_pose = key(t, thresholds)
            cast.append(puppet(view, "fibi-map", map_pose, x, y, size))
            if not finale:
                offset = (-.018, .025, .022, .016, .020, .023, .027, .027)[map_pose]
                depth = view.project(cast[-1].position)[2] - .025
                cast.append(prop(view, "clip-and-map", 1, x + offset, y - size * .68, .033,
                                 depth, opacity=.91, angle=-12))
        elif role == "nuo-nuo" and finale:
            cast.append(puppet(view, "nuo-payoff", key(t, (35.08, 38.083, 39.25)), x, y, size))
        else:
            turn = (38.16 + i * .16) if finale else (2.67 + i * .63)
            index = 0 if t < turn else 1 if t < turn + .74 else (2 if finale else 1)
            settle = smooth(turn, turn + .24, t) - smooth(turn + .32, turn + .69, t)
            cast.append(puppet(view, role, index, x, y, size,
                               lift=.045 * settle, lean=-2 * settle))
    return cast


def objects(name, view, t):
    if name == "station":
        return wide(view, t)
    if name == "side":
        pose = key(t, (6.66, 7.17, 7.67, 9.33, 9.67, 10.08, 10.83))
        stumble = smooth(9.33, 9.66, t) - .45 * smooth(10.08, 10.83, t)
        advance = smooth(6.1, 7.18, t)
        return [
            puppet(view, "doro", key(t, (9.58,)), .30, .74, .34),
            puppet(view, "guga-crank", pose, .715, .80, .57, dx=.20 * advance + .14 * stumble,
                   lift=.09 * (smooth(9.41, 9.63, t) - smooth(9.65, 10.083, t)), lean=-3 * stumble),
        ]
    if name == "low":
        pose = key(t, (12.58, 13.16, 13.58, 14.25, 15.83, 16.5, 17.0))
        return [
            puppet(view, "guga", 1, .32, .72, .34, lean=-smooth(15.5, 16.5, t) * 3),
            puppet(view, "nuo-inspect", pose, .64, .86, .59, dx=.21 * smooth(12.5, 14.0, t)),
        ]
    if name == "reverse":
        doro = key(t, (18.58, 19.0, 19.33, 19.9, 20.25, 20.8, 21.42))
        fibi = key(t, (21.0, 21.67, 22.33, 22.70, 23.75, 24.25, 25.17))
        return [
            puppet(view, "doro-wedge", doro, .12, .78, .52, dx=.16 * smooth(18.58, 19.4, t)),
            puppet(view, "fibi-pin", fibi, .43, .77, .54, dx=-.20 * smooth(21.0, 22.33, t)),
        ]
    if name == "insert":
        phase = key(t, (22.66, 23.75, 24.25))
        return [prop(view, "repair-insert", phase, .52, 1.03, 1.04, 2.65,
                     yaw=-.10 + .14 * smooth(22.66, 23.75, t))]
    if name == "lamp":
        pose = key(t, (27.5, 28.75, 30.58))
        cast = [
            puppet(view, "guga-payoff", pose, .56, .94, .66, dx=.13 * smooth(26.67, 27.50, t) - .05 * smooth(30.58, 31.84, t)),
        ]
        lit = smooth(28.25, 29.15, t)
        if lit > 0:
            options = [index for index in range(8) if ("lamp-glow", index) in SPRITES]
            index = options[min(len(options) - 1, int(lit * min(3, len(options) - 1)))]
            cast.append(prop(view, "lamp-glow", index, .773, .34, .23, 3.30, opacity=.28 * lit))
        return cast
    return wide(view, t, finale=True)


def crank_mask():
    """从实拍风格素材勾出可动的曲柄和红色握把。"""
    contour = np.array([
        (.888, .450), (.908, .443), (.918, .475), (.927, .506), (.961, .505),
        (.973, .523), (.968, .546), (.928, .547), (.912, .518), (.904, .480),
    ]) * np.array([WIDTH, HEIGHT])
    alpha = np.zeros((HEIGHT, WIDTH), dtype=np.uint8)
    cv2.fillPoly(alpha, [np.int32(contour)], 255)
    return alpha


@functools.lru_cache(maxsize=1)
def crank_source():
    image = ImageOps.fit(Image.open(asset_path("side")).convert("RGB"), (WIDTH, HEIGHT))
    source = np.asarray(image, dtype=np.uint8)
    alpha = cv2.GaussianBlur(crank_mask(), (5, 5), 0)
    return np.dstack((source, alpha))


def draw_crank(frame, t, view):
    """曲柄绕轴心倾转，三维轴点保持固定。"""
    angle = -71 * smooth(7.17, 8.33, t) + 142 * smooth(8.33, 9.66, t)
    angle -= 70 * smooth(9.66, 11.1, t)
    pivot = view.project(view.at_depth(.894, .450, 3.6))[:2]
    matrix = cv2.getRotationMatrix2D(pivot, angle, 1)
    layer = cv2.warpAffine(crank_source(), matrix, (WIDTH, HEIGHT))
    frame.alpha_composite(Image.fromarray(layer))


@functools.lru_cache(maxsize=1)
def lamp_emission():
    """用亮灯照片色样和相同灯泡位置构建局部照明。"""
    sample = Image.open(asset_path("lamp-lit")).convert("RGB")
    crop = sample.crop((int(.663 * sample.width), int(.325 * sample.height),
                        int(.752 * sample.width), int(.400 * sample.height)))
    glass = np.asarray(crop.resize((142, 77), Image.Resampling.LANCZOS), dtype=np.float32)
    yy, xx = np.ogrid[-1:1:77j, -1:1:142j]
    feather = np.clip(1 - xx ** 2 - yy ** 2, 0, 1) ** .4
    return glass, feather[:, :, None]


def light_lamp(frame, amount):
    """只照亮灯罩下方的墙面，再将亮起的灯泡对齐到原灯罩内。"""
    left, top = 1230, 182
    width, height = 495, 610
    tile = frame.crop((left, top, left + width, top + height))
    colors = np.asarray(tile.convert("RGB"), dtype=np.float32)
    yy, xx = np.ogrid[-.25:1.50:height*1j, -1:1:width*1j]
    falloff = np.exp(-2.5 * xx**2 - 1.7 * (yy - .28)**2)
    colors = np.clip(colors + falloff[:, :, None] * np.float32([82, 40, 6]) * amount, 0, 255)
    frame.paste(Image.fromarray(colors.astype(np.uint8)), (left, top))

    glass, feather = lamp_emission()
    height, width = glass.shape[:2]
    gx, gy = 1415, 219
    base = np.asarray(frame.crop((gx, gy, gx + width, gy + height)).convert("RGB"), dtype=np.float32)
    blend = amount * feather
    visible = np.clip(base * (1 - blend) + glass * blend, 0, 255)
    frame.paste(Image.fromarray(visible.astype(np.uint8)), (gx, gy))


def picture(index):
    t = index / 12
    name, start, end, _, camera_height, pitch = next(shot for shot in SHOTS if shot[1] <= t < shot[2])
    view = View(camera_height, pitch)
    grade = round(13 * smooth(0, 18, t)) / 13
    frame = backdrop(name, grade).copy()
    if name == "lamp":
        lit = smooth(28.25, 29.3, t)
        if lit:
            light_lamp(frame, lit * (.91 + .09 * smooth(30, 32, t)))
    if name == "side":
        draw_crank(frame, t, view)
    cast = objects(name, view, t)
    for actor in sorted(cast, key=lambda obj: view.project(obj.position)[2], reverse=True):
        actor.draw(frame)
    return frame.convert("RGB")


def render(ffmpeg, target):
    """逐格渲染真实帧，编码时将每格保持两帧。"""
    OUT.mkdir(exist_ok=True)
    target.parent.mkdir(parents=True, exist_ok=True)
    mix = ROOT / "audio" / "mix.wav"
    command = [
        ffmpeg, "-hide_banner", "-loglevel", "error", "-n", "-f", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", "12", "-i", "-",
        "-i", str(mix), "-map", "0:v:0", "-map", "1:a:0", "-vf", "fps=24",
        "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p",
        "-af", "volume=-0.6dB", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(target),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as process:
        try:
            for index in range(40 * 12):
                process.stdin.write(picture(index).tobytes())
                if index % 72 == 0:
                    print(f"已渲染 {index}/{40 * 12} 格", flush=True)
        finally:
            process.stdin.close()
        if process.wait():
            raise RuntimeError("FFmpeg 编码失败")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--board", action="store_true")
    parser.add_argument("--lint", action="store_true")
    parser.add_argument("--output", type=Path, default=OUT / "one-lamp-four-friends.mp4")
    args = parser.parse_args()
    load_assets()
    if args.lint:
        metadata = []
        for index, (name, start, end, label, height, pitch) in enumerate(SHOTS):
            if start != (SHOTS[index - 1][2] if index else 0) or end <= start:
                raise ValueError(f"镜头时间轴断开：{name}")
            view = View(height, pitch)
            floor = view.floor(.51, .83)
            px, py, depth = view.project(floor)
            if not np.allclose((floor[1], px / WIDTH, py / HEIGHT), (0, .51, .83)) or depth <= 0:
                raise ValueError(f"站台地面与相机投影不一致：{name}")
            metadata.append(dict(name=name, label=label, start=start, end=end, t=start,
                                 dur=end-start, place="微缩站台", view=label))
        if SHOTS[-1][2] != 40:
            raise ValueError("镜头总长与配乐不一致")
        (ROOT / "work" / "shots.json").write_text(
            json.dumps(dict(fps=24, dur=40, shots=metadata), ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print(f"镜头检查通过：{len(metadata)} 个镜头，40 秒，{len(SPRITES)} 个可读画格")
        return
    if args.board:
        board = Image.new("RGB", (1440, 540))
        for i, t in enumerate((3, 8.5, 15, 23.9, 29.5, 38.7)):
            tile = picture(round(t * 12)).resize((480, 270), Image.Resampling.LANCZOS)
            board.paste(tile, (i % 3 * 480, i // 3 * 270))
        board.save(ROOT / "work" / "board.jpg", quality=93)
        return
    render(args.ffmpeg, args.output)


SPRITES = {}
POINTERS = {}

if __name__ == "__main__":
    main()
