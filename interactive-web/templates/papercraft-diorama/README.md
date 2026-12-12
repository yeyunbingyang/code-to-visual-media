# 立体纸艺交互课件模板（Papercraft Diorama）

基于项目技能 [papercraft](../../../.agents/skills/papercraft/SKILL.md) 派生的三维立体纸艺交互课件起步模板。该模板在真实 Three.js 三维空间中通过有厚度的印刷纸卡、折痕铰链、彩色软阴影与移轴微距镜头构建可折叠、可漫游的立体书微缩世界；**主要用于制作交互式教学课件，在特定情况下也可配合 `capture.py` 导出静帧或 MP4 视频。**

## 本地预览

- **Windows 一键启动**：双击或运行 [scripts/start.bat](scripts/start.bat)，默认监听 `http://127.0.0.1:8775/`。
- **命令行启动**：
  ```powershell
  py -m http.server 8775 --bind 127.0.0.1 -d interactive-web/templates/papercraft-diorama
  ```
- **内置页面**：
  - 主场景示例：`http://127.0.0.1:8775/`（方向键 / WASD 漫游，点击折叠/展开，拖拽调视角）
  - 纸艺结构类型样例：`http://127.0.0.1:8775/structures.html`（展示交叉卡、折盒、棱柱、扇形、平台等基础铰链结构）

> 说明：模板默认通过 jsDelivr CDN 加载 `three@0.187.0`，首次预览需保持网络畅通。

## 目录结构

```text
papercraft-diorama/
├── index.html          # 主交互课件入口（已配置 papercraft/ 本地 importmap）
├── structures.html     # 纸艺三维结构类型对照样例页
├── harness.js          # 固定三维底座（渲染、灯光、镜头、固定时钟、行走碰撞、截图挂钩）
├── scene.js            # 示例场景（制作具体课件时按学科主题重写）
├── structures.js       # 结构类型样例构建脚本
├── lights.json         # 不同光照/时段预设（白天、黄昏、夜晚等）
├── lib/                # papercraft 核心库（2D/3D 纸卡、铰链动效、音效、配乐、生态粒子）
├── examples/           # 参考样例（countryside.js / built-ground.js，阅读方法用）
└── scripts/start.bat   # Windows 本地预览启动脚本（端口 8775）
```

## 常用预览参数

- `?still`：固定鸟瞰总览视角
- `?roam`：自由镜头漫游
- `?mood=golden` / `?mood=dusk` / `?mood=night`：切换光照与阴影色温
- `?test`：材质单卡测试模式（需在自定义 `scene.js` 中响应 `H.flags.TEST`）
- `?size=1080x1920` / `?aspect=9:16`：预览竖屏或其他画幅裁切效果

## 特定情况：导出视频与质检

当课件场景需要输出演示片段或教学短视频时，可使用技能自带脚本（需本机具备 Python Playwright、Chrome 与 FFmpeg；所有输出请指向仓库之外的目录）：

```powershell
# 确定性截帧与指标检查
python .agents/skills/papercraft/scripts/capture.py interactive-web/templates/papercraft-diorama overview midrise

# 固定时钟渲染视频（示例：16:9 或 --size reel 竖屏，配合 --audio 混入纸艺音效）
python .agents/skills/papercraft/scripts/capture.py interactive-web/templates/papercraft-diorama "clip:timeline=8,30" --audio
```
