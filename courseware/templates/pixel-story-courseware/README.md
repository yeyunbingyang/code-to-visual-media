# 分层像素故事课件混合模板（Pixel Story Courseware）

采用 **「高精细分层像素美术资产 + 代码互动引擎」混合管线** 的三形态故事课件起步骨架。结合 Three.js 真 3D 立体纵深（俯视村庄 RPG、第三人称史诗开放世界）与 2D 视差物理闯关引擎（横版森林峡谷），配合 **8fps 定格动画节奏**、**24×32 精细像素角色** 与 **完整可交互像素 HUD**，兼顾手绘级像素画质与实时互动教学能力。

## 本地预览

- **Windows 一键启动**：双击或运行 [scripts/start.bat](scripts/start.bat)，默认监听 `http://127.0.0.1:8785/`。
- **命令行启动**：
  ```powershell
  py -m http.server 8785 --bind 127.0.0.1 -d courseware/templates/pixel-story-courseware
  ```

## 内置三种故事课件骨架

| 骨架 | URL 参数 | 交互玩法与动态引擎叠加 |
| --- | --- | --- |
| **骨架 1 · 村庄 RPG** | `?mode=rpg` | Three.js 3D 舞台 + 铁匠炉火动态点光源/火星粒子/溪流波光 + 3 处悬浮 `!/?` 气泡 + `WASD` 漫游 + 左下立绘对话与教学问答 + 实时同步小地图 |
| **骨架 2 · 横版闯关** | `?mode=platform` | 多层视差峡谷背景 + 真实平台跳跃与二段跳物理（`A/D`、`Space`）+ 往复滑轨木箱机关 + 旋转像素金币与紫水晶收集 + 顶部实时关卡进度条 |
| **骨架 3 · 史诗导览** | `?mode=openworld` | Three.js 3D 弧形巨幕与前景立体光柱 + 飘落红枫叶粒子 + 鼠标拖拽 3D 环视 + 顶部实时指南针罗盘与圆形雷达 + 三大章节地标切换 |

## 如何替换自己的故事主题与分层美术

1. **替换分层像素图**：将新主题的高精像素底景或前景/中景/远景图层放入 `assets/layers/`（默认槽位：`rpg-village-bg.jpg`、`platform-canyon-bg.jpg`、`open-world-bg.jpg`）。
2. **修改剧情与热点配置**：编辑 [data/story-config.js](data/story-config.js)，更新 NPC 坐标、立绘对话、教学选择题、关卡进度节点或开放世界三大地标坐标与章节简介。
3. **定制角色外观**：在 [app/pixel-characters.js](app/pixel-characters.js) 中调整或新增 24×32 角色色板与道具。
