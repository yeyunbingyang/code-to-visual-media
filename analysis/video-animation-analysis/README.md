# 视频动画解析研究包

> 分支：feature/video-animation-analysis  
> 源视频：AI动画教学01 模型审美Harness一次讲透  
> 方法：deep / panel-first / pilot  
> 状态：全片视觉时间轴初步建立；CASE-001 完成第一轮深度拆解

## 研究目标

以原视频画面为证据，拆解空间环境、面板模块、视觉组件、空间连接与动画行为，再映射到 Spatial Canvas Engine。不是字幕摘要或讲稿分析。

## 本轮结论

- 全片 12:06.900，1920×1080，30 FPS，21,807 帧。
- 全片以 10 秒间隔建立 73 个观察点，形成候选事件时间轴。
- 选择 03:45–04:58 作为 CASE-001，研究多模型分栏比较面板。
- CASE-001 包含主面板、T0–T3 四列、侧边关联资料面板、图片卡、指标块、关系箭头、提示词对照和曲线预览。
- 已区分相机横向跟随、对象级卡片出现和最终相机拉远。

## 文档

- full-video-timeline.md：全片候选视觉事件分段。
- cases/CASE-001/analysis.md：空间、面板、组件和动画拆解。
- cases/CASE-001/animation-events.csv：动画事件时间线。
- cases/CASE-001/spatial-template-mapping.md：映射到现有空间模板的方案。
- cases/CASE-001/evidence-index.md：源视频帧号和证据包目录。

## 证据规则

- OBSERVED：原视频帧中直接可见。
- INFERRED：根据连续画面推断。
- UNCONFIRMED：仅凭成片无法确认。
- 不把推断写成原作者实际使用的技术。
- 视频未展示点击/拖动时，不声称还原了真实交互。

## 交付边界

本轮只做分析与映射，不开发组件、不制作 HTML 原型、不修改 main。原始帧、连续帧、30 FPS 动画窗口、局部裁切和视频切片作为独立证据压缩包交付；本分支保存文字规格与索引。
