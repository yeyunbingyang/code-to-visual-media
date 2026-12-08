# 三维翻页立体书模板（Popup Book）

三维翻页立体书的**唯一引擎模板**（遵循「一模板 · 多实例 · 双栖运行」架构规范，见 [ARCHITECTURE.md](../../docs/ARCHITECTURE.md)）。

## 目录结构
- `engine/popup-book-engine.js` & `engine/popup-book.css`：唯一 3D 翻页立体书核心引擎（既可独立运行，也被 `spatial-canvas-engine` 零拷贝引用作为第 4 块画布组件）。
- `instances/registry.js`：多实例注册表（当前旗舰实例：`mechanics` 物理力学立体书 · 7 折实验）。
- `index.html`：独立运行壳（支持 `?instance=mechanics`、三视角、材质光照切换与 `← 返回连线画布`）。

## 启动预览
- Windows 双击 [scripts/start.bat](scripts/start.bat)（端口 `8777`），或直接双击 [index.html](index.html) 离线运行。
