---
name: jiangnan-garden-glb
description: 专门用于维护、精修、扩展或复刻「江南工笔青绿庭院全园五景」Blender 5.2 GLB 交互沙盘实例（interactive-web/templates/3D Diorama/gongbi-glb-sandbox/）。当任务涉及该江南庭院五大战区（重檐门楼、祈福古树、九曲莲池、临水书画敞轩、垂柳鸭塘）的物体增改、坐标微调、水彩配色或导出重建时使用。
---

# 江南工笔青绿庭院 · 全园五景实例技能 (`jiangnan-garden-glb`)

本技能是 `gongbi-glb-sandbox` 通用模板的首个完整标杆实例，记录「江南工笔青绿庭院全园五景」的精确空间坐标体系、Blender 5.2 建模结构、材质/着色器映射与一键重建验收命令。

## 实例资产与入口

- **交互预览页**：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/index.html`（默认端口 `18778`，地址 `http://127.0.0.1:18778/templates/3D Diorama/gongbi-glb-sandbox/index.html`）
- **全园 Blender 脚本**：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/build_garden_full.py` → 导出 `assets/garden_full.glb`（785 网格 / 78.5k 面）
- **核心上院切片脚本**：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/build_garden_mvp.py` → 导出 `assets/garden_mvp.glb`（554 网格 / 79.5k 面，用于单院精雕测试）
- **一键重建**：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/run_blender.bat`
- **一键预览**：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/scripts/start.bat`

## 五大战区精确空间坐标蓝图（Blender Z-up → glTF Y-up）

> 坐标换算：`Blender (x, y, z)` 经 `export_yup=True` 导出至 Three.js 为 `(x, z, -y)`。

| 战区 | 快捷键 / 按钮 | Blender 坐标范围 | 核心对象清单 |
| :--- | :---: | :--- | :--- |
| **① 上院 · 重檐门楼庭院** | `1` / `①门楼` | `z=2.0`, `x:-6.2..3.3, y:-3.4..4.8` | `Hero_Pavilion`（重檐反宇筒瓦、暖粉横额、6格花窗、4盏红穗灯笼）、双拱门翘角墙 + 左翼墙 + 三级马头墙、左上草坪白兔 `White_Rabbit`、12骨鹅黄油纸伞 + 西瓜竹桌（瓷盘/黑籽瓜/三层切瓣/果刀）+ 低/高竹椅 + 后侧黄灯架、石茶几（托盘/紫砂壶/双杯/点心/同心蒲团/拖鞋）→ 铁箍木桶水勺 → 青灰莲花石槽 + 波浪大荷叶粉荷 → 双摞折布竹凳、阔叶芭蕉 `Banana_East_*`、三罐飞瀑 `Waterfall_Jar_0..2`、东岸单拱门花墙 `Wall_East_Arch`、水畔竹躺椅 `Bamboo_Lounger`。 |
| **② 中院 · 祈福古树与茶歇** | `2` / `②古树` | `z=1.0`, `x:-7.2..1.3, y:-9.8..-3.4` | 5级上院下阶 `Step_Upper_*`、祈福古树 `Wishing_Tree_Group`（方形雕石坛 + 4根 `3D Curve` 虬曲树干 + 三层翠绿冠 + 10条 `WishingRibbon_*` 红丝带）、西侧双木方茶席 `MidTable_*` + 涌泉双陶缸 + 单拱门白墙 `Wall_Mid_Arch` + 中院下阶 `Step_Mid_*`。 |
| **③ 东侧 · 曲水莲池与九曲桥** | `3` / `③莲池` | `z=0.0`, `x:1.4..8.2, y:-12.5..1.5` | 三段折角九曲木桥 `ZigBridge_0..2`、红蓝大锦鲤 `Giant_Koi`、礁石青蛙 `Stone_Pond_Frog`、9组波浪荷叶与盛开粉荷 `PondLotus*`、青绿太湖叠石 `Rock_Pond_*`。 |
| **④ 下院东 · 临水书画敞轩** | `4` / `④书画轩` | `z=0.85`, `x:-0.5..5.6, y:-14.8..-10.4` | `Waterside_Gallery` 双联悬山黛瓦顶（`Gal_Roof_L/R` 接入屋顶透视）：左间临水朱红美人靠 + 2盏红灯笼，右间敞开书画斋（红褥卧榻 `Studio_Couch`、长卷案几 `Studio_Desk/Scroll`、挂轴画、立屏）；廊左圆形涌泉荷花石池 `Round_Spring_*` 与青碧竹丛。 |
| **⑤ 下院西 · 垂柳鸭塘** | `5` / `⑤垂柳塘` | `z=0.55`, `x:-7.2..-1.0, y:-14.8..-9.8` | 弯曲垂柳 `Weeping_Willow`（`3D Curve` 柳干 + 22条 `WillowStrand_*` + 2盏 `Willow_Lan*`）、浅水鸭塘 `Duck_Pond_Water` + 浮水小白鸭 `White_Duck`、蜿蜒白石栏 `Balustrade_L_S` 与青绿驳岸石。 |

## 关键绑定与维护约束

1. **三罐瀑布自动对齐**：`index.html` 在 GLB 加载后直接通过 `root.getObjectByName('Waterfall_Jar_0..2')` 读取世界坐标生成动态水流，调整陶罐位置时无需手改前端坐标。
2. **屋顶透视绑定**：`index.html` 按对象名隐藏 `Pav_Roof_Lower`、`Pav_Roof_Upper`、`Gal_Roof_L`、`Gal_Roof_R`；新增可透视屋顶须同步登记对象名。
3. **着色器分类规则**：`createGongbiMaterial()` 按网格命名前缀识别植被（`BackTree_Foliage` / `WishingTree_Foliage` / `Willow_*` / `Bamboo*` / `Banana_*` / `*LotusLeaf*`）、花朵（`Flower_*` / `*LotusFl*`）、山石（`Rock_*`）与灯笼（`*Lantern*`）；新增同类型物体时沿用对应命名即可自动获得正确的工笔水彩分染与勾线权重。
4. **严格隔离**：禁止修改旧版 `interactive-web/templates/isometric-scroll/`；修改本实例后运行 `blender/run_blender.bat` 重建 GLB，并用 Chrome 双窗口尺寸验收后按路径局部提交。

## 相似度验收与单轮归档命令

对本实例任一战区执行增量精修后，按 `gongbi-glb-sandbox` 的 P1→P2→P3 与 90% 门禁规范运行相似度评估并归档：

```powershell
python "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/scripts/calc_similarity.py" `
  --ref "<仓库外原图裁切.png>" `
  --render "<仓库外本轮渲染.png>" `
  --layout-score 95 --shape-score 90 --style-vlm-score 92 `
  --prev-scores "84.5,88.2"
```

- 单轮结构化记录模板：`interactive-web/templates/3D Diorama/gongbi-glb-sandbox/restore_log/round_template.json`
- 每次精修完成须在 `interactive-web/templates/3D Diorama/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html` 的「07 · 还原演进记录」中追加一条文字记录（仅在重要里程碑替换内嵌大图）。

