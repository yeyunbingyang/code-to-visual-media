# 互动网页（Interactive Web）

研究如何在真实三维空间中组织知识面板、主线与分支讲解路径、交互式实验模型与多视角镜头编排。

## 统一总入口（推荐）

Windows 双击 [start.bat](start.bat) 启动单端口本地服务，打开 **`http://127.0.0.1:8769/`**（即 [index.html](index.html)），即可在一页内预览全部 7 大课件模板与 2 大三维画布空间的实景缩略图、按分类筛选并一键直达。

## 目录结构

- `index.html` / `start.bat`：**三维可视化课件 · 统一总入口**与单端口一键启动脚本（端口 `8769`）
- `docs/`：[课件方法论](docs/README.md) · [2D 交互网页研究资料](docs/2d-interactive-web.md) · [空间内容展示通用语言](docs/CONTEXT.md) · [模板正交分层与组合架构规范](docs/ARCHITECTURE.md)
- `shared/`：零构建公共底座（东方策展 UI 外壳 `curatorial-shell.css`、跨模板材质预设 `material-presets.js`、全量模板注册与返回桥 `portal-bridge.js`、实景缩略图库 `thumbnails/` 与直嵌模块契约 `module-contract.js`）
- `templates/`：七大空间交互形态可运行模板
- `instances/`：[拱桥市集](instances/archway-market-3d/index.html) · [风栖渡 · 山河绘卷](instances/windward/index.html)（[离线制作说明](instances/windward/windward-制作说明与技术地图.html)） · [三维总览展台](templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/index.html?space=template-gallery#archway-market-3d)
- `assets/`：[课件共享素材与手工材质索引](assets/README.md)（跨课件复用的纹理、手工材质规范、音频、字体等公共素材）

## 现有模板（规范中文名与空间形态）

| 规范中文名 | 目录与说明 | 独立入口 |
| --- | --- | --- |
| **三维空间画布引擎** | [spatial-canvas-engine](templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/README.md)：内置「三维空间展厅（四面板总览）」与「三维面板连线控制模板（`?space=panel-network`）」 | 端口 `8769` · [index.html](templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/index.html) |
| **立体纸艺微缩箱** | [papercraft-diorama](templates/papercraft-diorama/README.md)：折叠展开铰链、移轴微距镜头与结构类型对照 | 端口 `8775` · [index.html](templates/papercraft-diorama/index.html) |
| **三维地图推演沙盘** | [map-sandbox](templates/map-sandbox/README.md)：地理坐标投影与 3D 地形浮雕推演（`liberation-war`）及 2D 行旅时间轴（`zhang-qian-westward`） | 端口 `8776` · [index.html](templates/map-sandbox/index.html) |
| **三维翻页立体书** | [popup-book](templates/popup-book/README.md)：真实书脊折页动画、页内弹出式 3D 立体机关与跨材质皮肤切换 | 端口 `8777` · [index.html](templates/popup-book/index.html) |
| **等轴测古建长卷** | [isometric-scroll](templates/isometric-scroll/README.md)：正交等轴测真 3D 宋风古建、GLSL 水波与三时辰点灯光影 | 端口 `8778` · [index.html](templates/isometric-scroll/index.html) |
| **像素风 · 3D 微缩剧场** | [hd2d-pixel-courseware](templates/Pixel%20Art/hd2d-pixel-courseware/README.md)：真三维空间与像素贴图（暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘） | 端口 `8781` · [index.html](templates/Pixel%20Art/hd2d-pixel-courseware/index.html) |
| **像素风 · 2D 光照互动** | [pixel2d-lit-courseware](templates/Pixel%20Art/pixel2d-lit-courseware/README.md)：二维四通道实时光照教学（横版视差 / 竖井光影 / 室内实验舱） | 端口 `8783` · [index.html](templates/Pixel%20Art/pixel2d-lit-courseware/index.html) |
| **2D 分层骨骼动画预演台** | [motion-studio](templates/motion-studio/README.md)：纯 JS + Canvas 2D 分层拆图骨骼研究方向（双角色 20 段动作、18 种表情、次级物理、眼球追踪与自动化拆图验收管线） | 端口 `8784` · [index.html](templates/motion-studio/index.html) |

## 待建设风格规划（4 项）

| 风格名称 | 状态 | 核心视觉与技术方向 |
| --- | --- | --- |
| **我的世界风** | 待建设 | 体素网格、`InstancedMesh` 方块地形、像素贴图材质与可拆解建造演示 |
| **乐高风** | 待建设 | 颗粒凸点积木、ABS 塑料高光、分步骤拼搭动画与爆炸视图拆解 |
| **漫画风** | 待建设 | 3D Toon Shader 赛璐珞色阶、墨线描边、网点半调阴影与分镜对话框 |
| **科研学科风** | 待建设 | 数理化生工程 3D 实验台、公式与坐标系联动、参数实时调节与数据图谱 |

## 关联技能

- 立体纸艺三维交互课件制作（主用方向）：[papercraft](../.agents/skills/papercraft/SKILL.md)
- 课件手工材质与底纹纹理参考（黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布）：[lemo-animi](../.agents/skills/lemo-animi/SKILL.md)（索引见 [assets/README.md](assets/README.md)）
- 明确指定采用二维像素形式时的交互小游戏与 2D 光照像素场景：[pixelcore](../.agents/skills/pixelcore/SKILL.md)
- 有参考的 2D／3D 互动网页复原验收：[visual-verifier-loop](../.agents/skills/visual-verifier-loop/SKILL.md) · [离线制作手记模板](../docs/templates/reconstruction-production-notes.html) · [拱桥市集真 3D 试跑手记](instances/archway-market-3d/archway-market-3d-制作说明与技术地图.html)
- HD-2D 像素风真 3D 动画课件开发与按需选配/裁剪单方案：[hd2d-pixel-courseware](../.agents/skills/hd2d-pixel-courseware/SKILL.md)（对应模板：[hd2d-pixel-courseware](templates/Pixel%20Art/hd2d-pixel-courseware/README.md)）
- 2D 光照像素互动动画课件开发与按需选配/裁剪单方案：[pixel2d-lit-courseware](../.agents/skills/pixel2d-lit-courseware/SKILL.md)（对应模板：[pixel2d-lit-courseware](templates/Pixel%20Art/pixel2d-lit-courseware/README.md)）
- 空间界面、动效与多尺寸实测验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
