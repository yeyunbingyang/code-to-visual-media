# 项目地图（Project Map）

本手册把 `code-to-visual-media` 仓库里的 **4 大视觉媒体方向、7 个可运行模板与 6 个项目级 Agent 技能** 串成一条可快速反查的路径：**我想做什么效果 → 选哪个模板 → 它用了什么技术与能力 → 怎么打开预览 → 怎么调用对应技能创作新作品**。

> **交互式网页版地图（根目录入口）**：直接双击仓库根目录 [index.html](../index.html)，或运行 [start.bat](../start.bat)（端口 `8770`），即可查看 7 个模板实拍示例图、在「画廊总览 / 按模板标签精读 / 技能协作」间切换、实时探测本地端口，并一键复制启动命令与 Agent 创作提示词。

---

## 1. 30 秒目标反查导图

```mermaid
flowchart LR
    Goal["我想做什么视觉媒体？"]

    Goal --> G1["像素画 / 手绘流程图 / AI 图表"]
    Goal --> G2["2D 光照像素静帧 / 海报 / 无缝循环动效"]
    Goal --> G3["三维空间知识画布 / 多视角交互课件"]
    Goal --> G4["立体纸艺微缩课件 / 折纸动画短视频"]
    Goal --> G5["8 种手工材质定格动画短片 / 课件底纹"]
    Goal --> G8["99 种纯代码驱动短片风格（科普/纪录/插画/数据地图）"]
    Goal --> G6["PMX / VMD 本地 3D 角色展厅与动作试播"]
    Goal --> G7["视频前期多镜头 3D 站位与姿势预演"]

    G1 --> T1["code-art-lab · :8771"] --> S1["配套技能: impeccable + check"]
    G2 --> T2["pixelcore-studio · :8779"] --> S2["主用技能: pixelcore"]
    G3 --> T3["spatial-canvas-engine · :8769"] --> S3["主用技能: impeccable（空间面板与动效）"]
    G4 --> T4["papercraft-diorama · :8775"] --> S4["主用技能: papercraft"]
    G5 --> T5["lemo-animi-studio · :8777"] --> S5["主用技能: lemo-animi"]
    G8 --> T8["lemo-opuscar-studio · :8787"] --> S8["主用技能: lemo-opuscar"]
    G6 --> T6["mmd-model-viewer · :8765"] --> S6["配套技能: impeccable + check"]
    G7 --> T7["scene-blocking-studio · :8773"] --> S7["主用技能: scene-blocking-studio"]
```

---

## 2. 模板与技术总览速查表

| 模板 | 方向 | 预览端口 | 核心技术栈 | 典型媒体产出 | 主用技能 | 快速启动 |
| --- | --- | --- | --- | --- | --- | --- |
| [code-art-lab](../images/templates/code-art-lab/README.md) | 图片与图形 | `8771` | 原生 HTML/JS · Canvas 2D + SVG | 透明 PNG 像素画、可编辑 SVG 流程图 | `impeccable` | `py -m http.server 8771 --bind 127.0.0.1 -d images/templates/code-art-lab` |
| [pixelcore-studio](../images/templates/pixelcore-studio/README.md) | 图片与图形 | `8779` | 零依赖 WebGL2 + Web Audio（146 ES 模块） | 光照像素静帧、海报、角色设定表、GIF/MP4 循环 | `pixelcore` | `images/templates/pixelcore-studio/scripts/start.bat` |
| [spatial-canvas-engine](../courseware/templates/spatial-canvas-engine/README.md) | 可视化课件 | `8769` | 原生 HTML/JS · Three.js（CDN） | 三维空间知识画布、分支讲解与力学立体书实验 | `impeccable` | `courseware/templates/spatial-canvas-engine/scripts/start.bat` |
| [papercraft-diorama](../courseware/templates/papercraft-diorama/README.md) | 可视化课件 | `8775` | Three.js r187 · `papercraft` 库 · Playwright/FFmpeg | 可折叠立体纸艺微缩世界、多画幅纸艺短视频 | `papercraft` | `courseware/templates/papercraft-diorama/scripts/start.bat` |
| [lemo-animi-studio](../video/templates/lemo-animi-studio/README.md) | 代码视频场景 | `8777` | Python 3.11–3.13 + FFmpeg + 本地审片/引导服务 | 8 种手工材质定格动画短片、课件材质底纹 | `lemo-animi` | `video/templates/lemo-animi-studio/scripts/start.bat` |
| [lemo-opuscar-studio](../video/templates/lemo-opuscar-studio/README.md) | 代码视频场景 | `8787` | HTML5 Canvas / WebGL / Three.js + Python 音频 + FFmpeg | 15 大类 99 种纯代码驱动短片（科普/解说/绘本/数据地图/档案纪实） | `lemo-opuscar` | `video/templates/lemo-opuscar-studio/scripts/start.bat` |
| [mmd-model-viewer](../models/templates/mmd-model-viewer/README.md) | 3D 模型与展厅 | `8765` | Vite 6 + Three.js 0.160 + MMDLoader | PMX/VMD 3D 角色展厅、表情特写、骨骼 VMD 导出 | `impeccable` | `cd models/templates/mmd-model-viewer && npm run dev` |
| [scene-blocking-studio](../models/templates/scene-blocking-studio/README.md) | 3D 模型与展厅 | `8773` | React 19 + TypeScript + Vite 8 + Three.js 0.186 + Node HTTP | 多镜头站位与角色姿势预演、1920 级参考 PNG | `scene-blocking-studio` | `models/templates/scene-blocking-studio/scripts/start.bat` |

---

## 3. 七大模板一站式操作卡

### 3.1 代码绘画实验室（`code-art-lab`） · 图片与图形

![代码绘画实验室实拍示例](map/previews/code-art-lab.jpg)

- **能做什么效果**：用结构化 JSON 数据渲染高清晰像素画与手绘感流程图，支持在同一份数据上对比不同渲染效果，并导出透明 PNG 或可编辑 SVG。
- **技术说明与实现机制**：
  - 零构建纯静态前端（原生 HTML / CSS / ES JavaScript），通过本地静态 HTTP 服务加载同目录 JSON 数据（`lighthouse.json`、`workflow.json`）。
  - 像素画模块将等宽字符矩阵与调色板映射为 Canvas 2D 位图与 SVG `<rect>` 矢量双管线；手绘流程图模块通过节点行列坐标计算连线路由，并基于固定随机种子与粗糙度参数生成确定性手绘路径。
- **采用的核心能力**：
  - **双渲染实时对照**：Canvas 2D 位图与 SVG 矢量并排预览，支持整数倍预览缩放而不改变逻辑导出尺寸。
  - **确定性手绘路径**：相同节点数据、笔触粗糙度与随机种子始终复现完全一致的 SVG 路径。
  - **无损产物导出**：一键导出透明背景 PNG 或可直接二次编辑的 SVG 源码。
- **如何查看模板**：
  ```powershell
  py -m http.server 8771 --bind 127.0.0.1 -d images/templates/code-art-lab
  ```
  浏览器打开 `http://127.0.0.1:8771/pixel.html`（像素画）或 `http://127.0.0.1:8771/sketch.html`（手绘流程图），两页内置互切导航。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 关联技能：[impeccable](../.agents/skills/impeccable/SKILL.md)（排版与视觉验收）、[check](../.agents/skills/check/SKILL.md)（提交检查）。
  - **示例提示词 1**：`基于 images/templates/code-art-lab 的像素矩阵格式，为我生成一份 32×32 的“太空望远镜”像素画 JSON 并在 pixel.html 中支持切换预览与导出 PNG。`
  - **示例提示词 2**：`参照 images/templates/code-art-lab/workflow.json，把“代码到视觉媒体四阶段工作流”写成新的手绘流程图数据，并检查节点文字与连线不重叠。`
  - **前置条件**：仅需 Python 3 与现代浏览器，无需安装前端依赖。

---

### 3.2 像素光照工作台模板（`pixelcore-studio`） · 图片与图形 / 像素动效

![像素光照工作台实拍示例](map/previews/pixelcore-studio.jpg)

- **能做什么效果**：制作带真实 2D 延迟光照、投影与材质高光的程序化像素艺术，覆盖像素静帧、竖版海报、角色多视角设定表、像素 UI、无缝循环 GIF/MP4 及可交互 2D 像素场景。
- **技术说明与实现机制**：
  - 基于项目技能 `pixelcore` 的零依赖 **WebGL2 + Web Audio** 引擎（内置 146 个 ES 模块，无 npm、无打包器、无 CDN）。
  - 摒弃传统手绘精灵图，采用「深度平面（depth planes）+ 几何表面（形状 / 法线形态 / 材质）+ 2D 延迟光照与阴影 + 调色板量化 + 固定步长运动算子」管线，所有设计参数记录在 `DECISIONS.md`。
  - 配套 Node.js ≥ 22 无头脚本（`selftest.mjs`、`shot.mjs`、`record.mjs`、`round.mjs`、`new-project.mjs`）调用本机 Chrome 与 FFmpeg 完成自动截帧、多通道质检与视频录制。
- **采用的核心能力**：
  - **2D 延迟光照与法线材质**：支持实时点光源/方向光、投影遮挡、调色板色阶量化与 `final / albedo / normal / light` 四通道调试输出。
  - **六类交付物脚手架**：通过 `new-project.mjs` 在仓库外快速生成 `still`、`loop`、`film`、`game`、`character`、`ui` 独立工程。
  - **固定步长无缝循环录制**：`record.mjs --check` 自动校验循环动画首尾帧接缝并导出 GIF / MP4。
  - **程序化 Web Audio**：内建像素风合成音效能力，无外部音频依赖。
- **如何查看模板**：
  双击 [images/templates/pixelcore-studio/scripts/start.bat](../images/templates/pixelcore-studio/scripts/start.bat)，或运行：
  ```powershell
  py -m http.server 8779 --bind 127.0.0.1 -d images/templates/pixelcore-studio
  ```
  浏览器打开 `http://127.0.0.1:8779/`。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 主用技能：[pixelcore](../.agents/skills/pixelcore/SKILL.md)。
  - **示例提示词 1**：`使用 pixelcore 技能，在 D:\pixel-works\dusk-station 创建一个 480×270 的雨夜车站无缝循环像素动画，带暖黄站台路灯投影与细雨反光，并输出四通道质检图和 4 秒循环 MP4。`
  - **示例提示词 2**：`用 pixelcore 技能做一个 270×480 的竖版复古灯塔像素海报（still），采用黄昏暖橙配深海青调色板，输出仓库外高清 PNG。`
  - **前置条件**：浏览器预览零依赖；无头截帧与录制需 Node.js ≥ 22、本机 Chrome（可设 `$env:CHROME`）与 FFmpeg。派生工程与导出产物**必须放在仓库之外**。

---

### 3.3 空间画布课件引擎（`spatial-canvas-engine`） · 可视化交互课件

![空间画布课件引擎实拍示例](map/previews/spatial-canvas-engine.jpg)

- **能做什么效果**：在真实三维空间中排布知识展板、讲解主线、面板内子步骤与交互式 3D 实验模型（内置力学立体书等四块三维面板），支持像逛博物馆一样自由漫游或按课件节拍讲解。
- **技术说明与实现机制**：
  - 基于原生 HTML / CSS / ES JavaScript 与 **Three.js（jsDelivr CDN）**，结构上将 `app/`（共用渲染与交互逻辑）与 `data/courseware-data.js`（章节、面板、关系、空间布局与初始镜头配置）彻底解耦。
  - 内置「暖纸博物」「展厅暗色」「霓虹」三套界面主题（写入 `localStorage` 持久化）与地面风格切换，全面支持 `prefers-reduced-motion`。
- **采用的核心能力**：
  - **真实三维多视角镜头**：支持 `0`（总览）与 `3 / 2 / 1`（鸟瞰 / 地面 / 平视）平滑补间切换，以及左键平移、右键/`Alt`+左键环视、滚轮缩放、双击聚焦。
  - **三模式讲解流**：`浏览`（左侧悬浮目录）、`课件`（底部主线+面板内分支步骤栏）、`沉浸`（隐藏外围 UI 专注三维视口，`Esc` 退出）。
  - **四维同步组件详情**：按 `I` 展开右侧抽屉，随选中对象同步呈现「结构 / 技术 / 动画 / 交互」说明。
  - **可扩展三维实验面板**：支持在面板内嵌真实 3D 动态实验模型、多媒体视频与纹理档案。
- **如何查看模板**：
  双击 [courseware/templates/spatial-canvas-engine/scripts/start.bat](../courseware/templates/spatial-canvas-engine/scripts/start.bat)，或运行：
  ```powershell
  py -m http.server 8769 --bind 127.0.0.1 -d courseware/templates/spatial-canvas-engine
  ```
  浏览器打开 `http://127.0.0.1:8769/`。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 主用技能：[impeccable](../.agents/skills/impeccable/SKILL.md)（空间面板布局、视觉层级、动效与双尺寸 Chrome 验收）；遵循 [AGENTS.md](../AGENTS.md) 真实 3D 复现规范与 [动画状态表](../courseware/templates/spatial-canvas-engine/docs/ANIMATION_STATUS.md)。
  - **示例提示词 1**：`基于 spatial-canvas-engine，在 data/courseware-data.js 新增一块“光学棱镜折射”三维实验面板，用真实 3D 几何体表现入射光、棱镜与色散角度，并在鸟瞰/地面/平视三种视角下验收。`
  - **示例提示词 2**：`用 impeccable 技能审查 spatial-canvas-engine 在 1024px 窄屏下的顶部胶囊岛与组件详情抽屉间距，优化后用 Chrome 双尺寸截图验收。`
  - **前置条件**：支持 WebGL 的现代浏览器，首次加载需联网访问 jsDelivr CDN。

---

### 3.4 立体纸艺交互课件模板（`papercraft-diorama`） · 可视化交互课件 / 特定纸艺视频

![立体纸艺交互课件实拍示例](map/previews/papercraft-diorama.jpg)

- **能做什么效果**：构建仿佛真实拍摄的立体书微缩纸艺世界——有厚度的印刷卡纸从纸面底座通过折痕铰链弹起，伴随世界色温软阴影、移轴微距景深与柔和翻纸音效；既可交互漫游，也能固定时钟导出多画幅短视频。
- **技术说明与实现机制**：
  - 基于 **Three.js `0.187.0`**（通过 `importmap` + jsDelivr CDN 加载）与内置 `lib/` 纸艺核心库（2D/3D 纸卡厚度建模、折痕铰链弹簧动效、彩色软阴影、移轴镜头、步行碰撞场、合成纸艺音效与生态粒子）。
  - `harness.js` 提供固定三维底座、光照预设（`lights.json`）与固定时钟截图挂钩；制作具体学科课件时主要重写 `scene.js`。
  - 导出静态高分辨率图与视频时，通过技能脚本 `.agents/skills/papercraft/scripts/capture.py` 驱动 Python Playwright + Chrome + FFmpeg 按固定时间轴逐帧渲染并混音。
- **采用的核心能力**：
  - **参数化纸艺结构族**：内置交叉卡、折盒、棱柱、扇形、平台、层叠浮雕等基础结构（可在 `structures.html` 对照查看）。
  - **URL 参数即时调优**：支持 `?still`（固定鸟瞰）、`?roam`（自由漫游）、`?mood=golden|dusk|night`（切换时段色温）、`?size=1080x1920` / `?aspect=9:16`（竖屏裁切预览）。
  - **交互式折叠与漫游**：WASD/方向键漫游、点击触发局部纸卡折叠/展开与纸艺拟音。
  - **确定性视频与多画幅导出**：一条 `capture.py` 命令支持 16:9 横屏、9:16 竖屏 Reel 或方形视频渲染，并可附加 `--audio` 混入合成纸艺音效。
- **如何查看模板**：
  双击 [courseware/templates/papercraft-diorama/scripts/start.bat](../courseware/templates/papercraft-diorama/scripts/start.bat)，或运行：
  ```powershell
  py -m http.server 8775 --bind 127.0.0.1 -d courseware/templates/papercraft-diorama
  ```
  浏览器打开 `http://127.0.0.1:8775/`（主场景）或 `http://127.0.0.1:8775/structures.html`（纸艺结构样例）。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 主用技能：[papercraft](../.agents/skills/papercraft/SKILL.md)。
  - **示例提示词 1**：`使用 papercraft 技能，基于 courseware/templates/papercraft-diorama 制作一个“古代水运仪象台”立体纸艺交互课件，包含可点击展开的齿轮与水轮分层纸卡，并支持黄昏光照切换。`
  - **示例提示词 2**：`使用 papercraft 技能把当前纸艺微缩场景按 9:16 竖屏、8 秒时间轴渲染为带纸艺音效的演示短视频，输出到 D:\papercraft-out\。`
  - **前置条件**：浏览器交互预览需联网加载 Three.js CDN；使用 `capture.py` 截帧/录视频需本机安装 Python 3（numpy/Pillow/Playwright）、Chrome 与 FFmpeg，输出目录必须在仓库之外。

---

### 3.5 定格动画视频工作台（`lemo-animi-studio`） · 代码视频场景 / 课件手工材质

![定格动画视频工作台实拍示例](map/previews/lemo-animi-studio.jpg)

- **能做什么效果**：用「生图负责像，代码负责动」的流水线批量生产 **黏土、纸艺、铁皮玩具、羊毛毡、纸板箱、木偶、钩织、拼布** 8 种固定手工材质的定格动画短片；其材质风格规范与底纹图也可直接复用于交互式课件材质。
- **技术说明与实现机制**：
  - **前端引导与预览层**：内置轻量 Python 本地服务（`scripts/server.py`）与可视化引导页（端口 `8777`），集中展示 8 种材质真实样片、透明角色立绘、动作表与底纹，并支持表单化一键在仓库外初始化工程（强制 UTF-8 避免 Windows `gbk` 编码问题）。
  - **视频合成引擎层**：位于 `.agents/skills/lemo-animi/` 的 Python 3.11–3.13 + FFmpeg 核心脚本集（`init_film.py`、`cut.py`、`layers.py`、`fx.py`、`bookends.py`、`sound.py`、`review.py`、`selfcheck.py`），通过结构化分镜与声音表驱动逐帧合成。
- **采用的核心能力**：
  - **8 套锁定材质风格包**：每套自带固定提示词槽位与材质底纹，保证角色、道具、背景跨镜头质感统一。
  - **拍二（on twos）程序化合成**：自动对透明 PNG 动作表切片、锚点对齐、多图层视差合成、运镜推拉、转场、调色、片头片尾与中英文字幕渲染。
  - **统一配乐与拟音管线**：基于 `sound.json` 合成真实乐器采样配乐、拟音（foley）与可选 `edge-tts` 旁白混音。
  - **本地 Web 审片台与质检**：`review.py` 提供逐镜头审片迭代界面，`selfcheck.py` 负责成片前参数与完整性核验；可视化引导页还支持一键切换「视频短片（主）」与「课件材质（辅）」双视角。
- **如何查看模板**：
  双击 [video/templates/lemo-animi-studio/scripts/start.bat](../video/templates/lemo-animi-studio/scripts/start.bat)，浏览器打开 `http://127.0.0.1:8777/`；或使用 PowerShell 命令行：
  ```powershell
  .\video\templates\lemo-animi-studio\scripts\new-film.ps1 -ListStyles
  ```
- **如何用技能创建新媒体效果 & 前置条件**：
  - 主用技能：[lemo-animi](../.agents/skills/lemo-animi/SKILL.md)。
  - **示例提示词 1**：`用 lemo-animi 做一个 40 秒横屏的黏土定格动画短片，讲一只爱收集纽扣的刺猬在雨天找回最后一枚金纽扣的故事，工程建在 D:\films\hedgehog-button。`
  - **示例提示词 2**：`参考 lemo-animi 的羊毛毡（felt）材质规范与底纹纹理，帮我为当前三维课件设计一套暖灯夜色雪景的材质配色与贴图方案。`
  - **前置条件**：核心合成需 Python 3.11–3.13 与 FFmpeg；首次完整安装配乐采样（`setup.sh`）约需 1.7 GB 磁盘空间。遵循 **CC BY-NC 4.0** 许可，所有影片工程与渲染成片必须存放在仓库之外。

---

### 3.5b 代码电影风格工作台（`lemo-opuscar-studio`） · 代码视频场景

![代码电影风格工作台实拍示例](map/previews/lemo-opuscar-studio.jpg)

- **能做什么效果**：零视频生成模型、零素材库，用纯代码驱动 15 大类 **99 种短片风格**（涵盖剪辑纪实、油画/水彩插画、白板/黑板速写、水墨/皮影/浮世绘、版画/平面排版、蓝图/拆解图解、卡通、数据地图、卫星/激光雷达简报与 3D 微缩），并支持基于库内风格改出或从空白创建自己的专属风格。
- **技术说明与实现机制**：
  - **风格检索与导演提示词工作台**：零依赖纯静态前端（端口 `8787`），离线加载 99 种风格目录与 98 张官方样片缩略海报，按分类与关键词即时检索并生成仓库外导演提示词与环境初始化命令。
  - **代码制片引擎层**：位于 `.agents/skills/lemo-opuscar/` 的 `SKILL.md` 与 `scripts/setup.sh` 在首次运行时将上游风格库稀疏克隆至 `~/lemo-opuscar`（仓库外），用 Playwright 逐帧渲染 Canvas / WebGL / Three.js 页面，并用 Python 合成配乐与 TTS 旁白、FFmpeg 混音封装。
- **采用的核心能力**：
  - **15 大类 99 种可检索风格联系表**：覆盖中英文名、slug、样片时长、适用场景与 `✦` 需外部生图标记。
  - **全流程导演与技术规范**：上游 `DIRECTOR.md` / `TECHNIQUE.md` / `STYLE.md` 约束分镜、运镜、节奏、旁白、配乐与自检。
  - **自建专属风格**：支持将任意库内风格改造成自有品牌色与角色，或从零建立新风格保存到 `~/lemo-my-styles/`。
- **如何查看模板**：
  双击 [video/templates/lemo-opuscar-studio/scripts/start.bat](../video/templates/lemo-opuscar-studio/scripts/start.bat)，或运行：
  ```powershell
  py -m http.server 8787 --bind 127.0.0.1 -d video/templates/lemo-opuscar-studio
  ```
  浏览器打开 `http://127.0.0.1:8787/`。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 主用技能：[lemo-opuscar](../.agents/skills/lemo-opuscar/SKILL.md)。
  - **示例提示词 1**：`使用 lemo-opuscar 技能，采用「水彩笔刷 / Watercolor Brush」（watercolor）风格，制作一支 45 秒横屏纯代码短片，讲我们家乡老茶厂一天的制茶过程，先看分镜，工程输出到 D:\films\tea-watercolor。`
  - **示例提示词 2**：`使用 lemo-opuscar 技能，用「产品拆解 / Exploded Teardown」（teardown）风格做一支 40 秒机械键盘结构解说短片，工程建在 D:\films\keyboard-teardown。`
  - **前置条件**：需 Node.js 20+、FFmpeg 7+ 与 Python 3.11+（或 `uv`）；其中标有 `✦` 的 3 种风格需外部生图工具。风格库缓存（`~/lemo-opuscar`）、影片工程与渲染成片均须存放在仓库之外。

---

### 3.6 MMD 模型预览器（`mmd-model-viewer`） · 3D 模型与展厅

![MMD 模型预览器实拍示例](map/previews/mmd-model-viewer.jpg)

- **能做什么效果**：暗炭香槟金四象限悬浮工作台风格的本地 PMX/VMD 3D 角色展厅，支持角色头像网格浏览、表情融合控制与特写画中画、VMD 动作倍速播放、骨骼摆姿关键帧编辑与高清摄影抓拍。
- **技术说明与实现机制**：
  - 基于 **Vite 6 + Three.js `0.160.0` + MMDLoader** 构建，完全离线运行，不依赖任何在线 CDN。
  - `vite.config.js` 自动按优先级将 `/models/*` 映射到环境变量 `MODELS_DIR`、本目录 `models/` 或方向共享素材库 `models/assets/mmd-library/`，通过 `catalog.json` 动态加载角色与动作清单。
- **采用的核心能力**：
  - **正交离屏自动头像渲染**：首次载入角色时自动从正交人脸镜头离屏截取真实 3D 头像并缓存至 `localStorage`，组成 3 列角色头像网格。
  - **表情实时混合与透明画中画**：行式表情滑块联动右上角透明面部特写视口（按 `F` 开关）。
  - **VMD 动作播放与骨骼关键帧导出**：支持临时导入本地 `.vmd`、`0.25x–1.5x` 倍速与进度拖拽，以及骨骼关节拾取、局部旋转环、30fps 关键帧插值与 VMD 导出。
  - **影棚灯光、纯净模式与高清抓拍**：暗夜棚/柔光棚/轮廓光预设、右下角 3D 方向轴球三视图直达、按 `H` 隐藏全部 UI 进入纯净模式、一键导出当前 3D 画面高清 PNG。
- **如何查看模板**：
  ```powershell
  cd models/templates/mmd-model-viewer
  npm install
  npm run dev
  ```
  浏览器打开 `http://127.0.0.1:8765/`（快捷键：`1/2/3` 视角、`R` 重置、`Space` 播放暂停、`F` 表情特写、`H` 纯净模式、`Tab` 面板开关）。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 配套技能：[impeccable](../.agents/skills/impeccable/SKILL.md)（展厅 UI 交互优化与双尺寸验收）、[check](../.agents/skills/check/SKILL.md)。
  - **示例提示词 1**：`在 mmd-model-viewer 中新增一套“舞台逆光”影棚灯光预设，并确保在 1024px 窄屏下底部双层悬浮坞与 3D 方向轴球互不遮挡。`
  - **示例提示词 2**：`帮我给 models/assets/mmd-library/ 里的本地 PMX 模型生成规范的 catalog.json 清单，并在 mmd-model-viewer 中验证角色头像自动生成与加载。`
  - **前置条件**：需 Node.js 环境，并将 PMX/VMD 本地素材放入 `models/assets/mmd-library/`（大体积二进制素材由 `.gitignore` 忽略，不入库）。

---

### 3.7 3D 分镜站位工作台（`scene-blocking-studio`） · 3D 模型与展厅 / 视频前期

![3D 分镜站位工作台实拍示例](map/previews/scene-blocking-studio.jpg)

- **能做什么效果**：专为视频生成与三维动画前期打造的本地 3D 分镜预演台——在同一房间里规划多个独立镜头（机位、焦段 FOV、画幅比例）、摆放多名骨骼角色、应用 15 种自然姿势并导出 1920 像素级精准参考图 PNG。
- **技术说明与实现机制**：
  - 基于 **React 19 + TypeScript + Vite 8 + Three.js `0.186.1`**，配轻量 **Node.js 内置 HTTP 服务**（`server/index.mjs`）提供本地项目 JSON 读写 API（持久化到 `projects/<id>/scene.json`）及 `/models/characters/*` 共享素材库映射。
  - 核心姿势引擎（`src/poses.ts`、`src/actorPose.ts`）采用**角色空间欧拉角**（X 前后、Y 扭转、Z 开合）与语义骨骼映射，并结合 `vitest` + `node --test` 运行 10 模型 × 15 姿势语义断言与自动落地测试。
- **采用的核心能力**：
  - **多镜头状态深拷贝与独立保存**：新建镜头自动继承当前机位与演员布局，之后各镜头的相机、画幅比例、演员位置/朝向/姿势彼此独立；房间尺寸与配色全局共享。
  - **10 套 CC0 骨骼角色 + 15 种角色空间姿势预设**：按需加载 GLB 模型，支持整体染色、头顶标记、左右镜像，且自动计算双脚精确落地（无硬编码高度偏移）。
  - **视口圆环直接拖拽 + 滑块微调**：可直接在 3D 视口旋转关节圆环并实时回写角色空间角度，兼容旧版局部空间项目文件自动换算。
  - **1920 像素级按画幅 PNG 导出**：按镜头设定的画幅比例导出高清晰构图参考图，直接喂给下游视频/图像生成管线。
- **如何查看模板**：
  ```powershell
  cd models/templates/scene-blocking-studio
  .\scripts\start.bat check
  .\scripts\start.bat setup
  .\scripts\start.bat
  ```
  浏览器打开 `http://127.0.0.1:8773/`（首次需在 `setup` 中输入 `INSTALL` 确认安装依赖）。
- **如何用技能创建新媒体效果 & 前置条件**：
  - 主用技能：[scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md)（配合 `impeccable` 做 UI 验收）。
  - **示例提示词 1**：`使用 scene-blocking-studio 技能，在 src/poses.ts 中新增“单膝跪地观察”与“举手指向远方”两套角色空间姿势预设，跑通 npm test 全部 10 个模型的自动落地断言。`
  - **示例提示词 2**：`使用 scene-blocking-studio 技能为房间增加可开关的“咖啡馆圆桌与双椅”道具预设，确保多镜头共享房间配置且支持导出 16:9 与 9:16 参考图。`
  - **前置条件**：需 Node.js 20.19+ / 22.12+ / 24+，并按 [grab3d-characters/README.md](../models/assets/grab3d-characters/README.md) 准备本地 GLB 角色素材。

---

## 4. 六大项目技能协作速查

| 技能 | 角色定位 | 什么时候调用 | 关联模板 |
| --- | --- | --- | --- |
| [pixelcore](../.agents/skills/pixelcore/SKILL.md) | 像素创作主技能 | 制作带 2D 实时光照的像素静帧、海报、角色表、UI、无缝循环 GIF/MP4 或 2D 像素场景 | `pixelcore-studio` |
| [papercraft](../.agents/skills/papercraft/SKILL.md) | 纸艺创作主技能 | 制作 Three.js 真实三维立体纸艺交互课件，或导出多画幅纸艺短视频 | `papercraft-diorama` |
| [lemo-animi](../.agents/skills/lemo-animi/SKILL.md) | 定格动画主技能 | 制作 8 种手工材质定格动画短片，或借用其风格规范与底纹做课件材质 | `lemo-animi-studio` |
| [lemo-opuscar](../.agents/skills/lemo-opuscar/SKILL.md) | 代码电影主技能 | 用纯代码（Canvas / WebGL / Three.js + Python 音频 + FFmpeg）制作 99 种风格短片或自建专属风格 | `lemo-opuscar-studio` |
| [scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md) | 分镜工作台专技能 | 改造 3D 分镜站位工作台的房间、多镜头、角色姿势预设、骨骼微调或本地 API | `scene-blocking-studio` |
| [impeccable](../.agents/skills/impeccable/SKILL.md) | 通用设计验收技能 | 任何前端页面、空间面板、展厅 UI、动效重构、多方案比选与双尺寸视觉验收 | 全部 Web 模板 |
| [check](../.agents/skills/check/SKILL.md) | 通用工程治理技能 | 代码审查、提交前核对工作区与差异、发布前质量闸门检查 | 全仓库 |

---

## 5. 地图同步维护约定

每当仓库新增模板、调整预览端口或沉淀新项目技能时，请同步更新以下两处，确保文档与交互导航页一致：
1. 本文件 `docs/PROJECT_MAP.md`（速查表 + 一站式操作卡 + 技能协作表）。
2. 交互导航页数据源 [docs/map/map-data.js](map/map-data.js)（驱动 `docs/map/index.html` 的全部卡片、端口探测与复制内容）。
