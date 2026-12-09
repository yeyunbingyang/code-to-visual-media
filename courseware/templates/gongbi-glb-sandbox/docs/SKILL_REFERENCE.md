# 模板随附离线制作技能手册 (`docs/SKILL_REFERENCE.md`)

> **定位与同步说明**：本文件是 `.agents/skills/gongbi-glb-sandbox/SKILL.md`（从零快速复现本模板效果的正向制作技能）与 `.agents/skills/jiangnan-garden-glb/SKILL.md`（江南全园五景实例坐标手册）的**模板内自包含离线完整副本**。单独打包或脱离仓库使用本模板时，可直接照本手册从零复现同款工笔青绿 3D 沙盘效果。每次更新 `.agents/skills/` 对应技能后，须同步更新本文件。

---

# 第一部分：从零快速复现模板效果（`gongbi-glb-sandbox` 正向制作手册）

本手册直接拆解当前标杆实例中已经验证有效的 **Blender 5.2 精雕建模配方 + Three.js 工笔水彩三通道渲染管线 + 交互外壳**，让你不走“纯代码积木感 / 黏土玩具感 / 旋转闪烁”弯路，按标准 5 步即可从零复现同款国风手绘 3D 沙盘。

## 一、6 大核心复现配方（源码均已内置在 `blender/build_garden_full.py` 与 `index.html`）

### 配方 1 · 零外部图片依赖：Blender 内置 `numpy` 程序化水彩贴图
- 用 `fbm_2d(size, octaves=4, base_freq=3.0, seed=...)` 在 Blender 内生成无缝水彩底纹（草地晕染、粉墙斑驳、石砖肌理、青瓦暗纹、宣纸木纹），通过 `create_packed_image()` + `img.pack()` 直接打包进 `.glb`。
- 材质粗糙度统一 `0.90–0.94`，基础色经 `srgb_to_linear()` 转换，所有方体默认加 `add_bevel(width=0.018, segments=2)` 柔和倒角 + `shade_smooth()` + `apply_box_uv()`。

### 配方 2 · 零积木感：10 类已验证 `bmesh` 精雕构件（直接调用）
| 构件类别 | 复用函数（`blender/build_garden_full.py`） | 决定质感的关键设计 |
| :--- | :--- | :--- |
| **反宇飞檐屋顶** | `build_curved_roof()` / `build_gabled_tile_roof()` | 曲面挑檐 + 逐根立体筒瓦（`tile_cols=12–14`）+ 屋脊压瓦 |
| **开放式拱门粉墙** | `build_arched_wall()` | **无底面开放轮廓挤压**，根治拱门下与地面的 Z-fighting 闪烁 |
| **望柱石栏杆与汀步** | `build_balustrade()` / `scatter_flagstones()` | 独立望柱+圆珠柱头；不规则倒角石板嵌入草坪（`+0.02m`） |
| **青绿斧劈叠石** | `add_qinglv_peak()` + `paint_gradient_vc()` | 瘦削多峰变形 + 石青 `#2f6867` 到石绿 `#8ecab6` 顶点色渐变 |
| **高密度点叶古树** | `build_fine_leaf_canopy()` | 实心内胆 + **140+ 圆润重叠点叶团**，三阶色带（`deep / mid / bright`） |
| **青碧竹林与芭蕉** | `build_bamboo_leaf_spray()` / `build_banana_plant()` | 立体叶云团 + 3D 尖长竹叶簇（`#2a8679 → #82d8c2`）；弧形阔叶芭蕉 |
| **波浪荷叶与粉荷** | `add_wavy_lotus_leaf()` / `add_blooming_lotus()` | 波浪翻卷圆叶 + 多层渐变花瓣 |
| **纸灯笼与点景花丛** | `add_lantern_unit()` / `add_flower_cluster()` | 红/黄纸灯笼加垂穗；多色点状花簇过渡墙脚 |

### 配方 3 · 零“黏土玩具感”：Three.js 三通道工笔水彩渲染（`index.html`）
1. **全局相机与色彩**：`OrthographicCamera`（紧凑近远裁面），关闭 `ACESFilmic`（`NoToneMapping` + `SRGBColorSpace`）。
2. **Pass 1（工笔平涂分染 `colorRT`）**：石青冷暗部（`uShadowTint`）+ 暖宣纸亮部（`uSunTint`）+ 山石顶部留白（`uRimTint`）+ 连续 3D 颜料沉淀 `wash(vW)`（禁用离散 `floor()` 噪声防闪烁）。
3. **Pass 2（法线 + 线性深度 `normalDepthRT`）**：`HalfFloatType` 缓冲，自动隐藏水面、水下垫板（`Base_Plinth_Wood`/`Pond_Bed`）、瀑布水带与细伞骨。
4. **Pass 3（松烟细墨勾线 + 宣纸肌理 `postScene`）**：3×3 Sobel 提取松烟茶墨细线（`#555244`），叠加水彩积水边与宣纸纤维肌理。

### 配方 4 · 网格命名前缀约定（命名对了，画风与交互自动生效）
- **植被**：`BackTree_Foliage` / `WishingTree_Foliage` / `Willow_*` / `Bamboo*` / `Banana_*` / `*LotusLeaf*`
- **花朵**：`Flower_*` / `*LotusFl*`
- **山石**：`Rock_*`
- **屋顶**：`*_slope_*` / `*_cap_*` / `*_ridge*`（可透视屋顶另命名为 `Pav_Roof_*` / `Gal_Roof_*`）
- **灯笼**：`*Lantern*`
- **三罐飞瀑自动绑定**：陶罐命名为 `Waterfall_Jar_0..2`，前端自动读取世界坐标生成 3 道无黑边半透明动态水带
- **勾线排除项**：`Umb_Rib_*` / `WaterFoam_*` / `MelonSeed_*` / `FlowerStem_*` / `Base_Plinth_Wood` / `Pond_Bed`

### 配方 5 · 从零创建新沙盘的 5 步实操
1. **定台基与战区蓝图**：规划 1–5 个高程台基，先跑通 1 个核心院落再扩全园。
2. **复用构件库搭场景**：复制 `blender/build_garden_mvp.py` 或 `blender/build_garden_full.py`，直接调用 10 类 `bmesh` 函数摆放物体并遵守命名前缀。
3. **原子导出 GLB**：运行 `blender/run_blender.bat`（先写 `.tmp.glb` 再原子替换）。
4. **挂载三通道前端**：在 `index.html` 指向新 `.glb` 并调整分区机位坐标与三时辰色温。
5. **双窗宽实测**：运行 `scripts/start.bat`（端口 `18778`），Chrome 实测 `1440×900`、`1024×768` 与暮色模式 `0` 报错。

---

## 二、已验证复原版本演进沉淀（持续追加）

| 版本 | 验证里程碑 | 已沉淀进本技能的核心能力 |
| :--- | :--- | :--- |
| **V1 · 单院精雕（Zone 1 MVP）** | `garden_mvp.glb`（554 网格 / 79.5k 面），相似度 `92.51%` | 无底面双拱门墙根治闪烁、140+ 点叶团、`numpy` 打包水彩贴图、三通道工笔着色 + Sobel 松烟细墨、瀑布水带与水底垫板排除墨线 |
| **V2 · 全园五景实例** | `garden_full.glb`（785 网格 / 78.5k 面），五大战区完整贯通 | 五战区高程台基蓝图、`Waterfall_Jar_0..2` 世界坐标自动绑瀑布、屋顶透视绑定、三时辰光照与 `0–5` 快捷键导览 |
| **V3 · 有图逆向防漏防错套件** | 扩图闭环 + 双门禁全链路实测通过 | 前置扩图提醒、`audit_inventory_coverage.py`、`verify_reprojection.py`（含 `--apply-fix`）、`calc_similarity.py`（Anti-Boxy + ≥90%）、1+3 混合冷启动管线 |

---

# 第二部分：江南全园五景标杆实例坐标蓝图 (`jiangnan-garden-glb`)

> 坐标换算：`Blender (x, y, z)` 经 `export_yup=True` 导出至 Three.js 为 `(x, z, -y)`。

| 战区 | 快捷键 / 按钮 | Blender 坐标范围 | 核心对象清单 |
| :--- | :---: | :--- | :--- |
| **① 上院 · 重檐门楼庭院** | `1` / `①门楼` | `z=2.0`, `x:-6.2..3.3, y:-3.4..4.8` | `Hero_Pavilion`、双拱门翘角墙、白兔 `White_Rabbit`、12骨鹅黄油纸伞 + 西瓜竹桌、石茶几/木桶/莲花石槽/折布竹凳、阔叶芭蕉、三罐飞瀑 `Waterfall_Jar_0..2`、东岸拱门花墙、水畔竹躺椅。 |
| **② 中院 · 祈福古树与茶歇** | `2` / `②古树` | `z=1.0`, `x:-7.2..1.3, y:-9.8..-3.4` | 5级上院下阶、祈福古树 `Wishing_Tree_Group`（10条红丝带）、西侧双木方茶席 + 涌泉双陶缸 + 单拱门白墙 + 中院下阶。 |
| **③ 东侧 · 曲水莲池与九曲桥** | `3` / `③莲池` | `z=0.0`, `x:1.4..8.2, y:-12.5..1.5` | 三段折角九曲木桥 `ZigBridge_0..2`、红蓝大锦鲤 `Giant_Koi`、礁石青蛙 `Stone_Pond_Frog`、9组荷叶与粉荷、青绿太湖叠石。 |
| **④ 下院东 · 临水书画敞轩** | `4` / `④书画轩` | `z=0.85`, `x:-0.5..5.6, y:-14.8..-10.4` | `Waterside_Gallery` 双联悬山黛瓦顶（`Gal_Roof_L/R` 接入屋顶透视）、美人靠、书画斋（卧榻/案几/长卷/立屏）、圆形涌泉荷花石池与青碧竹丛。 |
| **⑤ 下院西 · 垂柳鸭塘** | `5` / `⑤垂柳塘` | `z=0.55`, `x:-7.2..-1.0, y:-14.8..-9.8` | 弯曲垂柳 `Weeping_Willow`（22条柳丝 + 2盏灯笼）、浅水鸭塘 + 小白鸭 `White_Duck`、蜿蜒白石栏与青绿驳岸石。 |

---

# 第三部分：可选逆向复原门禁脚本速查（有 2D 原图时使用）

- `scripts/audit_inventory_coverage.py`：未覆盖前景高细节孤岛红框找漏（要求 `uncovered_count == 0`）。
- `scripts/verify_reprojection.py`：逐物 3D→2D 反向投影 IoU 校验与 `--apply-fix` 1 轮自动纠偏（要求 `mean_iou >= 0.70` 且 `red_failed_count == 0`）。
- `scripts/calc_similarity.py`：P3 综合相似度 ≥ 90% + Anti-Boxy（`edge_detail_ratio >= 0.45` 且 `local_texture_ratio >= 0.50`）双门禁。
