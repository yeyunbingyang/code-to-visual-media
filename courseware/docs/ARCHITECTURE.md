# 三维交互课件（Courseware）一模板 · 多实例 · 双栖运行架构规范

## 1. 核心原则（Single Source of Truth）

1. **一类形态 = 唯一一套核心引擎**：全仓库不为同一种三维空间形态维护两套平行引擎。
2. **一模板多实例（`instances/`）**：每个模板通过 `instances/<instanceId>/` 挂载任意多个数据与素材实例，支持 `?instance=<id>` 与左上角下拉切换。
3. **双栖运行（独立运行 + 画布组件）**：同一份引擎源码既可通过 `templates/<tpl>/index.html?instance=<id>` 独立运行，也可被 `spatial-canvas-engine` 直接通过相对路径零拷贝引用，挂载为连线画布中的 3D 组件或全屏联动空间。
4. **材质与风格正交解耦**：`courseware/shared/material-presets.js` 与 `courseware/assets/` 索引的 8 套手工定格材质（`lemo-animi`）可跨四大形态模板按需复用。

## 2. 四大空间交互形态模板与旗舰实例

| 模板目录 | 端口 | 唯一引擎入口 | 已有旗舰实例（`instances/`） | 双栖形态 |
| :--- | :---: | :--- | :--- | :--- |
| `spatial-canvas-engine` | `8769` | `index.html` + `app/` | `default`（4 面板综合展厅，第 4 组件直接挂载 `popup-book(mechanics)`）· `?space=liberation-war`（直接复用 `map-sandbox(liberation-war)`） | 独立连线画布 + 总导演台 |
| `popup-book` | `8777` | `engine/popup-book-engine.js` | `mechanics`（物理力学立体书 · 7 折实验） | 独立全屏翻页书 + 画布第 4 组件 |
| `map-sandbox` | `8776` | `engine/map-sandbox-engine.js` · `engine/map-sandbox-2d.js` | `liberation-war`（3D 地形沙盘 · 解放战争 1945—1948）· `zhang-qian-westward`（2D 地图沙盘 · 张骞出使西域） | 独立全屏地图沙盘 + 画布联动空间 |
| `papercraft-diorama` | `8775` | `scene.js` + `lib/` | `default` / `examples/*` | 独立立体纸艺箱 + 画布钻入空间 |

## 3. 共享底座（`courseware/shared/`）

- `curatorial-shell.css`：统一「东方策展 · 墨线展签与朱砂印」UI 外壳（`2px` 双细线展签、墨黑选中态、朱砂主按钮、暗色主题与响应式布局）。
- `material-presets.js`：跨模板材质与光照预设表。
- `portal-bridge.js`：跨模板钻入跳转与 `← 返回连线画布` 自动返回协议（兼容 `http://` 与 `file://`）。
- `module-contract.js`：轻量 3D/2D 面板直嵌生命周期契约。
