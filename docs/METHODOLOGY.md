# 跨方向制作方法论总纲

本文档定义 `code-to-visual-media` 仓库在 **图片、课件、视频、模型** 四个方向上的共通工作流与沉淀方式，确保每一次探索都能转化为可复用的模板、素材规范与 Agent 技能。

## 1. 统一生产闭环

```text
问题与媒介调研 (docs/)
  → 明确领域语言与视觉规范 (docs/)
  → 构建最小可运行模板 (templates/)
  → 沉淀可复用素材与数据契约 (assets/)
  → 封装可重复触发的 Agent 技能 (.agents/skills/)
  → 多视角与多尺寸实测验收 (AGENTS.md)
```

## 2. 跨方向共用原则

- **数据与表现分离**：图形矩阵、课件章节、视频时间轴、模型清单均使用结构化数据（JSON / JS Schema）驱动，便于 Agent 增量编辑与批量生成。
- **真实三维优先**：除明确指定二维图形/图表外，涉及空间关系、遮挡和运镜的案例一律在真实 3D 场景中构建对象坐标与变换（详见 [AGENTS.md](../AGENTS.md#案例制作与验收)）。
- **确定性与可复现**：渲染依赖的随机种子、字体、分辨率、时间轴与本地素材路径显式声明，确保预览与导出结果一致。
- **无障碍与减少动态效果**：交互模板统一响应系统 `prefers-reduced-motion`，并提供键盘导航支持。

## 3. 各方向方法论入口

- **图片与图形**：[images/docs/README.md](../images/docs/README.md)
- **可视化交互课件**：[interactive-web/docs/README.md](../interactive-web/docs/README.md) · [空间内容展示通用语言](../interactive-web/docs/CONTEXT.md)
- **代码视频场景**：[video/docs/video-scenes.md](../video/docs/video-scenes.md)
- **3D 模型与展厅**：[models/docs/README.md](../models/docs/README.md)

## 4. 制作说明与技术地图规范

每一套模板与后续基于模板新建的本地作品，均应具备统一结构的 **制作说明与技术地图**（仓库内由 [docs/map/production-guides.js](map/production-guides.js) 单数据源驱动，在根目录 [index.html](../index.html) 的「制作说明与技术地图（1×13）」中统一展示，并可一键导出独立离线 HTML 随仓库外作品一并交付）：

1. **文件归属与输出边界（`outputScope`）**：明确源码模板在仓库内的路径，以及中间帧、音频、模型资产与成片必须落盘到仓库外的目录约定。
2. **四阶段技术地图（`techMap`）**：按 `01 输入与数据 → 02 核心引擎与渲染 → 03 交互 / 音画控制 → 04 输出与验收` 呈现端到端技术链路。
3. **相关制作文件清单（`files`）**：逐条列出关键文件/目录路径、类型标签与职责，支持一键复制核对。
4. **标准制作流程与验收红线（`steps` + `acceptance`）**：给出 4 步可操作流程与必须通过的量化/视觉质检项。

## 5. 技能沉淀约定

当某一方向的制作流程经过 2 个以上实际案例验证后，将其提炼为独立技能放入 `.agents/skills/`：

- 通用工程与设计技能保持简短名称（如 `impeccable`、`check`）。
- 方向专属技能建议使用方向前缀命名（如 `image-*`、`courseware-*`、`video-*`、`model-*`），并在对应方向的 `README.md` 补充使用入口。
