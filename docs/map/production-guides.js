window.PROJECT_PRODUCTION_GUIDES = {
  "code-art-lab": {
    outputScope: "纯静态前端；新图形数据直接沉淀在 images/templates/code-art-lab/（JSON + HTML 预览），导出 PNG / SVG 放到仓库外。",
    techMap: [
      {
        stage: "01 · 输入与数据",
        title: "结构化图形矩阵",
        items: ["lighthouse.json（像素网格与色板）", "workflow.json（节点行列与连线）", "固定随机种子与笔触参数"]
      },
      {
        stage: "02 · 渲染引擎",
        title: "双管线实时渲染",
        items: ["Canvas 2D 位图整数倍缩放", "SVG 矢量路径确定性生成", "同源数据左右对照渲染"]
      },
      {
        stage: "03 · 交互调参",
        title: "参数与比例控制",
        items: ["像素缩放倍率 / 网格辅助线", "手绘粗糙度与种子复现", "背景透明与画幅检查"]
      },
      {
        stage: "04 · 输出与验收",
        title: "无损导出与核对",
        items: ["逻辑像素尺寸透明 PNG", "可二次编辑 SVG 矢量文件", "节点文字与连线无重叠"]
      }
    ],
    files: [
      { path: "images/templates/code-art-lab/pixel.html", role: "像素画双渲染预览与导出入口", tag: "入口" },
      { path: "images/templates/code-art-lab/sketch.html", role: "手绘流程图预览与参数面板", tag: "入口" },
      { path: "images/templates/code-art-lab/lighthouse.json", role: "像素矩阵与调色板定义（可替换）", tag: "数据" },
      { path: "images/templates/code-art-lab/workflow.json", role: "流程图节点、布局与连线数据", tag: "数据" },
      { path: "images/templates/code-art-lab/pixel.js · sketch.js", role: "Canvas 2D 与 SVG 双渲染逻辑", tag: "引擎" },
      { path: "images/templates/code-art-lab/lab.css · lab.js", role: "共用工具栏样式与导出工具", tag: "界面" }
    ],
    steps: [
      { title: "确定画幅与数据格式", detail: "按像素画（行列色板矩阵）或流程图（节点与边）准备 JSON 数据。" },
      { title: "接入本地预览页", detail: "在 pixel.html 或 sketch.html 中加载新 JSON，实时观察 Canvas 与 SVG 一致性。" },
      { title: "锁定视觉参数", detail: "确认像素对齐无抗锯齿模糊、流程图种子固定且文字不与连线碰撞。" },
      { title: "导出成图并验收", detail: "导出透明 PNG 或可编辑 SVG 至仓库外目录，抽查缩放清晰度。" }
    ],
    acceptance: [
      "Canvas 2D 与 SVG 双视图结构、配色与比例保持一致。",
      "透明 PNG 保持逻辑像素整数尺寸，无边缘灰边或模糊。",
      "Chrome 常规与窄桌面窗口下工具栏、画布与导出按钮无遮挡。"
    ]
  },

  "spatial-canvas-engine": {
    outputScope: "模板与课件数据位于 interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/；截图验收输出到仓库外。",
    techMap: [
      {
        stage: "01 · 数据契约",
        title: "JS Schema 空间配置",
        items: ["data/courseware-data.js（主展厅）", "data/panel-network-data.js（连线空间）", "data/template-gallery-space.js（模板总览）", "data/component-details-data.js（四维说明）"]
      },
      {
        stage: "02 · 三维画布引擎",
        title: "多空间隔离与渲染",
        items: ["Three.js 真实 3D 场景与面板坐标", "app/space-registry.js 多空间路由", "app/panel-object-system/ 3D 连线与对象", "实例舞台共享总览渲染器，拱桥市集复用试玩页几何"]
      },
      {
        stage: "03 · 交互与编排",
        title: "视角与讲解模式",
        items: ["总览(0) / 平视(1) / 地面(2) / 鸟瞰(3)", "启动时展开左侧图片目录，点选预览卡片聚焦展板", "点选拱桥市集即加载地面实景，拾取柜台或编号完成三次交换", "浏览 / 讲解 / 沉浸三模式切换", "模板卡片从贴地到全息入屏，屏内滚动切换", "暖纸 / 暗色主题与减少动态效果"]
      },
      {
        stage: "04 · 空间验收",
        title: "多视角与字号红线",
        items: ["正文 ≥ 13px 且对比度 ≥ 4.5:1", "同步更新 docs/ANIMATION_STATUS.md", "Chrome 常规与窄桌面双尺寸实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/index.html", role: "三维空间画布主入口（支持 ?space= 切换）", tag: "入口" },
      { path: "interactive-web/index.html", role: "全模板2D画布总览与实例目录", tag: "入口" },
      { path: "interactive-web/shared/template-preview.js", role: "2D 目录与 3D 展板共用的实时预览", tag: "引擎" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/app/template-gallery-showcase.js", role: "模板卡片空间变换与全息弧屏浏览", tag: "引擎" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/app/template-gallery-showcase.css", role: "左侧图片卡片、三维总览底栏与焦点样式", tag: "样式" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/spatial-canvas-engine-制作说明与技术地图.html", role: "独立离线制作说明与技术地图", tag: "说明" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/data/courseware-data.js", role: "章节、面板三维坐标与内容配置", tag: "数据" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/data/panel-network-data.js", role: "三维面板连线空间配置数据", tag: "数据" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/data/template-gallery-space.js", role: "读取门户目录并按分类生成三维展板", tag: "数据" },
      { path: "interactive-web/instances/archway-market-3d/stage-adapter.js", role: "拱桥市集接入总览实例舞台", tag: "实例" },
      { path: "interactive-web/instances/archway-market-3d/trade.js", role: "展台与试玩页共用的三步交换规则", tag: "交互" },
      { path: "scripts/sync_templates.py", role: "同步模板清单与检查门户目录漂移", tag: "脚本" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/app/", role: "共用渲染、空间注册、面板动效与样式", tag: "引擎" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/docs/ANIMATION_STATUS.md", role: "动效状态表与验收追踪文档", tag: "文档" },
      { path: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/scripts/start.bat", role: "Windows 本地 8769 启动脚本", tag: "脚本" }
    ],
    steps: [
      { title: "规划三维空间与数据", detail: "参照 docs/COURSEWARE_SCHEMA.md 在 data/ 中定义面板三维坐标、分支步骤与对象。" },
      { title: "编写 3D 实验模型", detail: "在真实 3D 场景中构建可交互几何体与深度关系，禁止用平面 DOM 冒充三维。" },
      { title: "三视角与主题联调", detail: "验证鸟瞰/地面/平视镜头、暖纸/暗色主题、键盘快捷键与减少动态效果模式。" },
      { title: "更新状态表与截图验收", detail: "同步更新 docs/ANIMATION_STATUS.md，并在 Chrome 常规与窄桌面窗口截屏复核。" }
    ],
    acceptance: [
      "面板名称与正文在屏幕上的实际字号 ≥ 13 CSS 像素，对比度 ≥ 4.5:1。",
      "鸟瞰/地面/平视三视角下对象前后遮挡关系准确，与底部控件互不重叠。",
      "3D 总览左侧目录默认展开，可滚动浏览实景缩略图。图片卡片可以用键盘聚焦展板，用户可以手动收起目录。",
      "开启系统 prefers-reduced-motion 后动效平滑降级，键盘操作完整可用。",
      "2D 入场、地面卡片聚焦与全息入屏均可验证。实时预览保持单个 iframe，关闭后恢复焦点，全屏返回恢复源展板和视角。"
    ]
  },

  "popup-book": {
    outputScope: "模板位于 interactive-web/templates/popup-book/；新立体书章节新增至 instances/ 并注册到 instances/registry.js。",
    techMap: [
      {
        stage: "01 · 章节与材质",
        title: "实例注册与皮肤",
        items: ["instances/registry.js 书目注册", "instances/mechanics/ 七章机关数据", "多套手工纸张材质皮肤预设"]
      },
      {
        stage: "02 · 书脊折页引擎",
        title: "开合联动 3D 几何",
        items: ["engine/popup-book-engine.js", "真实书脊铰链与翻页插值", "随开合角度弹出的立体纸艺结构"]
      },
      {
        stage: "03 · 交互外壳",
        title: "翻页与视角控制",
        items: ["逐章翻页、目录跳转与视角切换", "暖纸 / 暗色主题与减少动态效果", "统一返回桥直返项目总入口"]
      },
      {
        stage: "04 · 立体验收",
        title: "折页穿模与遮挡",
        items: ["翻页过程无纸片穿模与倒置", "鸟瞰 / 地面 / 平视三视角复核", "Chrome 常规与窄桌面窗口实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/popup-book/index.html", role: "三维翻页立体书运行入口", tag: "入口" },
      { path: "interactive-web/templates/popup-book/instances/registry.js", role: "立体书实例与章节注册表", tag: "数据" },
      { path: "interactive-web/templates/popup-book/instances/mechanics/", role: "力学七章立体纸艺机关定义", tag: "场景" },
      { path: "interactive-web/templates/popup-book/engine/popup-book-engine.js", role: "书脊翻页与铰链弹出三维引擎", tag: "引擎" },
      { path: "interactive-web/templates/popup-book/engine/popup-book.css", role: "外壳控制条、主题与响应式样式", tag: "界面" }
    ],
    steps: [
      { title: "设计书页折痕与弹起机制", detail: "明确每页立起部件的铰链轴位置、折叠角与展开后的三维高度。" },
      { title: "编写章节实例并注册", detail: "在 instances/ 下新增章节模块，并在 instances/registry.js 中登记入口。" },
      { title: "调试翻页动画与皮肤", detail: "检查翻页 0°→180° 过程中各部件联动收展、光影与材质质感。" },
      { title: "多视角与双窗宽验收", detail: "在 Chrome 常规与窄屏下逐页翻阅，确认无穿模、无文字遮挡。" }
    ],
    acceptance: [
      "书页开合全程立体部件沿铰链自然收展，无穿插书底或悬浮脱节。",
      "暖纸/暗色主题与各套纸张皮肤下标注文字清晰可读。",
      "单端口直达及一键返回项目总入口正常可用。"
    ]
  },

  "papercraft-diorama": {
    outputScope: "互动场景位于 interactive-web/templates/papercraft-diorama/；capture.py 导出的高清截帧与多画幅视频须输出到仓库外。",
    techMap: [
      {
        stage: "01 · 场景与灯光",
        title: "纸艺构件与时段",
        items: ["scene.js 场景主程序", "lights.json 晨/午/暮/夜光照预设", "structures.html 交叉卡/折盒/扇形对照"]
      },
      {
        stage: "02 · 纸艺 3D 库",
        title: "卡纸厚度与彩色软影",
        items: ["Three.js r187 + lib/paperkit-3d.js", "折痕弹簧铰链（paper-motion.js）", "世界色温软阴影与移轴微距镜头"]
      },
      {
        stage: "03 · 交互与音效",
        title: "漫游与纸艺拟音",
        items: ["WASD 漫游 / 点击折展铰链", "lib/paper-sound.js 合成纸张音效", "URL 参数 ?still / ?mood / ?aspect"]
      },
      {
        stage: "04 · 固定时钟渲染",
        title: "静帧与多画幅视频",
        items: ["harness.js 暴露确定性时间钩子", "capture.py 录制 16:9 / 9:16 MP4", "measure.py 构图与覆盖度校验"]
      }
    ],
    files: [
      { path: "interactive-web/templates/papercraft-diorama/index.html", role: "立体纸艺微缩世界主交互页", tag: "入口" },
      { path: "interactive-web/templates/papercraft-diorama/structures.html", role: "参数化纸艺结构族参考展板", tag: "参考" },
      { path: "interactive-web/templates/papercraft-diorama/scene.js", role: "定制新主题时主要编写的场景脚本", tag: "场景" },
      { path: "interactive-web/templates/papercraft-diorama/lights.json", role: "多时段光照与环境色温预设", tag: "数据" },
      { path: "interactive-web/templates/papercraft-diorama/harness.js · lib/", role: "固定底座、纸艺几何、弹簧动效与音效库", tag: "引擎" },
      { path: "<仓库外>/out/*.png · *.mp4", role: "capture.py 导出的多画幅视频与截帧", tag: "产物" }
    ],
    steps: [
      { title: "对照结构族选型", detail: "打开 structures.html 选定建筑、植被与道具对应的卡纸折盒/交叉卡构件。" },
      { title: "编写 scene.js 与 lights.json", detail: "在真实 3D 坐标中搭建底板、分层纸卡与弹簧铰链，配置时段灯光。" },
      { title: "浏览器交互与 URL 参数测试", detail: "测试 ?roam、?mood=dusk、?aspect=9:16 下的视角、点击折展与纸艺音效。" },
      { title: "按需导出视频并验收", detail: "调用 papercraft 技能的 capture.py 输出到仓库外，用 ffprobe 与抽帧核验。" }
    ],
    acceptance: [
      "卡纸切片具备真实厚度与折痕铰链，前后景层次与彩色软阴影无穿模。",
      "交互漫游与点击折叠响应流畅，支持多种画幅与光照时段切换。",
      "若导出视频，成片与中间帧均输出至仓库外且音画同步无黑帧。"
    ]
  },

  "map-sandbox": {
    outputScope: "模板与历史沙盘实例位于 interactive-web/templates/map-sandbox/；新主题新增至 instances/<topic>/ 并在 registry.js 注册。",
    techMap: [
      {
        stage: "01 · 地理与编年数据",
        title: "DEM 高程与时序节点",
        items: ["instances/registry.js 实例清单", "高程地形数据与态势贴图", "时序节点（位置/事件/镜头焦距）"]
      },
      {
        stage: "02 · 沙盘三维引擎",
        title: "地形板与 3D 立牌",
        items: ["engine/map-sandbox-engine.js", "立体地形起伏、路线与战局动画", "双视角兼容（3D 沙盘 + 2D 联动）"]
      },
      {
        stage: "03 · 推演控制",
        title: "时间轴与视角编排",
        items: ["自动推演 / 节点跳转 / 相机缓动", "鸟瞰 / 地面 / 平视三视角切换", "双实例热切换与主题联动"]
      },
      {
        stage: "04 · 空间验收",
        title: "居中与遮挡复核",
        items: ["各视角下地图水平居中且立牌清晰", "时间轴底栏与信息卡片互不压挡", "Chrome 常规与窄桌面窗口实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/map-sandbox/index.html", role: "三维地图推演沙盘主入口", tag: "入口" },
      { path: "interactive-web/templates/map-sandbox/instances/registry.js", role: "多历史/地理沙盘实例注册表", tag: "数据" },
      { path: "interactive-web/templates/map-sandbox/instances/liberation-war/", role: "解放战争 36 节点编年推演实例", tag: "场景" },
      { path: "interactive-web/templates/map-sandbox/instances/zhang-qian-westward/", role: "张骞出使西域丝路推演实例", tag: "场景" },
      { path: "interactive-web/templates/map-sandbox/engine/map-sandbox-engine.js", role: "DEM 地形板、立牌与相机编排引擎", tag: "引擎" },
      { path: "interactive-web/templates/map-sandbox/vendor/three.min.js", role: "离线内置 Three.js 运行时", tag: "依赖" }
    ],
    steps: [
      { title: "整理时序节点与地理坐标", detail: "按时间顺序梳理关键事件坐标、路线折点、立牌角色与讲解文案。" },
      { title: "创建新实例目录并注册", detail: "在 instances/ 下新建主题目录，写入地形与节点数据并在 registry.js 登记。" },
      { title: "编排推演镜头与立牌", detail: "调校每个节点的相机俯仰角与缩放距离，确保立牌始终朝向清晰。" },
      { title: "三视角与窄屏交互验收", detail: "验证自动播放、手动切节点、鸟瞰/地面/平视视角与窄屏时间轴布局。" }
    ],
    acceptance: [
      "地形起伏、路线箭头与立体立牌处于正确三维高度，无陷地或漂浮。",
      "自动推演与手动跳转节点时镜头过渡平顺，卡片说明清晰无截断。",
      "常规与窄桌面窗口下底栏时间轴与右侧/悬浮信息区不重叠。"
    ]
  },

  "isometric-scroll": {
    outputScope: "模板位于 interactive-web/templates/isometric-scroll/；新增古建或长卷段落放入 instances/ 并注册到 registry.js。",
    techMap: [
      {
        stage: "01 · 长卷建筑数据",
        title: "宋风古建与人物素材",
        items: ["instances/song-city/ 建筑群配置", "gongbi-textures.js 工笔肌理贴图", "晨 / 午 / 暮三时辰光影表"]
      },
      {
        stage: "02 · 正交三维引擎",
        title: "等轴古建与着色器",
        items: ["engine/isometric-scroll-engine.js", "Three.js 正交等轴相机", "GLSL 反壳工笔描边与法线重打光"]
      },
      {
        stage: "03 · 实验子台",
        title: "人物与 2.5D 活画对照",
        items: ["character-lab.html 工笔人物实验", "projection-lab.html 2.5D 投影位移", "镜头巡游、点击注解与时辰切换"]
      },
      {
        stage: "04 · 视觉验收",
        title: "古画质感与遮挡",
        items: ["等轴遮挡关系与屋檐层次准确", "三时辰下描边粗细与文字对比度达标", "Chrome 常规与窄桌面窗口实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/isometric-scroll/index.html", role: "宋画等轴测古建长卷主入口", tag: "入口" },
      { path: "interactive-web/templates/isometric-scroll/character-lab.html", role: "HD-2D 切片与 3D 工笔人物对照实验室", tag: "参考" },
      { path: "interactive-web/templates/isometric-scroll/projection-lab.html", role: "2.5D 相机投影深度位移活画实验室", tag: "参考" },
      { path: "interactive-web/templates/isometric-scroll/instances/song-city/", role: "宋风古建长卷场景与点位注解数据", tag: "场景" },
      { path: "interactive-web/templates/isometric-scroll/engine/", role: "等轴测引擎、四方向工笔精灵与 3D 人物脚本", tag: "引擎" }
    ],
    steps: [
      { title: "规划长卷段落与建筑群", detail: "确定等轴网格尺度、主建筑群前后遮挡层次与可点击礼仪/市井点位。" },
      { title: "配置工笔贴图与角色", detail: "通过 gongbi-textures.js 与人物模块设定建筑彩绘、瓦片肌理与描边参数。" },
      { title: "联调三时辰光影与巡游", detail: "验证晨/午/暮三时辰打光、水面反光与镜头沿长卷平移的平滑度。" },
      { title: "对比实验与双窗宽验收", detail: "核对 character-lab / projection-lab 无报错，并用 Chrome 双尺寸检查 UI 对比度。" }
    ],
    acceptance: [
      "正交等轴视角下建筑屋脊、廊柱、水面与人物的前后遮挡关系准确无闪烁。",
      "晨/午/暮三时辰切换与暖纸/暗色主题下，标注文字对比度均 ≥ 4.5:1。",
      "单端口直达及一键返回项目总入口运行正常。"
    ]
  },

  "hd2d-pixel-courseware": {
    outputScope: "模板位于 interactive-web/templates/Pixel Art/hd2d-pixel-courseware/；支持按需只裁剪保留 3 套方案中的 1 套或组合使用。",
    techMap: [
      {
        stage: "01 · 方案与脚本配置",
        title: "三方案按需选配",
        items: ["data/courseware-config.js", "暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘", "章节台词、工位热点与镜头预设"]
      },
      {
        stage: "02 · HD-2D 真 3D 引擎",
        title: "体积光影与景深",
        items: ["app/hd2d-engine.js + vendor/three.min.js", "真实三维微缩体块 + 像素贴图", "暖灯体积光、阴影与移轴景深"]
      },
      {
        stage: "03 · 定格像素角色",
        title: "8–12fps 步进演绎",
        items: ["app/pixel-characters.js（24×32 精细角色）", "8–12fps 定格动画节奏锁帧", "热点交互、讲解弹窗与多视角切换"]
      },
      {
        stage: "04 · 裁剪与验收",
        title: "真三维与节奏复核",
        items: ["确认仅保留所需方案且无冗余入口", "鸟瞰 / 地面 / 平视三视角无穿模", "Chrome 常规与窄桌面窗口实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/index.html", role: "HD-2D 像素微缩剧场运行入口", tag: "入口" },
      { path: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/data/courseware-config.js", role: "三套方案场景、热点与讲解数据", tag: "数据" },
      { path: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/app/hd2d-engine.js", role: "Three.js 真三维像素光影与定格步进引擎", tag: "引擎" },
      { path: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/app/pixel-characters.js", role: "24×32 精细像素人物绘制与动作帧", tag: "角色" },
      { path: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/vendor/three.min.js", role: "离线内置 Three.js 运行时", tag: "依赖" }
    ],
    steps: [
      { title: "选定或裁剪方案", detail: "根据题材从暖灯剧场 / 博物实验室 / 战术沙盘中选定 1 套或多套组合。" },
      { title: "配置热点与三维布景", detail: "编辑 data/courseware-config.js 与三维场景布景，布置 24×32 像素角色站位。" },
      { title: "校准光影与 8–12fps 节奏", detail: "调试体积暖光、地面投影与定格帧步进，兼顾像素锐利与空间纵深。" },
      { title: "多视角与双窗宽验收", detail: "检查各视角遮挡、热点讲解可读性及减少动态效果模式表现。" }
    ],
    acceptance: [
      "场景具备真实三维坐标与前后遮挡，像素贴图采用最近邻采样无模糊。",
      "24×32 像素角色按 8–12fps 定格节奏运行自然，不抖动不飘移。",
      "常规与窄桌面窗口下讲解卡片、视角控件与场景主视觉互不压挡。"
    ]
  },

  "pixel-story-courseware": {
    outputScope: "零依赖纯前端模板，位于 interactive-web/templates/pixel-story-courseware/；新故事章节编辑 data/story-config.js 即可。",
    techMap: [
      {
        stage: "01 · 故事脚本数据",
        title: "多场景与分支对话",
        items: ["data/story-config.js", "炉草镇 / 森林峡谷 / 水晶尖塔地图", "NPC 站位、触发区与剧情对话树"]
      },
      {
        stage: "02 · 整数像素引擎",
        title: "960×540 锐利渲染",
        items: ["app/story-engine.js（零依赖 Canvas 2D）", "1:1 整数像素画布，无糊边拉伸", "碰撞边界与场景传送门管理"]
      },
      {
        stage: "03 · 点阵角色与叙事",
        title: "36×38 精雕角色",
        items: ["app/pixel-characters.js（四方向 1px 描边）", "WASD / 方向键漫游与交互提示", "纯故事叙事对话框（去冗余游戏血条）"]
      },
      {
        stage: "04 · 剧情验收",
        title: "动线与对话闭环",
        items: ["场景切换与碰撞边界无卡死", "对话排版清晰、键盘全程可通关", "Chrome 常规与窄桌面窗口实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/pixel-story-courseware/index.html", role: "像素互动故事世界运行入口", tag: "入口" },
      { path: "interactive-web/templates/pixel-story-courseware/data/story-config.js", role: "多场景地图、NPC 与分支对话脚本", tag: "数据" },
      { path: "interactive-web/templates/pixel-story-courseware/app/story-engine.js", role: "960×540 整数像素渲染与漫游碰撞引擎", tag: "引擎" },
      { path: "interactive-web/templates/pixel-story-courseware/app/pixel-characters.js", role: "36×38 四方向逐像素角色点阵数据", tag: "角色" },
      { path: "interactive-web/templates/pixel-story-courseware/app/style.css", role: "纯故事对话框与外壳响应式样式", tag: "界面" }
    ],
    steps: [
      { title: "编写场景与对话树", detail: "在 data/story-config.js 中设计场景区块、障碍物碰撞盒、NPC 与多段剧情对话。" },
      { title: "绘制或扩展 36×38 角色", detail: "在 app/pixel-characters.js 中补充四方向行走帧，保持 1px 轮廓与统一色板。" },
      { title: "测试漫游与剧情触发", detail: "使用键盘 WASD / 方向键与交互键走通全流程，确认无穿墙或死锁。" },
      { title: "双窗宽视觉验收", detail: "在常规与窄桌面窗口下检查 960×540 整数缩放清晰度与对话框字号。" }
    ],
    acceptance: [
      "零外部依赖离线可开，960×540 画布保持锐利像素边缘无模糊。",
      "36×38 角色四方向行走循环连贯，场景碰撞边界与传送门触发准确。",
      "全流程支持纯键盘操作，对话框文字清晰无溢出。"
    ]
  },

  "pixel2d-lit-courseware": {
    outputScope: "仅在明确指定二维像素形式时使用；位于 interactive-web/templates/Pixel Art/pixel2d-lit-courseware/，支持按需裁剪单方案。",
    techMap: [
      {
        stage: "01 · 场景方案选配",
        title: "三大 2D 光影构型",
        items: ["横版视差光照 / 竖井光影剖面 / 室内多灯实验舱", "按教学目标裁剪保留 1–3 套方案", "24×32 像素角色与灯具布局"]
      },
      {
        stage: "02 · 2D 实时光照引擎",
        title: "四通道着色管线",
        items: ["app/pixel2d-engine.js", "实时计算反照率、法线与多光源衰减", "视差层深度与 8–12fps 定格节奏"]
      },
      {
        stage: "03 · 教学交互视图",
        title: "4 通道一键对照",
        items: ["最终合成 / 反照率 / 法线 / 光照切换", "实时拖拽或调节多盏光源色温强度", "角色互动与教学讲解同步"]
      },
      {
        stage: "04 · 光照验收",
        title: "四通道与布局复核",
        items: ["四通道视图切换无闪烁、含义准确", "多灯混光与光衰减符合预期", "Chrome 常规与窄桌面窗口实测"]
      }
    ],
    files: [
      { path: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/index.html", role: "2D 光照像素实验舱主入口", tag: "入口" },
      { path: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/app/pixel2d-engine.js", role: "2D 实时光照、4 通道视图与三方案引擎", tag: "引擎" },
      { path: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/app/pixel-characters.js", role: "24×32 定格像素角色与法线贴图生成", tag: "角色" },
      { path: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/app/style.css", role: "通道切换条与实验舱响应式样式", tag: "界面" },
      { path: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/scripts/start.bat", role: "Windows 本地 8783 启动脚本", tag: "脚本" }
    ],
    steps: [
      { title: "确认二维形式并选方案", detail: "在明确采用 2D 像素形式前提下，从横版视差 / 竖井剖面 / 室内实验舱中选型。" },
      { title: "配置光源与材质层", detail: "在 app/pixel2d-engine.js 中设置前景/中景/背景视差层、法线起伏与光源参数。" },
      { title: "验证 4 通道教学视图", detail: "逐一切换最终合成、反照率、法线、光照四个通道，核对光影计算直观性。" },
      { title: "双窗宽交互验收", detail: "在 Chrome 常规与窄桌面下检查光源控件、通道按钮与画面无重叠。" }
    ],
    acceptance: [
      "4 通道（最终合成 / 反照率 / 法线 / 光照）切换即时生效且视觉特征明确。",
      "24×32 角色定格动画与多灯实时受光同步更新，无掉帧卡顿。",
      "常规与窄桌面窗口下控件布局整齐、键盘操作无阻塞。"
    ]
  },

  "motion-studio": {
    outputScope: "2D 分层角色骨骼动画研究方向模板；完整工程位于 interactive-web/templates/motion-studio/（:8784），包含离线单文件预演台、拆图源码、PSD 资产与自动化验收套件。",
    techMap: [
      {
        stage: "01 · 素材拆图与层级",
        title: "立绘正面化与部件切分",
        items: ["source/ 原始立绘与正面重绘补图", "src/front.cjs 与 penguin-tools/ 自动拆图", "输出透明部件 PNG、parts.json 支点层级与工作 PSD"]
      },
      {
        stage: "02 · 五官与表情图集",
        title: "虹膜绑定与 18 种表情",
        items: ["src/ocular.cjs 生成 eyes/rig.json", "src/expressions.cjs 生成 swap/atlas.json", "动作与表情默认解耦，支持手动组合或联动"]
      },
      {
        stage: "03 · Canvas 2D 引擎",
        title: "骨骼姿态、次级物理与编排",
        items: ["engine/motion.js 关节层级与冻结端点传递", "engine/secondary.js 发丝/衣摆次级物理", "engine/ocular.js & face.js & choreo.js 20 段动作预演"]
      },
      {
        stage: "04 · 构建与发布门禁",
        title: "单文件打包与多维验收",
        items: ["build.cjs 打包离线单文件 HTML / 静态站点", "tests/ 覆盖 1,440 帧骨架数值与栅格抽帧断言", "release-check.cjs 校验 releases.json 与 SHA256SUMS"]
      }
    ],
    files: [
      { path: "interactive-web/templates/motion-studio/index.html", role: "仓库统一入口页（挂载总入口返回桥，支持 ?view=docs 切换文档）", tag: "入口" },
      { path: "interactive-web/templates/motion-studio/Motion-Studio-v0.6.1.html", role: "自包含单文件离线动画预演台", tag: "预演台" },
      { path: "interactive-web/templates/motion-studio/Motion-Docs-v0.6.1.html", role: "离线实现说明、版本记录与质量复核报告", tag: "文档" },
      { path: "interactive-web/templates/motion-studio/engine/motion.js", role: "2D 分层骨骼姿态、支点变换与冻结端点传递核心引擎", tag: "引擎" },
      { path: "interactive-web/templates/motion-studio/engine/secondary.js", role: "发丝、衣摆与佩饰次级物理摆动计算", tag: "物理" },
      { path: "interactive-web/templates/motion-studio/studio/ui.js", role: "双角色对照、动作/表情/镜头交互与 JSON 导入导出", tag: "界面" },
      { path: "interactive-web/templates/motion-studio/build.cjs", role: "从源码与资产重建单文件离线 HTML 与站点包", tag: "构建" },
      { path: "interactive-web/templates/motion-studio/motion-studio-制作说明与技术地图.html", role: "独立离线制作说明与技术地图", tag: "说明" }
    ],
    steps: [
      { title: "直接运行离线预演台", detail: "通过总入口或 scripts/start.bat（8784）打开 index.html，体验双角色 20 段动作、18 种表情与 4 种镜头。" },
      { title: "研究或修改 2D 引擎源码", detail: "按需调整 engine/*.js 与 studio/*.js 的骨骼幅度、次级物理阻尼或交互逻辑，运行 node build.cjs 重建 HTML。" },
      { title: "扩展或重跑拆图管线", detail: "如需新增角色或重跑拆图，执行 npm install 后按 src/ 与 assets/*/parts.json 规范生成部件与表情图集。" },
      { title: "执行自动化验收与浏览器复核", detail: "运行 bash test-release.sh 与 node release-check.cjs --selftest，并在 Chrome 双桌面宽下确认显示与交互。" }
    ],
    acceptance: [
      "基础动作与表情默认解耦，切换动作或开启连播时自动回到全身镜头。",
      "冻结大腿/小腿局部旋转时，下游关节随端点差同步传递，无肢体断裂。",
      "常规与窄桌面窗口下预演台画面完整、控制栏不遮挡，返回总入口桥正常可用。"
    ]
  },

  "lemo-animi-studio": {
    outputScope: "引导工作台位于 video/templates/lemo-animi-studio/（:8777）；单部影片工程、素材、中间帧与成片必须生成在仓库之外（如 D:\\films\\<name>）。",
    techMap: [
      {
        stage: "01 · 导演计划与选材",
        title: "8 套材质与定时表",
        items: ["production-log.md 故事骨架/分镜/资产表", "8 种锁定手工材质风格包（STYLE.md）", "sound.json 先定旁白/节拍时长"]
      },
      {
        stage: "02 · 透明原画与预处理",
        title: "生图、切片与锚点",
        items: ["prompts/*.slots.txt → animi.py prompt", "透明 PNG 角色表/8 格动作表/道具/空背景", "animi.py check → slice → anchors"]
      },
      {
        stage: "03 · 代码合成与声音",
        title: "拍二运镜与乐器配乐",
        items: ["tools/film.py 逐帧合成/运镜/转场/字幕", "sound.py build 真实乐器采样配乐与拟音", "边缘 TTS 可选旁白混音（audio/mix.wav）"]
      },
      {
        stage: "04 · 自检与审片交付",
        title: "逐帧质检与审片 HTML",
        items: ["selfcheck.py 接触表与连续帧检查", "review.py 生成影片专用 review.html", "ffprobe 校验后输出 out/<name>.mp4"]
      }
    ],
    files: [
      { path: "video/templates/lemo-animi-studio/index.html", role: "8 种手工材质可视化预览与工程初始化工作台", tag: "工作台" },
      { path: "video/templates/lemo-animi-studio/scripts/new-film.ps1", role: "仓库外一键初始化影片工程脚本", tag: "脚本" },
      { path: "<外部影片>/production-log.md", role: "导演计划、分镜表、资产清单与质检结论", tag: "计划" },
      { path: "<外部影片>/sound.json", role: "旁白台词、配乐段落、重音与拟音时间表", tag: "音频" },
      { path: "<外部影片>/tools/film.py", role: "逐帧切片加载、锚点定位、运镜与合成主脚本", tag: "合成" },
      { path: "<外部影片>/prompts/ · src/ · work/ · audio/", role: "提示词、透明原图、切片锚点与音轨工作区", tag: "素材" },
      { path: "<外部影片>/out/<name>.mp4 · review.html", role: "最终成片、接触表与本地交互审片页", tag: "产物" }
    ],
    steps: [
      { title: "检查环境并确定创作参数", detail: "确认 Python 3.11–3.13、FFmpeg 与 ~/lemo-animi-env 乐器采样就绪，选定材质/时长/画幅。" },
      { title: "初始化外部工程与导演计划", detail: "通过工作台或 new-film.ps1 在仓库外建目录，写好 production-log.md 与 sound.json 时长。" },
      { title: "分批生图、切片与锚点对齐", detail: "先做角色表与主背景过分镜板（film.py board），再补动作表/特写/特效并执行 check/slice/anchors。" },
      { title: "合成配乐、自检与审片", detail: "运行 sound.py build、film.py 渲染、selfcheck.py 逐帧质检，打开 review.html 审片定稿。" }
    ],
    acceptance: [
      "遵循 CC BY-NC 4.0 署名规范，所有影片工程、缓存与成片均在仓库之外。",
      "通过 film.py lint、sound.py check 与 selfcheck.py，接触表与切镜连续帧无跳变穿帮。",
      "角色全片比例与材质一致，动作落点与拟音时间码对齐，经 review.html 审片确认。"
    ]
  },

  "lemo-opuscar-studio": {
    outputScope: "风格检索与提示词工作台位于 video/templates/lemo-opuscar-studio/（:8787）；上游风格缓存（~/lemo-opuscar）、影片工程与成片须放在仓库之外。",
    techMap: [
      {
        stage: "01 · 风格检索与导演单",
        title: "15 大类 99 种纯代码风格",
        items: ["data/catalog.json 99 种离线风格库", "工作台筛选纯代码/题材并生成导演提示词", "选定画幅、时长、帧率与外部输出目录"]
      },
      {
        stage: "02 · 逐帧代码渲染",
        title: "零视频模型画面生成",
        items: ["Canvas 2D / WebGL / Three.js 场景脚本", "固定时间轴逐帧导出 PNG 序列", "排版字幕、转场与风格化着色器"]
      },
      {
        stage: "03 · 音频与旁白管线",
        title: "Python 合成配乐与 TTS",
        items: ["Python 程序化配乐、节拍与音效", "可选多语种 TTS 旁白与字幕时间轴", "音频响度归一化与多轨混音"]
      },
      {
        stage: "04 · 封装与成片质检",
        title: "FFmpeg 编码与抽帧",
        items: ["FFmpeg 7+ 合成 1080p 24/30fps MP4", "ffprobe 核查编码、帧率与音轨参数", "关键时间点抽帧对照剧本节奏"]
      }
    ],
    files: [
      { path: "video/templates/lemo-opuscar-studio/index.html", role: "99 种风格离线检索与导演提示词工作台", tag: "工作台" },
      { path: "video/templates/lemo-opuscar-studio/data/catalog.json", role: "15 大类 99 种风格元数据与分类索引", tag: "数据" },
      { path: "video/templates/lemo-opuscar-studio/assets/posters/", role: "98 张离线样片海报联系表资源", tag: "素材" },
      { path: "~/lemo-opuscar/", role: "上游风格库缓存（仓库外）", tag: "缓存" },
      { path: "<外部影片>/render/ · audio/ · out/*.mp4", role: "逐帧渲染脚本、音轨与最终成片（仓库外）", tag: "产物" }
    ],
    steps: [
      { title: "在工作台选定目标风格", detail: "按 15 大类或关键词检索 99 种风格（可勾选仅看纯代码），预览样片海报。" },
      { title: "填写参数并生成导演提示词", detail: "在右侧面板填入主题、时长、画幅与仓库外输出目录，一键复制导演提示词。" },
      { title: "搭建纯代码渲染与音频工程", detail: "按 lemo-opuscar 技能拉取对应风格规范，在仓库外生成逐帧渲染与配乐脚本。" },
      { title: "FFmpeg 合成与抽帧质检", detail: "封装 MP4 后执行 ffprobe 参数核验与关键时间点抽帧检查字幕与节奏。" }
    ],
    acceptance: [
      "96 种纯代码风格零外部视频模型即可复现，严格遵守多层级开源许可约定。",
      "ffprobe 检查分辨率、帧率、码率与音轨完整，无音画不同步或黑场。",
      "上游风格缓存、影片中间帧与成片均存放在仓库之外。"
    ]
  },

  "aplaybox-downloader": {
    outputScope: "模板位于 models/templates/aplaybox-downloader。原包按类型、作者保存到 X:\\AplayBox，下载文件不入库。",
    techMap: [
        { stage: "01 · 选择来源", title: "获取第一页", items: ["模型、动作热榜和作者目录各取 12 项", "作者创作按类型取前 20 项", "目录缓存 5 分钟，图片缓存 7 天。过期后分别在 7 天、30 天内先读副本再后台更新"] },
      { stage: "02 · 核对作品", title: "解析单件链接", items: ["只接受模之屋模型与动作详情地址", "核对作者、封面、发布时间与配布规则"] },
      { stage: "03 · 原站操作", title: "复用已登录的 Chrome", items: ["按队列顺序核对点选的作品编号", "点赞、收藏和关注作者每项最多点击一次，分别等待确认，最长 45 秒", "三项完成后再点击下载按钮，关注天数不足时提示用户"] },
      { stage: "04 · 文件归档", title: "按类型和作者保存", items: ["核对发起下载的页面及文件完成事件", "保留原包，同名文件加序号", "保存任务记录，可在下载任务页搜索、定位文件或重试失败任务"] }
    ],
    files: [
      { path: "start.bat · server.mjs", role: "启动本机服务与下载任务", tag: "入口" },
      { path: "index.html · style.css · app.js", role: "浏览目录、解析链接与显示状态", tag: "界面" },
      { path: "catalog.mjs", role: "读取公开资料和校验作品地址", tag: "数据" },
        { path: "cache.mjs", role: "合并重复请求，公开资料保存在 X:\\AplayBox\\缓存\\v1，容量上限 512 MiB。详情缓存 10 分钟，到期重新获取", tag: "缓存" },
      { path: "chrome.mjs · download.mjs", role: "连接当前 Chrome、操作原站按钮和核对落盘", tag: "下载" },
      { path: "queue.mjs · tasks.js", role: "保存队列与历史，管理进度、暂停、置顶、取消和重试", tag: "任务" },
      { path: "test.mjs · queue.test.mjs", role: "运行 node --test test.mjs queue.test.mjs 验证下载和队列逻辑，TEMP 放在 X 盘", tag: "验证" }
    ],
    steps: [
      { title: "启动", detail: "双击 start.bat，在当前 Chrome 访问 http://127.0.0.1:8786/。" },
      { title: "授权", detail: "在 Chrome 登录模之屋，在 chrome://inspect/#remote-debugging 允许远程调试。点击连接 Chrome 并确认授权。" },
      { title: "选择", detail: "打开热榜或作者创作，或粘贴详情页链接并解析。点击封面查看说明与规则。" },
      { title: "下载", detail: "点击下载后进入队列，打开下载任务页查看进度。Chrome 断开时先重新连接，再继续队列。遇到额外条件请在原站检查。等待期间避免在同一 Chrome 发起其他下载。" }
    ],
      acceptance: ["浏览、解析、刷新不触发下载或互动，不自动翻页。", "重启能复用缓存，账号、互动状态与下载地址不缓存。", "只补齐缺少的点赞、收藏和关注，已有互动和互粉保持不变，不自动支付或处理验证码。", "同一作品不重复排队，取消不撤销互动，移除记录不删除文件。", "文件非空且写入完成才报告成功，不解压、不覆盖同名包。"]
  },
  "mmd-model-viewer": {
    outputScope: "Gallery 归档运行 scripts/bind-gallery.mjs 预检后加 --apply 导入，核对同包挂接，在舞台与道具中切换单台与原包组合，重开检查自动存档。Next.js 本地工作台位于 models/templates/mmd-model-viewer/（端口 8765）。共享素材放在 models/assets/mmd-library/，工程与恢复副本默认保存在 X:/MMD-Studio/。有声 MP4、PNG 序列和成片抓拍写入 exports/。",
    techMap: [
      {
        stage: "01 · 本地模型库",
        title: "PMX / VMD 资产映射",
        items: ["models/assets/mmd-library/catalog.json", "Node.js 映射本地库并检查模型校验值与贴图", "安装和构建完成后可离线使用"]
      },
      {
        stage: "02 · 三维展厅引擎",
        title: "Reze 单引擎与独立兼容页",
        items: ["reze-engine 0.78.0 加载 PMX 与 VMD，按需开启 120 Hz 刚体物理", "WebGPU 绘制头像、表情特写、主画面与骨骼", "Three.js 兼容页只用于旧展厅操作"]
      },
      {
        stage: "03 · 场景与演员",
        title: "演员、舞台与道具",
        items: ["模型面板打开素材中心，打开 Reze 工程包或粘贴 Gallery 作品链接并回车，再勾选动作、舞台与道具，入库后预览并应用。场景中管理站位与锁定。暂停后左键选人并沿地面拖动，W 移动、E 左右拖动转身、R 等比缩放。拖 X/Y/Z 端点约束单轴，Shift 精调，Esc 取消拖动，Ctrl+Z 撤销。空白处拖动控制镜头，右上角按钮重置视角。暂停后在视口或场景演员列表选人，Ctrl+D 复制并自动选中新演员，Ctrl+Z 逐个撤销。按 Delete 仅移除该场景实例，Ctrl+Z 恢复。保留本地模型、贴图和其他演员。若有道具挂接或机位跟随，须先解除对应关系。", "导入 PMX 或静态 GLB 舞台，道具按演员骨骼和局部偏移放置", "动作面板展开多轨时间轴，裁切 VMD 并设置双段混合", "30 fps 骨骼和表情关键帧支持线性、保持与贝塞尔插值", "核对音频波形，按演员导入 LRC、生成口型、记录修正并导出口型 VMD"]
      },
      {
        stage: "04 · 导出与验收",
        title: "影棚、摄影与导出",
        items: ["全局曝光 −1.3 EV，关闭额外 HDR、辉光和「清透」。按需设置三点布光、地面反射、材质和景深", "记录三机位运镜、骨骼跟随和切点，导出合成镜头 VMD", "选择音乐，按帧输出有声 MP4、绿幕或透明 PNG", "物理开、关分别重开工程并复导，核对 900 帧与首尾音画同步。双向迁移后复查工程"]
      }
    ],
    files: [
      { path: "scripts/start.bat · scripts/build.mjs", role: "Windows 一键启动与生产构建", tag: "启动" },
      { path: "app/page.tsx · components/", role: "原展厅控件、场景编辑与工程菜单", tag: "入口" },
      { path: "components/Library.tsx · server/aplaybox/", role: "在线模型库中央画廊、四游戏目录、活动直链校验与压缩包入库", tag: "素材" },
      { path: "server/start.mjs · server/store.mjs", role: "回环服务、素材映射、原子保存与会话恢复", tag: "工程" },
      { path: "engine/core/ · engine/renderer/", role: "演员实例、编辑命令、WebGPU 渲染、相机与姿势", tag: "引擎" },
      { path: "components/Timeline.tsx · app/timeline.css", role: "底部可调高度时间轴、片段参数和曲线手柄", tag: "剪辑" },
      { path: "components/Voice.tsx · engine/audio/ · tests/voice.mjs", role: "波形、歌词、五元音生成与综合样片回读", tag: "口型" },
      { path: "public/pinyin-pro-LICENSE.txt", role: "本地中文拼音转换库的 MIT 许可", tag: "许可" },
      { path: "engine/core/timeline.ts · engine/renderer/animation.ts", role: "源区间、片段混合、骨骼和表情采样与 Reze 对接", tag: "求值" },
      { path: "lib/scene-history.ts · lib/README.md", role: "Reze Design 历史模块改造、来源与许可", tag: "历史" },
      { path: "index.html · src/main.js", role: "独立的 Three.js 兼容展厅", tag: "兼容" },
      { path: "components/Production.tsx · app/production.css · engine/core/production.ts", role: "摄影、灯光和调色面板，切镜与布光求值", tag: "摄影" },
      { path: "engine/renderer/studio.ts · output.ts · server/production.mjs", role: "影棚、WebCodecs 编码、逐帧写入与取消清理", tag: "输出" },
      { path: "engine/renderer/exchange.ts · server/exchange.mjs", role: "标准场景、合成镜头 VMD 和扩展数据迁移", tag: "交换" },
      { path: "components/Space.tsx · server/space.mjs · engine/renderer/stage.ts · components/Materials.tsx · server/materials.mjs · server/gallery.mjs · tests/verify-materials.mjs", role: "素材分类去重、音乐试听、Reze 选择性入库、静态 GLB 转换、舞台与骨骼挂接", tag: "场景" },
      { path: "components/CameraMotion.tsx · tests/space.mjs", role: "运镜关键帧、骨骼跟随与 Chrome 空间验收", tag: "运镜" },
      { path: "docs/P0.md · docs/P1.md · docs/P2.md · tests/", role: "运行 test:voice 验证有声复导，再指定 MMD_SAMPLE 运行 test:endurance。物理开、关各 300 秒，累计时间差绝对值均须 ≤ 1 秒。回调频率不能代替实际呈现帧率", tag: "验证" },
      { path: "public/reze-engine-LICENSE.txt", role: "构建时随应用保留的引擎 MIT 许可", tag: "许可" },
      { path: "docs/REQUIREMENTS.md", role: "首版需求、原界面入口和编辑规则", tag: "规划" },
      { path: "docs/ENGINE_ARCHITECTURE.md", role: "当前双引擎与自研场景动画引擎的迁移设计", tag: "架构" },
      { path: "docs/REZE_INTEGRATION.md", role: "Reze Design 功能差距、源码复用范围和许可记录", tag: "整合" },
      { path: "docs/ROADMAP.md", role: "七项技术实验与 P0 至 P2 阶段交付", tag: "计划" },
      { path: "docs/ACCEPTANCE.md", role: "首版双角色样片、音画同步与性能验收标准", tag: "验收" },
      { path: "models/templates/mmd-model-viewer/src/ui/ · src/styles/", role: "暗炭香槟金四象限悬浮坞、表情滑块与播放条", tag: "界面" },
      { path: "models/assets/mmd-library/catalog.json", role: "本地 PMX/VMD 素材清单（二进制模型不入库）", tag: "素材" }
    ],
    steps: [
      { title: "准备本地 PMX / VMD 素材库", detail: "将模型与动作放入 models/assets/mmd-library/ 并维护 catalog.json 清单。" },
      { title: "在线模型库（可选）", detail: "模型 → 在线模型库，按游戏和来源筛选，输入角色名或作品链接。活动直链无需登录，模之屋下载需授权 Chrome。检查配布规则后下载，点加入角色库，选择版本追加到场景。定位原包可查看说明，删除任务保留文件。" },
      { title: "启动本地应用", detail: "安装 Node.js 后双击 scripts/start.bat。首次构建后自动打开 http://127.0.0.1:8765/。WebGPU 不可用时可打开 /?classic。" },
      { title: "安排演员与动作", detail: "在模型面板切到场景，选择版本并加入第二人。选中各自的演员再分配动作。「模型 → 角色库」侧栏显示最近使用或当前角色包，点「打开大画廊」可集中浏览并在右侧选择成员。点包卡仅浏览，勾选后可以选版本。单选可点「替换当前演员」，多选或全选后点「加入场景」新增演员。" },
      { title: "剪辑与记录", detail: "从动作面板展开时间轴，添加片段后填写源入点、出点和过渡帧数。在骨骼或表情轨调整预览，点菱形记录，移动关键帧并选择出帧插值。原始 VMD 保持只读。" },
      { title: "调校影棚与保存工程", detail: "选择影棚，按 F 查看表情，在显示面板开启物理，回跳后等快门恢复再抓拍。在骨骼面板记录姿势。使用右上角更多菜单保存，重开验证两人的位置及动作。" },
      { title: "布置舞台与道具", detail: "在场景里选择金环回廊或导入单个 PMX、含贴图的 PMX ZIP 或静态 GLB。添加手提灯，指定演员与右手首，调节局部变换。换挂点时位置与旋转归零。" },
      { title: "摄影与声音", detail: "记录三点布光，按需导入 HDR。同一机位在第 0 和 60 帧分别采用当前视角并记录，展开连续运镜设置跟随、视场角和横滚。定位后插入切点，选择音乐并预览。输出页设置画幅、帧率、时长和背景。按 Esc 可取消导出。" },
      { title: "口型与歌词", detail: "机位页点查看波形。表情面板展开歌词与口型，选演员并导入 UTF-8 LRC。点自动口型，逐帧调整五元音并记录修正。换歌后重新生成，导出口型 VMD，保留原迁移包以便继续编辑。歌词不叠入画面。" },
      { title: "迁移与回读", detail: "经更多菜单导出含素材的迁移包并保留原包。标准包使用 PMX 舞台、道具、首段源动作和合成机位。隐藏、锁定、独立机位、剪辑、材质与灯光轨由本工具从原包恢复。" },
      { title: "抓拍导出与双窗宽验收", detail: "使用右侧快门抓拍纯场景 PNG。骨骼面板可导出 VMD。按 H 核对纯净视图，检查窄屏下悬浮坞无遮挡。" }
    ],
    acceptance: [
      "本地编辑支持离线运行，首次载入可正确生成并缓存角色 3D 人脸头像。联网画廊须能退出并保留场景，移除任务不得删除文件。",
      "核对平视、地面和鸟瞰，开启减少动态效果时直接切换。快速换角只改变所选演员，撤销后可恢复。验证独立兼容页。",
      "重开工程核对两人的站位与动作。自动恢复和备份按副本打开，素材缺失时保留编辑记录。",
      "物理开启后按 0.5、2、0.5 秒回跳。检查画面和刚体数据，暂停与特写重绘不能推进时间。",
      "运行 npm run test:space 核对平视、地面、鸟瞰的接触与遮挡，回跳后挂点无漂移，原包与标准包均可读回。成片中不得出现三分线。",
      "核对混合中点两段等权，逐帧检查插值端点、取消预览、自动记录的单步撤销和保存重开。时间轴收起须保留游标和预览。",
      "运行 npm run test:voice 核对手动修正优先于生成口型和原始口型，眨眼与另一演员不变。重读口型 VMD，重启服务后比较同一双人舞台工程的两次输出。",
      "30 秒有声 MP4 在 24、30、60 fps 应分别解码 720、900、1800 帧，片头片尾音画偏差不超过一帧。检查透明角点、绿幕、编号、取消与旧成片保护。",
      "表情画中画、3D 方向轴球与底部播放坞在常规和 1024px 窄屏下互不重叠。",
      "大体积 PMX / VMD 二进制素材仅放本地忽略目录，不误提交进 Git。"
    ]
  },

  "gongbi-glb-sandbox": {
    outputScope: "模板位于 interactive-web/templates/3D Diorama/gongbi-glb-sandbox/（:18778）。江南水韵标注实例复用仓库内的等轴测引擎。大体积 .blend 工程、全景/2× 微距对照图与 Chrome 实测截图均存放在仓库之外。",
    techMap: [
      {
        stage: "01 · 单图空间解构",
        title: "高程分区与核心切片",
        items: ["多级台基高差测绘（z=2.0/1.0/0.85/0.55/0）", "建筑/水体/植被/道具拓扑与朝向清单", "先做核心院落 MVP 切片，定型后再扩全园"]
      },
      {
        stage: "02 · Blender 5.2 精雕",
        title: "无头建模与纹理打包",
        items: ["bmesh 立体筒瓦飞檐与无底面开放拱门", "3D Curve 虬曲树干、波浪荷叶与斧劈叠石", "NumPy 生成 5 张水彩纹理直接 pack() 进 GLB"]
      },
      {
        stage: "03 · 工笔三通道渲染",
        title: "平涂分染与游丝勾线",
        items: ["Pass 1：工笔平涂分染 Shader（零灰黑 PBR 阴影）", "Pass 2：HalfFloat 视图法线 + 正交线性深度", "Pass 3：3×3 Sobel 松烟茶墨勾线 + 宣纸后处理"]
      },
      {
        stage: "04 · 还原循环验收",
        title: "量化指标与 2× 微距巡检",
        items: ["全景并排对照：RGB / 明度 Val / 边缘丰富度", "四宫格 2× 微距逐区排查穿模与结构细节", "Chrome 1440×900 & 1024×768 双窗宽 0 报错"]
      }
    ],
    files: [
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/index.html", role: "工笔青绿沙盘三实例主入口", tag: "入口" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/jiangnan-garden.html", role: "江南水韵标注实例的独立三维预览", tag: "入口" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/instances/jiangnan-garden/scene.js", role: "标注实例的程序化三维庭院", tag: "场景" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/instances/jiangnan-garden/data.js", role: "四幕导览数据与六个三维标注锚点", tag: "场景" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/instances/jiangnan-garden/production-guide.html", role: "江南水韵标注实例离线制作说明与验收红线", tag: "说明" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html", role: "独立离线制作说明与技术地图 HTML", tag: "说明" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/build_garden_full.py", role: "Blender 5.2 全园五景无头建模与 GLB 原子导出脚本", tag: "建模" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/build_garden_mvp.py", role: "核心上院切片精雕脚本（用于微距迭代实验）", tag: "切片" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/assets/garden_full.glb", role: "全园五景纹理自包含 glTF 2.0 模型（785 网格 / 78.5k 面）", tag: "资产" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/vendor/three.module.js · GLTFLoader.js", role: "离线本地化 Three.js ESM 与修补版 GLTFLoader", tag: "引擎" },
      { path: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/blender/run_blender.bat · scripts/start.bat", role: "Windows 一键重建 GLB 与 18778 预览启动脚本", tag: "脚本" }
    ],
    steps: [
      { title: "空间解构与 MVP 切片定界", detail: "按高程分层梳理原图建筑、水体、植被与道具的相对坐标，先锁定 1 个核心切片验证画风。" },
      { title: "Blender 5.2 建模与原子导出 GLB", detail: "运行 build_garden_mvp.py / build_garden_full.py，用无底面开放拱门防闪烁并打包 NumPy 水彩纹理。" },
      { title: "执行「画风 + 2× 微距」还原循环", detail: "通过全景对照与四宫格 2× 微距脚本先对齐工笔水彩画风，再逐格修正道具形态与空间遮挡。" },
      { title: "全园扩建与双窗宽验收", detail: "补全五景与 0–5 分区机位，在 Chrome 常规/窄桌面及暮色模式下确认 0 报错后按路径本地提交。" }
    ],
    acceptance: [
      "严禁使用 2D 平面贴图卡片冒充 3D 自然物，360° 旋转全程无 Z-fighting 闪烁与穿模。",
      "主画面采用工笔平涂分染 + 温润茶墨游丝勾线 + 宣纸肌理，彻底消除 3D 黏土玩具感。",
      "Chrome 1440×900、1024×768 与暮色模式下按钮文字清晰、控制台 0 报错。",
      "江南水韵标注实例按场景坐标定位六个景物，点击可查看详情；切换实例后保留门户返回入口。"
    ]
  },

  "scene-blocking-studio": {
    outputScope: "工作台位于 models/templates/scene-blocking-studio/（:8773）；本地分镜工程保存在 projects/<id>/scene.json，导出参考图建议存至仓库外。",
    techMap: [
      {
        stage: "01 · 房间与角色资产",
        title: "多镜头共享舞台",
        items: ["projects/<id>/scene.json 持久化工程", "10 套 CC0 骨骼 GLB 角色（本地准备）", "src/poses.ts 15 种角色空间姿势预设"]
      },
      {
        stage: "02 · 3D 分镜引擎",
        title: "机位、画幅与骨骼",
        items: ["React 19 + TS + Vite 8 + Three.js 0.186", "多镜头独立机位 / FOV / 画幅比例", "视口骨骼旋转环拖拽 + 语义滑块微调"]
      },
      {
        stage: "03 · 本地读写服务",
        title: "工程存取与落地校验",
        items: ["server/index.mjs Node HTTP 工程接口", "自动双脚精准落地与左右镜像换算", "兼容旧版局部空间项目自动迁移"]
      },
      {
        stage: "04 · 导出与自动化测试",
        title: "1920 参考图与 Vitest",
        items: ["按镜头画幅一键导出 1920 级构图 PNG", "npm test 全量 10 模型落地与语义单测", "Chrome 常规与窄桌面窗口交互验收"]
      }
    ],
    files: [
      { path: "models/templates/scene-blocking-studio/scripts/start.bat", role: "Windows 一键启动 8773 端口分镜工作台", tag: "脚本" },
      { path: "models/templates/scene-blocking-studio/src/App.tsx · SceneViewport.tsx", role: "多镜头管理界面与 Three.js 三维视口", tag: "界面" },
      { path: "models/templates/scene-blocking-studio/src/poses.ts · actorPose.ts", role: "角色空间欧拉角姿势预设与骨骼求解", tag: "核心" },
      { path: "models/templates/scene-blocking-studio/src/model.ts · model.test.ts", role: "工程数据模型与 Vitest 单元测试", tag: "数据" },
      { path: "models/templates/scene-blocking-studio/server/index.mjs", role: "读写本地 projects/<id>/scene.json 的 HTTP 服务", tag: "服务" },
      { path: "models/templates/scene-blocking-studio/docs/POSES.md · COMPONENTS.md", role: "姿势坐标系规范与组件说明文档", tag: "文档" }
    ],
    steps: [
      { title: "准备本地 GLB 角色并启动服务", detail: "按 grab3d-characters/README.md 备齐 10 套角色，运行 scripts/start.bat 打开 :8773。" },
      { title: "搭建共享房间与多镜头列表", detail: "配置房间尺寸与道具，新建或深拷贝多个镜头并设定各自画幅与焦段。" },
      { title: "摆放演员站位与微调骨骼", detail: "应用 15 种角色空间姿势预设，在视口旋转环或滑块中微调肢体与朝向。" },
      { title: "运行测试并导出构图参考图", detail: "修改代码或姿势后跑通 npm test，按各镜头画幅导出 1920 像素级 PNG 参考图。" }
    ],
    acceptance: [
      "npm test（含全部 10 个模型的自动双脚落地测试与语义校验）100% 通过。",
      "多镜头切换时房间共享、机位/画幅/演员位置与姿势彼此独立保存。",
      "导出 PNG 与视口安全框构图一致，Chrome 双窗口尺寸下操控面板无遮挡。"
    ]
  }
};
