# 可视化交互课件（Courseware）

研究如何在真实三维空间中组织知识面板、主线与分支讲解路径、交互式实验模型与多视角镜头编排。

## 目录结构

- `docs/`：[课件方法论](docs/README.md) · [空间内容展示通用语言](docs/CONTEXT.md) · [模板正交分层与组合架构规范](docs/ARCHITECTURE.md)
- `shared/`：零构建公共底座（东方策展 UI 外壳 `curatorial-shell.css`、跨模板材质预设 `material-presets.js`、双模式联动桥 `portal-bridge.js` 与直嵌模块契约 `module-contract.js`）
- `templates/`：四大空间交互形态可运行模板
- `assets/`：[课件共享素材与手工材质索引](assets/README.md)（跨课件复用的纹理、手工材质规范、音频、字体等公共素材）

## 现有模板（按空间交互形态组织）

| 模板 | 空间形态与说明 | 入口与预览 |
| --- | --- | --- |
| [spatial-canvas-engine](templates/spatial-canvas-engine/README.md) | **连线面板画布引擎**（总导演台）：支持鸟瞰/地面/平视切换、主线/分支连线讲解、3D/2D 平面切换、轻量内嵌模块与跨空间钻入联动（内置综合展厅与《解放战争·1945—1948》高阶案例） | 端口 `8769` · [index.html](templates/spatial-canvas-engine/index.html) · [start.bat](templates/spatial-canvas-engine/scripts/start.bat) |
| [papercraft-diorama](templates/papercraft-diorama/README.md) | **立体纸艺微缩箱**：基于 `papercraft` 技能的三维纸艺交互起步模板，支持折叠展开铰链、移轴微距镜头与结构类型对照 | 端口 `8775` · [index.html](templates/papercraft-diorama/index.html) · [start.bat](templates/papercraft-diorama/scripts/start.bat) |
| [map-sandbox](templates/map-sandbox/README.md) | **地图沙盘引擎（3D 地形 + 2D 地图）**：支持地理坐标投影与 3D 地形浮雕推演（`liberation-war`），以及用户指定的 2D 示意地图沙盘与行旅时间轴（`zhang-qian-westward` 张骞出使西域） | 端口 `8776` · [index.html](templates/map-sandbox/index.html) · [start.bat](templates/map-sandbox/scripts/start.bat) |
| [popup-book](templates/popup-book/README.md) | **三维翻页立体书**：真实书脊折页动画、页内弹出式 3D 立体机关、图文双栏与跨材质皮肤实时切换的唯一引擎模板 | 端口 `8777` · [index.html](templates/popup-book/index.html) · [start.bat](templates/popup-book/scripts/start.bat) |
| [isometric-scroll](templates/isometric-scroll/README.md) | **等轴测工笔古建长卷**：正交等轴测真 3D 宋风古建、工笔瓦砖贴图、GLSL 河道水波、2.5D 活态小人与三时辰点灯光影 | 端口 `8778` · [index.html](templates/isometric-scroll/index.html) · [start.bat](templates/isometric-scroll/scripts/start.bat) |
| [hd2d-pixel-courseware](templates/hd2d-pixel-courseware/README.md) | **HD-2D 像素风真 3D 课件**：内置暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘三套真实 3D 场景、定格节奏引擎与 24×32 精细像素角色 | 端口 `8781` · [index.html](templates/hd2d-pixel-courseware/index.html) · [start.bat](templates/hd2d-pixel-courseware/scripts/start.bat) |
| [pixel2d-lit-courseware](templates/pixel2d-lit-courseware/README.md) | **2D 光照像素互动课件**（明确指定二维像素形式时使用）：内置横版视差 / 竖井光影 / 室内实验舱三套场景、4 通道教学视图与定格像素角色 | 端口 `8783` · [index.html](templates/pixel2d-lit-courseware/index.html) · [start.bat](templates/pixel2d-lit-courseware/scripts/start.bat) |
| [pixel-story-courseware](templates/pixel-story-courseware/README.md) | **2D 像素故事课件**（用户指定纯 2D 方案，零依赖 `480×270` 1:1 像素网格）：内置炉草镇故事 / 森林峡谷 4 层视差 / 水晶尖塔 6 层视差史诗画卷 | 端口 `8785` · [index.html](templates/pixel-story-courseware/index.html) · [start.bat](templates/pixel-story-courseware/scripts/start.bat) |

## 关联技能

- 立体纸艺三维交互课件制作（主用方向）：[papercraft](../.agents/skills/papercraft/SKILL.md)
- 课件手工材质与底纹纹理参考（黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布）：[lemo-animi](../.agents/skills/lemo-animi/SKILL.md)（索引见 [assets/README.md](assets/README.md)）
- 明确指定采用二维像素形式时的交互小游戏与 2D 光照像素场景：[pixelcore](../.agents/skills/pixelcore/SKILL.md)（起步模板：[pixelcore-studio](../images/templates/pixelcore-studio/README.md)）
- HD-2D 像素风真 3D 动画课件开发与按需选配/裁剪单方案：[hd2d-pixel-courseware](../.agents/skills/hd2d-pixel-courseware/SKILL.md)（对应模板：[hd2d-pixel-courseware](templates/hd2d-pixel-courseware/README.md)）
- 2D 光照像素互动动画课件开发与按需选配/裁剪单方案：[pixel2d-lit-courseware](../.agents/skills/pixel2d-lit-courseware/SKILL.md)（对应模板：[pixel2d-lit-courseware](templates/pixel2d-lit-courseware/README.md)）
- 空间界面、动效与多尺寸实测验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
