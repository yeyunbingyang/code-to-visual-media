# 三维地图沙盘模板（Map Sandbox）

三维地图沙盘的**唯一引擎模板**（遵循「一模板 · 多实例 · 双栖运行」架构规范，见 [ARCHITECTURE.md](../../docs/ARCHITECTURE.md)）。

## 目录结构
- `engine/map-sandbox-engine.js` & `engine/map-sandbox.css`：唯一 3D 地图沙盘核心引擎（支持 `assetBase` 参数，既可独立运行，也被 `spatial-canvas-engine` 零拷贝引用）。
- `instances/registry.js`：多实例注册表。
- `instances/liberation-war/`：旗舰实例「解放战争 · 1945—1948」（16 节点数据、53 份高清 GIS/SRTM DEM/手绘立牌/将领头像纹理、`offline-bundle.js` 离线包及烘焙脚本）。
- `index.html`：独立运行壳（支持 `?instance=liberation-war`、三视角、暗色主题、`file://` 双击直开与 `← 返回连线画布`）。

## 启动预览
- Windows 双击 [scripts/start.bat](scripts/start.bat)（端口 `8776`），或直接双击 [index.html](index.html) 离线运行。
