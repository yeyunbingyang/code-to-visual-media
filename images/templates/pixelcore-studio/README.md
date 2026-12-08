# 像素光照工作台模板（Pixelcore Studio）

基于项目技能 [pixelcore](../../../.agents/skills/pixelcore/SKILL.md) 派生的零依赖 WebGL2 程序化像素艺术起步模板。与传统精灵图（sprite sheet）或手绘像素不同，该模板通过 **深度平面 + 表面（形状/法线形态/材质）+ 实时 2D 延迟光照与阴影 + 调色板量化 + 固定步长运动算子** 组合出可编辑、可复现的像素画面；**主攻像素静帧、海报、角色设定表与像素 UI，同时支持像素无缝循环动画（GIF / MP4）与可交互 2D 像素场景。**

## 本地预览

- **Windows 一键启动**：双击或运行 [scripts/start.bat](scripts/start.bat)，默认监听 `http://127.0.0.1:8779/`。
- **命令行启动**：
  ```powershell
  py -m http.server 8779 --bind 127.0.0.1 -d images/templates/pixelcore-studio
  ```
  或使用技能内置静态服务（需 Node.js ≥ 22）：
  ```powershell
  node .agents/skills/pixelcore/scripts/serve.mjs images/templates/pixelcore-studio --port 8779
  ```
- **运行要求**：任意支持 WebGL2 的现代浏览器；完全零外部依赖（无 npm 安装、无打包器、无 CDN）。

## 目录结构

```text
pixelcore-studio/
├── index.html          # WebGL2 全屏像素整数倍缩放入口
├── main.js             # 起步示例场景（含深度分层、材质表面与 2D 实时光照）
├── DECISIONS.md        # 像素帧规格表模板（画幅、平面、形状、材质、光照、动效、调色板）
├── engine/             # pixelcore 零依赖 WebGL2 + Web Audio 引擎（146 个 ES 模块）
└── scripts/start.bat   # Windows 本地预览启动脚本（端口 8779）
```

## 派生具体像素项目（输出至仓库外）

当需要制作具体作品时，可使用技能自带脚手架在**仓库之外**创建目标类型的独立工程（支持 `still`、`loop`、`film`、`game`、`character`、`ui` 六种交付物与任意内部分辨率）：

```powershell
# 示例：创建 480×270 像素无缝循环动画工程
node .agents/skills/pixelcore/scripts/new-project.mjs D:\pixel-works\dusk-station --kind loop --size 480x270

# 示例：创建 270×480 竖版像素海报工程
node .agents/skills/pixelcore/scripts/new-project.mjs D:\pixel-works\lighthouse-poster --kind still --size 270x480

# 示例：创建角色多视角设定表与行走循环工程
node .agents/skills/pixelcore/scripts/new-project.mjs D:\pixel-works\fox-wanderer --kind character --size 320x180
```

## 无头截帧、多通道质检与视频录制

技能内置的 Node.js 脚本需要 **Node.js ≥ 22** 与本机 **Chrome / Chromium**（录制 MP4/GIF 时可选 **FFmpeg**）。Windows 下运行无头脚本前，若未将 `chrome.exe` 加入 `PATH`，可先指定 `CHROME` 环境变量。所有生成的截图、视频与中间产物均应输出到**仓库之外**：

> Windows 提示：若在本机 Intel 核显 / ANGLE Direct3D11 环境下运行无头脚本遇到 `[gl] link failed for composite`，在 `shot.mjs` / `record.mjs` / `round.mjs` 命令末尾追加 `--gpu swiftshader` 即可使用软件 WebGL2 稳定渲染。

```powershell
# Windows 指定本机 Chrome 路径（按实际安装位置调整）
$env:CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"

# 环境自检（Node / WebGL2 / Chrome / FFmpeg）
node .agents/skills/pixelcore/scripts/selftest.mjs

# 导出最终画面与 albedo / normal / light 调试通道对照图
node .agents/skills/pixelcore/scripts/shot.mjs images/templates/pixelcore-studio/index.html --out D:\pixel-out\preview.png --view final,albedo,normal,light --scale 2 --gpu swiftshader

# 固定步长录制 4 秒无缝循环 MP4（并检验首尾接缝）
node .agents/skills/pixelcore/scripts/record.mjs images/templates/pixelcore-studio/index.html --out D:\pixel-out\loop.mp4 --seconds 4 --check --gpu swiftshader
```
