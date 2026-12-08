# 项目地图（Project Map）

本手册把 `code-to-visual-media` 仓库里的 **4 大视觉媒体方向（图片与图形 / 互动网页 / 代码视频场景 / 3D 模型与展厅）、14 套可运行模板与 9 项项目级 Agent 技能** 串成一条可快速反查的路径：**我想做什么效果 → 选哪个模板 → 它用了什么技术与能力 → 怎么打开体验 → 怎么调用对应技能创作新作品**。

> **全项目统一入口 UI（根目录）**：运行仓库根目录 [start.bat](../start.bat)（端口 `8770`）或双击 [index.html](../index.html)，即可在统一入口中查看 14 套模板实拍示例图、切换暖纸/暗色主题；**11 套静态模板可单端口即点即入**（互动网页支持一键返回项目总入口），3 套独立服务自动探测在线状态，并支持在页内直接渲染任意 Markdown 文档。

---

## 1. 全站 14 套模板总览速查表

| 模板名称 | 方向 | 入口模式 | 核心技术栈 | 主用技能 | 文档入口 |
| --- | --- | --- | --- | --- | --- |
| **代码绘画实验室** (`code-art-lab`) | 图片与图形 | 单端口即开 / `:8771` | 原生 HTML/JS · Canvas 2D + SVG | `impeccable` | [README](../images/templates/code-art-lab/README.md) |
| **像素光照工作台** (`pixelcore-studio`) | 图片与图形 | 单端口即开 / `:8779` | 零依赖 WebGL2 + Web Audio（146 模块） | `pixelcore` | [README](../images/templates/pixelcore-studio/README.md) |
| **三维空间画布引擎** (`spatial-canvas-engine`) | 互动网页 | 单端口即开（可一键返回） | Three.js · JS Schema · 多空间隔离 | `impeccable` | [README](../courseware/templates/spatial-canvas-engine/README.md) |
| **三维翻页立体书** (`popup-book`) | 互动网页 | 单端口即开（可一键返回） | Three.js · 书脊铰链折页 · 多材质皮肤 | `papercraft` | [README](../courseware/templates/popup-book/README.md) |
| **立体纸艺微缩世界** (`papercraft-diorama`) | 互动网页 | 单端口即开（可一键返回） | Three.js r187 · `papercraft` 库 · Playwright/FFmpeg | `papercraft` | [README](../courseware/templates/papercraft-diorama/README.md) |
| **三维地图推演沙盘** (`map-sandbox`) | 互动网页 | 单端口即开（可一键返回） | Three.js · DEM 地形 · 36 节点时序编年 | `impeccable` | [README](../courseware/templates/map-sandbox/README.md) |
| **宋画等轴测古建长卷** (`isometric-scroll`) | 互动网页 | 单端口即开（可一键返回） | Three.js 正交相机 · GLSL 描边 · 2.5D 投影活画 | `impeccable` | [README](../courseware/templates/isometric-scroll/README.md) |
| **HD-2D 像素微缩剧场** (`hd2d-pixel-courseware`) | 互动网页 | 单端口即开（可一键返回） | Three.js 真 3D · 8–12fps 定格 · 24×32 像素角色 | `hd2d-pixel-courseware` | [README](../courseware/templates/hd2d-pixel-courseware/README.md) |
| **像素互动故事世界** (`pixel-story-courseware`) | 互动网页 | 单端口即开（可一键返回） | 零依赖 Canvas 2D · 960×540 · 36×38 点阵角色 | `impeccable` | [README](../courseware/templates/pixel-story-courseware/README.md) |
| **2D 光照像素实验舱** (`pixel2d-lit-courseware`) | 互动网页 | 单端口即开（可一键返回） | 2D 实时光照 · 4 通道教学视图 · 定格角色 | `pixel2d-lit-courseware` | [README](../courseware/templates/pixel2d-lit-courseware/README.md) |
| **手工材质定格动画台** (`lemo-animi-studio`) | 代码视频场景 | 独立服务 `:8777` | Python 3.11–3.13 + FFmpeg + 8 套材质包 | `lemo-animi` | [README](../video/templates/lemo-animi-studio/README.md) |
| **代码电影风格工作台** (`lemo-opuscar-studio`) | 代码视频场景 | 单端口即开 / `:8787` | Canvas / WebGL / Three.js + Python 音频 + FFmpeg | `lemo-opuscar` | [README](../video/templates/lemo-opuscar-studio/README.md) |
| **MMD 3D 角色展厅** (`mmd-model-viewer`) | 3D 模型与展厅 | 独立服务 `:8765` | Vite 6 + Three.js 0.160 + MMDLoader | `impeccable` | [README](../models/templates/mmd-model-viewer/README.md) |
| **3D 分镜站位工作台** (`scene-blocking-studio`) | 3D 模型与展厅 | 独立服务 `:8773` | React 19 + TS + Vite 8 + Three.js 0.186 + Node HTTP | `scene-blocking-studio` | [README](../models/templates/scene-blocking-studio/README.md) |

---

## 2. 四大方向实拍示例与核心能力

### 2.1 图片与图形（2 套）

#### 代码绘画实验室（`code-art-lab`）
![代码绘画实验室实拍示例](map/previews/code-art-lab.jpg)
- **技术与能力**：原生 HTML/JS + Canvas 2D / SVG 双渲染对照、固定随机种子手绘流程图、无损透明 PNG 与可编辑 SVG 导出。
- **单端口直达**：`images/templates/code-art-lab/pixel.html` · `sketch.html`（独立启动端口 `8771`）。

#### 像素光照工作台（`pixelcore-studio`）
![像素光照工作台实拍示例](map/previews/pixelcore-studio.jpg)
- **技术与能力**：零依赖 WebGL2 延迟 2D 光照引擎（146 个 ES 模块）+ Web Audio，支持 `final/albedo/normal/light` 四通道质检、`still/loop/film/game/character/ui` 六类脚手架与无缝循环 GIF/MP4 录制。
- **主用技能**：[pixelcore](../.agents/skills/pixelcore/SKILL.md)。

---

### 2.2 互动网页（8 套 · 另设 [专题入口](../courseware/index.html)）

> 互动网页方向的最终交付物即打开浏览器可实时交互、漫游与演示的网页作品；在根目录 `8770` 单端口下全部支持即点即入并一键返回项目总入口。

#### 三维空间画布引擎（`spatial-canvas-engine`）
![三维空间画布引擎实拍示例](../courseware/shared/thumbnails/spatial-hall.jpg)
- **技术与能力**：Three.js 多视角（鸟瞰/地面/平视）空间展厅、四面板展厅与三维面板连线控制双空间（`?space=panel-network`）、浏览/讲解/沉浸三模式与四维组件详情抽屉。

#### 三维翻页立体书（`popup-book`）
![三维翻页立体书实拍示例](../courseware/shared/thumbnails/popup-book.jpg)
- **技术与能力**：真实书脊折页动画、随开合角度联动的力学七章立体纸艺机关与多套手工材质皮肤切换。

#### 立体纸艺微缩世界（`papercraft-diorama`）
![立体纸艺微缩世界实拍示例](../courseware/shared/thumbnails/papercraft-diorama.jpg)
- **技术与能力**：Three.js r187 + `papercraft` 核心库（卡纸厚度、弹簧铰链、彩色软阴影、移轴微距镜头与合成纸艺音效），支持 URL 参数调时段/画幅及 `capture.py` 导出多画幅短视频。主用技能：[papercraft](../.agents/skills/papercraft/SKILL.md)。

#### 三维地图推演沙盘（`map-sandbox`）
![三维地图推演沙盘实拍示例](../courseware/shared/thumbnails/map-sandbox.jpg)
- **技术与能力**：真实高程 DEM 地形板、立体立牌、时序相机缩放编排与战局动画，内置解放战争 36 节点编年与张骞出使西域双实例。

#### 宋画等轴测古建长卷（`isometric-scroll`）
![宋画等轴测古建长卷实拍示例](../courseware/shared/thumbnails/isometric-scroll.jpg)
- **技术与能力**：正交等轴真三维宋风古建、三时辰光影、GLSL 工笔描边人物、HD-2D 法线动态打光与 2.5D 相机投影深度位移活画实验。

#### HD-2D 像素微缩剧场（`hd2d-pixel-courseware`）
![HD-2D 像素微缩剧场实拍示例](../courseware/shared/thumbnails/hd2d-pixel-courseware.jpg)
- **技术与能力**：Three.js 真三维体积光影 + 8–12fps 定格动画节奏 + 24×32 精细像素人物，内置暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘三套可按需裁剪方案。主用技能：[hd2d-pixel-courseware](../.agents/skills/hd2d-pixel-courseware/SKILL.md)。

#### 像素互动故事世界（`pixel-story-courseware`）
![像素互动故事世界实拍示例](../courseware/shared/thumbnails/pixel-story-courseware.jpg)
- **技术与能力**：零依赖纯 2D 1:1 整数像素画布（960×540）、36×38 四方向精雕点阵角色与纯故事叙事 UI，内置炉草镇、森林峡谷、水晶尖塔多场景漫游。

#### 2D 光照像素实验舱（`pixel2d-lit-courseware`）
![2D 光照像素实验舱实拍示例](../courseware/shared/thumbnails/pixel2d-lit-courseware.jpg)
- **技术与能力**：纯二维实时光照 4 通道教学视图（最终合成/反照率/法线/光照）+ 24×32 定格角色，内置横版视差 / 竖井光影剖面 / 室内多灯实验舱三方案。主用技能：[pixel2d-lit-courseware](../.agents/skills/pixel2d-lit-courseware/SKILL.md)。

---

### 2.3 代码视频场景（2 套）

#### 手工材质定格动画台（`lemo-animi-studio`）
![手工材质定格动画台实拍示例](map/previews/lemo-animi-studio.jpg)
- **技术与能力**：Python 3.11–3.13 + FFmpeg + 本地引导服务（`:8777`），内置黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布 8 套锁定材质风格包、透明 PNG 拍二合成、真实乐器采样配乐与本地 Web 审片台。主用技能：[lemo-animi](../.agents/skills/lemo-animi/SKILL.md)。

#### 代码电影风格工作台（`lemo-opuscar-studio`）
![代码电影风格工作台实拍示例](map/previews/lemo-opuscar-studio.jpg)
- **技术与能力**：零视频生成模型、零素材库的 15 大类 99 种纯代码驱动短片风格离线检索与导演提示词生成器（Canvas / WebGL / Three.js + Python 音频 + FFmpeg）。主用技能：[lemo-opuscar](../.agents/skills/lemo-opuscar/SKILL.md)。

---

### 2.4 3D 模型与展厅（2 套）

#### MMD 3D 角色展厅（`mmd-model-viewer`）
![MMD 3D 角色展厅实拍示例](map/previews/mmd-model-viewer.jpg)
- **技术与能力**：Vite 6 + Three.js 0.160 + MMDLoader 完全离线运行（`:8765`），支持正交人脸离屏自动头像缓存、透明表情特写画中画、VMD 动作倍速播放、30fps 骨骼关键帧编辑与 VMD/PNG 导出。

#### 3D 分镜站位工作台（`scene-blocking-studio`）
![3D 分镜站位工作台实拍示例](map/previews/scene-blocking-studio.jpg)
- **技术与能力**：React 19 + TypeScript + Vite 8 + Three.js 0.186 + Node HTTP 服务（`:8773`），支持多镜头深拷贝、10 套 CC0 骨骼角色 × 15 种角色空间姿势预设与自动双脚落地、视口圆环拖拽及 1920 级按画幅 PNG 导出。主用技能：[scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md)。

---

## 3. 九大项目技能协作速查

| 技能 | 角色定位 | 什么时候调用 | 关联模板 |
| --- | --- | --- | --- |
| [pixelcore](../.agents/skills/pixelcore/SKILL.md) | 像素艺术主攻技能 | 制作带 2D 延迟光照的像素静帧、海报、角色表、UI、无缝循环 GIF/MP4 | `pixelcore-studio` |
| [papercraft](../.agents/skills/papercraft/SKILL.md) | 立体纸艺主攻技能 | 制作 Three.js 真实三维立体纸艺互动网页与立体书，或导出多画幅纸艺短视频 | `papercraft-diorama` · `popup-book` |
| [hd2d-pixel-courseware](../.agents/skills/hd2d-pixel-courseware/SKILL.md) | HD-2D 真 3D 像素技能 | 制作或按需裁剪暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘互动网页 | `hd2d-pixel-courseware` |
| [pixel2d-lit-courseware](../.agents/skills/pixel2d-lit-courseware/SKILL.md) | 2D 光照像素互动技能 | 明确指定二维像素形式时，制作或裁剪横版视差 / 竖井 / 实验舱 4 通道光照页 | `pixel2d-lit-courseware` |
| [lemo-animi](../.agents/skills/lemo-animi/SKILL.md) | 手工材质定格动画技能 | 制作 8 种手工材质定格动画短片，或复用其材质规范与底纹纹理到互动网页 | `lemo-animi-studio` |
| [lemo-opuscar](../.agents/skills/lemo-opuscar/SKILL.md) | 99 种纯代码短片技能 | 零视频生成模型，用 Canvas / WebGL / Three.js + Python 音频 + FFmpeg 制作 99 种风格短片 | `lemo-opuscar-studio` |
| [scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md) | 3D 分镜开发专技能 | 改造 3D 分镜站位工作台的房间道具、多镜头、姿势预设、骨骼微调或本地 API | `scene-blocking-studio` |
| [impeccable](../.agents/skills/impeccable/SKILL.md) | 通用前端与视觉验收技能 | 任何前端页面、互动网页、展厅 UI、动效重构、多方案比选与双尺寸视觉验收 | 全部 Web 模板 |
| [check](../.agents/skills/check/SKILL.md) | 通用工程治理技能 | 代码审查、提交前核对工作区与差异、发布前质量闸门检查 | 全仓库 |

---

## 4. 待建设风格规划（4 项）

以下风格方向已在根目录统一总入口与互动网页专题页的独立「待建设风格」分区中登记，不影响现有 14 套已建成模板计数，后续按需沉淀为独立模板与 Agent 技能：

| 风格名称 | 状态 | 规划方向 | 核心视觉与技术方向 |
| --- | --- | --- | --- |
| **我的世界风** (`minecraft-voxel`) | 待建设 | 互动网页 · 3D 体素 | 体素网格、`InstancedMesh` 方块地形、像素贴图材质、方块光影与可拆解建筑模块 |
| **乐高风** (`lego-bricks`) | 待建设 | 互动网页 · 3D 积木 | 经典圆点凸起颗粒、ABS 塑料高光与咬合缝隙、分步骤拼搭动画与爆炸视图拆解 |
| **漫画风** (`comic-manga`) | 待建设 | 互动网页 · 漫绘分镜 | 3D Toon Shader 赛璐珞色阶、轮廓墨线、网点半调阴影、速度线与动态分格对话框 |
| **科研学科风** (`science-discipline`) | 待建设 | 互动网页 · 科学实验 | 面向数理化生工程学科的严谨 3D 实验台与数据图谱、公式与坐标系联动、参数实时调节 |

---

## 5. 地图同步维护约定

每当仓库新增模板、调整预览端口或沉淀新项目技能时，请同步更新以下两处，确保文档与根目录统一总入口一致：
1. 本文件 `docs/PROJECT_MAP.md`。
2. 统一入口数据源 [docs/map/map-data.js](map/map-data.js)（驱动根目录 `index.html` 的全部卡片、实拍图、直达链接与可复制提示词）。
