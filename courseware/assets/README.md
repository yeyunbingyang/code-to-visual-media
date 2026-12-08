# 课件共享素材与手工材质索引（Courseware Assets）

本目录沉淀跨交互式课件模板复用的纹理、调色、材质规范与公共素材入口。大体积二进制资源不重复拷贝，统一按单一事实来源索引复用。

## 手工材质风格库（复用自 `lemo-animi`）

项目技能 [lemo-animi](../../.agents/skills/lemo-animi/SKILL.md) 内置的 8 套手工材质风格包（位于 `.agents/skills/lemo-animi/styles/<id>/`）除用于定格动画视频外，其 **表面底纹（`ref/texture.jpg`）、材质规范（`STYLE.md`）、色彩/打光参数（`style.json`）与资产提示词模板（`prompts/`）** 均可直接用于制作三维交互课件的角色、道具、地图面板与场景贴图：

| 材质 ID | 材质类型 | 课件适用场景示例 | 材质规范与参考图入口 |
| --- | --- | --- | --- |
| `clay` | 油性黏土 | 物理/生物拟人模型、趣味教学角色、雕塑感地貌块 | [STYLE.md](../../.agents/skills/lemo-animi/styles/clay/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/clay/style.json) · [texture.jpg](../../.agents/skills/lemo-animi/styles/clay/ref/texture.jpg) |
| `papercraft` | 卡纸灯箱 | 立体书层次面板、历史/地理分层沙盘、透光剪影 | [STYLE.md](../../.agents/skills/lemo-animi/styles/papercraft/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/papercraft/style.json) · [layer.png](../../.agents/skills/lemo-animi/styles/papercraft/ref/layer.png) |
| `tin` | 印花铁皮 | 机械原理、发条/齿轮装置、工业历史教具 | [STYLE.md](../../.agents/skills/lemo-animi/styles/tin/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/tin/style.json) · [character.png](../../.agents/skills/lemo-animi/styles/tin/ref/character.png) |
| `felt` | 羊毛毡 | 启蒙故事场景、低龄互动绘本、柔和情绪面板 | [STYLE.md](../../.agents/skills/lemo-animi/styles/felt/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/felt/style.json) · [texture.jpg](../../.agents/skills/lemo-animi/styles/felt/ref/texture.jpg) |
| `cardboard` | 瓦楞纸板 | 手工实验箱、工程结构搭建、创客教学道具 | [STYLE.md](../../.agents/skills/lemo-animi/styles/cardboard/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/cardboard/style.json) · [texture.jpg](../../.agents/skills/lemo-animi/styles/cardboard/ref/texture.jpg) |
| `wood` | 清漆木雕 | 力学滑轮/杠杆木质教具、古典建筑与关节模型 | [STYLE.md](../../.agents/skills/lemo-animi/styles/wood/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/wood/style.json) · [bg_wide.jpg](../../.agents/skills/lemo-animi/styles/wood/ref/bg_wide.jpg) |
| `crochet` | 毛线钩织 | 温和色彩微缩世界、生物细胞/生态编织教具 | [STYLE.md](../../.agents/skills/lemo-animi/styles/crochet/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/crochet/style.json) · [bg_wide.jpg](../../.agents/skills/lemo-animi/styles/crochet/ref/bg_wide.jpg) |
| `fabric` | 拼布织物 | 民俗地理、田园地图贴图、布艺角色立牌 | [STYLE.md](../../.agents/skills/lemo-animi/styles/fabric/STYLE.md) · [style.json](../../.agents/skills/lemo-animi/styles/fabric/style.json) · [bg_map.jpg](../../.agents/skills/lemo-animi/styles/fabric/ref/bg_map.jpg) |

## 使用约定

- 在课件模板（如 `spatial-canvas-engine` 或 `papercraft-diorama`）中需要生成特定手工质感贴图、角色立牌或道具时，先读取对应材质的 `STYLE.md` 与 `prompts/` 模板以统一材质语言与光照色温。
- 如需在某课件内直接引用底纹图片，按需导出裁切后的轻量 WebP/PNG 至该课件自身 `assets/` 目录，避免在仓库中整包重复拷贝原始 PNG。
- 复用 `lemo-animi` 材质与提示词体系时请遵守其 **CC BY-NC 4.0** 许可条款（详见 [SOURCE.txt](../../.agents/skills/lemo-animi/SOURCE.txt)）。
