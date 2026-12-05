(() => {
  'use strict';

  const library = [
    ['layout', '空间布局', [
      ['panel', '空间面板', '在一块板面上组织标题和讲解内容。'],
      ['stack', '卡片堆叠', '从叠放状态展开三张信息卡。'],
      ['group', '分组容器', '切换当前分组，查看同一组内容。'],
      ['marker', '浮动标记', '选择锚点，显示对应位置的说明。']
    ]],
    ['information', '信息表达', [
      ['comparison', '对比面板', '拖动分隔线，比较调整前后的同一指标。'],
      ['steps', '步骤面板', '按顺序查看采集、处理与回读。'],
      ['timeline', '时间轴', '选择时间点，回看同一条信号的状态。'],
      ['branch', '分支流程', '从输入节点分别查看复核或通过路径。']
    ]],
    ['media', '媒体展示', [
      ['browser', '网页窗口', '在窗口内切换本地演示内容。'],
      ['gallery', '图片画廊', '切换视图查看同一段课件实录的画面。'],
      ['device', '设备模型', '在设备正面切换实时读数和状态。'],
      ['code', '代码窗口', '切换步骤并强调相应代码片段。']
    ]],
    ['data', '结构与数据', [
      ['structure', '分解结构', '选择结构层，并查看装配顺序。'],
      ['gauge', '数据仪表', '调节输入值，对照指针、刻度与读数。'],
      ['network', '节点网络', '查看信号经过哪些节点并在哪汇聚。'],
      ['waveform', '波形组件', '按时间定位波峰与波谷，查看相应的振幅。']
    ]],
    ['presentation', '辅助展示', [
      ['magnifier', '局部放大', '移动取样位置，观察同一波形的细节。'],
      ['spotlight', '聚光强调', '在三个节点之间移动聚光区域。'],
      ['overview', '画布缩略图', '查看所有主轴面板并跳转到对应位置。'],
      ['annotation', '注释标记', '显示与节点位置对应的标注和引导线。']
    ]]
  ];

  const combinations = [
    ['layers', '组件逐层展开', '堆叠卡片分离，最终聚焦处理卡。', 'stack', ['叠放', '分离', '展开', '聚焦']],
    ['flow', '流程连接与数据流动', '三路信号依次送达，最后汇聚至结果节点。', 'network', ['显示节点', '绘制连线', '传递信号', '高亮结果']],
    ['camera', '整体到局部的镜头转换', '由全局推进到细节区，随后返回原来的构图。', 'panel', ['全局总览', '镜头推进', '查看详情', '返回总览']],
    ['assembly', '组件拆解与组合', '沿原路径拆开抽象单元、观察各层，再恢复原结构。', 'structure', ['完整结构', '分离模块', '观察结构层', '重新组装']],
    ['compare', '对比展示', '比较调整前后的处理耗时，再合成结论。', 'comparison', ['并排分栏', '揭示数值', '强调差异', '合成结论']],
    ['dashboard', '数据动态演示', '图表、仪表、结果摘要依次响应同一组样本。', 'dashboard', ['输入数据', '图表增长', '仪表更新', '结果摘要']]
  ];

  const animations = [
    ['camera', '镜头与空间', [
      ['parallax', '视差', 'stack', '三个深度层以不同幅度移动，便于比较视差。'],
      ['depth-blur', '景深模糊', 'stack', '保持中间主体清晰，逐渐弱化前后层。'],
      ['match-cut', '匹配剪辑', 'panel', '以同一标记的位置和比例衔接两个场景。'],
      ['layered-scene', '多层场景', 'stack', '依次揭示封面、处理层与结果层。']
    ]],
    ['flow', '连线与流程', [
      ['direction-flow', '方向流动', 'network', '箭头沿有向路径前进。'],
      ['node-pulse', '节点脉冲', 'network', '粒子到达后，目的节点发出一圈脉冲。'],
      ['loop', '循环路径', 'network', '箭头沿闭合路径连续运行，暂停后停在原位。']
    ]],
    ['emphasis', '重点强调', [
      ['spotlight', '聚光', 'spotlight', '聚光从信号源移动到结果节点。'],
      ['magnifier', '放大镜', 'magnifier', '圆形取样窗沿波形移动，并放大局部。'],
      ['focus-ring', '聚焦描边', 'spotlight', '描边跟随当前目标并逐渐收紧。'],
      ['highlight-sweep', '扫光', 'spotlight', '高亮扫过内容后恢复原状态。'],
      ['annotation-pop', '注释弹出', 'annotation', '播放时在指定节点旁显示注释。'],
      ['cursor', '指针演示', 'spotlight', '指针移动到目标，点击后拖到另一个位置。'],
      ['dim', '背景压暗', 'spotlight', '压暗背景区域，保留当前主体。']
    ]],
    ['structure', '三维物体与结构', [
      ['explode', '爆炸图', 'structure', '结构从原位分离，随后沿原路径恢复。'],
      ['assemble', '零件装配', 'structure', '零件依次对齐并落在定位点。'],
      ['rotate', '单体旋转', 'structure', '地面和平视可观察模块旋转和复位。'],
      ['separate', '结构层分离', 'structure', '分层后可单独选中观察其中一层。'],
      ['section', '剖面', 'structure', '在同一位置切换外壳与内部剖面。'],
      ['transform', '物体变形', 'structure', '同一个模块连续改变比例后回到初始外形。'],
      ['orbit', '环绕', 'structure', '多个标记沿轨道围绕中心模块运动。'],
      ['dimensions', '尺寸线', 'structure', '尺寸线连接模块几何的两端，并随投影缩放。']
    ]],
    ['data', '数据与动态效果', [
      ['count', '数值滚动', 'dashboard', '读数从零增加到数据的精确终值。'],
      ['bars', '柱高增长', 'dashboard', '每根柱按各自数值增长。'],
      ['ring', '环形进度', 'dashboard', '圆弧与中间的百分数同步。'],
      ['line', '折线绘制', 'dashboard', '折线按样本时间依次绘制。'],
      ['wave', '波形', 'waveform', '以时间和振幅刻度查看逐段呈现的样本。'],
      ['stream', '数据流', 'network', '带数据值的标记沿路径抵达终点。'],
      ['heatmap', '热力图', 'dashboard', '格子的色阶随数值变化，图例给出读数范围。'],
      ['gauge', '仪表指针', 'gauge', '指针、读数和固定刻度同步。'],
      ['cards', '动态数据卡', 'dashboard', '更新选定字段，其他数据保持原样。']
    ]]
  ];

  // 平面坐标以演示区宽深为单位，组件高度使用场景单位。
  const palette = ['#a6d4c3', '#e9bd83', '#b9b4db'];
  const slotRows = [.24, .50, .76];
  const cards = slotRows.map((x, i) => ({
    id: 'card-' + i, label: ['采集卡', '处理卡', '核验卡'][i], color: palette[i],
    start: [x, .30, .13], slot: [x, .73, .13], size: [.22, .24, .21], axis: 'plane'
  }));
  const layers = [0, 1, 2].map(i => ({
    id: 'layer-' + i, label: ['底板', '电路层', '保护盖'][i], color: palette[i],
    start: [.5, .69, .26 + i * .80], slot: [.5, .69, .24 + i * .26],
    size: [.38 - i * .027, .18, .19], widthMm: [100, 93, 86][i], axis: 'vertical'
  }));
  const nodes = [0, 1, 2].flatMap(i => {
    const z = [.20, .50, .80][i];
    return [
      { id: 'plug-' + i, label: '接头 ' + (i + 1), color: palette[i],
        start: [.23, z, .19], slot: [.36, z, .19], size: [.09, .14, .29], axis: 'plane', port: 'node-' + i },
      { id: 'node-' + i, label: ['采集', '处理', '核验'][i], color: palette[i],
        start: [.51, z, .25], size: [.23, .24, .44] }
    ];
  });
  const network = [
    { id: 'source', label: '输入', color: '#bbdbcf', start: [.11, .50, .24], size: [.14, .23, .42] },
    ...nodes,
    { id: 'result', label: '汇聚', color: '#bbdbcf', start: [.86, .50, .24], size: [.17, .25, .42] }
  ];
  const devices = [
    { id: 'receiver', label: '接收器', color: '#9bcbb9', start: [.26, .46, .30],
      slot: [.72, .54, .30], size: [.27, .38, .54], axis: 'plane' }
  ];

  window.SPATIAL_VISUAL_LESSONS = {
    spatial: {
      stack: { objects: cards },
      structure: { objects: layers },
      network: { objects: network, paths: [0, 1, 2].map(i => ['source', 'plug-' + i, 'node-' + i, 'result']) },
      device: { objects: devices }
    },
    library,
    combinations,
    animations,
    panels: [
      ['visual-library', 'visualLibraryPanel', '视觉组件库', 69.6, '五类组件，可逐项操作'],
      ['visual-combinations', 'visualCombinationsPanel', '组合演示', 87.6, '六段连续演示'],
      ['visual-animations', 'visualAnimationsPanel', '动画补齐', 105.6, '镜头、流程、强调、结构和数据']
    ],
    animationSamples: [16, 27, 44, 39, 64, 59, 82, 91],
    sample: {
      title: '三路信号汇聚',
      labels: ['采集', '处理', '核验'],
      detail: ['接收输入并标记时间', '对齐三个分支的数据', '确认所有数据已到达'],
      samples: [22, 39, 31, 58, 49, 72, 78, 86],
      compare: [480, 320],
      snippets: ['read(input, timestamp)', 'align(channelA, channelB, channelC)', 'publish(result)']
    }
  };
})();
