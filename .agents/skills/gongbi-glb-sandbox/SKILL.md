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

## 标准分阶段工作流（扩图提醒 → 拆图防漏清单 → P1.0 → P1 → P2 → P3 → 全园）

### Step 0 · 前置原图完整性核查与扩图提醒（Outpainting Gate）
- 在复原**可 360° 旋转的完整 3D 场景**前，先检查原图四边是否存在被裁切的院墙、建筑、水面或植被，以及是否覆盖了文字/播放键水印。
- **强制提醒用户**：若存在边缘裁切，**必须主动提醒用户先进行扩图（Outpainting）**，将四边补全为完整闭环沙盘后再进入全园 3D 建模，防止 360° 旋转时出现生硬断崖；若用户仅做单局部切片测试，可确认跳过。
- **扩图途径**：可调用内置图像生成（Gemini 生图）、浏览器驱动 GPT / Gemini 生图，或由用户自备扩图；扩图提示词须强制约束「**保持中心原图 100% 不变、去除覆盖文字与播放按钮、四边按同一正交等轴角度与工笔水彩画风自然延展**」。

### Step 1 · 图片分区拆解、三级粒度清单与防漏检机制（Slice-First & Multi-Pass Audit）
- 按高程台基与功能区块将整张 2D 原图划分为 `N` 个逻辑区域，**先只取 1 个核心切片跑通全流程**，严禁一开始直接建全图。
- **提升物体识别准确度与防漏检三件套**：
  1. **分块高倍重叠切片扫描**：禁止只看整张缩略大图一次性盘点；按战区或 3×3（15% 重叠防切半）裁出高清局部切片逐块识别，再按网格坐标去重合并；必要时可调用 Codex / 视觉模型交叉复盘取并集。
  2. **L1 / L2 / L3 三级粒度强制填表**：在 `8×8`（局部）或 `10×10`（全园）网格上逐块强制分三层登记——**L1 宏观骨架**（100%：地台/院墙/主建筑/水系/主桥/阶梯）、**L2 中观陈设**（≥95%：古树/假山/桌椅/伞/躺椅/水槽/灯笼/栏杆）、**L3 微观叙事点景**（专项清点：西瓜/茶具/蒲团/折布/木桶/荷花/锦鲤/石蛙/白鸭/红丝带/卷轴/小动物），每项记录 `编号 / 名称 / 所属区块 / 粒度(L1-L3) / 网格位置 / 估算 3D 坐标 / 数量 / 形态关键词 / 遮挡关系`。
  3. **残差热力图自动找缺（Missing-Object Heatmap）**：P1 灰模或 P3 渲染出图后，逐格对比原图与 3D 渲染图的边缘梯度密度差，自动红框标出「原图笔触密集但 3D 对应格为空白」的疑似漏建格，先补齐再放行下一阶段。

### Step 2 · P1.0 相机标定 + P1 灰模对位 + P1→P2 防漏防错硬门禁（严禁提前上画风）
- **脚点与高程台基先验**：清单中每个物体强制区分**视觉包围盒 `bbox_2d`** 与**落地脚点 `foot_uv`**，并绑定高程台基 `terrace_id / base_y`，通过正交解析逆投影算出唯一 3D 落地坐标 `(x, base_y, z)`，彻底消除“把屋顶中心当成地基坐标”导致的漂移。
- **P1.0 相机标定**：仅摆主台基 + 主建筑灰模，与原图做 **50% 半透明叠影对比**，锁死 `yaw / pitch / frustum` 参数。
- **P1 灰模对位与双脚本硬门禁（未通过禁止进入 P2 白模）**：
  1. 运行 `scripts/audit_inventory_coverage.py`：在原图上标出未覆盖高细节前景孤岛红框，红框数必须 **`uncovered_count == 0`**（0 漏检）；
  2. 运行 `scripts/verify_reprojection.py`：将 P1 灰模的 3D 包围盒反向投影回 2D 原图，逐物计算 `IoU` 与中心偏差；通过红线：**平均 `mean_iou >= 0.70` 且无 `IoU < 0.45` 的错位红框（`red_failed_count == 0`）**；若存在黄/红框，使用 `--apply-fix` 解析反算 `(Δx, Δz)` 1 轮纠偏收敛后再放行进入 P2。

### Step 3 · P2 形状复原与零原始建模冷启动（1+3 混合整合管线 + Blender 5.2 组装）
- **零原始建模铁律**：若手里只有单张 2D 图片、没有现成原始 3D 模型，**严禁用基础 `cube/cone/sphere` 一次性硬糊全图**，必须采用 **1+3 混合冷启动管线**（详见 `docs/MULTIMODAL_REVERSE_ARCHITECTURE.md` §4.6）：
  - **Route 3（全局底盘与原画肌理）**：基于 Step 0 扩图母图（可配正面/背面/俯视一致多视角生图），在 Blender 5.2 搭建中精立体骨架（有机曲岸、台基、阶梯、粉墙），通过正交 **Camera Projection** 将原画工笔水彩笔触烘焙到 UV 贴图，彻底消除纯色塑料草地/墙面；
  - **Route 1（核心立体主角单体）**：按 L1/L2 清单裁出高清单体图（门楼、亭台、古树、太湖石、飞瀑等），调用 **Image-to-3D**（Tripo3D / Hunyuan3D / Meshy / Rodin 等；纯离线环境降级为高精度 `bmesh` 构件库逐区精雕）生成独立 `.glb`，在 Blender 5.2 中按 P1 锁定坐标精准组装并去底面防闪烁。
- 调用本机 Blender（`X:\blender-5.2.0-windows-x64\blender.exe --background --python <script>.py`），在锁定坐标内将灰模逐一替换为精确三维形态（中性受光检视几何，仍不上最终画风滤镜）。
- 关键建模铁律：
  - 拱门墙体采用 **无底面开放轮廓挤压**，杜绝底面与地面共面闪烁；
  - 树冠用 **实心内胆 + 140+ 圆润重叠点叶团**，竹林用 **青碧叶云团 + 3D 尖长竹叶簇**，山石用 **斧劈瘦削峰峦**；
  - 导出 `.glb` 先写 `.tmp.glb` 再 `os.replace()` 原子替换，防止 Windows 文件占用报错；配套 `.blend` 输出到 **仓库外目录**。
- 通过 **四宫格 2× 局部微距对照** 与 **主视角 + 柔和水平微旋（±15°~20°）+ 俯视视差验收**（取消强制 360° 背面四视角验收；仅当用户明确要求全周 360° 背面旋转时才加做背面与全周验收）后放行进入 P3。

### Step 4 · P3 风格复原（工笔水彩三通道渲染 + 90% 与 Anti-Boxy 双门禁）
- 在 `index.html` 中加载离线 Three.js ESM 与 GLB，启用工笔平涂分染 + 法线深度 + 屏幕 Sobel 游丝勾线与宣纸后处理，**不得再改动 P1/P2 已锁定的物体位置与数量**。
- 运行 `scripts/calc_similarity.py` 按公式评估综合相似度：
  - `综合相似度 = 0.40 × 布局数量分 + 0.30 × 形态结构分 + 0.30 × 风格色彩分`（SSIM 仅作同技术栈内轮次间趋势参考，不作 2D→3D 绝对硬门槛）；
  - **Anti-Boxy 细节与纹理密度硬门禁**：自动检测 `edge_detail_ratio >= 0.45` 且 `local_texture_ratio >= 0.50`；任意一项不达标时自动封顶形态/风格分、强制 `gate_90_passed = false` 并触发 `bottleneck_alert = true`，彻底杜绝低模积木或无贴图纯色场景混过 90% 门禁；
  - **通过红线**：综合相似度 **≥ 90%**、`anti_boxy_passed = true` 且控制台 0 报错。
- **瓶颈提醒门禁**：若连续 **2 轮** 综合相似度增益 `< 2` 分且仍 `< 90%`，或触发 Anti-Boxy / 结构性瓶颈，必须立即暂停并提醒用户切换技术路线（见 `docs/MULTIMODAL_REVERSE_ARCHITECTURE.md` §4.6 与 §6.4）。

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
- 模板内离线技能副本（更新本技能须同步）：[courseware/templates/gongbi-glb-sandbox/docs/SKILL_REFERENCE.md](../../../courseware/templates/gongbi-glb-sandbox/docs/SKILL_REFERENCE.md)
