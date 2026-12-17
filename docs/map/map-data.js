window.PROJECT_MAP_DATA = {
  updatedAt: "2026-12-14",
  mapPort: 8770,
  directions: [
    { id: "all", label: "全部模板", desc: "四大视觉媒体方向全景" },
    { id: "images", label: "图片与图形", readme: "images/README.md", desc: "像素画、手绘流程图与 WebGL2 光照像素艺术" },
    { id: "courseware", label: "互动网页", readme: "interactive-web/README.md", hubUrl: "interactive-web/index.html", desc: "实时可交互、可漫游的 2D/3D 场景、立体书、宋画长卷、地图沙盘与交互课件" },
    { id: "video", label: "代码视频场景", readme: "video/README.md", desc: "手工材质定格动画与 99 种纯代码驱动短片风格" },
    { id: "models", label: "3D 模型与展厅", readme: "models/README.md", desc: "PMX/VMD 3D 角色展厅与视频前期多镜头分镜站位" }
  ],
  intents: [
    { label: "像素画 / 手绘流程图", templateId: "code-art-lab" },
    { label: "三维空间画布与面板连线", templateId: "spatial-canvas-engine" },
    { label: "三维翻页立体书", templateId: "popup-book" },
    { label: "立体纸艺微缩世界", templateId: "papercraft-diorama" },
    { label: "三维地图推演沙盘", templateId: "map-sandbox" },
    { label: "宋画等轴测古建长卷", templateId: "isometric-scroll" },
    { label: "Blender GLB 工笔青绿沙盘", templateId: "gongbi-glb-sandbox" },
    { label: "HD-2D 像素真三维剧场", templateId: "hd2d-pixel-courseware" },
    { label: "2D 光照像素实验舱", templateId: "pixel2d-lit-courseware" },
    { label: "2D 分层骨骼动画预演", templateId: "motion-studio" },
    { label: "8 种手工材质定格动画", templateId: "lemo-animi-studio" },
    { label: "99 种纯代码短片风格库", templateId: "lemo-opuscar-studio" },
    { label: "PMX / VMD 3D 角色展厅", templateId: "mmd-model-viewer" },
    { label: "多镜头 3D 分镜站位预演", templateId: "scene-blocking-studio" },
    { label: "模之屋模型与动作下载", templateId: "aplaybox-downloader" }
  ],
  templates: [
    {
      id: "code-art-lab",
      seal: "绘",
      name: "代码绘画实验室",
      shortName: "代码绘画",
      slug: "code-art-lab",
      direction: "images",
      directionLabel: "图片与图形",
      launchMode: "direct",
      port: 8771,
      previewImage: "docs/map/previews/code-art-lab.jpg",
      previewCaption: "灯塔像素画实拍：Canvas 2D 位图与 SVG 矢量双渲染实时对照",
      summary: "用结构化 JSON 数据渲染高清晰像素画与可调笔触手绘流程图，同一份数据对照 Canvas / SVG 渲染并无损导出。",
      techStack: ["原生 HTML / ES JS", "Canvas 2D", "SVG 矢量", "JSON 数据驱动"],
      techSummary: "零构建纯静态前端，加载像素矩阵（lighthouse.json）与节点连线（workflow.json），以固定随机种子生成确定性手绘路径。",
      capabilities: [
        "Canvas 2D 位图与 SVG 矢量双管线并排预览对照",
        "预览倍数自由缩放，导出保持逻辑像素尺寸与透明背景 PNG",
        "基于节点行列布局、粗糙度与随机种子复现一致的可编辑 SVG",
        "单端口零依赖即点即开，无需安装任何前端依赖"
      ],
      previewLinks: [
        { label: "进入像素画", url: "images/templates/code-art-lab/pixel.html" },
        { label: "手绘流程图", url: "images/templates/code-art-lab/sketch.html" }
      ],
      startCommand: "py -m http.server 8771 --bind 127.0.0.1 -d images/templates/code-art-lab",
      readmePath: "images/templates/code-art-lab/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "基于 images/templates/code-art-lab 的像素矩阵格式，生成一份 32×32 的“太空望远镜”像素画 JSON，并在 pixel.html 中支持切换预览与导出透明 PNG。",
        "参照 images/templates/code-art-lab/workflow.json，把“代码到视觉媒体四阶段工作流”写成新的手绘流程图数据，并检查节点文字与连线无重叠。"
      ],
      prerequisites: "单端口直达即开；独立运行仅需 Python 3 与现代浏览器。"
    },
    {
      id: "spatial-canvas-engine",
      seal: "空",
      name: "三维空间画布引擎",
      shortName: "空间画布",
      slug: "spatial-canvas-engine",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8769,
      previewImage: "interactive-web/shared/thumbnails/spatial-hall.jpg",
      previewCaption: "三维空间展厅实拍：四面板展厅、鸟瞰/地面/平视视角岛与面板连线系统",
      summary: "在真实三维空间中组织知识展板、讲解主线、面板内分支步骤与三维实验模型，内置四面板展厅、面板连线控制与全模板三维总览。",
      techStack: ["Three.js (CDN)", "原生 HTML / ES JS", "JS Schema 数据驱动", "暖纸/暗色双主题"],
      techSummary: "将共用渲染交互（app/）与章节、面板坐标配置（data/courseware-data.js）解耦，支持多空间隔离、8 种组织模型与 5 套 3D 连线风格。",
      capabilities: [
        "总览（0）与鸟瞰/地面/平视（3/2/1）平滑补间视角，支持平移、环视、缩放与双击聚焦",
        "内置四面板展厅、三维面板连线控制与全模板三维画布总览",
        "3D 总览默认展开左侧图片目录，点选卡片定位对应三维展板",
        "2D 入场抬升到鸟瞰，地面展板聚焦与平视全息浏览共用实例预览",
        "浏览、讲解、沉浸三模式自由切换，右侧抽屉同步展示结构/技术/动画/交互四维说明",
        "接入统一返回桥，从项目总入口进入可一键返回"
      ],
      previewLinks: [
        { label: "四面板展厅", url: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/index.html" },
        { label: "面板连线系统", url: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/index.html?space=panel-network" },
        { label: "全模板三维画布总览", url: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/index.html?space=template-gallery" },
        { label: "拱桥市集展台", url: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/index.html?space=template-gallery#archway-market-3d" },
        { label: "全模板2D画布总览", url: "interactive-web/index.html#secAll" },
        { label: "离线制作说明", url: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/spatial-canvas-engine-制作说明与技术地图.html" }
      ],
      startCommand: ".\\interactive-web\\templates\\spatial-canvas-engine\\scripts\\start.bat",
      readmePath: "interactive-web/templates/Hybrid Spatial Canvas/spatial-canvas-engine/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "基于 spatial-canvas-engine，在 data/courseware-data.js 新增一块“光学棱镜折射”三维实验面板，用真实 3D 几何体表现入射光与色散角度，并在鸟瞰/地面/平视三种视角下验收。",
        "用 impeccable 技能检查 spatial-canvas-engine 在 1024px 窄屏下的顶部胶囊岛与组件详情间距，优化后用 Chrome 双尺寸截图验收。"
      ],
      prerequisites: "支持 WebGL 的现代浏览器，首次加载需联网访问 jsDelivr Three.js CDN。"
    },
    {
      id: "popup-book",
      seal: "书",
      name: "三维翻页立体书",
      shortName: "翻页立体书",
      slug: "popup-book",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8777,
      previewImage: "interactive-web/shared/thumbnails/popup-book.jpg",
      previewCaption: "三维翻页立体书实拍：真实书脊折页与力学七章立体纸艺机关",
      summary: "带真实书脊折页与开合联动的三维互动立体书，内置力学七章纸艺机关与多套手工材质皮肤切换。",
      techStack: ["Three.js", "铰链折页几何", "多材质皮肤", "东方策展外壳"],
      techSummary: "在真实 3D 场景中构建可翻页书脊与随开合角度联动的立体纸艺弹出机构，统一接入 curatorial-shell 外壳与暖纸/暗色主题。",
      capabilities: [
        "真实书脊折页动画，支持逐章翻页与开合角度动态弹出立体结构",
        "内置力学七章互动立体机关与多视角镜头（鸟瞰/地面/平视）",
        "支持多套纸张与手工材质皮肤切换，响应 prefers-reduced-motion",
        "单端口直达即开，自带一键返回项目总入口"
      ],
      previewLinks: [
        { label: "立即进入", url: "interactive-web/templates/popup-book/index.html" }
      ],
      startCommand: "py -m http.server 8770 --bind 127.0.0.1",
      readmePath: "interactive-web/templates/popup-book/README.md",
      primarySkill: "papercraft",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "基于 interactive-web/templates/popup-book 新增一页“杠杆与滑轮”三维立体书章节，翻页时杠杆支点与砝码从书脊自然弹起，并在三种视角下验收遮挡关系。",
        "为三维翻页立体书增加一套“宣纸墨线”材质预设，检查暖纸与暗色主题下的对比度与可读性。"
      ],
      prerequisites: "支持 WebGL 的现代浏览器，单端口直达即开。"
    },
    {
      id: "papercraft-diorama",
      seal: "纸",
      name: "立体纸艺微缩世界",
      shortName: "立体纸艺",
      slug: "papercraft-diorama",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8775,
      previewImage: "interactive-web/shared/thumbnails/papercraft-diorama.jpg",
      previewCaption: "立体纸艺微缩世界实拍：有厚度卡纸折痕铰链、彩色软阴影与移轴微距镜头",
      summary: "基于 Three.js 构建印刷卡纸厚度、折痕铰链、世界色温软阴影与移轴微距镜头的立体书微缩世界，可交互漫游亦可导出视频。",
      techStack: ["Three.js r187", "papercraft 核心库", "Playwright + Chrome", "FFmpeg"],
      techSummary: "通过 importmap 加载 Three.js 与内置 lib/ 纸艺库，harness.js 提供固定三维底座、光照时段预设与固定时钟挂钩；定制主题时重写 scene.js。",
      capabilities: [
        "交叉卡、折盒、棱柱、扇形、平台等参数化纸艺结构族（structures.html 可对照）",
        "URL 参数即时切换 ?still / ?roam / ?mood=golden|dusk|night / ?aspect=9:16",
        "WASD/方向键漫游、点击折叠展开弹簧铰链与合成纸艺翻页音效",
        "配合 capture.py 按固定时钟渲染 16:9 / 9:16 竖屏高清静帧与带音效 MP4"
      ],
      previewLinks: [
        { label: "主交互场景", url: "interactive-web/templates/papercraft-diorama/index.html" },
        { label: "纸艺结构样例", url: "interactive-web/templates/papercraft-diorama/structures.html" }
      ],
      startCommand: ".\\interactive-web\\templates\\papercraft-diorama\\scripts\\start.bat",
      readmePath: "interactive-web/templates/papercraft-diorama/README.md",
      primarySkill: "papercraft",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 papercraft 技能，基于 interactive-web/templates/papercraft-diorama 制作一个“古代水运仪象台”立体纸艺互动网页，包含可点击展开的分层纸卡，并支持黄昏光照切换。",
        "使用 papercraft 技能把当前纸艺微缩场景按 9:16 竖屏、8 秒时间轴渲染为带纸艺音效的演示短视频，输出到 D:\\papercraft-out\\。"
      ],
      prerequisites: "浏览器预览需联网加载 Three.js CDN；capture.py 导出需 Python、Chrome 与 FFmpeg，输出目录须在仓库外。"
    },
    {
      id: "map-sandbox",
      seal: "图",
      name: "三维地图推演沙盘",
      shortName: "地图沙盘",
      slug: "map-sandbox",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8776,
      previewImage: "interactive-web/shared/thumbnails/map-sandbox.jpg",
      previewCaption: "三维地图推演沙盘实拍：真实地形、36 节点时序推演与双实例切换",
      summary: "融合真实高程地形、立体立牌、路线推演与时序镜头编排的三维地图沙盘，内置解放战争 36 节点编年与张骞出使西域双实例。",
      techStack: ["Three.js", "高程 DEM 地形", "3D 立牌与战局动画", "双实例切换"],
      techSummary: "以结构化时序节点驱动三维地形板、态势区域贴图、立牌角色与相机焦距编排，统一鸟瞰/地面/平视三视角体验。",
      capabilities: [
        "内置「解放战争 1945–1951（36 节点）」与「张骞出使西域」双历史沙盘实例",
        "支持按时间轴自动推演、相机缩放编排与三维战局/路线动态标注",
        "鸟瞰/地面/平视三视角下保持地图水平居中与立牌清晰朝向",
        "单端口直达即开，支持一键返回项目总入口"
      ],
      previewLinks: [
        { label: "立即进入", url: "interactive-web/templates/map-sandbox/index.html" }
      ],
      startCommand: "py -m http.server 8770 --bind 127.0.0.1",
      readmePath: "interactive-web/templates/map-sandbox/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "基于 interactive-web/templates/map-sandbox 新增一个“郑和下西洋航线”三维地图推演实例，配置 8 个关键港口节点、立体船队立牌与时序镜头切换。",
        "用 impeccable 技能检查三维地图推演沙盘在 1024px 窄屏下的时间轴底栏与信息卡片间距，并验证三种视角。"
      ],
      prerequisites: "支持 WebGL 的现代浏览器，单端口直达即开。"
    },
    {
      id: "isometric-scroll",
      seal: "卷",
      name: "宋画等轴测古建长卷",
      shortName: "宋画长卷",
      slug: "isometric-scroll",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8778,
      previewImage: "interactive-web/shared/thumbnails/isometric-scroll.jpg",
      previewCaption: "等轴测古建长卷实拍：正交等轴真三维宋风古建、工笔描边与 2.5D 活画实验",
      summary: "正交等轴测真三维宋风古建长卷与活画实验室，涵盖宣平门官署礼仪、三时辰光影、2.5D 相机投影活画与工笔人物对比。",
      techStack: ["Three.js 正交相机", "GLSL 反壳描边", "法线贴图动态打光", "2.5D 相机投影"],
      techSummary: "结合等轴测正交真 3D 建筑、HD-2D 原画切片法线重打光与 2.5D 深度位移投影技术，探索中国传统长卷的实时互动呈现。",
      capabilities: [
        "正交等轴测真三维宋风古建长卷，支持三时辰光影与镜头平移巡游",
        "支持 HD-2D 切片法线动态重打光与 3D GLSL 工笔卡通描边人物对照实验",
        "内置 2.5D 相机投影深度位移活画模式，保留古画笔墨质感",
        "单端口直达即开，支持一键返回项目总入口"
      ],
      previewLinks: [
        { label: "立即进入", url: "interactive-web/templates/isometric-scroll/index.html" }
      ],
      startCommand: "py -m http.server 8770 --bind 127.0.0.1",
      readmePath: "interactive-web/templates/isometric-scroll/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "基于 interactive-web/templates/isometric-scroll 新增一段“宋代茶坊市集”等轴测古建场景，配备晨/午/暮三时辰光影与可点击的市井人物注解。",
        "调整宋画等轴测长卷的工笔描边粗细与水面反光效果，并在暖纸与暗色主题下验收视觉对比度。"
      ],
      prerequisites: "支持 WebGL 的现代浏览器，单端口直达即开。"
    },
    {
      id: "gongbi-glb-sandbox",
      seal: "苑",
      name: "工笔青绿沙盘（Blender GLB）",
      shortName: "工笔 GLB 沙盘",
      slug: "gongbi-glb-sandbox",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 18778,
      previewImage: "docs/map/previews/gongbi-glb-sandbox.jpg",
      previewCaption: "江南全园五景实拍：Blender 5.2 精雕 GLB + 工笔平涂分染与屏幕空间游丝勾线",
      summary: "面向「单张 2D 国风/插画图 → 真三维可交互沙盘课件」的独立离线管线，融合 Blender 5.2 参数化建模、NumPy 内置水彩纹理与 Three.js 三通道工笔渲染。",
      techStack: ["Blender 5.2 GLB", "Three.js ESM 离线", "工笔平涂分染 Shader", "Sobel 游丝勾线"],
      techSummary: "用 Blender 5.2 无头脚本生成真实筒瓦飞檐、无底面开放拱门、虬曲古树与斧劈叠石并打包水彩纹理进 GLB，前端经三通道渲染（平涂分染 + 法线深度 + 茶墨勾线与宣纸肌理）还原手绘质感。",
      capabilities: [
        "内置「江南工笔青绿庭院全园五景」（785 网格 / 78.5k 面），支持 0–5 一键分区导览",
        "默认固定俯仰 360° 水平旋转 + 自由视角开关，午后暖阳 / 清晨薄雾 / 暮色点灯三时辰切换",
        "支持门楼与临水书画轩一键屋顶透视，以及工笔勾线与宣纸水彩独立开关对照",
        "江南水韵标注实例使用程序化三维场景，提供六处景物标注与四幕导览",
        "零外部 CDN 离线运行，配套通用模板技能 gongbi-glb-sandbox 与实例技能 jiangnan-garden-glb"
      ],
      previewLinks: [
        { label: "进入全园五景", url: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/index.html" },
        { label: "进入江南水韵标注实例", url: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/index.html?instance=jiangnan-garden" },
        { label: "离线制作说明", url: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/gongbi-glb-sandbox-制作说明与技术地图.html" }
      ],
      startCommand: ".\\interactive-web\\templates\\gongbi-glb-sandbox\\scripts\\start.bat",
      readmePath: "interactive-web/templates/3D Diorama/gongbi-glb-sandbox/README.md",
      primarySkill: "gongbi-glb-sandbox",
      companionSkills: ["jiangnan-garden-glb", "impeccable", "check"],
      prompts: [
        "使用 gongbi-glb-sandbox 技能，将我上传的 2D 国风古镇插画复原为 Blender 5.2 GLB + 工笔水彩三通道 3D 沙盘，先做核心街口切片并跑通 2× 微距还原循环。",
        "使用 jiangnan-garden-glb 技能，在江南全园的「③ 曲水莲池」旁新增一座六角凉亭与拱桥石栏，重新导出 garden_full.glb 并在 Chrome 双视口验收。"
      ],
      prerequisites: "浏览器离线直开；重建或修改 3D 模型需本机 Blender 5.2.0 LTS（scripts/run_blender.bat）。"
    },
    {
      id: "hd2d-pixel-courseware",
      seal: "景",
      name: "HD-2D 像素微缩剧场",
      shortName: "HD-2D 剧场",
      slug: "hd2d-pixel-courseware",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8781,
      previewImage: "interactive-web/shared/thumbnails/hd2d-pixel-courseware.jpg",
      previewCaption: "HD-2D 像素微缩剧场实拍：真 3D 体积光影、8–12fps 定格节奏与 24×32 像素角色",
      summary: "HD-2D 像素风真三维互动微缩剧场，内置「暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘」三套可按需裁剪方案。",
      techStack: ["Three.js 真 3D", "HD-2D 体积光影", "8–12fps 定格节奏", "24×32 像素人物引擎"],
      techSummary: "以真三维几何场景承接高密度像素贴图、暖灯体积光与景深虚化，搭配 8–12fps 定格动画步进与 24×32 精细像素角色。",
      capabilities: [
        "内置暖灯微缩剧场、像素博物实验室、夜幕战术沙盘三套风格方案，可按需裁剪单套",
        "真实三维空间光影、阴影与景深，兼具复古像素审美与现代空间层次",
        "24×32 精细像素人物引擎与 8–12fps 定格动画节奏控制",
        "配套专用项目技能 hd2d-pixel-courseware 快速定制新主题"
      ],
      previewLinks: [
        { label: "立即进入", url: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/index.html" }
      ],
      startCommand: ".\\interactive-web\\templates\\hd2d-pixel-courseware\\scripts\\start.bat",
      readmePath: "interactive-web/templates/Pixel Art/hd2d-pixel-courseware/README.md",
      primarySkill: "hd2d-pixel-courseware",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 hd2d-pixel-courseware 技能，只选用“暖灯微缩剧场”方案制作一个“古代印刷工坊”互动网页，包含 3 个可点击讲解的活字印刷工位。",
        "使用 hd2d-pixel-courseware 技能的“夜幕战术沙盘”方案，搭建一个海港灯塔防务微缩沙盘并支持鸟瞰/地面/平视视角切换。"
      ],
      prerequisites: "支持 WebGL 的现代浏览器，单端口直达即开。"
    },
    {
      id: "pixel2d-lit-courseware",
      seal: "光",
      name: "2D 光照像素实验舱",
      shortName: "2D 光照像素",
      slug: "pixel2d-lit-courseware",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8783,
      previewImage: "interactive-web/shared/thumbnails/pixel2d-lit-courseware.jpg",
      previewCaption: "2D 光照像素实验舱实拍：4 通道光照教学视图与横版视差/竖井/实验舱三方案",
      summary: "面向明确指定二维像素形式的 2D 实时光照互动网页，内置横版视差、竖井光影剖面、室内多灯实验舱与 4 通道光照视图。",
      techStack: ["2D 实时光照渲染", "4 通道调试视图", "8–12fps 定格动画", "24×32 像素角色"],
      techSummary: "在纯二维像素空间内实时计算反照率、法线、光照与最终合成 4 通道视图，配合多光源拖拽与视差层次实现交互式光影演示。",
      capabilities: [
        "支持横版视差光照、竖井光影剖面、室内多灯实验舱三套方案按需选用",
        "一键切换 4 通道光照教学视图（最终合成 / 反照率 / 法线 / 光照）",
        "8–12fps 定格动画节奏与 24×32 精细像素角色互动",
        "配套专用项目技能 pixel2d-lit-courseware 按需裁剪定制"
      ],
      previewLinks: [
        { label: "立即进入", url: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/index.html" }
      ],
      startCommand: ".\\interactive-web\\templates\\pixel2d-lit-courseware\\scripts\\start.bat",
      readmePath: "interactive-web/templates/Pixel Art/pixel2d-lit-courseware/README.md",
      primarySkill: "pixel2d-lit-courseware",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 pixel2d-lit-courseware 技能（明确采用二维像素形式），只保留“室内多灯实验舱”方案，做一个三基色舞台混光互动演示页。",
        "使用 pixel2d-lit-courseware 技能的“竖井光影剖面”方案，制作地下矿洞深度照明与光衰减互动实验。"
      ],
      prerequisites: "支持 WebGL/Canvas 的现代浏览器，单端口直达即开。"
    },
    {
      id: "motion-studio",
      seal: "骨",
      name: "2D 分层骨骼动画预演台",
      shortName: "2D 骨骼动画",
      slug: "motion-studio",
      direction: "courseware",
      directionLabel: "互动网页",
      launchMode: "direct",
      supportsPortalReturn: true,
      port: 8784,
      previewImage: "interactive-web/shared/thumbnails/motion-studio.jpg",
      previewCaption: "2D 分层骨骼动画预演台实拍：双角色（玲奈/企鹅）动作、表情、眼球追踪与次级物理实时预演",
      summary: "面向 2D 分层角色动画研究方向的纯 JS + Canvas 预演台（Motion Studio v0.6.1），涵盖立绘自动拆图、PSD/PNG 层级绑定、次级物理、眼球追踪与多维自动化验收。",
      techStack: ["纯 JS + Canvas 2D", "层级骨骼与次级物理", "眼球追踪与表情图集", "单文件打包与数值验收"],
      techSummary: "通过 6 个轻量引擎模块驱动双角色分层 PNG 部件与支点层级，支持 20 段动作、18 种表情解耦组合、图层冻结、JSON 导入导出与单文件 HTML 构建。",
      capabilities: [
        "双角色（星见玲奈正面重绘 / 企鹅）单人及双人对照实时动画预演",
        "20 段动作与 18 种表情完全解耦，支持 4 种镜头、自动眨眼、口型与指针跟随视线",
        "支持图层局部旋转冻结、正面校验参考线及动作参数 JSON 导入导出",
        "附带完整 Node.js 自动拆图脚本（@napi-rs/canvas）、PSD 资产、骨架数值与栅格验收套件"
      ],
      previewLinks: [
        { label: "进入预演台", url: "interactive-web/templates/motion-studio/index.html" },
        { label: "实现文档", url: "interactive-web/templates/motion-studio/index.html?view=docs" }
      ],
      startCommand: ".\\interactive-web\\templates\\motion-studio\\scripts\\start.bat",
      readmePath: "interactive-web/templates/motion-studio/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "阅读 interactive-web/templates/motion-studio/engine/ 下的 motion.js、secondary.js 与 ocular.js，总结这套 2D 分层骨骼与次级物理绑定的核心设计。",
        "参考 interactive-web/templates/motion-studio 的 parts.json 与 swap/atlas.json 规范，为一个新的 2D 角色设计分层拆图清单与支点层级。"
      ],
      prerequisites: "现代浏览器单端口直达即开；如需重跑 Node.js 自动拆图或验收脚本，需在模板目录执行 npm install。"
    },
    {
      id: "lemo-animi-studio",
      seal: "偶",
      name: "手工材质定格动画台",
      shortName: "定格动画",
      slug: "lemo-animi-studio",
      direction: "video",
      directionLabel: "代码视频场景",
      launchMode: "service",
      port: 8777,
      previewImage: "docs/map/previews/lemo-animi-studio.jpg",
      previewCaption: "Lemo-Animi 工作台实拍：8 种手工材质样片切换与仓库外工程初始化",
      summary: "8 种固定手工材质（黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布）定格动画短片工作台，附可视化样片预览与一键工程引导。",
      techStack: ["Python 3.11–3.13", "FFmpeg", "本地引导服务 (:8777)", "透明 PNG 拍二合成"],
      techSummary: "遵循“生图负责像，代码负责动”：本地服务展示 8 套材质样本并在仓库外初始化工程，Python 引擎完成切片、锚点对齐、运镜合成、配乐拟音与 Web 审片。",
      capabilities: [
        "8 套锁定手工材质风格包与底纹纹理，支持“视频短片（主）”与“互动网页材质（辅）”双视角预览",
        "透明 PNG 动作表逐帧切片、拍二（on twos）节奏合成、镜头推拉、转场调色与字幕",
        "基于 sound.json 的真实乐器采样配乐、拟音（foley）与可选 edge-tts 旁白混音",
        "内置本地 Web 审片台（review.py）与成片前参数自检（selfcheck.py）"
      ],
      previewLinks: [
        { label: "打开工作台 (:8777)", url: "http://127.0.0.1:8777/" }
      ],
      startCommand: ".\\video\\templates\\lemo-animi-studio\\scripts\\start.bat",
      readmePath: "video/templates/lemo-animi-studio/README.md",
      primarySkill: "lemo-animi",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "用 lemo-animi 做一个 40 秒横屏的黏土定格动画短片，讲一只爱收集纽扣的刺猬在雨天找回最后一枚金纽扣的故事，工程建在 D:\\films\\hedgehog-button。",
        "参考 lemo-animi 的羊毛毡（felt）材质规范与底纹纹理，帮我为当前三维互动网页设计一套暖灯夜色雪景的材质配色方案。"
      ],
      prerequisites: "独立本地服务（端口 8777）；核心合成需 Python 3.11–3.13 与 FFmpeg，遵循 CC BY-NC 4.0，影片工程须存放在仓库外。"
    },
    {
      id: "lemo-opuscar-studio",
      seal: "影",
      name: "代码电影风格工作台",
      shortName: "99 风格电影",
      slug: "lemo-opuscar-studio",
      direction: "video",
      directionLabel: "代码视频场景",
      launchMode: "direct",
      port: 8787,
      previewImage: "docs/map/previews/lemo-opuscar-studio.jpg",
      previewCaption: "Lemo-Opuscar 工作台实拍：15 大类 99 种纯代码驱动短片风格检索与导演提示词生成",
      summary: "零视频生成模型、零素材库的 99 种纯代码驱动短片风格工作台，支持 15 大类离线检索、样片预览与导演提示词一键生成。",
      techStack: ["Canvas / WebGL / Three.js", "Python 音频 + TTS", "FFmpeg 7+", "99 种风格离线库"],
      techSummary: "纯静态工作台收录 15 大类 99 种风格与 98 张官方样片海报；成片阶段由代码逐帧渲染画面、Python 合成配乐/旁白并由 FFmpeg 封装成片。",
      capabilities: [
        "15 大类 99 种短片风格离线检索（剪辑纪实、绘画插画、速写板书、传统工艺、数据地图等）",
        "选中任意风格可配置主题、时长、画幅与输出目录，一键复制导演提示词与环境准备命令",
        "96 种风格纯代码零外部生图即可完成，支持 1920×1080 24/30fps 与竖屏定制",
        "工作台本身零依赖，单端口直达即开"
      ],
      previewLinks: [
        { label: "立即进入", url: "video/templates/lemo-opuscar-studio/index.html" }
      ],
      startCommand: ".\\video\\templates\\lemo-opuscar-studio\\scripts\\start.bat",
      readmePath: "video/templates/lemo-opuscar-studio/README.md",
      primarySkill: "lemo-opuscar",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 lemo-opuscar 技能，选用“构成主义蒙太奇（constructivist-montage）”风格制作一段 45 秒 16:9 的纯代码科普短片，工程输出到 D:\\opuscar-films\\。",
        "用 lemo-opuscar 技能的“数据地图”类别风格，把一段城市轨道交通演变数据渲染为带旁白与配乐的 60 秒横屏短片。"
      ],
      prerequisites: "工作台浏览单端口零依赖即开；渲染成片需 Node.js 20+、Python 3.11+、FFmpeg 7+，缓存与成片须放在仓库之外。"
    },
    {
      id: "aplaybox-downloader",
      seal: "载",
      name: "模之屋模型与动作下载器",
      shortName: "MMD 素材库",
      slug: "aplaybox-downloader",
      direction: "models",
      directionLabel: "3D 模型与展厅",
      launchMode: "service",
      port: 8786,
      previewImage: "docs/map/previews/aplaybox-downloader.svg",
      previewCaption: "MMD 素材库的模型、动作和作者入口示意",
      summary: "浏览模之屋模型、动作热榜和作者创作第一页，或粘贴作品链接。点击下载后补齐点赞、收藏和关注作者，可在下载任务页查看进度与历史。",
      techStack: ["Node.js", "Chrome DevTools", "原生 JavaScript"],
      techSummary: "目录和图片复用 X 盘缓存，到期后在后台更新。逐件处理用户点选的任务，复用已授权 Chrome 确认三项互动，按下载事件匹配文件并分类保存原包与任务记录。",
      capabilities: ["热榜与作者创作浏览", "模型与动作链接解析", "下载队列、进度与失败重试", "分类归档与同名保护"],
      previewLinks: [
        { label: "打开下载器 (:8786)", url: "http://127.0.0.1:8786/" },
        { label: "下载任务", url: "http://127.0.0.1:8786/#tasks" },
        { label: "离线制作说明", url: "models/templates/aplaybox-downloader/aplaybox-downloader-制作说明与技术地图.html" }
      ],
      startCommand: "cd models/templates/aplaybox-downloader; .\\start.bat",
      readmePath: "models/templates/aplaybox-downloader/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: ["检查原站模型和动作的按钮文案以及互动状态，使用本地测试文件验证保存流程。"],
      prerequisites: "Windows、X 盘、Node.js 22.4 或以上版本。请在已登录模之屋的 Chrome 允许远程调试并确认本机连接。"
    },
    {
      id: "mmd-model-viewer",
      seal: "模",
      name: "MMD 3D 角色展厅",
      shortName: "MMD 展厅",
      slug: "mmd-model-viewer",
      direction: "models",
      directionLabel: "3D 模型与展厅",
      launchMode: "service",
      port: 8765,
      previewImage: "docs/map/previews/mmd-model-viewer.jpg",
      previewCaption: "3D 角色展厅实拍：暗炭香槟金四象限工作台、角色头像与 VMD 播放条",
      summary: "暗炭香槟金 PMX / VMD 动画工作台，支持角色包快捷侧栏与中央大画廊、整包绑定、组合布景与实时切台自动保存、多演员剪辑、歌词口型、PMX 与 GLB 舞台、道具挂接、连续运镜、影棚布光及有声 MP4 输出。",
      techStack: ["Next.js", "React", "TypeScript", "Node.js", "reze-engine 0.78.0", "WebGPU", "Three.js 兼容展厅"],
      techSummary: "Reze 绘制主视口、头像、舞台和道具。自研控制器按工程时间求值演员、挂接、灯光与机位，主时钟区分音频校正、定位和自然循环，物理按 120 Hz 回跳重演。Node.js 利用 Three.js 几何运算转换静态 GLB，Three.js 渲染器仅在兼容页初始化。详见模板 docs/P0.md、P1.md 和 P2.md。",
      capabilities: [
        "模型面板打开在线模型库，按原神、绝区零、崩铁、鸣潮检索，筛选活动直链或模之屋，下载入库并选择版本加入场景",
        "模型面板加入演员和换角，视口选人并拖动，W/E/R 切换移动、旋转和等比缩放，Shift 精调，Ctrl+D 复制并错开站位，Delete 移除选中演员并保留文件，Ctrl+Z 撤销，使用右上角更多菜单保存、另存、备份和恢复工程",
        "从同一 Reze 场景提取人脸头像和特写，WebGPU 不可用时提供兼容展厅入口",
        "行式表情滑块联动右上角透明画中画特写（按 F 开关）",
        "动作面板展开时间轴，按演员裁切 VMD 片段并设置过渡。30 fps 骨骼和表情轨支持手动或自动记录、插值、撤销与重做",
        "按音乐波形定位，导入 LRC 为指定演员生成五元音口型，逐帧修正后可单独导出口型 VMD",
        "收起时间轴保留原播放条，支持变速、循环与手动骨骼 VMD 导出",
        "素材中心支持按类别去重和预览，音乐卡片可试听，详情控制进度和静音，批量导入或打开 Reze 工程包或粘贴 Gallery 作品链接并回车，再勾选素材，预览动作后替换或追加。场景面板导入一座 PMX 或静态 GLB 舞台，添加道具并挂接到演员骨骼，按局部坐标微调",
        "摄影面板记录三条运镜轨、切点和骨骼跟随，支持三分线、视场角、横滚和合成镜头 VMD 导入导出",
        "全局曝光 −1.3 EV，关闭额外 HDR、辉光和「清透」。灯光面板设置反射、三点布光和材质。摄影面板选择音乐、调色并逐帧输出横竖屏 MP4 或透明 PNG 序列",
        "更多菜单导入和导出含 PMX、贴图及动作的 Reze 场景包。完整编辑数据需保留原迁移包",
        "暗夜棚/柔光棚/轮廓光预设、右下角 3D 方向轴球三视图、纯净模式（H）与高清 PNG 抓拍"
      ],
      previewLinks: [
        { label: "打开角色展厅 (:8765)", url: "http://127.0.0.1:8765/" },
        { label: "Three.js 兼容模式", url: "http://127.0.0.1:8765/?classic" },
        { label: "离线制作说明", url: "models/templates/mmd-model-viewer/mmd-model-viewer-制作说明与技术地图.html" }
      ],
      startCommand: "cd models/templates/mmd-model-viewer; .\\scripts\\start.bat",
      readmePath: "models/templates/mmd-model-viewer/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "在 mmd-model-viewer 中新增一套“舞台逆光”影棚灯光预设，并确保在 1024px 窄屏下底部双层悬浮坞与 3D 方向轴球互不遮挡。",
        "帮我给 models/assets/mmd-library/ 里的本地 PMX 模型整理规范的 catalog.json 清单，并在 mmd-model-viewer 中验证角色头像生成与动作加载。"
      ],
      prerequisites: "Windows 本地 Node.js 服务（端口 8765）。准备 models/assets/mmd-library/ 素材，首次安装和构建后可离线使用。主编辑器需要 WebGPU。"
    },
    {
      id: "scene-blocking-studio",
      seal: "镜",
      name: "3D 分镜站位工作台",
      shortName: "3D 分镜",
      slug: "scene-blocking-studio",
      direction: "models",
      directionLabel: "3D 模型与展厅",
      launchMode: "service",
      port: 8773,
      previewImage: "docs/map/previews/scene-blocking-studio.jpg",
      previewCaption: "3D 分镜工作台实拍：多镜头列表、三维房间站位、角色姿势与 PNG 导出",
      summary: "面向视频生成与三维动画前期的多镜头站位预演台：规划机位、焦段与画幅比例，摆放骨骼角色与姿势，导出 1920 级参考图。",
      techStack: ["React 19", "TypeScript", "Vite 8", "Three.js 0.186", "Node HTTP + Vitest"],
      techSummary: "React 19 + Three.js 前端配合 Node 内置 HTTP 服务读写本地 projects/<id>/scene.json，以角色空间欧拉角（src/poses.ts）驱动语义骨骼并配自动化落地测试。",
      capabilities: [
        "多镜头深拷贝与独立保存（机位/FOV/画幅/演员位置朝向姿势独立，房间共享）",
        "内置 10 套 CC0 骨骼角色与 15 种角色空间姿势预设，自动双脚精准落地并支持左右镜像",
        "视口骨骼旋转环直接拖拽 + 滑块微调（前后/扭转/开合），兼容旧版局部空间项目自动换算",
        "按镜头设定画幅一键导出 1920 像素级构图参考 PNG，配套 npm test 语义与落地校验"
      ],
      previewLinks: [
        { label: "打开分镜工作台 (:8773)", url: "http://127.0.0.1:8773/" }
      ],
      startCommand: ".\\models\\templates\\scene-blocking-studio\\scripts\\start.bat",
      readmePath: "models/templates/scene-blocking-studio/README.md",
      primarySkill: "scene-blocking-studio",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 scene-blocking-studio 技能，在 src/poses.ts 新增“单膝跪地观察”与“举手指向远方”两套角色空间姿势预设，并跑通 npm test 全部 10 个模型的自动落地测试。",
        "使用 scene-blocking-studio 技能为房间增加可开关的“咖啡馆圆桌与双椅”道具预设，确保多镜头共享房间且支持导出 16:9 与 9:16 参考图。"
      ],
      prerequisites: "独立本地服务（端口 8773）；需 Node.js 20.19+ / 22.12+ / 24+，并按 grab3d-characters/README.md 准备本地 GLB 角色素材。"
    }
  ],
  skills: [
    {
      id: "pixelcore",
      name: "pixelcore",
      role: "像素艺术主攻技能",
      whenToUse: "制作带 2D 延迟光照的像素静帧、海报、角色设定表、像素 UI、无缝循环 GIF/MP4 或 2D 像素场景。",
      linkedTemplates: [],
      path: ".agents/skills/pixelcore/SKILL.md"
    },
    {
      id: "papercraft",
      name: "papercraft",
      role: "立体纸艺主攻技能",
      whenToUse: "制作 Three.js 真实三维立体纸艺互动网页与立体书，或通过固定时钟导出多画幅纸艺短视频。",
      linkedTemplates: ["papercraft-diorama", "popup-book"],
      path: ".agents/skills/papercraft/SKILL.md"
    },
    {
      id: "hd2d-pixel-courseware",
      name: "hd2d-pixel-courseware",
      role: "HD-2D 真 3D 像素技能",
      whenToUse: "基于暖灯微缩剧场 / 像素博物实验室 / 夜幕战术沙盘制作或按需裁剪 HD-2D 像素风真三维互动网页。",
      linkedTemplates: ["hd2d-pixel-courseware"],
      path: ".agents/skills/hd2d-pixel-courseware/SKILL.md"
    },
    {
      id: "pixel2d-lit-courseware",
      name: "pixel2d-lit-courseware",
      role: "2D 光照像素互动技能",
      whenToUse: "在明确指定二维像素形式时，制作或裁剪横版视差 / 竖井光影剖面 / 室内多灯实验舱 4 通道光照互动网页。",
      linkedTemplates: ["pixel2d-lit-courseware"],
      path: ".agents/skills/pixel2d-lit-courseware/SKILL.md"
    },
    {
      id: "lemo-animi",
      name: "lemo-animi",
      role: "手工材质定格动画技能",
      whenToUse: "用 8 种手工材质制作定格动画短片，或复用其材质规范与底纹纹理到互动网页。",
      linkedTemplates: ["lemo-animi-studio"],
      path: ".agents/skills/lemo-animi/SKILL.md"
    },
    {
      id: "lemo-opuscar",
      name: "lemo-opuscar",
      role: "99 种纯代码短片技能",
      whenToUse: "零视频生成模型，基于 Canvas / WebGL / Three.js + Python 音频 + FFmpeg 制作 15 大类 99 种纯代码驱动短片。",
      linkedTemplates: ["lemo-opuscar-studio"],
      path: ".agents/skills/lemo-opuscar/SKILL.md"
    },
    {
      id: "scene-blocking-studio",
      name: "scene-blocking-studio",
      role: "3D 分镜开发专技能",
      whenToUse: "修改 3D 分镜站位工作台的房间道具、多镜头状态、角色姿势预设、骨骼微调或本地 HTTP 服务。",
      linkedTemplates: ["scene-blocking-studio"],
      path: ".agents/skills/scene-blocking-studio/SKILL.md"
    },
    {
      id: "impeccable",
      name: "impeccable",
      role: "通用前端与视觉验收技能",
      whenToUse: "设计或重构前端界面、空间面板、互动网页与动效，执行多方案对比与 Chrome 双尺寸实测验收。",
        linkedTemplates: ["code-art-lab", "spatial-canvas-engine", "map-sandbox", "isometric-scroll", "mmd-model-viewer", "aplaybox-downloader"],
      path: ".agents/skills/impeccable/SKILL.md"
    },
    {
      id: "gongbi-glb-sandbox",
      name: "gongbi-glb-sandbox",
      role: "2D 插画 → Blender GLB 工笔 3D 沙盘通用模板技能",
      whenToUse: "将任意 2D 国风/水彩/等轴插画复原为 Blender 5.2 GLB + 工笔水彩三通道渲染的可旋转 3D 课件，并执行全景指标与 2× 微距还原循环。",
      linkedTemplates: ["gongbi-glb-sandbox"],
      path: ".agents/skills/gongbi-glb-sandbox/SKILL.md"
    },
    {
      id: "jiangnan-garden-glb",
      name: "jiangnan-garden-glb",
      role: "江南全园五景 Blender GLB 实例维护技能",
      whenToUse: "精修、扩展或复刻江南工笔青绿庭院全园五景（重檐门楼、祈福古树、九曲莲池、临水书画敞轩、垂柳鸭塘）的坐标、模型与交互。",
      linkedTemplates: ["gongbi-glb-sandbox"],
      path: ".agents/skills/jiangnan-garden-glb/SKILL.md"
    },
    {
      id: "check",
      name: "check",
      role: "通用工程与提交治理技能",
      whenToUse: "代码审查、工作区与差异核对、发布前质量检查与提交/推送前复核。",
      linkedTemplates: [],
      path: ".agents/skills/check/SKILL.md"
    }
  ],
  plannedStyles: [
    {
      id: "minecraft-voxel",
      seal: "块",
      name: "我的世界风",
      subtitle: "体素方块与 3D 沙盒建造",
      direction: "courseware",
      directionLabel: "互动网页 · 3D 体素",
      status: "待建设",
      motif: "voxel",
      summary: "基于体素网格与 InstancedMesh 构建方块地形、像素贴图材质、光照阴影与可拆解建筑模块，适合地理地貌、建筑结构与机制演示。",
      tags: ["体素网格", "InstancedMesh", "方块光影", "可拆解搭建"]
    },
    {
      id: "lego-bricks",
      seal: "积",
      name: "乐高风",
      subtitle: "颗粒积木与分步拼搭演示",
      direction: "courseware",
      directionLabel: "互动网页 · 3D 积木",
      status: "待建设",
      motif: "lego",
      summary: "还原经典圆点凸起颗粒、ABS 塑料高光与咬合缝隙，支持分步骤拼搭动画、爆炸视图拆解与小人仔交互演示。",
      tags: ["颗粒凸点", "分步拼搭动画", "ABS 塑料材质", "爆炸拆解"]
    },
    {
      id: "comic-manga",
      seal: "漫",
      name: "漫画风",
      subtitle: "赛璐珞描边与网点分镜叙事",
      direction: "courseware",
      directionLabel: "互动网页 · 漫绘分镜",
      status: "待建设",
      motif: "comic",
      summary: "结合 3D Toon Shader 赛璐珞色阶、轮廓墨线、网点半调阴影、速度线与动态分格对话框，呈现强叙事感互动漫画体验。",
      tags: ["Toon 赛璐珞", "墨线描边", "网点半调", "分镜对话框"]
    },
    {
      id: "science-discipline",
      seal: "科",
      name: "科研学科风",
      subtitle: "数理化生工程实验与科学可视化",
      direction: "courseware",
      directionLabel: "互动网页 · 科学实验",
      status: "待建设",
      motif: "science",
      summary: "面向物理、化学、生物与工程学科的严谨 3D 实验台与数据图谱风格，支持公式与坐标系联动、参数实时调节与实验现象可视化。",
      tags: ["3D 实验装置", "公式参数联动", "坐标系图谱", "严谨学术配色"]
    }
  ]
};
