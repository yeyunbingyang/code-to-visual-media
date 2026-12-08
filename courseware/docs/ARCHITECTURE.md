# 三维交互课件（Courseware）模板架构与组织规范

## 1. 正交三层组织模型

所有交互式三维课件遵循 **「空间交互形态模板 × 共享手工材质风格层 × 零构建公共底座」** 的正交分层架构，避免将「空间容器类型」与「视觉表面材质」混为一谈：

1. **层 1 · 四大空间交互形态模板（`courseware/templates/`）**
   - `spatial-canvas-engine`（端口 `8769`）：**连线面板画布** —— 总导演台与可组合画布，支持主线/分支连线讲解、轻量 3D/2D 面板直嵌、3D/2D 视图切换，以及向重型独立空间钻入联动。
   - `papercraft-diorama`（端口 `8775`）：**立体纸艺微缩箱** —— 物理折页铰链、层叠柔影与移轴微距镜头。
   - `map-sandbox`（端口 `8776`）：**地理/历史地图沙盘** —— 真实地理投影、SRTM DEM 地形浮雕、时序推演与 2.5D 立牌/3D 锋矢。
   - `popup-book`（端口 `8777`）：**三维翻页立体书** —— 书脊铰链翻页、页内弹出式 3D 机关与图文双栏讲解。
2. **层 2 · 零构建共享底座（`courseware/shared/`）**
   - `curatorial-shell.css`：统一「东方策展 · 墨线展签与朱砂印」UI 外壳（`2px` 展签双细线框、墨黑选中态、朱砂主操作键、14px 线描图标、暗色主题与响应式断点）。
   - `material-presets.js`：跨模板复用的材质与光照预设表。
   - `portal-bridge.js`：跨空间钻入跳转与 `← 返回画布` 原路返回协议（同时兼容 `http://` 与 `file://`）。
   - `module-contract.js`：轻量 3D/2D 面板直嵌生命周期接口与校验工具。
3. **层 3 · 共享手工材质与美术风格层（`courseware/assets/`）**
   - 统一索引 `lemo-animi` 的 8 套手工定格材质（`papercraft` / `clay` / `tin` / `felt` / `cardboard` / `wood` / `crochet` / `fabric`）以及 `curatorial-paper`（暖纸博物）、`vintage-map`（复古手绘地图），任何形态模板均可按需加载切换。

## 2. 双模式组合联动协议

- **模式 A（同场景直嵌，`module-contract.js`）**：轻量 3D 模块（如翻页小册、全息屏、实验机关）与 2D 平面课件通过统一接口（`mount / setViewMode / setMaterialSkin / advance / dispose`）直接挂入 `spatial-canvas-engine` 面板节点。
- **模式 B（微缩展台 + 钻入返回，`portal-bridge.js`）**：重型独立 3D 世界（如整张中国地图沙盘、大型纸艺箱、多章立体书）在画布中以拓扑展台卡片联动；点击钻入时携带 `?returnTo=<url>&returnLabel=<title>&returnNode=<id>`，目标模板自动在左上角展示 `← 返回画布` 按钮，且独立打开时保持零依赖自运行。

## 3. 零构建与验收约束

- 4 大模板均保持纯 HTML/CSS/JS 零构建直开（支持 `scripts/start.bat` 本地预览与 `file://` 直接打开）。
- 所有三维案例必须在真实 3D 空间中建立坐标、高度、旋转与遮挡关系，并通过鸟瞰 / 地面 / 平视三视角与 `1440×900`、`1024×768` 双窗口实测验收。
