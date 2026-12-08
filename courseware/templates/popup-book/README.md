# 三维翻页立体书模板（Popup Book）

独立可运行的零构建 3D 翻页立体书起步模板，遵循 [courseware 架构规范](../../docs/ARCHITECTURE.md)。

## 核心能力
- 真实三维书脊铰链翻页动画与页内弹出式 3D 机关（杠杆平衡、层叠拱券、山河折页）。
- 复用 `courseware/shared/curatorial-shell.css` 东方策展 UI 外壳与 `material-presets.js` 跨模板材质皮肤（暖纸博物 / 卡纸剪纸 / 清漆木雕 / 油性黏土 / 印花铁皮）。
- 接入 `portal-bridge.js`，支持从 `spatial-canvas-engine` 连线画布钻入并一键返回，也支持零构建独立双击运行。

## 启动预览
- Windows 双击 [scripts/start.bat](scripts/start.bat)（端口 `8777`），或直接双击 [index.html](index.html) 离线查看。
