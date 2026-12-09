# 等轴测工笔古建长卷模板（Isometric Scroll）

真实三维正交等轴测（`OrthographicCamera`）工笔淡彩古建与市井长卷交互课件模板（端口 `8778`），遵循 [courseware 架构规范](../../docs/ARCHITECTURE.md)。

## 旗舰实例

### 1. `song-city`（大宋长卷 · 宣平门与官署）
将两幕经典宋风古建空间无缝连通在同一三维等轴测长卷中：
- **西侧 · 宣平门水岸市井**：青砖城墙女墙、红漆城楼与「宣平门」石匾、长戟兵器架、清碧动态河道、乌篷船、朱栏跨河木桥、茅草茶棚与「茶」字招幌、秋叶红枫与行走市井小人。
- **东侧 · 官署大殿廊下**：青石广场、双层台基与石阶、红柱长廊与雕花木格门窗、大红金纹宫灯、精雕石狮、守卫甲士与廊下蓝/绿公服官员作揖行礼。

### 2. `jiangnan-garden`（青绿庭院 · 江南水韵沙盘）
纯代码 3D 程序化构建的青绿工笔江南园林多级台地沙盘（直达参数 `?instance=jiangnan-garden`），内置 **3-Pass 全屏 Kuwahara 水彩笔触滤波 + 抖动 Sobel 统一墨线后处理**：
- **三级高差台地**：左上高台院落、中庭祈福古树台地、前院低台与右侧翡翠曲水莲池，通过三段青石阶梯与汉白玉石栏杆自然衔接。
- **标志建筑与陈设**：二层参数化反宇曲面重檐观景门楼、真镂空双拱月洞院墙、荷叶边奶米黄落叶油纸伞西瓜桌、手绘树冠祈福红绸古树、青绿斧劈皴法叠石飞瀑、三折贴水木曲桥与临水双进画榭（开启「屋顶透视」可查看室内书案画卷与壁挂立轴）。
- **配套实验台与制作说明**：
  - 局部高精度恢复实验台：[garden-slice-lab.html](garden-slice-lab.html)（实时调参统一墨线、水彩笔触、手绘抖动与开关对比）
  - 独立离线制作说明与代码数据手册：[instances/jiangnan-garden/production-guide.html](instances/jiangnan-garden/production-guide.html)

## 交互与预览
- 支持左上角下拉切换实例、**午后暖阳 / 清晨薄雾 / 暮色点灯** 三时辰光照切换、**鸟瞰 / 等轴 / 平视** 三视角、**屋顶透视**、建筑热点考据弹窗、4 幕自动游览及 `← 返回连线画布`。
- Windows 双击 [scripts/start.bat](scripts/start.bat)（端口 `8778`），或直接双击 [index.html](index.html) 离线运行。
- 直达江南水韵沙盘：`http://127.0.0.1:8778/templates/isometric-scroll/index.html?instance=jiangnan-garden`。
