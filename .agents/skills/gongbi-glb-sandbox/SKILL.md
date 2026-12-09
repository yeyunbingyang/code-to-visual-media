---
name: gongbi-glb-sandbox
description: 将单张 2D 国风/插画/等轴沙盘图复原为 Blender 5.2 精雕 GLB + Three.js 工笔水彩三通道渲染的真实 3D 交互课件。适用于需要摆脱纯代码积木感与平面贴图废板、追求手绘水彩画风与 360° 零闪烁交互的 3D 沙盘与微缩场景复原任务。
---

# 工笔青绿沙盘 · Blender GLB 通用复原技能 (`gongbi-glb-sandbox`)

本技能将「单张 2D 插画/沙盘图 → 真三维可交互课件」的完整工程流程标准化，基于本机 **Blender 5.2.0 LTS 无头建模导出 GLB + Three.js 离线工笔水彩三通道渲染 + 自动化微距还原循环**，起步模板位于 `courseware/templates/gongbi-glb-sandbox/`（预览端口 `18778`）。

## 适用场景与边界

- **适用**：
  - 将 2D 国风工笔、水彩、绘本或等轴测建筑/园林插画复原为可 360° 旋转、分区导览的真实 3D 交互课件；
  - 需要精细曲面（反宇飞檐、立体筒瓦、虬曲古树、斧劈叠石、波浪荷叶）且要求 **零平面贴图废板、零旋转闪烁** 的场景；
  - 希望同时保留 `.blend` 工程供人工精修、并输出单文件自包含 `.glb` 供离线网页加载的项目。
- **不适用**：
  - 纯 2D 平面矢量流程图或像素画（改用 `code-art-lab` / `pixelcore`）；
  - 只需轻量化纯 JS 数据驱动的宋画长卷（已有独立模板 `isometric-scroll`，两者严格隔离，互不污染）。

## 核心架构：为什么不走纯代码或默认 PBR

1. **几何由 Blender 5.2 负责**：用 `bmesh`、`Solidify`、`Bevel`、`3D Curve` 生成圆润倒角、真实筒瓦脊、无底面开放拱门（彻底根治拱门下 Z-fighting）与多层次 3D 植被；用 Blender 内置 `numpy` 生成程序化水彩纹理并 `img.pack()` 直接打入 `.glb`，实现零外部图片依赖。
2. **画风由 Three.js 三通道工笔管线负责**（根治“3D 黏土玩具感”）：
   - **Pass 1（工笔平涂分染 `colorRT`）**：将 GLB 网格自动转为自定义 `ShaderMaterial`，关闭 `ACESFilmic` 与灰黑阴影，改用青绿石青暗部 + 暖宣纸米黄亮部 + 顶部留白 + 连续 3D 颜料沉淀肌理 + 柔和接地水彩投影；
   - **Pass 2（法线+线性深度 `normalDepthRT`）**：输出 `HalfFloatType` 视图法线与正交线性深度，并自动隐藏水面、水下底座与细伞骨防止杂线；
   - **Pass 3（游丝勾线 + 宣纸后处理 `postScene`）**：3×3 Sobel 提取温润松烟茶墨细线（`#555244`），叠加水彩积水边、宣纸纤维肌理与画卷晕染；动态水体与瀑布水流用 GLSL 叠加并自动对齐 Blender 物体世界坐标。

## 标准六步工作流

### Step 1 · 单图空间解构与核心切片定界
- 分析原图投影角度（默认等轴 `pitch ≈ 0.56, yaw ≈ 0.68`），划定多级台基高程与核心区块。
- **强制策略：先做 1 个核心切片 MVP**，跑通画风与微距细节后再扩建全图，避免直接铺大摊子导致全局返工。

### Step 2 · Blender 5.2 无头脚本建模与原子导出
- 调用本机 Blender（如 `X:\blender-5.2.0-windows-x64\blender.exe --background --python <script>.py`）。
- 关键建模铁律：
  - 拱门墙体采用 **无底面开放轮廓挤压**，杜绝底面与地面共面闪烁；
  - 树冠用 **实心内胆 + 140+ 圆润重叠点叶团**，竹林用 **青碧叶云团 + 3D 尖长竹叶簇**，山石用 **斧劈瘦削峰峦**；
  - 导出 `.glb` 时先写入 `.tmp.glb` 再 `os.replace()` 原子替换，防止本地预览服务占用导致 Windows `OSError: [Errno 22]`；
  - 配套 `.blend` 工程输出到 **仓库外目录**。

### Step 3 · 离线 Three.js 工笔水彩预览与交互配置
- 使用本地 `vendor/three.module.js`、`vendor/GLTFLoader.js`（确保 `BufferGeometryUtils.js` 相对路径指向 `./BufferGeometryUtils.js`）与 `<script type="importmap">`。
- 交互基线：
  - 默认 **左键拖拽锁定俯仰角水平 360° 旋转**，提供「自由视角」开关解锁上下俯仰；
  - 提供一键分区导览（`0–5`）、`↺/↻`（`Q/E` ±45°）、自动环绕、三时辰光照（午后/薄雾/暮色点灯）、屋顶透视、工笔勾线与宣纸水彩独立开关；
  - 尊重 `prefers-reduced-motion: reduce`。

### Step 4 · 自动化「画风 + 2× 微距」还原循环
每轮迭代必须执行“先画风、后微距”的双重对照（对照图统一输出至仓库外）：
1. **全景量化对照**：无头 Chrome（`channel='chrome'` + SwiftShader）渲染 `1440×900`，与原图裁切并排拼接，输出 `RGB 均值 / 明度 Val / 边缘丰富度 Edge` 与控制台 0 报错检查。
2. **四宫格 2× 局部微距核对**：把核心区域拆成 4 个 2× 放大对照格，逐一排查物体位置、朝向、穿模、结构细节（如伞骨粗细、家具拼接、花丛疏密、墙体遮挡），列清差异后再定点修改脚本。

### Step 5 · 全园扩建与分区导览收口
- 核心切片画风与细节验收通过后，在全图脚本（如 `build_garden_full.py`）中依次补全其余区块，同步扩展水面范围、正交相机裁面与分区机位预设。

### Step 6 · 双窗宽实测、文档配套与隔离提交
- Chrome 实测 **常规桌面（1440×900）**、**较窄桌面（1024×768）** 及 **暮色模式**，确认顶部铭牌单行不竖排折行、暗色背景下按钮对比度清晰、控制台 0 报错。
- 同步维护独立离线 `<slug>-制作说明与技术地图.html`、`docs/map/map-data.js` 与 `docs/map/production-guides.js`；提交时按路径精准暂存，保留仓库外产物不入库。

## 关键文件参考

- 起步模板：[courseware/templates/gongbi-glb-sandbox/index.html](../../../courseware/templates/gongbi-glb-sandbox/index.html)
- 全园建模参考：[courseware/templates/gongbi-glb-sandbox/blender/build_garden_full.py](../../../courseware/templates/gongbi-glb-sandbox/blender/build_garden_full.py)
- 离线制作说明：[courseware/templates/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html](../../../courseware/templates/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html)
