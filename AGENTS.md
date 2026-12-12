# 项目协作说明

## 项目结构规范

仓库按 **图片（`images/`）、课件（`interactive-web/`）、视频（`video/`）、模型（`models/`）** 四大视觉媒体方向组织，顶层另设跨方向方法论 `docs/` 与项目技能 `.agents/skills/`：

- 每个方向目录统一包含 `README.md`、`docs/`（方法论与调研文档）、`templates/`（可独立运行的模板工程）与 `assets/`（方向级共享素材）。
- 新增模板目录统一使用英文 `kebab-case` 命名，模板内部自包含运行所需的源码、配置与局部静态资源；跨模板复用的大体积二进制素材（如 PMX 模型库、长视频、音频包）放入对应方向的 `assets/`，并在该目录的 `.gitignore` 中忽略二进制大文件、仅提交说明文档与样例清单。
- 项目维护的 Agent 技能统一放在 `.agents/skills/`（确保工具自动发现），并在根 [README.md](README.md) 及对应方向的 `README.md` 中登记索引。
- **交互网页目录三大固定分类**：所有课件/交互网页模板的目录与风格分类固定为三大类——**空间画布**（`canvas`：三维空间画布引擎）、**3D沙盘**（`sandbox-3d`：三维地图推演沙盘、立体书、纸艺、古建、工笔古建、像素微缩剧场）、**2D**（`2d`：像素光照互动）；新增模板须归入对应分类并在 `template.manifest.json` 同步 `category` / `categoryLabel`。
- **制作说明与技术地图强制配套**：每个已建成或新增模板，须在 [docs/map/map-data.js](docs/map/map-data.js) 与 [docs/map/production-guides.js](docs/map/production-guides.js) 中同步维护结构化的四阶段技术地图、制作文件清单、标准流程与验收红线（由根目录 [index.html](index.html) 统一展示并支持一键导出），并且**必须拥有自己对应的独立离线制作说明 HTML**（默认沿用 `<slug>-制作说明与技术地图.html` 命名）；模板结构、流程或参数变更时须同步更新对应 HTML；在仓库外基于模板新建本地视觉作品（如定格动画、纯代码短片、像素工程、纸艺视频等）时，也**必须**随制作文件一并放置对应模板的制作说明与技术地图 HTML，确保任意模板与作品目录均可离线自解释、可复现。

## 项目技能

- 前端页面、空间面板、动效和视觉验收使用 [impeccable](.agents/skills/impeccable/SKILL.md)。从仓库读取本地副本与所需引用文件。Windows 启动器是 `.agents/skills/impeccable/scripts/impeccable.cmd`。
- 立体纸艺（pop-up papercraft）风格的交互式课件制作使用 [papercraft](.agents/skills/papercraft/SKILL.md)（起步模板位于 `interactive-web/templates/papercraft-diorama/`，端口 `8775`）；特定情况下也可使用其固定时钟运镜与 `scripts/capture.py` 参与视频形成。默认走 Three.js 真实三维纸艺路线（`popup-3d`），验收可结合 `capture.py` / `measure.py` 与 Chrome 实测，生成的截帧与视频产物须输出到仓库之外。
- 八大手工材质定格动画短片制作使用 [lemo-animi](.agents/skills/lemo-animi/SKILL.md)（主攻视频，起步工作台位于 `video/templates/lemo-animi-studio/`）；其 `styles/<id>/` 下的 8 套材质规范、底纹纹理与提示词模板也可复用于交互式课件材质制作（见 `interactive-web/assets/README.md`）。遵循上游 CC BY-NC 4.0 许可（见 `.agents/skills/lemo-animi/LICENSE`），影片工程、渲染成片与下载的乐器采样须存放在仓库之外。
- 99 种纯代码驱动短片风格制作（零视频生成模型，Canvas / WebGL / Three.js + Python 音频 + FFmpeg，含 15 大类风格与自建风格）使用 [lemo-opuscar](.agents/skills/lemo-opuscar/SKILL.md)（主攻视频，风格检索与导演提示词工作台位于 `video/templates/lemo-opuscar-studio/`，端口 `8787`）。遵循上游多层级许可（文档 CC BY-NC 4.0 + 商业成片制作授权 / 样片与海报 CC BY 4.0 / 代码 MIT，见 `.agents/skills/lemo-opuscar/LICENSE`），上游风格库缓存（默认 `~/lemo-opuscar`）、影片工程与渲染成片须存放在仓库之外。
- 像素风格静帧、海报、角色设定表、像素 UI、无缝循环动画与 2D 光照像素场景制作使用 [pixelcore](.agents/skills/pixelcore/SKILL.md)（主攻图片与像素动效，MIT 许可）；基于内置零依赖 WebGL2 + Web Audio 引擎运行，验收可结合 `scripts/selftest.mjs`、`scripts/shot.mjs`、`scripts/record.mjs` 与 `scripts/round.mjs` 执行，派生的独立像素工程、截帧、GIF 与 MP4 产物须输出到仓库之外。
- HD-2D 像素风真 3D 动画课件制作与按需裁剪单/多方案（暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘）使用 [hd2d-pixel-courseware](.agents/skills/hd2d-pixel-courseware/SKILL.md)（对应模板 `interactive-web/templates/Pixel Art/hd2d-pixel-courseware/`，端口 `8781`，含 8–12fps 定格动画节奏与 24×32 精细像素人物）。
- 明确指定采用二维像素形式的 2D 光照像素互动动画课件制作与按需裁剪方案（横版视差 / 竖井光影剖面 / 室内多灯实验舱）使用 [pixel2d-lit-courseware](.agents/skills/pixel2d-lit-courseware/SKILL.md)（对应模板 `interactive-web/templates/Pixel Art/pixel2d-lit-courseware/`，端口 `8783`，含 4 通道光照教学视图与 24×32 定格角色）。
- Git 状态检查、变更审查、提交、推送与发布使用 [check](.agents/skills/check/SKILL.md)。提交前检查工作区、暂存区和差异。推送前重新核对目标远端与分支，推送后读取远端引用确认提交。外部写入以本轮用户授权为准。
- 首次编辑、覆盖、移动或删除项目文件前，使用用户级 `git-edit-checkpoint` 核对本次目标路径。目标干净时记录当前 `HEAD`；目标已有可入库的改动时，本项目授权仅对这些目标改动创建本地检查点。任务范围扩大时重新检查新增目标。
- 本次任务通过验收后，自动创建本地提交。提交范围包含本次任务的新增、修改和删除，包括同一功能所需的代码、素材和文档。按路径核对和暂存，保留无关改动及原有暂存状态。验收未通过或提交范围无法区分时，报告具体阻塞。交付时写明提交号。
- 推送、发布和改写 Git 历史仍需用户明确授权。
- 技能文件和引用随项目维护。引擎下载、缓存和本地测试输出存放在仓库之外。

## 案例制作与验收

- **真实 3D 空间复现。** 所有案例必须在三维场景中建立对象的空间位置、深度关系和三维变换。禁止用普通 HTML 页面、二维 Canvas 或 PPT 式平面动画代替。只有用户明确指定某个案例采用二维形式时，该案例才可按指定形式制作。
- **验收。** 检查场景中对象的三维坐标及位移、旋转或缩放，并从不同相机视角确认前后与遮挡关系符合案例要求。

## 前端协作

- 涉及新布局、重要交互方向或需要比较多种做法时，默认用 `impeccable` 提供三套有实际差异的方案，每套附效果图。仅请求方案时，交付方案和效果图即可。需要实现时，在方向确定后动手。范围明确的小改动可直接实现。
- 前端改动完成后，用 Google Chrome（谷歌浏览器）打开实际运行的页面，在常规和较窄的桌面窗口检查布局、交互和键盘操作。交付时附上两种窗口尺寸下的实测截图，截图存放在仓库之外。
- 涉及动效的改动，还要检查鸟瞰、地面、平视三种视角，以及开启「减少动态效果」后的表现，并同步更新[动画状态表](interactive-web/templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/docs/ANIMATION_STATUS.md)和相关说明。
- 空间面板的说明文字按屏幕上的实际尺寸验收。鸟瞰的名称和说明使用同一个屏幕标注，远景可只保留名称，正文至少 13 CSS 像素且对比度至少 4.5:1。在两种窗口尺寸、各视角及主题下检查名称、正文、相邻列和底部控件之间的间距与遮挡。

## 文件与预览

- [空间课件目录](interactive-web/templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/README.md)顶层保留 `index.html` 和 `README.md`。共用脚本与样式进 `app/`，课件配置进 `data/`，独立示例进 `examples/`，文档进 `docs/`。
- Windows 从 [scripts/start.bat](interactive-web/templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/scripts/start.bat) 启动，本机预览地址为 `http://127.0.0.1:8769/`。
- 历史离线快照放在 `archive/`。
