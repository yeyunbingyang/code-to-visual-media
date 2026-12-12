# HD-2D 像素风真 3D 动画课件模板（HD-2D Pixel Courseware）

融合 **Three.js 真实三维空间** 与 **`pixelcore` 像素光照/定格动画美学** 的通用交互式 3D 课件起步模板。完全离线自包含（内置 `vendor/three.min.js`），内置 3 套不同教学风格的完整三维场景，可直接一键切换或替换 `data/courseware-config.js` 快速定制学科主题。

## 本地预览

- **Windows 一键启动**：双击或运行 [scripts/start.bat](scripts/start.bat)，默认监听 `http://127.0.0.1:8781/`。
- **命令行启动**：
  ```powershell
  py -m http.server 8781 --bind 127.0.0.1 -d "interactive-web/templates/Pixel Art/hd2d-pixel-courseware"
  ```

## 内置三套场景方案

| 方案 | URL 参数 | 核心特性 |
| --- | --- | --- |
| **方案 A · 暖灯微缩剧场** | `?scene=theater` | 真实 3D 石台/水渠/木桥/灯塔 + 旋转体积光束 + 随身提灯实时点光源 + `A / D` 操控 24×32 定格学者漫游 |
| **方案 B · 像素博物实验室** | `?scene=museum` | 日间清透暖纸底 + 4 层 3D 地层/水循环剖面 + 实时「爆炸分层展开」滑杆 + 定格雨滴与蒸发粒子 |
| **方案 C · 夜幕像素战术沙盘** | `?scene=tactical` | 深靛网格地台 + 发光像素窗格街区 + 跨屋顶 3D 弧形能量光网 + 左下实时等距迷你雷达 |

## 交互与快捷键

- **定格动画节奏**：右侧面板支持实时切换 `定格 8fps`（推荐手工微缩质感）/ `定格 12fps` / `顺滑 60fps`，同时 3D 视角拖拽保持 60fps 顺滑阻尼。
- **精细像素人物**：[app/pixel-characters.js](app/pixel-characters.js) 提供 4 种职业（提灯学者 / 山谷向导 / 地质勘探员 / 光网巡检员）的 24×32 多帧定格精灵（4 帧待机呼吸 + 6 帧迈步行走 + 脚底接触阴影）。
- **快捷键**：`0` 总览、`3 / 2 / 1` 鸟瞰 / 地面 / 平视、`← / →` 切换步骤、`Space` 播放/暂停、`A / D` 控制角色漫游、`I` 展开/收起右侧控制台。
- **无障碍**：支持勾选「减少动态效果」或自动响应系统 `prefers-reduced-motion`（`?reduced=1`）。
