# 代码生成视频与动画 · 研究资料

这份文档收录七个开源或源码可见项目，关注如何让编码 Agent 把自然语言需求变成**可编辑的场景、可预览的时间轴和可交付的视频**。资料来自项目官方仓库、文档和许可证，核对日期为 2026 年 12 月 3 日。运行能力来自上游文档，本文没有逐项实测，也没有把提供的 B 站视频用作事实来源。

## 研究范围

在这类 vibe coding 工作流里，创作者定义脚本、镜头、画面和节奏，Agent 编写或修改场景代码。创作者看预览并反馈，例如「第 3 秒显示请求箭头，第 5 秒高亮缓存命中」，再由渲染器生成视频。场景源码、素材和时间参数可以随项目保留，方便修改、复用和复查。

项目的工作范围各不相同。HyperFrames、Remotion 和 Motion Canvas 提供场景表达与渲染。OpenDesign 管理设计规则与模板，OpenMontage 编排多步骤制作，MCP for Blender 把 Agent 接入三维场景，FFmpeg 处理音视频流和成片。

## 项目速查

| 项目 | 工作对象 | 预览或交付方式 | 典型用途 | 许可概况 |
| --- | --- | --- | --- | --- |
| HyperFrames | HTML/CSS/JavaScript、可定位的动画时间轴 | 浏览器预览、CLI 导出 MP4 | 产品演示、图文解说、动态排版 | Apache 2.0 |
| Remotion | React 组件、帧号和输入参数 | Remotion Studio、CLI 或 Node.js 渲染 | 参数化模板、数据视频、批量合成 | Remotion 专有许可 |
| Motion Canvas | TypeScript 生成器、二维场景和动画信号 | Vite 编辑器、图像序列或 FFmpeg 视频导出 | 算法、图解、旁白同步 | MIT |
| FFmpeg | 音视频流、图像序列、过滤器链 | CLI 处理、编码、封装与探测 | 剪接、混音、字幕、转码和质检 | 以 LGPL 为主，依构建选项而异 |
| OpenDesign | 设计规范、模板、可编辑工件 | 工作台预览、HyperFrames MP4 导出 | 品牌一致性、复用版式、协作迭代 | Apache 2.0 |
| OpenMontage | 制作方案、素材、时间线和验收检查 | 调用合成引擎、后期处理并交付成片 | 从简报到交付的多步骤视频制作 | AGPL v3 |
| MCP for Blender | Blender 场景、对象、材质、镜头和关键帧 | 在 Blender 内检查场景，再由 Blender 渲染 | 三维产品介绍、空间和机械结构演示 | 2.4.0 起 GPL v3 或更高版本 |

## 1. HyperFrames

**工作原理。** 用 HTML 搭建场景、CSS 定义视觉样式、JavaScript 驱动可定位到指定时间点的动画，例如 GSAP 时间轴。渲染器在无头 Chrome 中定位并采集每帧，FFmpeg 负责编码。做确定性渲染时，应固定素材、字体和随机种子，并通过时间轴决定帧状态，避免让动画进度依赖墙钟或资源加载顺序。

**创作流程。** 用 `hyperframes init` 创建项目，编写场景后用 `hyperframes lint` 检查、用 `hyperframes preview` 预览，再用 `hyperframes render` 导出。官方 Codex 指南和 Skill 覆盖场景制作、媒体组织、检查和导出。CLI 文档列出的基础要求为 Node.js 22.19+ 和 FFmpeg。

**研究价值。** 它直接对应「把网页式画面写成代码并逐帧导出」的需求。可用同一个场景验证中文字体、动画能否跳到指定帧，以及导出画面和预览的一致性。[官方仓库](https://github.com/heygen-com/hyperframes) · [Codex 指南](https://hyperframes.heygen.com/guides/with-codex) · [许可证](https://github.com/heygen-com/hyperframes/blob/main/LICENSE)

## 2. Remotion

**工作原理。** 用 React 组件表达画面和素材层，用 Composition 定义分辨率、帧率、总帧数，用 Sequence 安排时间区间。组件可以根据 `useCurrentFrame()`、插值和缓动计算画面，也可以通过输入参数替换文案、图片和数据。

**创作流程。** 用 Remotion Studio 预览并检查时间轴，用 `remotion render` 渲染单个 Composition，也可以通过 Node.js API 将合成嵌入自动化程序。研究批量渲染时，可先用同一 Composition 和两组输入生成两个版本，验证版式与素材替换。

**许可。** 官方许可允许符合资格的个人和组织免费商用，部分组织需要购买公司许可。README 指向版本相关条款，采用时应核对部署版本的许可。它适合 React 团队构建可复用、参数化的视频模板。[官方仓库](https://github.com/remotion-dev/remotion) · [帧 API](https://www.remotion.dev/docs/use-current-frame) · [渲染命令](https://www.remotion.dev/docs/cli/render) · [许可证](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)

## 3. Motion Canvas

**工作原理。** 用 TypeScript 生成器编排动作，典型场景通过 `makeScene2D` 构建节点，用 `yield*` 串行动画、用 `all()` 并行动画。这个表达适合「移动节点一秒，然后高亮路径，同时显示注释」之类的指令。

**创作流程。** 用 Vite 编辑器实时预览，在视频设置中管理分辨率、帧率、导出范围和音频偏移。内置导出器输出图像序列，直接输出视频可安装并配置 `@motion-canvas/ffmpeg`。它适合研究矢量场景、代码讲解、算法过程和旁白同步。[官方仓库](https://github.com/motion-canvas/motion-canvas) · [快速开始](https://motion-canvas.io/docs/quickstart) · [FFmpeg 导出器](https://motion-canvas.io/docs/rendering/video) · [许可证](https://github.com/motion-canvas/motion-canvas/blob/main/LICENSE)

## 4. FFmpeg

**工作原理。** FFmpeg 包含编解码、容器封装、滤镜、重采样和缩放工具，可通过输入源和过滤器生成测试画面及简单动效，也能把其他引擎输出的图像序列、音轨和字幕加工为完整视频。

**创作流程。** 用 `ffmpeg` 拼接片段、缩放画面、混合音轨、嵌入或烧录字幕、转码封装。用 `ffprobe` 输出结构化数据，检查编码、时长、尺寸、帧率和音轨，再对关键时间点抽帧做视觉检查。发布 FFmpeg 二进制或把 FFmpeg 库集成到产品时，应核对实际构建启用的组件及相应许可。[官方仓库](https://github.com/FFmpeg/FFmpeg) · [滤镜文档](https://ffmpeg.org/ffmpeg-filters.html) · [ffprobe 文档](https://ffmpeg.org/ffprobe.html) · [许可说明](https://ffmpeg.org/legal.html)

## 5. OpenDesign

**工作原理。** OpenDesign 是面向编码 Agent 的设计工作台，覆盖原型、演示文稿、图像和视频。用 `DESIGN.md` 描述品牌和样式规则，可配合 CSS tokens、组件、素材和模板复用设计。

**创作流程。** 从产品或品牌需求出发，选择设计系统和视频模板，在工作台预览并修改项目。其 HyperFrames 集成让 Agent 编写 HTML/CSS/GSAP，通过无头 Chrome 和 FFmpeg 导出 MP4。项目还提供 Skill、CLI 和 MCP 集成。部署完整工作台时，官方源码流程使用 Node 24 和 pnpm 10.33.x。

**研究价值。** 可参考其设计规范与模板结构，把视频的视觉规则和具体镜头分开维护。上游代码的许可与模板内素材各自适用的权利应分别核对。[中文文档](https://github.com/nexu-io/open-design/blob/main/docs/i18n/README.zh-CN.md) · [HyperFrames 模板](https://github.com/nexu-io/open-design/tree/main/design-templates/hyperframes) · [许可证](https://github.com/nexu-io/open-design/blob/main/LICENSE)

## 6. OpenMontage

**工作原理。** OpenMontage 把研究、脚本、素材检索或生成、配音、字幕、镜头安排、合成和质检组成制作流程。它在提案阶段按素材和视觉要求确定 `render_runtime`，例如用 Remotion 做 React 组件与数据驱动场景，用 HyperFrames 做 HTML/GSAP 动态排版与 SVG 角色动画，再用 FFmpeg 做后期。

**创作流程。** 以简报或参考视频为输入，输出制作计划、素材和成片。官方文档列出零付费 API 密钥的工作流，部分素材来源仍需联网，某些提供商则需要各自的 API 密钥。官方列出的基本工具包括 Python 3.10+、FFmpeg、受支持的 Node.js 和编程 Agent。

**研究价值。** 重点参考它如何保留制作决策，如何检查成片是否符合要求。其渲染后检查包括 `ffprobe` 探测、关键帧抽样、音量分析和字幕检查。这些检查可以独立用于其他渲染引擎的成片。[中文文档](https://github.com/OpenMontageInc/OpenMontage/blob/main/README_zh-CN.md) · [HyperFrames 使用说明](https://github.com/OpenMontageInc/OpenMontage/blob/main/skills/core/hyperframes.md) · [许可证](https://github.com/OpenMontageInc/OpenMontage/blob/main/LICENSE)

## 7. MCP for Blender

**工作原理。** 这是第三方 Blender 集成，由 Python MCP 服务和 Blender 插件组成。MCP 服务接收 Agent 工具调用，通过套接字与 Blender 插件通信。Agent 可以检查场景并执行 Blender Python，从而创建和修改物体、材质、灯光、相机、骨骼和动画关键帧。

**创作流程。** 启动 Blender 和启用的插件，连接 MCP 客户端，搭建场景并迭代镜头，然后在 Blender 中渲染。可交付 `.blend` 工程与视频或图像序列，图像序列也可由 FFmpeg 合成。上游提供 `uvx` 作为 MCP 服务启动方式，本地连接需要 Blender 进程和插件同时运行。在云环境中，应把可执行 Blender Python 的插件套接字限制在本机。

**研究价值。** 适合验证 Agent 能否持续编辑同一份三维工程，例如调整产品转台的镜头、灯光和运动曲线。官方说明 2.4.0 起采用 GPL v3 或更高版本，2.3.4 及以前采用 MIT。[官方仓库与安装文档](https://github.com/ahujasid/mcp-for-blender) · [许可说明](https://github.com/ahujasid/mcp-for-blender#license)

## 后续验证题目

- **代码动效成片。** 用 HyperFrames 制作一段包含中文标题、三个时间点和一条旁白的短动画。对照浏览器预览、导出的 MP4 和关键帧截图。
- **组件与时间轴。** 同一个「请求命中缓存」解说题目，分别用 Remotion 的参数和 Motion Canvas 的生成器实现，记录修改文案、节奏和画幅所需的改动。
- **复用与成片检查。** 从 OpenDesign 借鉴品牌规则与模板组织，从 OpenMontage 借鉴制作计划和验收环节。把时长、分辨率、帧率、音轨、字幕和关键帧检查应用于不同引擎的输出。
- **三维场景。** 用 MCP for Blender 验证可编辑的转台动画，将工程、素材、帧率和渲染设置一起保留，比较预览和成片。


---

## 可复用模板：Spatial Canvas Engine

**Spatial Canvas Engine** 是面向空间课件、动画组件展示和内容讲解的空间模板。它以面板对象为主要内容单位：每个面板是一张由多个视觉组件组成的特殊课件讲解页，面板沿主线横向铺开，并可通过分支、并列、依赖和交叉引用建立联系。

### 产品方向

- 默认鸟瞰，面板像 PPT 一样水平铺开，便于总览和顺序讲解。
- 只保留鸟瞰、地面 45°、平视三个固定视角；地面用于特殊空间展示，平视最少使用。
- 一级导航是面板对象，组件及其讲解分支作为下级导航。
- 空间模板组件库分为五类、共 20 个组件：空间布局、信息表达、媒体展示、结构与数据、辅助展示。
- 动画是组件和面板的行为层；面板版式是多个组件的组合方式，二者都不与组件类别混为一谈。
- 观看和讲解优先，不默认建设复杂场景编辑器或数据驱动的自动页面生成系统。

### 文档与预览入口

- **在线源码入口：** [templates/spatial-canvas-engine](./templates/spatial-canvas-engine/)
- **课件说明：** [README.md](./templates/spatial-canvas-engine/README.md)
- **目标架构：** [ARCHITECTURE.md](./templates/spatial-canvas-engine/docs/ARCHITECTURE.md)
- **空间模板组件库：** [COMPONENT_LIBRARY_PLAN.md](./templates/spatial-canvas-engine/docs/COMPONENT_LIBRARY_PLAN.md)
- **功能说明书：** [FUNCTIONS.md](./templates/spatial-canvas-engine/docs/FUNCTIONS.md)
- **动画状态：** [ANIMATION_STATUS.md](./templates/spatial-canvas-engine/docs/ANIMATION_STATUS.md)
- **交互式 HTML：** [index.html](./templates/spatial-canvas-engine/index.html)\n- **P1 面板对象系统预览：** [index.html](./templates/spatial-canvas-engine/examples/panel-object-system/index.html)\n- **P1 面板对象系统说明：** [PANEL_OBJECT_SYSTEM.md](./templates/spatial-canvas-engine/docs/PANEL_OBJECT_SYSTEM.md)
- **六种面板版式示例：** [panel-templates](./templates/spatial-canvas-engine/examples/panel-templates/)

当前 Three.js 原型仍作为现行预览和回归样本；目标面板优先架构与五类组件库按阶段建设。文档会明确区分当前已实现能力与后续规划，不把概念计划标记为已完成。

### 本地预览

1. 克隆仓库。
2. 进入 templates/spatial-canvas-engine。
3. Windows 双击运行 scripts/start.bat，或在当前课件目录执行 py -m http.server 8769 --bind 127.0.0.1。
4. 浏览器访问 http://127.0.0.1:8769/。

模板通过 jsDelivr CDN 加载 Three.js，首次预览需要网络连接。
