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

## 标准分阶段工作流（拆图清单 → P1.0 → P1 → P2 → P3 → 全园）

### Step 1 · 图片分区拆解与 8×8 网格清单（Slice-First）
- 按高程台基与功能区块将整张 2D 原图划分为 `N` 个逻辑区域，**先只取 1 个核心切片跑通全流程**，严禁一开始直接建全图。
- 在原图切片上叠加 **8×8 网格**，编制「物体与空间清单表」（`编号 / 名称 / 所属区块 / 8×8 网格位置 / 估算 3D 坐标 / 数量 / 形态关键词 / 前后遮挡关系`）。

### Step 2 · P1.0 相机标定 + P1 高度还原（灰模对位，严禁提前上画风）
- **P1.0 相机标定**：仅摆主台基 + 1 个主建筑灰模，与原图切片做 **50% 半透明叠影对比**，锁死 `yaw / pitch / frustum` 参数。
- **P1 灰模对位**：按清单摆出全部灰白/淡色占位体块，**不上颜色、水彩纹理与勾线**，只核对「数量、位置、高差、朝向与前后遮挡」。通过线：**清单召回率 ≥ 95%，8×8 网格落位重合度 ≥ 90%**。

### Step 3 · P2 形状复原（Blender 5.2 无头精雕与原子导出）
- 调用本机 Blender（`X:\blender-5.2.0-windows-x64\blender.exe --background --python <script>.py`），在锁定坐标内将灰模逐一替换为精确三维形态（中性受光检视几何，仍不上最终画风滤镜）。
- 关键建模铁律：
  - 拱门墙体采用 **无底面开放轮廓挤压**，杜绝底面与地面共面闪烁；
  - 树冠用 **实心内胆 + 140+ 圆润重叠点叶团**，竹林用 **青碧叶云团 + 3D 尖长竹叶簇**，山石用 **斧劈瘦削峰峦**；
  - 导出 `.glb` 先写 `.tmp.glb` 再 `os.replace()` 原子替换，防止 Windows 文件占用报错；配套 `.blend` 输出到 **仓库外目录**。
- 通过 **四宫格 2× 局部微距对照** 与多视角 0 穿模 0 闪烁检查后放行进入 P3。

### Step 4 · P3 风格复原（工笔水彩三通道渲染 + 90% 综合相似度门禁）
- 在 `index.html` 中加载离线 Three.js ESM 与 GLB，启用工笔平涂分染 + 法线深度 + 屏幕 Sobel 游丝勾线与宣纸后处理，**不得再改动 P1/P2 已锁定的物体位置与数量**。
- 运行 `scripts/calc_similarity.py` 按公式评估综合相似度：
  - `综合相似度 = 0.40 × 布局数量分 + 0.30 × 形态结构分 + 0.30 × 风格色彩分`（SSIM 仅作同技术栈内轮次间趋势参考，不作 2D→3D 绝对硬门槛）；
  - **通过红线**：综合相似度 **≥ 90%** 且控制台 0 报错。
- **瓶颈提醒门禁**：若连续 **2 轮** 综合相似度增益 `< 2` 分且仍 `< 90%`，或遇结构性瓶颈，必须立即暂停并提醒用户切换技术路线（见 `docs/MULTIMODAL_REVERSE_ARCHITECTURE.md` 第 6.4 节）。

### Step 5 · 全园扩建与分区导览收口
- 核心切片达到 ≥90% 门禁后，按同样 `P1→P2→P3` 节奏扩建全园其余区块，配置默认固定俯仰 360° 水平旋转 + 自由视角开关、一键分区机位（`0–5`）、三时辰光照与屋顶透视。

### Step 6 · 每轮归档制作说明 HTML、双窗宽实测与隔离提交
- 按 `restore_log/round_template.json` 记录每轮三项分、Top-3 差异与瓶颈状态，并同步更新 `<slug>-制作说明与技术地图.html`：
  - **文字全量保留**，离线 Base64 **仅内嵌关键里程碑图**（原图 + P1/P2/P3 定版 + 最终全图，控体积 ≤ ~600 KB），过程原始大图留存仓库外；
- Chrome 实测 **1440×900**、**1024×768** 与 **暮色模式** 0 报错后，同步 `docs/map/map-data.js` 与 `docs/map/production-guides.js` 并按路径精准本地提交。

## 关键文件参考

- 起步模板：[courseware/templates/gongbi-glb-sandbox/index.html](../../../courseware/templates/gongbi-glb-sandbox/index.html)
- 全园建模参考：[courseware/templates/gongbi-glb-sandbox/blender/build_garden_full.py](../../../courseware/templates/gongbi-glb-sandbox/blender/build_garden_full.py)
- 离线制作说明：[courseware/templates/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html](../../../courseware/templates/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html)
