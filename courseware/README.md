# 可视化交互课件（Courseware）

研究如何在真实三维空间中组织知识面板、主线与分支讲解路径、交互式实验模型与多视角镜头编排。

## 目录结构

- `docs/`：[课件方法论](docs/README.md) · [空间内容展示通用语言](docs/CONTEXT.md)
- `templates/`：可运行的交互课件模板
- `assets/`：[课件共享素材与手工材质索引](assets/README.md)（跨课件复用的纹理、手工材质规范、音频、字体等公共素材）

## 现有模板

| 模板 | 说明 | 入口与预览 |
| --- | --- | --- |
| [spatial-canvas-engine](templates/spatial-canvas-engine/README.md) | 三维空间画布课件引擎，支持鸟瞰/地面/平视切换、主线讲解、面板内分支及内置力学立体书三维实验 | 端口 `8769` · [index.html](templates/spatial-canvas-engine/index.html) · [start.bat](templates/spatial-canvas-engine/scripts/start.bat) |
| [papercraft-diorama](templates/papercraft-diorama/README.md) | 基于 `papercraft` 技能的三维立体纸艺交互课件起步模板，支持折叠展开铰链、移轴微距镜头、漫游与结构类型对照 | 端口 `8775` · [index.html](templates/papercraft-diorama/index.html) · [start.bat](templates/papercraft-diorama/scripts/start.bat) |

## 关联技能

- 立体纸艺三维交互课件制作（主用方向）：[papercraft](../.agents/skills/papercraft/SKILL.md)
- 课件手工材质与底纹纹理参考（黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布）：[lemo-animi](../.agents/skills/lemo-animi/SKILL.md)（索引见 [assets/README.md](assets/README.md)）
- 明确指定采用二维像素形式时的交互小游戏与 2D 光照像素场景：[pixelcore](../.agents/skills/pixelcore/SKILL.md)（起步模板：[pixelcore-studio](../images/templates/pixelcore-studio/README.md)）
- 空间界面、动效与多尺寸实测验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
