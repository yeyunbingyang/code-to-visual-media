# 代码到视觉媒体（Code to Visual Media）

本项目围绕 **图片、互动网页、视频、模型** 四大视觉媒体方向，系统沉淀用代码与 Agent 驱动视觉内容生产所需的 **方法论、可复用模板、素材规范与 Agent 技能**。

## 项目统一总入口（快速上手）

想在 30 秒内总览全部 **13 套视觉媒体模板** 与 **10 项 Agent 技能**，直接从这里进入：

- **全项目统一入口 UI（根目录）**：运行根目录 [start.bat](start.bat) 打开 `http://127.0.0.1:8770/`（或直接双击 [index.html](index.html)）。支持暖纸/暗色主题切换、13 套模板实拍示例图、**10 套静态模板单端口即点即入**（互动网页支持一键返回总入口）、3 套独立服务在线探测、1×13 模板精读标签、9 技能矩阵与页内 Markdown 渲染。
- **文档版全景地图**：[docs/PROJECT_MAP.md](docs/PROJECT_MAP.md)（含全部 13 套模板实拍图、技术说明、采用能力、启动方式与可复制的 Agent 示例提示词）。

## 四大研究方向

每个方向统一采用 `docs/`（文档与方法论）、`templates/`（可运行模板）、`assets/`（方向级共享素材）三分骨架：

| 方向 | 入口 | 核心模板 / 内容 | 本地预览端口 |
| --- | --- | --- | --- |
| **图片与图形** | [images/README.md](images/README.md) | [代码绘画实验室](images/templates/code-art-lab/README.md)（Canvas/SVG 双渲染像素画、手绘流程图、AI 图表研究） | `8771` |
| **互动网页**（原课件） | [interactive-web/README.md](interactive-web/README.md) · [专题入口](interactive-web/index.html) | [三维空间画布引擎](interactive-web/templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/README.md) · [三维翻页立体书](interactive-web/templates/popup-book/README.md) · [立体纸艺微缩世界](interactive-web/templates/papercraft-diorama/README.md) · [三维地图推演沙盘](interactive-web/templates/map-sandbox/README.md) · [宋画等轴测古建长卷](interactive-web/templates/isometric-scroll/README.md) · [HD-2D 像素微缩剧场](interactive-web/templates/Pixel%20Art/hd2d-pixel-courseware/README.md) · [2D 光照像素实验舱](interactive-web/templates/Pixel%20Art/pixel2d-lit-courseware/README.md) · [2D 分层骨骼动画预演台](interactive-web/templates/motion-studio/README.md) | 统一单端口 `8770`（支持即点即入） |
| **代码视频场景** | [video/README.md](video/README.md) | [定格动画视频工作台](video/templates/lemo-animi-studio/README.md)（8 种手工材质可视化预览与工程引导） · [代码电影风格工作台](video/templates/lemo-opuscar-studio/README.md)（15 大类 99 种纯代码短片风格检索与导演提示词引导） · [代码视频场景研究](video/docs/video-scenes.md)（HyperFrames、Remotion、Motion Canvas、FFmpeg、OpenDesign、OpenMontage、MCP for Blender） | `8777` / `8787` |
| **3D 模型与展厅** | [models/README.md](models/README.md) | [MMD 模型预览器](models/templates/mmd-model-viewer/README.md)（PMX/VMD 三维展厅） · [3D 分镜站位工作台](models/templates/scene-blocking-studio/README.md)（多镜头站位、机位与角色姿势预演） · [模之屋模型与动作下载器](models/templates/aplaybox-downloader/README.md) | `8765` / `8773` / `8786` |

## 方法论与协作规范

- [跨方向制作方法论](docs/METHODOLOGY.md) · 从需求调研、3D 空间建模、模板沉淀到视觉验收的通用闭环。
- [多模态逆向复原 Agent Skills 架构方案 v1.1](docs/MULTIMODAL_REVERSE_ARCHITECTURE.md) · 视频/图片/代码 → 2D/2.5D/3D 课件与视频的 6 维空间识别、维度门禁、闭环验证与逃生舱架构（配套 [ir_spec.schema.json](docs/schemas/ir_spec.schema.json)）。
- [项目协作与案例验收规则](AGENTS.md) · 3D 复现红线、前端视觉验收标准、目录结构规范与 Git 提交约束。

## 项目技能（`.agents/skills/`）

所有项目级 Agent 技能统一维护在 `.agents/skills/` 目录下，便于工具链自动发现，并在各方向 README 中按场景索引：

| 技能 | 适用范围 | 说明 |
| --- | --- | --- |
| [impeccable](.agents/skills/impeccable/SKILL.md) | 通用 · 前端 / 空间面板 / 动效 | 界面设计、多方案对比、视觉与交互验收 |
| [check](.agents/skills/check/SKILL.md) | 通用 · 工程治理 | 代码审查、工作区与差异核对、发布前检查 |
| [scene-blocking-studio](.agents/skills/scene-blocking-studio/SKILL.md) | 模型 / 视频前期 · 分镜站位 | 3D 分镜站位工作台的镜头、角色空间姿势、骨骼与本地服务开发指引 |
| [papercraft](.agents/skills/papercraft/SKILL.md) | 课件（主） / 视频（特定场景） | 立体纸艺（pop-up papercraft）三维交互课件建模、折痕铰链动效与特定场景下的多画幅纸艺视频渲染（源自 `xikhar/papercraft` v0.7.0） |
| [lemo-animi](.agents/skills/lemo-animi/SKILL.md) | 视频（主） / 课件材质（辅） | 8 种手工材质（黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布）定格动画短片生产，材质风格包与底纹可复用于课件材质（源自 `lemomo-ai/lemo-animi`，CC BY-NC 4.0） |
| [lemo-opuscar](.agents/skills/lemo-opuscar/SKILL.md) | 视频（主） · 纯代码短片 | 15 大类 99 种纯代码驱动短片风格（Canvas / WebGL / Three.js + Python 音频 + FFmpeg），支持自建风格与档案剪辑纪实（源自 `lemomo-ai/lemo-opuscar`，文档 CC BY-NC 4.0 / 样片 CC BY 4.0 / 代码 MIT） |
| [pixelcore](.agents/skills/pixelcore/SKILL.md) | 图片（主） / 视频循环与 2D 像素交互（辅） | 零依赖 WebGL2 延迟 2D 光照程序化像素艺术引擎，支持像素静帧、海报、角色设定表、像素 UI、无缝循环 GIF/MP4 与 2D 像素游戏场景（源自 `xikhar/pixelcore` v0.2.0，MIT） |
| [visual-verifier-loop](.agents/skills/visual-verifier-loop/SKILL.md) | 互动网页复原验收 | 固定采样，两组逐轮对照，多视角与交互回归，证据归档与保真判定 |
| [hd2d-pixel-courseware](.agents/skills/hd2d-pixel-courseware/SKILL.md) | 课件 / 动画 · HD-2D 像素真 3D | HD-2D 像素风真 3D 动画课件开发与按需选配/裁剪单方案指引（暖灯剧场 / 博物实验室 / 战术沙盘，含定格节奏与 24×32 像素角色） |
| [pixel2d-lit-courseware](.agents/skills/pixel2d-lit-courseware/SKILL.md) | 课件 / 动画 · 2D 光照像素 | 明确指定二维像素形式时的 2D 光照互动课件开发与按需裁剪单方案指引（横版视差 / 竖井光影 / 室内实验舱，含 4 通道教学视图） |

## 仓库目录总览

```text
code-to-visual-media/
├── index.html          # 全项目统一入口 UI（根目录单端口总览 14 模板 + 9 技能 + 页内 MD）
├── start.bat           # Windows 一键启动全项目统一入口（端口 8770）
├── AGENTS.md           # 全局协作规范与项目结构约定
├── README.md           # 仓库总导航
├── .agents/skills/     # 项目维护的 Agent 技能
├── docs/               # 跨方向方法论、文档版地图（PROJECT_MAP.md）与入口资源（map/）
├── images/             # 方向 1：图片与图形（docs / templates / assets）
├── interactive-web/         # 方向 2：互动网页（含专题入口 index.html 与 8 大模板）
├── video/              # 方向 3：代码视频场景（docs / templates / assets）
└── models/             # 方向 4：3D 模型与角色展示（docs / templates / assets）
```
