# 可视化交互课件（Courseware）

研究如何在真实三维空间中组织知识面板、主线与分支讲解路径、交互式实验模型与多视角镜头编排。

## 目录结构

- `docs/`：[课件方法论](docs/README.md) · [空间内容展示通用语言](docs/CONTEXT.md)
- `templates/`：可运行的交互课件模板
- `assets/`：跨课件共享的纹理、音频、字体等公共素材

## 现有模板

| 模板 | 说明 | 入口与预览 |
| --- | --- | --- |
| [spatial-canvas-engine](templates/spatial-canvas-engine/README.md) | 三维空间画布课件引擎，支持鸟瞰/地面/平视切换、主线讲解与面板内分支 | 端口 `8769` · [index.html](templates/spatial-canvas-engine/index.html) · [start.bat](templates/spatial-canvas-engine/scripts/start.bat) |
| [elevator-scale-panel](templates/elevator-scale-panel/README.md) | 力学立体书，独立 Three.js 翻页三维物理实验课件（7 章） | 端口 `8770` · [index.html](templates/elevator-scale-panel/index.html) |

## 关联技能

- 空间界面、动效与多尺寸实测验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
