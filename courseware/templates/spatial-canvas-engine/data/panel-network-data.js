/* Spatial Canvas Engine · Panel Object & Connector Control Template Data | Spec v1.1 */
(function(global) {
'use strict';

const PANEL_SYSTEM_SPEC = {
  templateId: 'TEMPLATE-PANEL-NETWORK-001',
  navigation: {
    mainline: ['P01', 'P02', 'P03', 'P04', 'P05']
  },
  models: [
    {
      id: 'MODEL-MAINLINE',
      type: 'linear',
      scopeId: 'TEMPLATE-PANEL-NETWORK-001',
      label: '一级线性主线',
      layoutConfig: { axis: 'x', gap: 11.5 }
    },
    {
      id: 'MODEL-P01-FISHBONE',
      type: 'tree',
      scopeId: 'P01',
      label: '原因归因分支',
      layoutConfig: { direction: 'forward', manualPositions: true }
    },
    {
      id: 'MODEL-P02-MINDMAP',
      type: 'mind-map',
      scopeId: 'P02',
      label: '知识放射拆解',
      layoutConfig: { mode: 'radial', manualPositions: true }
    },
    {
      id: 'MODEL-P03-FLOW',
      type: 'flow',
      scopeId: 'P03',
      label: '流程分支与汇合',
      layoutConfig: { direction: 'forward', manualPositions: true }
    },
    {
      id: 'MODEL-P04-PARALLEL',
      type: 'parallel',
      scopeId: 'P04',
      label: '多方案并列轨道',
      layoutConfig: { tracks: 2, manualPositions: true }
    },
    {
      id: 'MODEL-P05-TIMELINE',
      type: 'timeline',
      scopeId: 'P05',
      label: '演进里程碑复盘',
      layoutConfig: { axis: 'x', manualPositions: true }
    }
  ],
  panels: [
    // ---------- P01: 问题诊断（内置 3D 鱼骨图） ----------
    {
      id: 'P01',
      code: '01',
      title: '问题诊断',
      subtitle: '鱼骨图 · 原因溯源',
      summary: '从核心结果反向拆解人、流程、结构与工具四类潜在原因；点击带钻入标记的原因节点直接展开二级剖析面板。',
      tags: ['一级主线', '鱼骨图', 'linkedPanelId'],
      parentId: null,
      level: 1,
      mainlineOrder: 1,
      modelId: 'MODEL-MAINLINE',
      accent: '#9e2a22',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: -23, y: 0.12, z: -2.5 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 8.4, height: 5.4, depth: 0.24 },
      componentIds: ['fishbone-core'],
      diagramSpec: {
        diagramId: 'DIAG-P01-FISHBONE',
        type: 'fishbone',
        panelId: 'P01',
        coordinateSpace: 'panel-local',
        nodes: [
          { id: 'FB-HEAD', role: 'effect', label: '空间讲解割裂', shape: 'effect-card', position: { x: 2.95, y: 0, z: 0 }, linkedPanelId: null },
          { id: 'FB-C1', role: 'cause-category', label: '结构缺陷', parentNodeId: 'FB-HEAD', shape: 'category-node', position: { x: -1.8, y: 0, z: -1.65 }, linkedPanelId: 'P01-A' },
          { id: 'FB-C2', role: 'cause-category', label: '关系缺失', parentNodeId: 'FB-HEAD', shape: 'category-node', position: { x: 0.65, y: 0, z: -1.65 }, linkedPanelId: 'P01-B' },
          { id: 'FB-C3', role: 'cause-category', label: '视角跳跃', parentNodeId: 'FB-HEAD', shape: 'category-node', position: { x: -1.5, y: 0, z: 1.65 }, linkedPanelId: null },
          { id: 'FB-C4', role: 'cause-category', label: '动画断层', parentNodeId: 'FB-HEAD', shape: 'category-node', position: { x: 0.95, y: 0, z: 1.65 }, linkedPanelId: null },
          { id: 'FB-S1', role: 'cause', label: '主线与树混用', parentNodeId: 'FB-C1', shape: 'leaf', position: { x: -2.9, y: 0, z: -0.82 }, linkedPanelId: 'P01-A' },
          { id: 'FB-S2', role: 'cause', label: '无语义线型', parentNodeId: 'FB-C2', shape: 'leaf', position: { x: -0.45, y: 0, z: -0.82 }, linkedPanelId: 'P01-B' },
          { id: 'FB-S3', role: 'cause', label: '丢失父上下文', parentNodeId: 'FB-C3', shape: 'leaf', position: { x: -2.65, y: 0, z: 0.82 }, linkedPanelId: null },
          { id: 'FB-S4', role: 'cause', label: '连续点击错位', parentNodeId: 'FB-C4', shape: 'leaf', position: { x: -0.25, y: 0, z: 0.82 }, linkedPanelId: null }
        ],
        edges: [
          { id: 'FBE-1', sourceId: 'FB-C1', targetId: 'FB-HEAD', type: 'cause-to-effect', routeType: 'straight' },
          { id: 'FBE-2', sourceId: 'FB-C2', targetId: 'FB-HEAD', type: 'cause-to-effect', routeType: 'straight' },
          { id: 'FBE-3', sourceId: 'FB-C3', targetId: 'FB-HEAD', type: 'cause-to-effect', routeType: 'straight' },
          { id: 'FBE-4', sourceId: 'FB-C4', targetId: 'FB-HEAD', type: 'cause-to-effect', routeType: 'straight' }
        ],
        layout: { direction: 'horizontal', manualPositions: true, depthLayers: 2 },
        animationPreset: 'progressive-reveal'
      }
    },
    {
      id: 'P01-A',
      code: '01-A',
      title: '结构归因剖析',
      subtitle: '二级子面板 · 鱼骨钻入',
      summary: '拆解父子归属、一级主线与关系图必须分离保存的原因，防止子面板污染主线目录。',
      tags: ['二级子面板', '空间分支'],
      parentId: 'P01',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P01-FISHBONE',
      accent: '#1d7a6e',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: -26.2, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.8, height: 3.7, depth: 0.2 },
      componentIds: []
    },
    {
      id: 'P01-B',
      code: '01-B',
      title: '连线语义缺失',
      subtitle: '二级子面板 · 兄弟对照',
      summary: '说明仅靠颜色无法区分支、依赖、汇合与反馈，必须通过线型、箭头和枢纽建立语义。',
      tags: ['二级子面板', '兄弟分支'],
      parentId: 'P01',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P01-FISHBONE',
      accent: '#1d7a6e',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: -19.6, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.8, height: 3.7, depth: 0.2 },
      componentIds: []
    },

    // ---------- P02: 知识拆解（内置 3D 思维导图 + 子面板 3D 树型图 + 3 级嵌套） ----------
    {
      id: 'P02',
      code: '02',
      title: '知识拆解',
      subtitle: '思维导图 · 三级嵌套',
      summary: '以核心主题为中心向四周发散概念分支，向下连接二级分类树（P02-A）与三级叶节点（P02-A-01）。',
      tags: ['一级主线', '思维导图', '三级嵌套'],
      parentId: null,
      level: 1,
      mainlineOrder: 2,
      modelId: 'MODEL-MAINLINE',
      accent: '#9e2a22',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: -11.5, y: 0.12, z: -2.5 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 8.4, height: 5.4, depth: 0.24 },
      componentIds: ['mindmap-core'],
      diagramSpec: {
        diagramId: 'DIAG-P02-MINDMAP',
        type: 'mind-map',
        panelId: 'P02',
        coordinateSpace: 'panel-local',
        nodes: [
          { id: 'MM-ROOT', role: 'center', label: '面板对象系统', position: { x: 0, y: 0, z: 0 }, linkedPanelId: null },
          { id: 'MM-B1', role: 'branch', label: '分类层级树', parentNodeId: 'MM-ROOT', position: { x: -2.55, y: 0, z: -1.15 }, linkedPanelId: 'P02-A' },
          { id: 'MM-B2', role: 'branch', label: '关系图谱', parentNodeId: 'MM-ROOT', position: { x: 2.55, y: 0, z: -1.15 }, linkedPanelId: 'P02-B' },
          { id: 'MM-B3', role: 'branch', label: '八大组织模型', parentNodeId: 'MM-ROOT', position: { x: -2.55, y: 0, z: 1.2 }, linkedPanelId: null },
          { id: 'MM-B4', role: 'branch', label: '四轨时间线', parentNodeId: 'MM-ROOT', position: { x: 2.55, y: 0, z: 1.2 }, linkedPanelId: null }
        ],
        edges: [
          { id: 'MME-1', sourceId: 'MM-ROOT', targetId: 'MM-B1', type: 'topic', routeType: 'curve' },
          { id: 'MME-2', sourceId: 'MM-ROOT', targetId: 'MM-B2', type: 'topic', routeType: 'curve' },
          { id: 'MME-3', sourceId: 'MM-ROOT', targetId: 'MM-B3', type: 'topic', routeType: 'curve' },
          { id: 'MME-4', sourceId: 'MM-ROOT', targetId: 'MM-B4', type: 'topic', routeType: 'curve' }
        ],
        layout: { direction: 'radial', manualPositions: true, depthLayers: 2 },
        animationPreset: 'radial-expand'
      }
    },
    {
      id: 'P02-A',
      code: '02-A',
      title: '层级分类树',
      subtitle: '二级子面板 · 内置树型图',
      summary: '在二级面板内渲染 3D 树型图，展示“面板 → 组件 → 讲解状态”的边界，点击叶节点可继续下钻至三级面板。',
      tags: ['二级子面板', '树型图', '可继续下钻'],
      parentId: 'P02',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P02-MINDMAP',
      accent: '#1d7a6e',
      expandMode: 'focus-reading',
      transform: {
        position: { x: -14.2, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 6.4, height: 4.3, depth: 0.2 },
      componentIds: ['tree-core'],
      diagramSpec: {
        diagramId: 'DIAG-P02A-TREE',
        type: 'tree',
        panelId: 'P02-A',
        coordinateSpace: 'panel-local',
        nodes: [
          { id: 'TR-ROOT', role: 'root', label: '空间模板根', position: { x: 0, y: 0, z: -1.25 }, linkedPanelId: null },
          { id: 'TR-L1', role: 'branch', label: '一级面板', parentNodeId: 'TR-ROOT', position: { x: -1.9, y: 0, z: 0 }, linkedPanelId: null },
          { id: 'TR-L2', role: 'branch', label: '子面板分支', parentNodeId: 'TR-ROOT', position: { x: 0, y: 0, z: 0 }, linkedPanelId: 'P02-A-01' },
          { id: 'TR-L3', role: 'branch', label: '局部组件', parentNodeId: 'TR-ROOT', position: { x: 1.9, y: 0, z: 0 }, linkedPanelId: null },
          { id: 'TR-F1', role: 'leaf', label: '三级联动细则', parentNodeId: 'TR-L2', position: { x: -0.95, y: 0, z: 1.25 }, linkedPanelId: 'P02-A-01' },
          { id: 'TR-F2', role: 'leaf', label: '上下文锚点', parentNodeId: 'TR-L2', position: { x: 0.95, y: 0, z: 1.25 }, linkedPanelId: 'P02-A-02' }
        ],
        edges: [
          { id: 'TRE-1', sourceId: 'TR-ROOT', targetId: 'TR-L1', type: 'hierarchy', routeType: 'ortho' },
          { id: 'TRE-2', sourceId: 'TR-ROOT', targetId: 'TR-L2', type: 'hierarchy', routeType: 'ortho' },
          { id: 'TRE-3', sourceId: 'TR-ROOT', targetId: 'TR-L3', type: 'hierarchy', routeType: 'ortho' },
          { id: 'TRE-4', sourceId: 'TR-L2', targetId: 'TR-F1', type: 'hierarchy', routeType: 'ortho' },
          { id: 'TRE-5', sourceId: 'TR-L2', targetId: 'TR-F2', type: 'hierarchy', routeType: 'ortho' }
        ],
        layout: { direction: 'top-down', manualPositions: true, depthLayers: 2 },
        animationPreset: 'level-reveal'
      }
    },
    {
      id: 'P02-B',
      code: '02-B',
      title: '关系图谱锚点',
      subtitle: '二级子面板 · 兄弟分支',
      summary: '展示 7 类连接关系的端点锚点（左/右/上/下/前/后）与路径避让规则，支持与 02-A 无缝兄弟切换。',
      tags: ['二级子面板', '锚点规范'],
      parentId: 'P02',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P02-MINDMAP',
      accent: '#1d7a6e',
      expandMode: 'side-by-side',
      transform: {
        position: { x: -7.5, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.8, height: 3.7, depth: 0.2 },
      componentIds: []
    },
    {
      id: 'P02-A-01',
      code: '02-A-01',
      title: '三级联动细则',
      subtitle: '三级孙面板 · 深度嵌套',
      summary: '验证至少三级父子嵌套（P02 → P02-A → P02-A-01），打开时逐级保留父面板上下文与完整面包屑。',
      tags: ['三级嵌套', '联动验证'],
      parentId: 'P02-A',
      level: 3,
      mainlineOrder: null,
      modelId: 'MODEL-P02-MINDMAP',
      accent: '#b45309',
      expandMode: 'in-place',
      transform: {
        position: { x: -16.8, y: 0.12, z: 13.4 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.0, height: 3.2, depth: 0.18 },
      componentIds: []
    },
    {
      id: 'P02-A-02',
      code: '02-A-02',
      title: '上下文锚点规范',
      subtitle: '三级孙面板 · 兄弟切换',
      summary: '验证三级面板间切换兄弟节点时不重载场景、不重置一级主线导航。',
      tags: ['三级嵌套', '兄弟切换'],
      parentId: 'P02-A',
      level: 3,
      mainlineOrder: null,
      modelId: 'MODEL-P02-MINDMAP',
      accent: '#b45309',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: -11.2, y: 0.12, z: 13.4 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.0, height: 3.2, depth: 0.18 },
      componentIds: []
    },

    // ---------- P03: 执行流程（内置 3D 流程图 + 汇合 + 反馈回环） ----------
    {
      id: 'P03',
      code: '03',
      title: '执行流程',
      subtitle: '流程图 · 汇合与反馈',
      summary: '演示步骤推进、菱形条件判断、双路并行分支汇入公共枢纽（convergence）及异常闭环反馈（feedback）。',
      tags: ['一级主线', '流程图', '汇合+反馈'],
      parentId: null,
      level: 1,
      mainlineOrder: 3,
      modelId: 'MODEL-MAINLINE',
      accent: '#9e2a22',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: 0, y: 0.12, z: -2.5 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 8.4, height: 5.4, depth: 0.24 },
      componentIds: ['flowchart-core'],
      diagramSpec: {
        diagramId: 'DIAG-P03-FLOWCHART',
        type: 'flowchart',
        panelId: 'P03',
        coordinateSpace: 'panel-local',
        nodes: [
          { id: 'FC-START', role: 'start', label: '载入配置', shape: 'capsule', position: { x: -3.0, y: 0, z: 0 }, linkedPanelId: null },
          { id: 'FC-PROC', role: 'process', label: '计算锚点', shape: 'rect', position: { x: -1.1, y: 0, z: 0 }, linkedPanelId: 'P03-A' },
          { id: 'FC-DEC', role: 'decision', label: '校验通过?', shape: 'diamond', position: { x: 0.9, y: 0, z: 0 }, linkedPanelId: 'P03-B' },
          { id: 'FC-OK', role: 'end', label: '渲染入场', shape: 'capsule', position: { x: 3.0, y: 0, z: -0.95 }, linkedPanelId: 'P03-C' },
          { id: 'FC-FIX', role: 'process', label: '降级回退', shape: 'rect', position: { x: 3.0, y: 0, z: 1.05 }, linkedPanelId: null }
        ],
        edges: [
          { id: 'FCE-1', sourceId: 'FC-START', targetId: 'FC-PROC', type: 'flow', label: '' },
          { id: 'FCE-2', sourceId: 'FC-PROC', targetId: 'FC-DEC', type: 'flow', label: '' },
          { id: 'FCE-3', sourceId: 'FC-DEC', targetId: 'FC-OK', type: 'condition', label: '是' },
          { id: 'FCE-4', sourceId: 'FC-DEC', targetId: 'FC-FIX', type: 'condition', label: '否' }
        ],
        layout: { direction: 'horizontal', manualPositions: true, depthLayers: 2 },
        animationPreset: 'step-highlight'
      }
    },
    {
      id: 'P03-A',
      code: '03-A',
      title: '输入与锚点计算',
      subtitle: '流程分支 A',
      summary: '校验 Schema 字段并计算各面板 6 向世界锚点，随后与 03-B 汇合。',
      tags: ['流程分支', '汇合上游'],
      parentId: 'P03',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P03-FLOW',
      accent: '#1d7a6e',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: -3.2, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.4, height: 3.5, depth: 0.2 },
      componentIds: []
    },
    {
      id: 'P03-B',
      code: '03-B',
      title: '路由与避让调度',
      subtitle: '流程分支 B',
      summary: '按关系类型分配曲线/折线/直线路径及 Y 高度避让层，避免立体连线重叠。',
      tags: ['流程分支', '汇合上游'],
      parentId: 'P03',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P03-FLOW',
      accent: '#1d7a6e',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: 3.2, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.4, height: 3.5, depth: 0.2 },
      componentIds: []
    },
    {
      id: 'P03-C',
      code: '03-C',
      title: '汇合验收与反馈',
      subtitle: '汇合节点 · 闭环回环',
      summary: '接收 03-A 与 03-B 两条路径在三维枢纽处汇合（convergence），并向 P03 发射反馈回环（feedback）。',
      tags: ['汇合目标', '反馈起点'],
      parentId: 'P03',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P03-FLOW',
      accent: '#b45309',
      expandMode: 'focus-reading',
      transform: {
        position: { x: 0, y: 0.12, z: 13.4 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 6.0, height: 3.6, depth: 0.2 },
      componentIds: []
    },

    // ---------- P04: 组织协作（内置 3D 组织结构图 + 并列对照） ----------
    {
      id: 'P04',
      code: '04',
      title: '组织协作',
      subtitle: '组织结构图 · 并列对照',
      summary: '明确引擎各子系统职责分工（实线汇报 + 虚线协作），下方以双轨并列模型对比两种渲染策略。',
      tags: ['一级主线', '组织结构图', '并列对照'],
      parentId: null,
      level: 1,
      mainlineOrder: 4,
      modelId: 'MODEL-MAINLINE',
      accent: '#9e2a22',
      expandMode: 'side-by-side',
      transform: {
        position: { x: 11.5, y: 0.12, z: -2.5 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 8.4, height: 5.4, depth: 0.24 },
      componentIds: ['orgchart-core'],
      diagramSpec: {
        diagramId: 'DIAG-P04-ORGCHART',
        type: 'org-chart',
        panelId: 'P04',
        coordinateSpace: 'panel-local',
        nodes: [
          { id: 'OC-TOP', role: 'director', label: '空间导演台', position: { x: 0, y: 0, z: -1.45 }, linkedPanelId: null },
          { id: 'OC-D1', role: 'department', label: '布局模型组', parentNodeId: 'OC-TOP', position: { x: -2.4, y: 0, z: 0.1 }, linkedPanelId: 'P04-A' },
          { id: 'OC-D2', role: 'department', label: '语义连线组', parentNodeId: 'OC-TOP', position: { x: 0, y: 0, z: 0.1 }, linkedPanelId: null },
          { id: 'OC-D3', role: 'department', label: '动画编排组', parentNodeId: 'OC-TOP', position: { x: 2.4, y: 0, z: 0.1 }, linkedPanelId: 'P04-B' },
          { id: 'OC-M1', role: 'member', label: '8 模型策略', parentNodeId: 'OC-D1', position: { x: -2.4, y: 0, z: 1.45 }, linkedPanelId: null },
          { id: 'OC-M2', role: 'member', label: '四轨时间线', parentNodeId: 'OC-D3', position: { x: 2.4, y: 0, z: 1.45 }, linkedPanelId: null }
        ],
        edges: [
          { id: 'OCE-1', sourceId: 'OC-TOP', targetId: 'OC-D1', type: 'report' },
          { id: 'OCE-2', sourceId: 'OC-TOP', targetId: 'OC-D2', type: 'report' },
          { id: 'OCE-3', sourceId: 'OC-TOP', targetId: 'OC-D3', type: 'report' },
          { id: 'OCE-4', sourceId: 'OC-D1', targetId: 'OC-M1', type: 'report' },
          { id: 'OCE-5', sourceId: 'OC-D3', targetId: 'OC-M2', type: 'report' },
          { id: 'OCE-6', sourceId: 'OC-D1', targetId: 'OC-D2', type: 'collab' }
        ],
        layout: { direction: 'top-down', manualPositions: true, depthLayers: 2 },
        animationPreset: 'level-reveal'
      }
    },
    {
      id: 'P04-A',
      code: '04-A',
      title: '方案甲 · 显式坐标锁定',
      subtitle: '并列轨道 A',
      summary: '按预设模板计算坐标并锁定手调位置，保证讲解路径稳定可控。',
      tags: ['并列对照', '推荐策略'],
      parentId: 'P04',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P04-PARALLEL',
      accent: '#3b6ea5',
      expandMode: 'side-by-side',
      transform: {
        position: { x: 8.4, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.5, height: 3.6, depth: 0.2 },
      componentIds: []
    },
    {
      id: 'P04-B',
      code: '04-B',
      title: '方案乙 · 动态模型切换',
      subtitle: '并列轨道 B',
      summary: '在 8 种确定性空间模型间无损切换，不改动面板语义 ID 与关系连接。',
      tags: ['并列对照', '多模型切换'],
      parentId: 'P04',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P04-PARALLEL',
      accent: '#3b6ea5',
      expandMode: 'side-by-side',
      transform: {
        position: { x: 14.6, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 5.5, height: 3.6, depth: 0.2 },
      componentIds: []
    },

    // ---------- P05: 演进复盘（时间轴 + 跨章节依赖与交叉引用） ----------
    {
      id: 'P05',
      code: '05',
      title: '演进复盘',
      subtitle: '时间轴 · 跨章引用',
      summary: '收束全篇讲解，建立指向前置章节的依赖关系（dependency）与回溯 P01 的跨区交叉引用（cross-reference）。',
      tags: ['一级主线', '跨章引用', '依赖终点'],
      parentId: null,
      level: 1,
      mainlineOrder: 5,
      modelId: 'MODEL-MAINLINE',
      accent: '#9e2a22',
      expandMode: 'spatial-branch',
      transform: {
        position: { x: 23, y: 0.12, z: -2.5 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 8.4, height: 5.4, depth: 0.24 },
      componentIds: []
    },
    {
      id: 'P05-A',
      code: '05-A',
      title: '下一期扩展路线',
      subtitle: '二级子面板 · P1/P2 预告',
      summary: '后续将按同一契约扩展 P1/P2 其余 15 种经典图形，并在获得实际 .xmind 文件后接入导入适配层。',
      tags: ['路线图', '扩展接口'],
      parentId: 'P05',
      level: 2,
      mainlineOrder: null,
      modelId: 'MODEL-P05-TIMELINE',
      accent: '#1d7a6e',
      expandMode: 'in-place',
      transform: {
        position: { x: 23, y: 0.12, z: 6.2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      },
      size: { width: 6.0, height: 3.6, depth: 0.2 },
      componentIds: []
    }
  ],
  relations: [
    // Mainline (4)
    { id: 'REL-M01', sourceId: 'P01', targetId: 'P02', type: 'mainline', direction: 'forward', routeType: 'curve', navigationImpact: 'mainline', label: '主线 01 → 02', explanation: '从问题诊断进入知识拆解，决定一级导航默认讲解顺序。' },
    { id: 'REL-M02', sourceId: 'P02', targetId: 'P03', type: 'mainline', direction: 'forward', routeType: 'curve', navigationImpact: 'mainline', label: '主线 02 → 03', explanation: '完成概念与层级拆解后，顺次进入执行流程讲解。' },
    { id: 'REL-M03', sourceId: 'P03', targetId: 'P04', type: 'mainline', direction: 'forward', routeType: 'curve', navigationImpact: 'mainline', label: '主线 03 → 04', explanation: '从流程控制转向组织协作与多方案对比。' },
    { id: 'REL-M04', sourceId: 'P04', targetId: 'P05', type: 'mainline', direction: 'forward', routeType: 'curve', navigationImpact: 'mainline', label: '主线 04 → 05', explanation: '汇总结论并进入最终演进复盘。' },

    // Branch (10)
    { id: 'REL-B01', sourceId: 'P01', targetId: 'P01-A', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '鱼骨原因钻入 A', explanation: '点击 P01 鱼骨图“结构缺陷”节点展开的二级子面板。' },
    { id: 'REL-B02', sourceId: 'P01', targetId: 'P01-B', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '鱼骨原因钻入 B', explanation: '点击 P01 鱼骨图“关系缺失”节点展开的二级子面板。' },
    { id: 'REL-B03', sourceId: 'P02', targetId: 'P02-A', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '思维导图分支 A', explanation: '从 P02 展开内置 3D 树型图的二级面板。' },
    { id: 'REL-B04', sourceId: 'P02', targetId: 'P02-B', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '思维导图分支 B', explanation: '与 P02-A 同级的兄弟分支，用于验证无缝兄弟切换。' },
    { id: 'REL-B05', sourceId: 'P02-A', targetId: 'P02-A-01', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '三级嵌套展开 01', explanation: '由二级树型图叶节点继续下钻至第三级面板。' },
    { id: 'REL-B06', sourceId: 'P02-A', targetId: 'P02-A-02', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '三级嵌套展开 02', explanation: '第三级兄弟面板，验证深层上下文锚点保留。' },
    { id: 'REL-B07', sourceId: 'P03', targetId: 'P03-A', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '流程分支 A', explanation: '进入输入与锚点计算子流程。' },
    { id: 'REL-B08', sourceId: 'P03', targetId: 'P03-B', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '流程分支 B', explanation: '进入路由与避让调度子流程。' },
    { id: 'REL-B09', sourceId: 'P04', targetId: 'P04-A', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '协作方案甲', explanation: '展开并列对照轨道甲。' },
    { id: 'REL-B10', sourceId: 'P04', targetId: 'P04-B', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '协作方案乙', explanation: '展开并列对照轨道乙。' },
    { id: 'REL-B11', sourceId: 'P05', targetId: 'P05-A', type: 'branch', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '扩展路线子面板', explanation: '展开 P1/P2 与 XMind 后续路线。' },

    // Parallel (1)
    { id: 'REL-P01', sourceId: 'P04-A', targetId: 'P04-B', type: 'parallel', direction: 'bidirectional', routeType: 'straight', navigationImpact: 'none', label: '双轨并列对照', explanation: '04-A 与 04-B 处于同级并行轨道，以双轨括线表达同维比较。' },

    // Convergence (2 -> hub -> P03-C)
    { id: 'REL-C01', sourceId: 'P03-A', targetId: 'P03-C', type: 'convergence', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '分支 A 汇入输出', explanation: '多路并行处理结果在三维枢纽处汇合后进入 03-C。' },
    { id: 'REL-C02', sourceId: 'P03-B', targetId: 'P03-C', type: 'convergence', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '分支 B 汇入输出', explanation: '与分支 A 共享汇合枢纽进入 03-C。' },

    // Feedback (1)
    { id: 'REL-F01', sourceId: 'P03-C', targetId: 'P03', type: 'feedback', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '闭环反馈回环', explanation: '验收发现冲突时沿外侧回环路径返回主流程重新调度。' },

    // Dependency (2)
    { id: 'REL-D01', sourceId: 'P04', targetId: 'P02', type: 'dependency', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '前置概念依赖', explanation: '组织协作依赖 P02 的对象层级与锚点定义（虚线箭头标示，不改变主线顺序）。' },
    { id: 'REL-D02', sourceId: 'P05', targetId: 'P03', type: 'dependency', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '验收依赖流程', explanation: '复盘验收依赖 P03 定义的路由与汇合验证规范。' },

    // Cross-Reference (2)
    { id: 'REL-X01', sourceId: 'P05', targetId: 'P01', type: 'cross-reference', direction: 'bidirectional', routeType: 'curve', navigationImpact: 'none', label: '跨章回溯诊断', explanation: '复盘结果跨越全部章节回溯 P01 初始问题，高位弧线避让主平面。' },
    { id: 'REL-X02', sourceId: 'P02-B', targetId: 'P04-B', type: 'cross-reference', direction: 'forward', routeType: 'curve', navigationImpact: 'none', label: '跨分支引用锚点', explanation: '跨父级分支引用：04-B 的模型切换直接复用 02-B 定义的 6 向锚点。' }
  ]
};

// Build compatible chapters & contentObjects for spatial-canvas-engine host shell
const panelsById = Object.fromEntries(PANEL_SYSTEM_SPEC.panels.map(p => [p.id, p]));
const childrenMap = new Map();
PANEL_SYSTEM_SPEC.panels.forEach(p => {
  if (!p.parentId) return;
  if (!childrenMap.has(p.parentId)) childrenMap.set(p.parentId, []);
  childrenMap.get(p.parentId).push(p);
});

const STORY_CHAPTERS = PANEL_SYSTEM_SPEC.navigation.mainline.map((id, idx) => {
  const p = panelsById[id];
  return {
    part: `PART 0${idx + 1} / PANEL`,
    title: `${p.code} ${p.title}`,
    body: p.summary,
    focus: 'chapterAxis',
    panelId: p.id,
    target: [p.transform.position.x, p.transform.position.y, p.transform.position.z],
    view: 'bird',
    distance: 22,
    fov: 40
  };
});

const CONTENT_OBJECTS = PANEL_SYSTEM_SPEC.navigation.mainline.map((id, idx) => {
  const p = panelsById[id];
  const l2Children = (childrenMap.get(id) || []).map(c => ({
    id: c.id,
    panelId: c.id,
    sceneId: 'chapterAxis',
    label: `${c.code} ${c.title}`,
    meta: c.subtitle,
    desc: c.summary,
    branches: (childrenMap.get(c.id) || []).map(g => ({
      id: g.id,
      panelId: g.id,
      sceneId: 'chapterAxis',
      label: `${g.code} ${g.title}`,
      meta: g.subtitle,
      desc: g.summary
    }))
  }));
  return {
    id: p.id,
    panelId: p.id,
    icon: p.code,
    label: p.title,
    meta: p.subtitle,
    kind: 'panel-network',
    focus: 'chapterAxis',
    chapter: idx,
    desc: p.summary,
    children: l2Children
  };
});

global.PANEL_NETWORK_SPEC = PANEL_SYSTEM_SPEC;

global.PANEL_NETWORK_COURSEWARE_CONFIG = {
  schemaVersion: 1,
  configVersion: '1.1.0',
  spaceType: 'panel-network',
  meta: {
    id: 'panel-object-system-template',
    title: '面板连线控制模板 · Panel Object System',
    description: '基于面板对象系统规格 v1.1 的真实 3D 面板组织、8 种空间模型、7 类语义连线、4 种父子联动与 P0 经典图形控制模板。',
    language: 'zh-CN'
  },
  initialState: {
    activeChapter: 0,
    storyMode: 'browse',
    activeContentParent: 'P01',
    activeContentChild: null,
    activeContentBranch: null,
    activeRelationExample: null,
    expandedContentParents: ['P01', 'P02'],
    expandedContentChildren: ['P02-A']
  },
  camera: {
    initial: {
      target: [0, 0.2, 3.2],
      azimuth: 0,
      elevation: 74,
      distance: 48,
      fov: 40,
      mode: 'bird'
    }
  },
  layout: {
    panels: {},
    chapterAxis: {
      id: 'chapterAxis',
      hidden: true,
      startX: -26,
      endX: 26,
      z: -8.5,
      lineY: 0.16,
      nodeY: 0.2,
      labelY: 0.72,
      labelZOffset: -0.1,
      arrowY: 0.3,
      center: [0, 0.2, 3.2]
    },
    modules: {},
    cards: {}
  },
  chapters: STORY_CHAPTERS,
  relationExamples: {},
  contentObjects: CONTENT_OBJECTS,
  relationGraph: {},
  relationLayouts: {},
  panelSystem: PANEL_SYSTEM_SPEC
};
})(window);
