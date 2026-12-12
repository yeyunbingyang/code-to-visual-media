# 地图沙盘模板（Map Sandbox）

地图沙盘的**唯一引擎模板**（遵循「一模板 · 多实例 · 双栖运行」架构规范，见 [ARCHITECTURE.md](../../docs/ARCHITECTURE.md)），同时承载 **3D 地形浮雕沙盘** 与 **用户明确指定的 2D 示意地图沙盘** 实例。

## 目录结构

- `engine/map-sandbox-engine.js` & `engine/map-sandbox.css`：3D 地形浮雕地图沙盘核心引擎（支持 `assetBase` 参数，既可独立运行，也被 `spatial-canvas-engine` 零拷贝引用）。
- `engine/map-sandbox-2d.js` & `engine/map-sandbox-2d.css`：2D 示意地图沙盘引擎（SVG + WebP 2D 地图底面 + Three.js 沙盘台面投影与立牌层，接入统一的 **鸟瞰（3 · 88° 纯 2D 平面图）/ 地面（2 · 45° 沙盘与竖直立牌）/ 平视（1 · 11.5° 正面地标、使者与竖直史料展牌卡）** 三视角，支持滚轮缩放、拖拽平移、右键/Alt 环视、行旅步态精灵与纪年时间轴）。
- `vendor/three.min.js` & `vendor/three.LICENSE`：本地离线 Three.js r160，避免联网 CDN 依赖。
- `instances/registry.js`：多实例注册表，通过左上角下拉框或 `?instance=<id>` 切换。
- `instances/liberation-war/`：**3D 地图沙盘旗舰实例**「解放战争 · 1945—1951」（8 大阶段 36 节点全史数据、16 阶段领土演变、10 套局部 3D 微缩战场、战斗动画与镜头推镜编排、`offline-bundle.js` 离线包及烘焙脚本）。
- `instances/zhang-qian-westward/`：**2D 地图沙盘示例**（用户明确指定采用二维地图形式）「张骞出使西域 · 前 138—前 126 年」（含手绘西域底图 `western-regions-map.webp`、4 帧使者与双峰驼行旅步态图、长安/河西/大宛/大月氏交互站点、四幕叙事与《史记·大宛列传》竖排史料摘录）。
- `index.html`：统一独立运行壳（支持 `?instance=liberation-war` 与 `?instance=zhang-qian-westward`、`file://` 双击直开与 `← 返回连线画布`）。

## 启动预览

- Windows 双击 [scripts/start.bat](scripts/start.bat)（端口 `8776`），或直接双击 [index.html](index.html) 离线运行。
- 直达入口：
  - 3D 地形沙盘（解放战争）：`http://127.0.0.1:8776/templates/map-sandbox/index.html?instance=liberation-war`
  - 2D 地图沙盘（张骞出使西域）：`http://127.0.0.1:8776/templates/map-sandbox/index.html?instance=zhang-qian-westward`
