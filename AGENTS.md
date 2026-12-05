# 项目协作说明

## 项目技能

- 前端页面、空间面板、动效和视觉验收使用 [impeccable](.agents/skills/impeccable/SKILL.md)。从仓库读取本地副本与所需引用文件。Windows 启动器是 `.agents/skills/impeccable/scripts/impeccable.cmd`。
- Git 状态检查、变更审查、提交、推送与发布使用 [check](.agents/skills/check/SKILL.md)。提交前检查工作区、暂存区和差异。推送前重新核对目标远端与分支，推送后读取远端引用确认提交。外部写入以本轮用户授权为准。
- 技能文件和引用随项目维护。引擎下载、缓存、截图和本地测试输出存放在仓库之外。

## 文件与预览

- [空间课件目录](templates/spatial-canvas-engine/README.md)顶层保留 `index.html` 和 `README.md`。共用脚本与样式进 `app/`，课件配置进 `data/`，独立示例进 `examples/`，文档进 `docs/`。
- Windows 从 [scripts/start.bat](templates/spatial-canvas-engine/scripts/start.bat) 启动，本机预览地址为 `http://127.0.0.1:8769/`。用 Edge 核对正常与窄桌面窗口及键盘交互。动效改动同时核对鸟瞰、地面、平视与减少动态效果。
- 修改动画后同步更新[动画状态表](templates/spatial-canvas-engine/docs/ANIMATION_STATUS.md)和相关说明。历史离线快照放在 `archive/`。
