# 图片与图形（Images）

研究如何用结构化数据、代码渲染（Canvas / SVG / HTML）与设计规范生成可编辑、可导出、确定性的图形与图表。

## 目录结构

- `docs/`：[图片制作方法论与调研](docs/README.md)
- `templates/`：可运行的图片与图形模板
- `assets/`：跨模板共享的调色板、图元与样例数据

## 现有模板

| 模板 | 说明 | 入口与预览 |
| --- | --- | --- |
| [code-art-lab](templates/code-art-lab/README.md) | Canvas 与 SVG 双渲染像素画、可调笔触手绘流程图与 AI 图表研究 | 端口 `8771` · [pixel.html](templates/code-art-lab/pixel.html) / [sketch.html](templates/code-art-lab/sketch.html) |
| [pixelcore-studio](templates/pixelcore-studio/README.md) | 基于 `pixelcore` 技能的零依赖 WebGL2 分层光照像素艺术起步模板（支持静帧、海报、角色表、UI 与循环动效） | 端口 `8779` · [index.html](templates/pixelcore-studio/index.html) · [start.bat](templates/pixelcore-studio/scripts/start.bat) |

## 关联技能

- 像素风格静帧、海报、角色设定表、像素 UI 与循环动效制作（主用方向）：[pixelcore](../.agents/skills/pixelcore/SKILL.md)（起步模板：[pixelcore-studio](templates/pixelcore-studio/README.md)）
- 视觉排版与界面验收：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
