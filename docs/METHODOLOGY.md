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
- **可视化交互课件**：[courseware/docs/README.md](../courseware/docs/README.md) · [空间内容展示通用语言](../courseware/docs/CONTEXT.md)
- **代码视频场景**：[video/docs/video-scenes.md](../video/docs/video-scenes.md)
- **3D 模型与展厅**：[models/docs/README.md](../models/docs/README.md)

## 4. 技能沉淀约定

当某一方向的制作流程经过 2 个以上实际案例验证后，将其提炼为独立技能放入 `.agents/skills/`：

- 通用工程与设计技能保持简短名称（如 `impeccable`、`check`）。
- 方向专属技能建议使用方向前缀命名（如 `image-*`、`courseware-*`、`video-*`、`model-*`），并在对应方向的 `README.md` 补充使用入口。
