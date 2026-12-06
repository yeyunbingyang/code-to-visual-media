# CASE-001 → Spatial Canvas Engine 映射

## 1. 远程仓库基线

核对基准：main / f0725f844649656f7af480f7b3f93c7b91509155。

当前 COURSEWARE_SCHEMA.md 标记 Schema v1、Engine V8.4.0。配置包括 camera、layout、chapters、contentObjects、relationGraph 和 relationLayouts。

contentObjects 层级固定为父级内容对象（kind: page）→ children 子对象组件 → branches 子对象分支。sceneId 必须引用引擎已注册的三维场景对象，不能只在配置中写 ID 就自动生成组件。

relationGraph 保存关系语义和唯一边 ID；source/target 必须是已注册对象。relationLayouts 用 edgeId 引用关系边，并通过三维 points 保存路径坐标、颜色、标签、虚线和方向。

COMPONENT_LIBRARY_PLAN.md 规划五类组件：空间布局、信息表达、媒体展示、结构与数据、辅助展示。清单是计划范围，不代表全部已经实现。

## 2. 当前动画边界

ANIMATION_STATUS.md 将叠卡、翻转、放大、组装、拆分、悬浮、滑入、多层展开和形态渐变列为已实现；镜头飞行、平滑推进、聚焦过渡和连线绘制也有现有示例。

但 app/panel-motions.js 使用 createPanelProjection 将 HTML section 投影到 Three.js 面板表面，再用 Web Animations API / CSS transform 播放演示。这可作为节奏和行为参考，不能等同于所有卡片都是独立 Three.js Mesh 的真实三维动画。

本项目最终复现要求真实三维场景：卡片、底座、指标方块、连接线和相机必须基于世界坐标和对象变换。HTML 可承载可读文字或作为纹理内容，不能用屏幕坐标动画伪装三维对象运动。

## 3. 内容对象草案

建议父级对象：多模型分栏比较（focus: modelCompareBoard）。

子对象：
- 侧边关联资料面板（modelContextPanel）
- T0 Claude（modelColumnT0）
- T1 Gemini 4 Neon（modelColumnT1）
- T2 国产模型组（modelColumnT2）
  - DeepSeek（modelCardDeepSeek）
  - Qwen4（modelCardQwen4）
  - GLM5.4（modelCardGLM54）
- T3 GPT 6.2 Astra（modelColumnT3）
- 提示词对照与曲线预览（promptContrastPanel）

以上 sceneId 只有在对应 Three.js Group 已创建并加入 sceneObjects 后才能配置。

## 4. 关系映射

- modelContextPanel → modelColumnT0：reference/context 关系，虚线，红色端点，不默认视为数据流。
- modelColumnT0 → T1 → T2 → T3：sequence/compare 关系。源片箭头更像顺序或比较提示，不能自动解释为数据传输。
- T2 组内三张小卡作为 T2 的分支子对象，不提升为主线一级对象。

## 5. 需要新增的 Three.js 对象

- 主面板底板与外框。
- 四个列容器和四种状态边界。
- 大型竖向图像卡、底座、名称牌、标签。
- T2 三卡组。
- T1/T3 指标方块。
- 侧边资料面板及连接锚点。
- 下方提示词对照与曲线预览区。

当前 layout.panels/modules/cards 不能直接表达任意四列组合板；需要扩展面板模块布局定义、Schema 校验和对象构建器。新增对象必须登记到 sceneObjects，之后才可被 focus、sceneId 和 relationGraph 引用。

## 6. 动画映射

- 侧边资料板出现：参考 Slide In / Card Expand，但以 Three.js Group 在世界坐标中展开。
- 虚线关系出现：参考 Line Draw，使用真实三维路径和对象锚点。
- T1/T3 大卡淡显：真实图像 Mesh 的 opacity/scale 状态变化。
- T1/T3 指标块：独立 BoxGeometry/Group 的入场。
- T2 三卡：三个独立 MeshGroup，按约 0.2–0.3 秒错峰。
- 镜头横向跟随与最终拉远：只改变相机位置/目标/距离，不移动所有面板对象。
- 默认鸟瞰；地面和平视仅作为特殊观察视角。

## 7. 不应发生的错误

- 不把四列拆成四个互不相关的顶级页面。
- 不把侧边资料板塞进 T0 卡片内部；它是独立面板，通过关系连接。
- 不把相机横移误做成四列对象整体移动。
- 不把指标方块全部降为无深度贴图。
- 不把 HTML 投影动画说成已经完成真实三维对象动画。
- 不把列间箭头自动解释为数据流。
- 不把源片斜俯视设置为项目默认镜头；保持鸟瞰优先。
