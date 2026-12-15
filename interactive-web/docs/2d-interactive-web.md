# 2D 交互网页制作 · 研究资料

这份文档收录面向 **2D 交互网页、可交互图解与一页式讲解页（Explainer）** 的外部开源项目与 Agent 技能方案，关注如何让编码 Agent 把自然语言需求、方案文档或代码库，确定性地编译为可交互、可探索、可导出的单页 HTML/SVG/Canvas 网页。资料来自上游官方仓库与文档，核对日期为 2026 年 12 月 16 日；运行能力来自上游文档，本文暂未逐项本地实测。

## 适用边界

本仓库默认强调真实三维空间复现；2D 交互网页路线仅在用户明确指定采用二维形式，或用于架构图解、流程推演、一页式知识讲解与二维实验舱等明确适合二维表达的场景时使用。详见[项目协作说明](../../AGENTS.md#案例制作与验收)。

## 项目速查

| 项目 | 定位与工作对象 | 交付形态 | 典型用途 | 仓库与文档 |
| --- | --- | --- | --- | --- |
| **Archify** (`tt-a1i/archify`) | 面向 AI 编程 Agent 的开源 Skill；将需求、计划或代码库转为强类型 JSON IR 再确定性编译 | 自包含单文件 HTML（内联 SVG，支持深/浅色主题、节点详情与路径追踪）及多格式导出 | 系统架构图、工作流/时序/数据流图、一页式技术讲解、PR 变更图解与架构诊断 | [GitHub](https://github.com/tt-a1i/archify) · [中文 README](https://github.com/tt-a1i/archify/blob/main/README_ZH.md) · [官网](https://archify.si) |

## 1. Archify（`tt-a1i/archify`）

**工作原理。** Archify 是一套面向 Claude Code、Cursor、Codex CLI、OpenCode 等 AI 编程 Agent 的开源技能包。其核心思路是**确定性编译（Deterministic Compile）**：Agent 不直接手写像素或零散 SVG 坐标，而是先产出经过 Schema 强类型校验的 JSON 中间表示（IR），再由 Node.js 编译器确定性生成带内联 SVG 的自包含 HTML 交互页面。若 JSON 不符合 Schema 规范则直接拦截报错，从而避免视觉布局幻觉与不可控漂移。

**支持图型与交互能力。**

- **10 种原生图型**：`Architecture`（系统架构）、`Workflow`（工作流/审批与 Agent 循环）、`Sequence`（时序调用链）、`Data-flow`（数据流与血缘）、`Lifecycle`（生命周期/状态机）、`ERD`（实体关系）、`Class`（类结构）、`Tree`（层级树）、`Timeline`（时间轴）、`Waterfall`（瀑布阶段）。
- **一页式交互体验**：输出单文件 HTML，零外部运行时依赖，内置深/浅色主题切换、节点详情查看与路径高亮追踪，支持后续通过自然语言迭代（如补充节点、高亮特定路径或切换主题）。
- **进阶模式**：支持基于源码仓事实生成架构图、架构诊断（Architecture Diagnosis）、PR/MR 变更图解（`archify-pr`）以及 1080p 故事解说视频输出。
- **校验门禁与导出**：内置本地校验流程（`validate`、`deliver`、`check`、`browser-check`）检查标签清晰度、连线路由与可读性；浏览器内支持导出为 PNG、JPEG、WebP、SVG 及 WebM。

**安装与调用参考。**

- 引导 Agent 自动安装：让 Agent 阅读 `https://raw.githubusercontent.com/tt-a1i/archify/main/llms.txt` 按步骤安装。
- CLI 安装示例（具体参数以官方仓库最新文档为准）：

```bash
npx -y skills@latest add https://archify.si --skill archify --skill archify-pr --agent claude-code --global --copy --yes
```

**研究价值。**

1. **IR → 确定性 HTML/SVG 编译范式**：与本仓库 [多模态逆向架构方案](../../docs/MULTIMODAL_REVERSE_ARCHITECTURE.md) 中的 `ir_spec.schema.json` 思路高度呼应，适合作为 **2D 交互式结构图解 / 一页式知识讲解页** 的轻量级技术标杆。
2. **零语法门槛 + 本地验收门禁**：相比 Mermaid / PlantUML 需要手写排版语法，Archify 把结构化 Schema 校验与浏览器可读性检查前置为自动门禁，值得借鉴到本项目的 2D 交互课件生成与验收流程中。
3. **采用前核对项**：若后续计划引入本仓库模板或技能，需先在本地实测其编译链依赖、中文排版渲染效果，并核对上游仓库根目录 `LICENSE` 文件的最终许可条款。

- [官方仓库](https://github.com/tt-a1i/archify) · [中文说明（README_ZH.md）](https://github.com/tt-a1i/archify/blob/main/README_ZH.md) · [官方网站](https://archify.si)

## 后续验证题目

- [ ] 本地试跑 Archify，验证中文字体在 10 种图型下的换行、遮挡与节点交互表现。
- [ ] 对比 Archify 的 JSON IR 与本仓库 `docs/schemas/ir_spec.schema.json`，评估是否沉淀一套 2D 交互图解课件模板。
