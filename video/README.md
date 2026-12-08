# 代码视频场景（Video）

研究如何通过编码 Agent 将自然语言脚本转化为可编辑的三维/动效场景、可定位的时间轴与可验收的视频成片。

## 目录结构

- `docs/`：[代码视频场景研究资料](docs/video-scenes.md)（七大开源路线对比与后续验证题目）
- `templates/`：[lemo-animi-studio](templates/lemo-animi-studio/README.md)（八大手工材质定格动画可视化预览与工程引导工作台，端口 `8777`，双击 [start.bat](templates/lemo-animi-studio/scripts/start.bat) 启动） · [lemo-opuscar-studio](templates/lemo-opuscar-studio/README.md)（15 大类 99 种纯代码短片风格检索与导演提示词工作台，端口 `8787`，双击 [start.bat](templates/lemo-opuscar-studio/scripts/start.bat) 启动）；后续规划接入 HyperFrames / Remotion / Motion Canvas / MCP for Blender
- `assets/`：跨视频模板复用的字体、片头、BGM、字幕样式与转场素材

## 核心要求

- 所有空间演示类视频案例均需在真实三维场景中复现对象坐标、深度与遮挡关系（详见 [AGENTS.md](../AGENTS.md#案例制作与验收)）。
- 成片交付前需执行 `ffprobe` 参数校验、关键时间点抽帧对照、音轨与字幕质检。

## 关联模板与技能

- 定格动画短片制作（主用方向，8 种手工材质 + 审片台 + 配乐拟音）：[lemo-animi](../.agents/skills/lemo-animi/SKILL.md)（起步入口：[lemo-animi-studio](templates/lemo-animi-studio/README.md)）
- 纯代码驱动短片制作（主用方向，15 大类 99 种风格 + 导演/技术手册 + 自建风格）：[lemo-opuscar](../.agents/skills/lemo-opuscar/SKILL.md)（起步入口：[lemo-opuscar-studio](templates/lemo-opuscar-studio/README.md)）
- 视频前期站位、机位与画幅预演：[3D 分镜站位工作台](../models/templates/scene-blocking-studio/README.md)（端口 `8773`）
- 视觉排版与界面设计：[impeccable](../.agents/skills/impeccable/SKILL.md)
- 代码审查与提交：[check](../.agents/skills/check/SKILL.md)
- 3D 分镜站位工作台开发：[scene-blocking-studio](../.agents/skills/scene-blocking-studio/SKILL.md)
- 特定情况参与纸艺视频形成（脚本化镜头、固定时钟多画幅导出与纸艺音效）：[papercraft](../.agents/skills/papercraft/SKILL.md)（对应课件模板：[papercraft-diorama](../courseware/templates/papercraft-diorama/README.md)）
- 像素风格无缝循环动画、短片与固定步长 MP4 / GIF 录制（含 Web Audio 合成音效）：[pixelcore](../.agents/skills/pixelcore/SKILL.md)（起步模板：[pixelcore-studio](../images/templates/pixelcore-studio/README.md)）
