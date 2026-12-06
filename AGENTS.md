# 项目协作说明

## 项目技能

- 前端页面、空间面板、动效和视觉验收使用 [impeccable](.agents/skills/impeccable/SKILL.md)。从仓库读取本地副本与所需引用文件。Windows 启动器是 `.agents/skills/impeccable/scripts/impeccable.cmd`。
- Git 状态检查、变更审查、提交、推送与发布使用 [check](.agents/skills/check/SKILL.md)。提交前检查工作区、暂存区和差异。推送前重新核对目标远端与分支，推送后读取远端引用确认提交。外部写入以本轮用户授权为准。
- 首次编辑、覆盖、移动或删除项目文件前，使用用户级 `git-edit-checkpoint` 核对本次目标路径。目标干净时记录当前 `HEAD`；目标已有可入库的改动时，本项目授权仅对这些目标改动创建本地检查点。任务范围扩大时重新检查新增目标。
- 本次任务通过验收后，自动创建本地提交。提交范围包含本次任务的新增、修改和删除，包括同一功能所需的代码、素材和文档。按路径核对和暂存，保留无关改动及原有暂存状态。验收未通过或提交范围无法区分时，报告具体阻塞。交付时写明提交号。
- 推送、发布和改写 Git 历史仍需用户明确授权。
- 技能文件和引用随项目维护。引擎下载、缓存和本地测试输出存放在仓库之外。

## 前端协作

- 涉及新布局、重要交互方向或需要比较多种做法时，默认用 `impeccable` 提供三套有实际差异的方案，每套附效果图。仅请求方案时，交付方案和效果图即可。需要实现时，在方向确定后动手。范围明确的小改动可直接实现。
- 前端改动完成后，用 Google Chrome（谷歌浏览器）打开实际运行的页面，在常规和较窄的桌面窗口检查布局、交互和键盘操作。交付时附上两种窗口尺寸下的实测截图，截图存放在仓库之外。
- 涉及动效的改动，还要检查鸟瞰、地面、平视三种视角，以及开启「减少动态效果」后的表现，并同步更新[动画状态表](templates/spatial-canvas-engine/docs/ANIMATION_STATUS.md)和相关说明。

## 文件与预览

- [空间课件目录](templates/spatial-canvas-engine/README.md)顶层保留 `index.html` 和 `README.md`。共用脚本与样式进 `app/`，课件配置进 `data/`，独立示例进 `examples/`，文档进 `docs/`。
- Windows 从 [scripts/start.bat](templates/spatial-canvas-engine/scripts/start.bat) 启动，本机预览地址为 `http://127.0.0.1:8769/`。
- 历史离线快照放在 `archive/`。
