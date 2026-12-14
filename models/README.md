# 3D 模型与展厅（Models）

研究本地三维模型（PMX / GLB 等）的影棚照明、角色展厅交互、表情与动作播放、骨骼关键帧编辑与素材库组织规范。

## 目录结构

- `docs/`：[3D 模型与展厅方法论](docs/README.md)
- `templates/`：可运行的模型预览与编辑模板
- `assets/`：[本地模型与动作共享素材库说明](assets/README.md)（大体积二进制模型默认由 `.gitignore` 忽略，不入库）

## 现有模板

| 模板 | 说明 | 入口与预览 |
| --- | --- | --- |
| [aplaybox-downloader](templates/aplaybox-downloader/README.md) | 模之屋模型与动作下载器。浏览热榜、作者创作第一页，粘贴单件作品链接，复用已登录的 Chrome 按作者保存原包 | 端口 `8786` · `start.bat` |
| [mmd-model-viewer](templates/mmd-model-viewer/README.md) | 本地 PMX/VMD 展厅。Reze WebGPU 负责主视口，Three.js 负责骨骼编辑、特写和兼容显示。[本地动画工具首版需求](templates/mmd-model-viewer/docs/REQUIREMENTS.md) | 端口 `8765` · `npm run dev` |
| [scene-blocking-studio](templates/scene-blocking-studio/README.md) | 基于 React + Three.js 的本地 3D 分镜站位工作台，用于视频生成前期规划多镜头机位、画幅比例、演员站位与角色空间姿势，支持导出 1920 参考图 | 端口 `8773` · `scripts/start.bat` |

## 关联技能

- 展厅 UI 布局、交互与视觉验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
- 3D 分镜站位工作台开发：[scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md)
