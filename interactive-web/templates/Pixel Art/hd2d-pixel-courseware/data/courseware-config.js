window.HD2D_COURSEWARE_DATA = {
  scenes: {
    theater: {
      id: 'theater',
      shortLabel: '方案 A · 暖灯剧场',
      title: '暖灯微缩剧场 · 黄昏灯塔与山谷驿站',
      theme: 'theme-theater',
      defaultView: 'bird',
      views: {
        bird:   { pos: [12.8, 9.8, 14.8], target: [0, 1.8, 0] },
        ground: { pos: [3.2, 3.2, 8.8],   target: [0.4, 2.0, -0.4] },
        eye:    { pos: [-5.8, 2.5, 5.2],  target: [2.4, 2.6, -1.0] }
      },
      steps: [
        {
          title: '1. 微缩空间导览',
          tag: 'STEP 01 · 真实 3D 像素沙盘',
          text: '以 Three.js 真实三维坐标构建石台、水渠、木桥与石砖灯塔，所有表面采用 Nearest 像素纹理与实时阴影贴图，拖动可从任意角度验证空间遮挡。',
          view: 'bird',
          mood: 'dusk',
          metrics: [['像素内部分辨率', '640×360'], ['角色动画', '8fps 定格']]
        },
        {
          title: '2. 光学与阴影投射',
          tag: 'STEP 02 · 光源与体积光束',
          text: '灯塔顶层暖光源与旋转体积光束随定格节拍扫描山谷，桥头提灯与学者随身提灯在真实三维石壁和桥面上实时投射动态光照与软阴影。',
          view: 'ground',
          mood: 'dusk',
          metrics: [['动态光源数', '3 组点光源'], ['光束周期', '定格步进']]
        },
        {
          title: '3. 昼夜光照切换',
          tag: 'STEP 03 · 深夜与晨光对比',
          text: '切换昼夜光照预设后，环境色温与阴影方向实时变化：深夜模式下灯塔与驿站暖窗成为视觉锚点，直观展示主光与局部补光关系。',
          view: 'bird',
          mood: 'night',
          metrics: [['当前时段', '深夜灯火'], ['环境色温', '冷靛 / 暖琥珀']]
        },
        {
          title: '4. 角色漫游实验',
          tag: 'STEP 04 · 24×32 定格角色',
          text: '切至平视视角近距离观察提灯学者与山谷向导：24×32 精细像素立牌以 8fps 定格步进完成 6 帧行走与 4 帧呼吸，按 A / D 可控制学者沿木桥往返探索。',
          view: 'eye',
          mood: 'dusk',
          metrics: [['人物规格', '24×32 × 6帧'], ['操控方式', 'A / D 或自动']]
        }
      ]
    },
    museum: {
      id: 'museum',
      shortLabel: '方案 B · 博物实验室',
      title: '像素博物实验室 · 三维水循环与地层剖面',
      theme: 'theme-museum',
      defaultView: 'bird',
      views: {
        bird:   { pos: [14.2, 11.6, 14.5], target: [0.2, 1.9, 0] },
        ground: { pos: [9.8, 3.8, 10.2],   target: [0, 1.8, 0] },
        eye:    { pos: [0.2, 2.2, 12.6],   target: [0, 2.0, 0] }
      },
      steps: [
        {
          title: '1. 地表蒸发与云层',
          tag: 'STEP 01 · 太阳辐射与水汽抬升',
          text: '日间直射光照射像素湖面，暖橙色蒸发水汽粒子以定格步进垂直抬升并汇聚为悬浮立体像素云层。',
          view: 'bird',
          explode: 0.15,
          mood: 'day',
          metrics: [['分层展开', '15%'], ['粒子节拍', '8fps 定格']]
        },
        {
          title: '2. 地形降雨与下渗',
          tag: 'STEP 02 · 迎风坡降水',
          text: '云层下方形成定格像素雨丝，雨水沿阶梯山坡汇入溪流与湖泊，并开始向下渗入表土层。',
          view: 'ground',
          explode: 0.45,
          mood: 'day',
          metrics: [['分层展开', '45%'], ['观测视角', '地面近景']]
        },
        {
          title: '3. 含水层三维剖面',
          tag: 'STEP 03 · 爆炸分层解剖',
          text: '沿 Y 轴平滑展开表土层、半透明青色透水含水层与深灰玄武岩基岩层，便于从平视和鸟瞰多角度观察地层垂直遮挡与蓄水结构。',
          view: 'eye',
          explode: 0.85,
          mood: 'day',
          metrics: [['分层展开', '85%'], ['地质层数', '4 层 3D 体素']]
        },
        {
          title: '4. 昼夜径流闭环',
          tag: 'STEP 04 · 完整水循环复盘',
          text: '可在底部随时拖动「分层展开」滑杆或切换日间/黄昏光照，结合地质勘探员比例尺观察完整的水循环三维闭环。',
          view: 'bird',
          explode: 0.55,
          mood: 'dusk',
          metrics: [['光照模式', '黄昏对照'], ['互动控件', '实时剖面滑杆']]
        }
      ]
    },
    tactical: {
      id: 'tactical',
      shortLabel: '方案 C · 战术沙盘',
      title: '夜幕像素战术沙盘 · 微城能源光网推演',
      theme: 'theme-tactical',
      defaultView: 'bird',
      views: {
        bird:   { pos: [14.5, 13.0, 14.5], target: [0, 1.0, 0] },
        ground: { pos: [8.4, 4.4, 10.6],   target: [0, 1.8, 0] },
        eye:    { pos: [-7.2, 2.8, 7.6],   target: [0.4, 2.2, 0] }
      },
      steps: [
        {
          title: '1. 初始布防与中枢',
          tag: 'PHASE 01 · 中央能源塔启动',
          text: '深靛夜幕网格地台上建立 6 座三维像素建筑街区与中央能源中枢塔，光网巡检员沿街区巡检初始节点。',
          view: 'bird',
          activeRoutes: 1,
          metrics: [['连通支路', '1 / 4'], ['推演阶段', '初始布防']]
        },
        {
          title: '2. 主干光网连通',
          tag: 'PHASE 02 · 三维弧形能量流',
          text: '中央塔向西北、东北与东南三处节点架起跨越三维屋顶的弧形光网路径，脉冲能量粒子按定格节拍沿空间曲线传输。',
          view: 'bird',
          activeRoutes: 3,
          metrics: [['连通支路', '3 / 4'], ['脉冲节奏', '8fps 定格']]
        },
        {
          title: '3. 峰值负载调度',
          tag: 'PHASE 03 · 街区地面核查',
          text: '切至街区地面视角查看全部 4 条支路满载运行：青色主干与琥珀色备用回路协同调度，建筑像素窗格同步点亮。',
          view: 'ground',
          activeRoutes: 4,
          metrics: [['连通支路', '4 / 4'], ['负载状态', '双色冗余']]
        },
        {
          title: '4. 节点平视复盘',
          tag: 'PHASE 04 · 巡检与全局复盘',
          text: '平视视角可清晰检验三维建筑遮挡、空中路径高度与左下角等距迷你雷达的实时联动。',
          view: 'eye',
          activeRoutes: 4,
          metrics: [['迷你雷达', '实时同步'], ['巡检单位', '2 名定格角色']]
        }
      ]
    }
  }
};
