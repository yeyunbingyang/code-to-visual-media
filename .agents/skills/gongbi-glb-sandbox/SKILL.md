---
name: gongbi-glb-sandbox
description: 从零快速复现「工笔青绿水彩 3D 交互沙盘（gongbi-glb-sandbox）」效果的完整正向制作技能。拆解 Blender 5.2 程序化水彩贴图、10 类 bmesh 精雕构件（飞檐筒瓦、无底面双拱门、140+ 点叶团、斧劈叠石、波浪荷叶）与 Three.js 三通道工笔水彩/松烟细墨管线；同时兼容有 2D 参考图时的逆向复原门禁。
---

# 工笔青绿沙盘 · 从零复现模板效果制作技能 (`gongbi-glb-sandbox`)

本技能面向**从零快速复现 `interactive-web/templates/3D Diorama/gongbi-glb-sandbox/` 视觉与交互效果**的创作者与 Agent：直接拆解当前标杆实例中已经验证有效的 **Blender 5.2 精雕建模配方 + Three.js 工笔水彩三通道渲染管线 + 交互外壳**，让你不走“纯代码积木感 / 黏土玩具感 / 旋转闪烁”弯路，按标准步骤即可从零做出同款国风手绘 3D 沙盘。

> **双入口说明**：
> - **从零正向制作（本技能主流程）**：直接按下方「六步复现配方」规划台基、调用构件库、导出 GLB 并接入三通道工笔渲染，**无需依赖既有原图**。
> - **已有 2D 参考图逆向复原（可选扩展）**：若需严格照单张 2D 原图 1:1 复原，在建模前叠加「扩图提醒 + P1→P2 漏检/反向投影门禁 + Anti-Boxy ≥90% 门禁」（见文末附录与 `docs/MULTIMODAL_REVERSE_ARCHITECTURE.md`）。

---

## 一、从零复现当前实例效果的 6 大核心配方

所有配方均已在本模板 `blender/build_garden_full.py` 与 `index.html` 中验证通过，直接复用即可获得完全一致的画风与立体精度。

### 配方 1 · 零外部图片依赖：Blender 内置 `numpy` 程序化水彩贴图
- 在 Blender 脚本内用 `fbm_2d(size, octaves=4, base_freq=3.0, seed=...)` 生成无缝水彩底纹（草地晕染、粉墙斑驳、石砖肌理、青瓦暗纹、宣纸木纹），通过 `create_packed_image()` + `img.pack()` 直接打包进 `.glb`。
- **关键参数**：材质粗糙度统一设为 `0.90–0.94`（杜绝塑料高光），基础色经 `srgb_to_linear()` 转换，所有方体默认加 `add_bevel(width=0.018, segments=2)` 柔和倒角 + `shade_smooth()` + `apply_box_uv()`。

### 配方 2 · 零积木感：10 类已验证 `bmesh` 精雕构件（直接调用）
| 构件类别 | 复用函数（位于 `blender/build_garden_full.py`） | 决定质感的关键设计 |
| :--- | :--- | :--- |
| **反宇飞檐屋顶** | `build_curved_roof()` / `build_gabled_tile_roof()` | 曲面挑檐 + 逐根立体筒瓦（`tile_cols=12–14`）+ 屋脊压瓦，告别 4 面尖锥 |
| **开放式拱门粉墙** | `build_arched_wall()` | **无底面开放轮廓挤压**，从根源消除拱门下与地面的 Z-fighting 闪烁 |
| **望柱石栏杆与汀步** | `build_balustrade()` / `scatter_flagstones()` | 独立望柱+圆珠柱头；不规则倒角石板嵌入草坪表层（`+0.02m`） |
| **青绿斧劈叠石** | `add_qinglv_peak()` + `paint_gradient_vc()` | 瘦削多峰变形 + 底部石青 `#2f6867` 到顶部石绿 `#8ecab6` 顶点色渐变 |
| **高密度点叶古树** | `build_fine_leaf_canopy()` | 实心内胆 + **140+ 圆润重叠点叶团**，三阶色带（`hex_deep / hex_mid / hex_bright`） |
| **青碧竹林与芭蕉** | `build_bamboo_leaf_spray()` / `build_banana_plant()` | 立体叶云团 + 3D 尖长竹叶簇（`#2a8679 → #82d8c2`）；弧形阔叶芭蕉 |
| **波浪荷叶与粉荷** | `add_wavy_lotus_leaf()` / `add_blooming_lotus()` | 波浪边缘翻卷圆叶 + 多层渐变花瓣 |
| **纸灯笼与点景花丛** | `add_lantern_unit()` / `add_flower_cluster()` | 红/黄纸灯笼加垂穗；多色点状花簇过渡建筑墙脚 |

### 配方 3 · 零“黏土玩具感”：Three.js 三通道工笔水彩渲染（`index.html`）
1. **全局相机与色彩设置**：正交相机 `OrthographicCamera`（紧凑近远裁面防深度闪烁），关闭 `ACESFilmic`（`toneMapping = THREE.NoToneMapping`，`outputColorSpace = THREE.SRGBColorSpace`）。
2. **Pass 1（工笔平涂分染 `colorRT`）**：`createGongbiMaterial()` 自动把 GLB 网格转为自定义 `ShaderMaterial`：
   - 弃用灰黑阴影，改用 **石青冷暗部（`uShadowTint`）+ 暖宣纸亮部（`uSunTint`）+ 山石顶部留白（`uRimTint`）**；
   - 叠加连续 3D 颜料沉淀 `wash(vW)`（**严禁使用离散 `floor()` 噪声**，否则旋转时闪烁）。
3. **Pass 2（法线 + 线性深度 `normalDepthRT`）**：`HalfFloatType` 渲染目标，自动隐藏水面、水下垫板（`Base_Plinth_Wood`/`Pond_Bed`）、瀑布水带与细伞骨，杜绝水下杂线与瀑布黑边。
4. **Pass 3（松烟细墨勾线 + 宣纸肌理 `postScene`）**：3×3 Sobel 提取温润松烟茶墨细线（`#555244`），叠加水彩积水边与宣纸纤维肌理。

### 配方 4 · 网格命名前缀约定（命名对了，画风与交互自动生效）
在 Blender 中新建物体时沿用以下命名前缀，`index.html` 会自动套用对应的工笔分染、勾线排除与交互绑定：
- **植被叶团**：`BackTree_Foliage` / `WishingTree_Foliage` / `Willow_*` / `Bamboo*` / `Banana_*` / `*LotusLeaf*`
- **花朵点景**：`Flower_*` / `*LotusFl*`
- **青绿山石**：`Rock_*`
- **屋顶瓦面**：`*_slope_*` / `*_cap_*` / `*_ridge*`（可透视屋顶另命名为 `Pav_Roof_*` / `Gal_Roof_*`）
- **发光灯笼**：`*Lantern*`
- **三罐飞瀑自动绑定**：陶罐命名为 `Waterfall_Jar_0..2`，前端自动读取世界坐标生成 3 道无黑边半透明动态水带
- **勾线排除项**：`Umb_Rib_*` / `WaterFoam_*` / `MelonSeed_*` / `FlowerStem_*` / `Base_Plinth_Wood` / `Pond_Bed`

### 配方 5 · 原子导出与离线一键预览
- Blender 无头导出必须先写 `.tmp.glb` 再 `os.replace()` 原子替换，防止 Windows 文件占用报错；配套 `.blend` 输出到仓库外目录。
- 一键重建：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/run_blender.bat`
- 一键预览：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/scripts/start.bat`（端口 `18778`，完全离线加载 `vendor/three.module.js` 与 `GLTFLoader.js`）。

### 配方 6 · 交互外壳与验收标准
- 交互功能标配：默认固定俯仰水平旋转 + 自由视角开关、分区机位快捷键（`0–5`）、三时辰光照（晨霭 / 晴午 / 暮色）、屋顶透视开关。
- 验收要求：Chrome 实测 **1440×900**、**1024×768** 与 **暮色模式** 控制台 `0` 报错，旋转时拱门下/水面/树冠 `0` 闪烁、无明显穿模。

---

## 二、从零创建新工笔沙盘的标准 5 步实操

1. **定台基与战区蓝图**：规划 1–5 个高程台基（如 `z=2.0` 上院、`z=1.0` 中院、`z=0.0` 莲池、`z=0.85` 下院），先用 1 个核心院落跑通再扩全园。
2. **拷贝起步脚本并搭场景**：复制 `blender/build_garden_mvp.py`（单院）或 `blender/build_garden_full.py`（全园），直接调用上述 10 类 `bmesh` 构件函数按坐标摆放建筑、山石、水系与植被，并遵守命名前缀规范。
3. **原子导出 GLB**：运行 `X:\blender-5.2.0-windows-x64\blender.exe --background --python <your_script>.py` 导出 `assets/<name>.glb`。
4. **挂载三通道工笔前端**：在 `index.html` 中指向新 `.glb`，调整分区机位预设坐标与三时辰色温（无需重写着色器）。
5. **双窗宽实测与归档**：用 Chrome 打开 `http://127.0.0.1:18778/templates/3D Diorama/gongbi-glb-sandbox/index.html` 核对双窗宽、交互与 0 报错，并同步更新离线 `<slug>-制作说明与技术地图.html`。

---

## 三、已验证复原版本演进沉淀（持续追加）

每次经过用户认可的复原版本与有效技法，均沉淀到本表供后续直接复用：

| 版本 | 验证里程碑 | 已沉淀进本技能的核心能力 |
| :--- | :--- | :--- |
| **V1 · 单院精雕（Zone 1 MVP）** | `garden_mvp.glb`（554 网格 / 79.5k 面），综合相似度 `92.51%` | 无底面双拱门墙根治闪烁、140+ 点叶团、`numpy` 打包水彩贴图、三通道工笔着色 + Sobel 松烟细墨、瀑布水带与水底垫板排除墨线 |
| **V2 · 全园五景实例** | `garden_full.glb`（785 网格 / 78.5k 面），五大战区完整贯通 | 五战区高程台基蓝图、`Waterfall_Jar_0..2` 世界坐标自动绑瀑布、屋顶透视绑定、三时辰光照与 `0–5` 快捷键导览 |
| **V3 · 有图逆向防漏防错套件** | 扩图闭环 + 双门禁全链路实测通过 | 前置扩图提醒、`audit_inventory_coverage.py`（未覆盖红框找漏）、`verify_reprojection.py`（3D→2D 反向投影 IoU + `--apply-fix` 1 轮纠偏）、`calc_similarity.py`（Anti-Boxy + ≥90% 双门禁） |

---

## 四、附录：当你有 2D 原图需要严格逆向复原时

若本次任务不是“从零创作”，而是**照着一张现成 2D 插画/沙盘图做 1:1 逆向复原**，在执行上方建模前叠加以下逆向门禁（完整架构见 `docs/MULTIMODAL_REVERSE_ARCHITECTURE.md` §2.4 / §4.5 / §4.6）：

1. **Step 0 扩图提醒**：原图四边被裁切或含文字/播放键水印时，先提醒用户扩图（Outpainting）封口后再建全图。
2. **P1 → P2 防漏防错硬门禁**：清单必填 `bbox_2d + foot_uv + terrace_id/base_y`，依次通过 `scripts/audit_inventory_coverage.py`（`uncovered_count == 0`）与 `scripts/verify_reprojection.py`（`mean_iou >= 0.70`、`red_failed_count == 0`，支持 `--apply-fix` 自动纠偏）后才进入 P2。
3. **零原始建模真三维路线（已废弃单视角 UV 投影）**：无现成 3D 模型时，严禁用低模积木硬糊全图，且**已废弃单视角 Camera Projection UV 投影路线**（旋转时存在投影拉伸与重影）；须采用 **Route 1（AI 图生 3D 单体 `.glb` + Blender 组装）** 或 **Route 2（Blender 5.2 高精 `bmesh` 构件库 + `numpy` 程序化水彩贴图逐区精雕）**。
4. **P3 双门禁与瓶颈提醒**：运行 `scripts/calc_similarity.py`，须同时满足 **`total_similarity_score >= 90%`** 与 **`anti_boxy_passed == true`**（`edge_detail_ratio >= 0.45` 且 `local_texture_ratio >= 0.50`）；连续 2 轮增益 `< 2` 分或触发拦截时立即提醒切换技术路线。

---

## 关键文件参考

- 起步模板：[interactive-web/templates/3D Diorama/gongbi-glb-sandbox/index.html](../../../interactive-web/templates/3D%20Diorama/gongbi-glb-sandbox/index.html)
- 全园建模脚本（配方源码）：[interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/build_garden_full.py](../../../interactive-web/templates/3D%20Diorama/gongbi-glb-sandbox/blender/build_garden_full.py)
- 单院起步脚本：[interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/build_garden_mvp.py](../../../interactive-web/templates/3D%20Diorama/gongbi-glb-sandbox/blender/build_garden_mvp.py)
- 离线制作说明：[interactive-web/templates/3D Diorama/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html](../../../interactive-web/templates/3D%20Diorama/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html)
- 模板内离线技能副本（更新本技能须同步）：[interactive-web/templates/3D Diorama/gongbi-glb-sandbox/docs/SKILL_REFERENCE.md](../../../interactive-web/templates/3D%20Diorama/gongbi-glb-sandbox/docs/SKILL_REFERENCE.md)
