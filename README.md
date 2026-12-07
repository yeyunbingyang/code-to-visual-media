# 代码生成视频与动画 · 研究资料

这份文档收录七个开源或源码可见项目，关注如何让编码 Agent 把自然语言需求变成**可编辑的场景、可预览的时间轴和可交付的视频**。资料来自项目官方仓库、文档和许可证，核对日期为 2026 年 12 月 3 日。运行能力来自上游文档，本文没有逐项实测，也没有把提供的 B 站视频用作事实来源。

## 案例制作要求

所有案例都必须在真实三维场景中复现，建立对象的空间位置、深度关系和三维变换。禁止用普通 HTML 页面、二维 Canvas 或 PPT 式平面动画代替。只有用户明确指定某个案例采用二维形式时，该案例才可按指定形式制作。验收时从不同相机视角核对空间关系与对象变换。详见[项目协作说明](AGENTS.md#案例制作与验收)。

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

- **代码动效成片。** 搭建包含对象位移和遮挡关系的三维短动画，用 HyperFrames 为三维渲染结果合成中文标题与旁白。对照浏览器预览、导出的 MP4 和三个时间点的关键帧截图。
- **组件与时间轴。** 在三维场景中演示「请求命中缓存」，为客户端与缓存设置空间位置，用动画展示请求与响应在场景中的路径。比较 Remotion 的参数和 Motion Canvas 的生成器在字幕、标注与节奏编排上的差异。
- **复用与成片检查。** 从 OpenDesign 借鉴品牌规则与模板组织，从 OpenMontage 借鉴制作计划和验收环节。把时长、分辨率、帧率、音轨、字幕和关键帧检查应用于不同引擎的输出。
- **三维场景。** 用 MCP for Blender 验证可编辑的转台动画，将工程、素材、帧率和渲染设置一起保留，比较预览和成片。


---

## 可复用模板：Spatial Canvas Engine

**Spatial Canvas Engine** 是一个基于 Three.js 的交互式三维空间课件与动画叙事模板。每个内容对象是一张由多个组件组成的特殊课件讲解页，导航采用“父级内容对象 → 组件子对象 → 子对象分支”三级结构，并提供串联、分支、并联、依赖和交叉关联的三维连线示例。

- **在线源码入口：** [templates/spatial-canvas-engine](./templates/spatial-canvas-engine/)
- **课件主说明：** [README.md](./templates/spatial-canvas-engine/README.md)
- **功能说明书：** [FUNCTIONS.md](./templates/spatial-canvas-engine/docs/FUNCTIONS.md)
- **交互式 HTML：** [index.html](./templates/spatial-canvas-engine/index.html)
- **Windows 启动脚本：** [start.bat](./templates/spatial-canvas-engine/scripts/start.bat)

### 本地预览

1. 克隆仓库。
2. 进入 `templates/spatial-canvas-engine`。
3. Windows 双击运行 `scripts/start.bat`，或在当前课件目录执行 `py -m http.server 8769 --bind 127.0.0.1`。
4. 浏览器访问 `http://127.0.0.1:8769/`。

模板通过 jsDelivr CDN 加载 Three.js，首次预览需要网络连接。详细概念、交互规则、技术结构和当前功能边界见模板功能说明书。


### V8.1.1 内容对象与关系讲解完善

模板导航采用三级内容对象结构：父级内容对象（特殊课件讲解页）→ 组件子对象 → 子对象分支。子对象分支可独立展开 / 收起；右侧同步展示当前对象讲解，底部导航随层级切换同级入口。

完善五种三维关系示例：串联与分支使用方向箭头，并联展示两条独立同级路径，依赖和交叉引用使用无箭头虚线。增加连线图例，并将自由浏览与章节讲解拆分为两个独立模式。

- [内容对象模板](./templates/spatial-canvas-engine/)
- [交互式 HTML](./templates/spatial-canvas-engine/index.html)
- [功能说明书](./templates/spatial-canvas-engine/docs/FUNCTIONS.md)

---

## 可复用模板：模型预览

用于在浏览器中查看本地 MMD / PMX 三维模型，支持切换角色、相机视角、动作播放、表情特写和骨骼关键帧编辑。首次克隆请按模板说明准备本地模型库并开启预览。

- [模板说明](./templates/模型预览/README.md)

---

## 可复用模板：力学立体书

独立的 Three.js 翻页网页，以《电梯里的体重秤》为默认章节，内含七个三维力学实验。

- [模板说明](./templates/elevator-scale-panel/README.md)
- [网页入口](./templates/elevator-scale-panel/index.html)
