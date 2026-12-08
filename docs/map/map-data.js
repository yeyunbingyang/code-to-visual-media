window.PROJECT_MAP_DATA = {
  updatedAt: "2026-12-08",
  mapPort: 8770,
  directions: [
    { id: "all", label: "全部模板" },
    { id: "images", label: "图片与图形", readme: "images/README.md" },
    { id: "courseware", label: "可视化课件", readme: "courseware/README.md" },
    { id: "video", label: "代码视频场景", readme: "video/README.md" },
    { id: "models", label: "3D 模型与展厅", readme: "models/README.md" }
  ],
  intents: [
    { id: "intent-pixel-sketch", label: "像素画 / 手绘流程图", templateId: "code-art-lab" },
    { id: "intent-pixelcore", label: "2D 光照像素海报与循环动效", templateId: "pixelcore-studio" },
    { id: "intent-spatial", label: "三维空间知识画布课件", templateId: "spatial-canvas-engine" },
    { id: "intent-papercraft", label: "立体纸艺微缩课件 / 短视频", templateId: "papercraft-diorama" },
    { id: "intent-stopmotion", label: "8 种手工材质定格动画", templateId: "lemo-animi-studio" },
    { id: "intent-opuscar", label: "99 种纯代码驱动短片风格", templateId: "lemo-opuscar-studio" },
    { id: "intent-mmd", label: "PMX / VMD 本地 3D 角色展厅", templateId: "mmd-model-viewer" },
    { id: "intent-blocking", label: "多镜头 3D 分镜站位预演", templateId: "scene-blocking-studio" }
  ],
  templates: [
    {
      id: "code-art-lab",
      name: "代码绘画实验室",
      shortName: "代码绘画",
      slug: "code-art-lab",
      direction: "images",
      directionLabel: "图片与图形",
      port: 8771,
      previewImage: "docs/map/previews/code-art-lab.jpg",
      previewCaption: "灯塔像素画实拍：Canvas 2D 位图与 SVG 矢量双渲染实时对照",
      summary: "用结构化 JSON 数据渲染高清晰像素画与可调笔触手绘流程图，同一份数据对照 Canvas / SVG 渲染并无损导出。",
      techStack: ["原生 HTML / ES JS", "Canvas 2D", "SVG 矢量", "JSON 数据驱动"],
      techSummary: "零构建纯静态前端，通过本地 HTTP 加载像素矩阵（lighthouse.json）与节点连线（workflow.json），以固定随机种子生成确定性手绘路径。",
      capabilities: [
        "Canvas 2D 位图与 SVG 矢量双管线并排预览对照",
        "预览倍数自由缩放，导出保持逻辑像素尺寸与透明背景 PNG",
        "基于节点行列布局、粗糙度与随机种子复现一致的可编辑 SVG",
        "无需安装任何前端依赖，开箱即用"
      ],
      previewLinks: [
        { label: "像素画实验", url: "http://127.0.0.1:8771/pixel.html" },
        { label: "手绘流程图", url: "http://127.0.0.1:8771/sketch.html" }
      ],
      startCommand: "py -m http.server 8771 --bind 127.0.0.1 -d images/templates/code-art-lab",
      readmePath: "images/templates/code-art-lab/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "基于 images/templates/code-art-lab 的像素矩阵格式，生成一份 32×32 的“太空望远镜”像素画 JSON，并在 pixel.html 中支持切换预览与导出透明 PNG。",
        "参照 images/templates/code-art-lab/workflow.json，把“代码到视觉媒体四阶段工作流”写成新的手绘流程图数据，并检查节点文字与连线无重叠。"
      ],
      prerequisites: "仅需 Python 3 与现代浏览器，无 npm 依赖。"
    },
    {
      id: "pixelcore-studio",
      name: "像素光照工作台模板",
      shortName: "像素光照",
      slug: "pixelcore-studio",
      direction: "images",
      directionLabel: "图片与图形",
      port: 8779,
      previewImage: "docs/map/previews/pixelcore-studio.jpg",
      previewCaption: "WebGL2 延迟 2D 光照实拍：分层深度、砖墙法线与暖黄路灯投影",
      summary: "零依赖 WebGL2 程序化分层光照像素艺术起步模板，主攻像素静帧、海报、角色设定表、像素 UI 与无缝循环动画。",
      techStack: ["WebGL2", "Web Audio", "146 个 ES 模块", "Node ≥ 22 + FFmpeg"],
      techSummary: "内置零依赖 WebGL2 延迟 2D 光照引擎，以“深度平面 + 形状/法线/材质表面 + 实时投影 + 调色板量化 + 固定步长运动算子”组合出可复现像素帧。",
      capabilities: [
        "实时 2D 延迟光照、阴影投射与 final / albedo / normal / light 四通道质检",
        "脚手架一键派生 still / loop / film / game / character / ui 六类独立工程",
        "固定步长录制无缝循环 GIF / MP4，自动校验首尾帧接缝（record.mjs --check）",
        "内置程序化 Web Audio 像素风合成音效，浏览器预览完全离线零 CDN"
      ],
      previewLinks: [
        { label: "打开主预览", url: "http://127.0.0.1:8779/" }
      ],
      startCommand: ".\\images\\templates\\pixelcore-studio\\scripts\\start.bat",
      readmePath: "images/templates/pixelcore-studio/README.md",
      primarySkill: "pixelcore",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 pixelcore 技能，在 D:\\pixel-works\\dusk-station 创建一个 480×270 的雨夜车站无缝循环像素动画，带暖黄路灯投影与水面反光，输出四通道质检图与 4 秒循环 MP4。",
        "用 pixelcore 技能做一个 270×480 的竖版复古灯塔像素海报（still），采用黄昏暖橙配深海青调色板，输出到仓库外目录。"
      ],
      prerequisites: "浏览器预览零依赖；无头截帧与录制需 Node.js ≥ 22、本机 Chrome 与 FFmpeg；派生工程与导出产物须输出到仓库之外。"
    },
    {
      id: "spatial-canvas-engine",
      name: "空间画布课件引擎",
      shortName: "空间课件",
      slug: "spatial-canvas-engine",
      direction: "courseware",
      directionLabel: "可视化课件",
      port: 8769,
      previewImage: "docs/map/previews/spatial-canvas-engine.jpg",
      previewCaption: "空间画布实拍：三维知识面板、主线关系与鸟瞰/地面/平视视角岛",
      summary: "在真实三维空间中组织知识展板、讲解主线、面板内分支步骤与三维力学立体书实验模型，支持三模式与多视角切换。",
      techStack: ["Three.js (CDN)", "原生 HTML / ES JS", "JS Schema 数据驱动", "多主题 CSS"],
      techSummary: "将共用渲染/交互逻辑（app/）与章节、面板、空间坐标配置（data/courseware-data.js）分离，内置三套界面主题并支持 prefers-reduced-motion。",
      capabilities: [
        "总览（0）与鸟瞰/地面/平视（3/2/1）平滑补间视角，支持平移、环视、缩放与双击聚焦",
        "浏览（悬浮目录）、课件（主线+分支底栏）、沉浸（专注三维视口）三模式自由切换",
        "右侧「组件详情」抽屉（快捷键 I）同步展示结构、技术、动画、交互四维说明",
        "支持面板内嵌真实三维交互实验模型、本地多媒体视频与纹理档案"
      ],
      previewLinks: [
        { label: "打开空间课件", url: "http://127.0.0.1:8769/" }
      ],
      startCommand: ".\\courseware\\templates\\spatial-canvas-engine\\scripts\\start.bat",
      readmePath: "courseware/templates/spatial-canvas-engine/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "基于 spatial-canvas-engine，在 data/courseware-data.js 新增一块“光学棱镜折射”三维实验面板，用真实 3D 几何体表现入射光与色散角度，并在鸟瞰/地面/平视三种视角下验收。",
        "用 impeccable 技能检查 spatial-canvas-engine 在 1024px 窄屏下的顶部胶囊岛与组件详情间距，优化后用 Chrome 双尺寸截图验收。"
      ],
      prerequisites: "支持 WebGL 的现代浏览器，首次预览需联网加载 jsDelivr Three.js CDN。"
    },
    {
      id: "papercraft-diorama",
      name: "立体纸艺交互课件模板",
      shortName: "立体纸艺",
      slug: "papercraft-diorama",
      direction: "courseware",
      directionLabel: "可视化课件",
      port: 8775,
      previewImage: "docs/map/previews/papercraft-diorama.jpg",
      previewCaption: "立体纸艺样片：有厚度卡纸折痕铰链、彩色软阴影与移轴微距镜头",
      summary: "基于 Three.js 构建印刷卡纸厚度、折痕铰链、世界色温软阴影与移轴微距镜头的立体书微缩世界，可交互漫游亦可导出视频。",
      techStack: ["Three.js r187", "papercraft 核心库", "Playwright + Chrome", "FFmpeg"],
      techSummary: "通过 importmap 加载 Three.js 与内置 lib/ 纸艺库，harness.js 提供固定三维底座、光照时段预设与固定时钟挂钩；定制学科课件时重写 scene.js。",
      capabilities: [
        "交叉卡、折盒、棱柱、扇形、平台等参数化纸艺结构族（structures.html 可对照）",
        "URL 参数即时切换 ?still / ?roam / ?mood=golden|dusk|night / ?aspect=9:16",
        "WASD/方向键漫游、点击折叠展开弹簧铰链与合成纸艺翻页音效",
        "配合 capture.py 按固定时钟渲染 16:9 / 9:16 竖屏高清静帧与带音效 MP4"
      ],
      previewLinks: [
        { label: "主交互场景", url: "http://127.0.0.1:8775/" },
        { label: "纸艺结构样例", url: "http://127.0.0.1:8775/structures.html" }
      ],
      startCommand: ".\\courseware\\templates\\papercraft-diorama\\scripts\\start.bat",
      readmePath: "courseware/templates/papercraft-diorama/README.md",
      primarySkill: "papercraft",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 papercraft 技能，基于 courseware/templates/papercraft-diorama 制作一个“古代水运仪象台”立体纸艺交互课件，包含可点击展开的分层纸卡，并支持黄昏光照切换。",
        "使用 papercraft 技能把当前纸艺微缩场景按 9:16 竖屏、8 秒时间轴渲染为带纸艺音效的演示短视频，输出到 D:\\papercraft-out\\。"
      ],
      prerequisites: "浏览器预览需联网加载 Three.js CDN；capture.py 导出需 Python（numpy/Pillow/Playwright）、Chrome 与 FFmpeg，输出目录须在仓库外。"
    },
    {
      id: "lemo-animi-studio",
      name: "定格动画视频工作台",
      shortName: "定格动画",
      slug: "lemo-animi-studio",
      direction: "video",
      directionLabel: "代码视频场景",
      port: 8777,
      previewImage: "docs/map/previews/lemo-animi-studio.jpg",
      previewCaption: "Lemo-Animi 工作台实拍：8 种手工材质样片切换与仓库外工程初始化",
      summary: "8 种固定手工材质（黏土/纸艺/铁皮/羊毛毡/纸箱/木偶/钩织/拼布）定格动画短片工作台，附可视化样片预览与一键工程引导。",
      techStack: ["Python 3.11–3.13", "FFmpeg", "本地引导服务 (8777)", "透明 PNG 拍二合成"],
      techSummary: "遵循“生图负责像，代码负责动”：可视化引导页展示 8 套材质样本并在仓库外初始化工程，Python 引擎完成切片、锚点对齐、运镜合成、配乐拟音与 Web 审片。",
      capabilities: [
        "8 套锁定手工材质风格包与底纹纹理，支持“视频短片（主）”与“课件材质（辅）”双视角预览",
        "透明 PNG 动作表逐帧切片、拍二（on twos）节奏合成、镜头推拉、转场调色与字幕",
        "基于 sound.json 的真实乐器采样配乐、拟音（foley）与可选 edge-tts 旁白混音",
        "内置本地 Web 审片台（review.py）与成片前参数自检（selfcheck.py）"
      ],
      previewLinks: [
        { label: "打开工作台引导页", url: "http://127.0.0.1:8777/" }
      ],
      startCommand: ".\\video\\templates\\lemo-animi-studio\\scripts\\start.bat",
      readmePath: "video/templates/lemo-animi-studio/README.md",
      primarySkill: "lemo-animi",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "用 lemo-animi 做一个 40 秒横屏的黏土定格动画短片，讲一只爱收集纽扣的刺猬在雨天找回最后一枚金纽扣的故事，工程建在 D:\\films\\hedgehog-button。",
        "参考 lemo-animi 的羊毛毡（felt）材质规范与底纹纹理，帮我为当前三维课件设计一套暖灯夜色雪景的材质配色方案。"
      ],
      prerequisites: "核心脚本需 Python 3.11–3.13 与 FFmpeg；完整配乐采样约 1.7 GB；遵循 CC BY-NC 4.0，影片工程与成片须存放在仓库外。"
    },
    {
      id: "lemo-opuscar-studio",
      name: "代码电影风格工作台",
      shortName: "99 种代码短片",
      slug: "lemo-opuscar-studio",
      direction: "video",
      directionLabel: "代码视频场景",
      port: 8787,
      previewImage: "docs/map/previews/lemo-opuscar-studio.jpg",
      previewCaption: "Lemo-Opuscar 工作台实拍：15 大类 99 种纯代码短片风格联系表与导演提示词生成器",
      summary: "15 大类 99 种纯代码驱动短片风格检索与导演提示词工作台，零视频模型、全流程代码渲染与配乐混音。",
      techStack: ["Canvas / WebGL / Three.js", "Playwright 逐帧渲染", "Python 音频 + FFmpeg", "纯静态工作台 (8787)"],
      techSummary: "工作台离线展示 99 种风格联系表与导演提示词生成器；制片时由 lemo-opuscar 技能将上游风格库稀疏克隆至仓库外（~/lemo-opuscar）并驱动逐帧渲染与混音。",
      capabilities: [
        "15 大类 99 种风格即时搜索与分类筛选，含 98 张官方样片缩略海报与 ✦ 需生图标记",
        "一键生成包含风格 slug、主题、时长、画幅、分镜/配音/配乐与仓库外路径的导演提示词",
        "支持基于库内风格改造成专属品牌风格，或从空白创建新风格（~/lemo-my-styles/）",
        "配套 setup.sh 一键管理仓库外风格库与 core / voice / music 分层依赖"
      ],
      previewLinks: [
        { label: "打开 99 风格工作台", url: "http://127.0.0.1:8787/" }
      ],
      startCommand: ".\\video\\templates\\lemo-opuscar-studio\\scripts\\start.bat",
      readmePath: "video/templates/lemo-opuscar-studio/README.md",
      primarySkill: "lemo-opuscar",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 lemo-opuscar 技能，采用「水彩笔刷 / Watercolor Brush」（watercolor）风格，制作一支 45 秒横屏纯代码短片，先看分镜，工程输出到 D:\\films\\tea-watercolor。",
        "使用 lemo-opuscar 技能，用「产品拆解 / Exploded Teardown」（teardown）风格做一支 40 秒机械键盘结构解说短片，工程建在 D:\\films\\keyboard-teardown。"
      ],
      prerequisites: "工作台预览零依赖；实际制片需 Node.js 20+、FFmpeg 7+ 与 Python 3.11+（或 uv）；风格库缓存与成片须存放在仓库之外。"
    },
    {
      id: "mmd-model-viewer",
      name: "MMD 模型预览器",
      shortName: "MMD 展厅",
      slug: "mmd-model-viewer",
      direction: "models",
      directionLabel: "3D 模型与展厅",
      port: 8765,
      previewImage: "docs/map/previews/mmd-model-viewer.jpg",
      previewCaption: "3D 角色展厅实拍：暗炭香槟金四象限工作台、角色头像与 VMD 播放条",
      summary: "暗炭香槟金四象限悬浮工作台风格的本地 PMX / VMD 3D 角色展厅，支持头像网格、表情特写画中画、骨骼关键帧与摄影抓拍。",
      techStack: ["Vite 6", "Three.js 0.160", "MMDLoader", "完全离线运行"],
      techSummary: "本地 Vite 应用通过 vite.config.js 将 /models/* 映射到 MODELS_DIR 或共享素材库 models/assets/mmd-library/，读取 catalog.json 离线渲染 PMX 与 VMD。",
      capabilities: [
        "首次载入自动用正交人脸镜头离屏截取真实 3D 头像并缓存至 localStorage",
        "行式表情滑块联动右上角透明画中画特写（按 F 开关）",
        "支持临时导入本地 .vmd 试播、0.25x–1.5x 倍速拖拽，以及 30fps 骨骼关键帧编辑与 VMD 导出",
        "暗夜棚/柔光棚/轮廓光预设、右下角 3D 方向轴球三视图、纯净模式（H）与高清 PNG 抓拍"
      ],
      previewLinks: [
        { label: "打开角色展厅", url: "http://127.0.0.1:8765/" }
      ],
      startCommand: "cd models/templates/mmd-model-viewer; npm run dev",
      readmePath: "models/templates/mmd-model-viewer/README.md",
      primarySkill: "impeccable",
      companionSkills: ["check"],
      prompts: [
        "在 mmd-model-viewer 中新增一套“舞台逆光”影棚灯光预设，并确保在 1024px 窄屏下底部双层悬浮坞与 3D 方向轴球互不遮挡。",
        "帮我给 models/assets/mmd-library/ 里的本地 PMX 模型整理规范的 catalog.json 清单，并在 mmd-model-viewer 中验证角色头像生成与动作加载。"
      ],
      prerequisites: "需 Node.js 环境，首次运行前执行 npm install，并将 PMX/VMD 素材放入 models/assets/mmd-library/（不入库）。"
    },
    {
      id: "scene-blocking-studio",
      name: "3D 分镜站位工作台",
      shortName: "3D 分镜",
      slug: "scene-blocking-studio",
      direction: "models",
      directionLabel: "3D 模型与展厅",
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
        { label: "打开分镜工作台", url: "http://127.0.0.1:8773/" }
      ],
      startCommand: ".\\models\\templates\\scene-blocking-studio\\scripts\\start.bat",
      readmePath: "models/templates/scene-blocking-studio/README.md",
      primarySkill: "scene-blocking-studio",
      companionSkills: ["impeccable", "check"],
      prompts: [
        "使用 scene-blocking-studio 技能，在 src/poses.ts 新增“单膝跪地观察”与“举手指向远方”两套角色空间姿势预设，并跑通 npm test 全部 10 个模型的自动落地测试。",
        "使用 scene-blocking-studio 技能为房间增加可开关的“咖啡馆圆桌与双椅”道具预设，确保多镜头共享房间且支持导出 16:9 与 9:16 参考图。"
      ],
      prerequisites: "需 Node.js 20.19+ / 22.12+ / 24+；首次需按 grab3d-characters/README.md 准备本地 GLB 角色素材并执行 setup。"
    }
  ],
  skills: [
    {
      id: "pixelcore",
      name: "pixelcore",
      role: "像素艺术主攻技能",
      whenToUse: "制作带 2D 延迟光照的像素静帧、海报、角色设定表、像素 UI、无缝循环 GIF/MP4 或 2D 像素场景。",
      linkedTemplates: ["pixelcore-studio"],
      path: ".agents/skills/pixelcore/SKILL.md"
    },
    {
      id: "papercraft",
      name: "papercraft",
      role: "立体纸艺主攻技能",
      whenToUse: "制作 Three.js 真实三维立体纸艺交互课件，或通过固定时钟导出多画幅纸艺短视频。",
      linkedTemplates: ["papercraft-diorama"],
      path: ".agents/skills/papercraft/SKILL.md"
    },
    {
      id: "lemo-animi",
      name: "lemo-animi",
      role: "定格动画主攻技能",
      whenToUse: "用 8 种手工材质制作定格动画短片，或复用其材质规范与底纹纹理到交互课件。",
      linkedTemplates: ["lemo-animi-studio"],
      path: ".agents/skills/lemo-animi/SKILL.md"
    },
    {
      id: "lemo-opuscar",
      name: "lemo-opuscar",
      role: "纯代码短片主攻技能",
      whenToUse: "用纯代码（Canvas / WebGL / Three.js + Python 音频 + FFmpeg）制作 99 种风格短片、数据/档案纪实或自建专属风格。",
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
      whenToUse: "设计或重构前端界面、空间面板、动效与排版，执行多方案对比与 Chrome 双尺寸实测验收。",
      linkedTemplates: ["code-art-lab", "spatial-canvas-engine", "mmd-model-viewer"],
      path: ".agents/skills/impeccable/SKILL.md"
    },
    {
      id: "check",
      name: "check",
      role: "通用工程与提交治理技能",
      whenToUse: "代码审查、工作区与差异核对、发布前质量检查与提交/推送前复核。",
      linkedTemplates: [],
      path: ".agents/skills/check/SKILL.md"
    }
  ]
};
