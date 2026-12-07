# 3D 模型与展厅（Models）

研究本地三维模型（PMX / GLB 等）的影棚照明、角色展厅交互、表情与动作播放、骨骼关键帧编辑与素材库组织规范。

## 目录结构

- `docs/`：[3D 模型与展厅方法论](docs/README.md)
- `templates/`：可运行的模型预览与编辑模板
- `assets/`：[本地模型与动作共享素材库说明](assets/README.md)（大体积二进制模型默认由 `.gitignore` 忽略，不入库）

## 现有模板

| 模板 | 说明 | 入口与预览 |
| --- | --- | --- |
| [mmd-model-viewer](templates/mmd-model-viewer/README.md) | 基于 Vite + Three.js + MMDLoader 的本地 PMX/VMD 3D 角色展厅，支持头像网格、表情特写画中画、VMD 进度/倍速控制与骨骼关键帧编辑 | 端口 `8765` · `npm run dev` |

## 关联技能

- 展厅 UI 布局、交互与视觉验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
