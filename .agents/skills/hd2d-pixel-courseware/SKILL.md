---
name: hd2d-pixel-courseware
description: 基于 interactive-web/templates/Pixel Art/hd2d-pixel-courseware 制作或改造 HD-2D 像素风真 3D 动画课件时使用。支持按需只选用其中 1 套或组合部分方案（暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘），并内置 Three.js 真实三维空间、8-12fps 定格动画节奏与 24×32 精细像素人物引擎。
---

# HD-2D 像素风真 3D 动画课件开发与按需选配指引

本技能以离线自包含模板 `interactive-web/templates/Pixel Art/hd2d-pixel-courseware/`（端口 `8781`）为蓝本，用于构建 **真实 Three.js 三维空间 + 像素纹理与定格动画美学** 的交互式课件或动画演示。

## 按需选配与裁剪（只使用部分方案时）

制作具体动画或课件时，**不需要保留全部 3 套示范方案**。先按教学/叙事目标选定所需方案（单选或双选组合），再做精准裁剪：

| 方案 ID | 风格与核心能力 | 适合的动画/课件主题 | 专属组件（未选用时直接删去） |
| --- | --- | --- | --- |
| `theater` | **暖灯微缩剧场**：阶梯地形、水渠木桥、旋转体积光束、点光源阴影、`A/D` 人物漫游 | 历史人文、古镇/建筑导览、故事化科普、角色探索 | `.tilt-vignette`、`#char-hint`、`buildTheaterScene()` |
| `museum` | **像素博物实验室**：日间暖纸底、4 层 3D 体素剖面、**爆炸分层展开滑杆**、定格雨滴/蒸发粒子 | 地理水循环、地质地层、物理/生物/工程结构解剖 | `.museum-grid-bg`、`#explode-wrap`、`buildMuseumScene()` |
| `tactical` | **夜幕像素战术沙盘**：深靛网格地台、自发光像素窗格街区、跨屋顶 3D 弧形路径、等距迷你雷达 | 历史战役推演、城市能源/交通网、计算机网络与算法路径 | `#mini-radar`、`buildTacticalScene()` |

### 单方案裁剪清单

1. **移除多余方案**：在 `data/courseware-config.js` 中仅保留选中的 `scenes.<id>`；在 `app/hd2d-engine.js` 中删除未选用的 `build*Scene()` 函数。
2. **简化顶栏**：若只使用 1 套方案，将 `index.html` 左上角的方案切换 `role="tablist"` 改为静态标题胶囊（保留右侧的 `总览 / 鸟瞰·3 / 地面·2 / 平视·1` 视角组与 `控制台·I`）。
3. **跨方案组合**：若想复用特性（例如「暖灯剧场 + 爆炸分层剖面」），直接把 `museum` 的 `layer*.position.y` 分层逻辑与 `#explode-wrap` 滑杆合入 `theater` 场景即可。

## 核心技术与动效规范

- **真实 3D 空间红线**：所有地形、建筑、剖面层、路径弧线与光源必须在 Three.js 真实三维坐标中构建，保持 `640×360` 低分辨率内部画布 + `THREE.NearestFilter` 纹理采样 + 真实阴影贴图，禁止退化为平面图片。
- **定格动画 + 顺滑镜头混合策略**：
  - 角色行走/呼吸、光束旋转、水纹、雨滴与能量脉冲默认采用 **8 fps（或 12 fps）整像素定格步进**（`steppedT = Math.floor(simTime * fps) / fps`），还原像素手工微缩质感。
  - 3D 相机拖拽、缩放与机位过渡保持 **60 fps 顺滑阻尼**，避免眩晕；勾选「减少动态效果」或系统开启 `prefers-reduced-motion` 时立即定格到目标关键帧并取消缓动。
- **24×32 精细像素人物系统（`app/pixel-characters.js`）**：
  - 内置 `scholar`（提灯学者）、`guide`（山谷向导）、`geologist`（地质勘探员）、`engineer`（光网巡检员）4 种职业，含 4 帧待机呼吸、6 帧交替迈步、围巾飘动与脚底接触阴影。
  - 新增自定义角色时，在 `ROLES` 中添加色板与 `prop`（`lantern` / `staff` / `headlamp` / `tablet`），通过 `PixelCharacters.createThreePixelActor(THREE, roleKey, scale)` 挂载到 3D 场景。

## 本地预览与验收清单

```powershell
# 启动本地预览（默认端口 8781）
py -m http.server 8781 --bind 127.0.0.1 -d "interactive-web/templates/Pixel Art/hd2d-pixel-courseware"
```

- 用 Google Chrome 在 **常规桌面（1440×900）** 与 **较窄桌面（1024×768）** 检查 0 控制台报错、UI 零遮挡、正文 ≥ 13px 且对比度 ≥ 4.5:1。
- 依次核验 **鸟瞰（`3`）/ 地面（`2`）/ 平视（`1`）** 三视角的前后遮挡关系、定格节奏切换及「减少动态效果」表现；验收截图输出到仓库之外。
