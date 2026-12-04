/* Spatial Canvas Engine · V8.5.1 Panel Template Registry
 * Pure-data panel templates. This module does not create or edit scene objects.
 */
(function (global) {
  'use strict';

  const DEFINITIONS = {
    overview: {
      label: '主题总览',
      description: '标题、摘要、重点标签与核心指标',
      size: { width: 12, height: 0.16, depth: 6 },
      layout: { mode: 'absolute', columns: 2, padding: 0.42, gap: 0.28 },
      style: { surface: 'matte', background: '#FFFFFF', accent: '#218F80' },
      componentKinds: ['heading', 'text', 'badge', 'metric-card']
    },
    comparison: {
      label: '并列对比',
      description: '双对象或多对象并列、指标与差异说明',
      size: { width: 13, height: 0.16, depth: 6.4 },
      layout: { mode: 'split', columns: 2, padding: 0.48, gap: 0.34 },
      style: { surface: 'paper', background: '#FFFFFF', accent: '#7469A4' },
      componentKinds: ['comparison-card', 'metric-card', 'table', 'callout']
    },
    process: {
      label: '流程讲解',
      description: '步骤节点、方向连接与输入输出',
      size: { width: 14, height: 0.16, depth: 5 },
      layout: { mode: 'absolute', columns: 4, padding: 0.42, gap: 0.3 },
      style: { surface: 'matte', background: '#FFFFFF', accent: '#218F80' },
      componentKinds: ['step-card', 'input-output', 'connector', 'status-node']
    },
    metrics: {
      label: '数据指标',
      description: '关键数值、图表、进度与结论',
      size: { width: 14, height: 0.16, depth: 7 },
      layout: { mode: 'absolute', columns: 3, padding: 0.45, gap: 0.3 },
      style: { surface: 'matte', background: '#FFFFFF', accent: '#3B82A1' },
      componentKinds: ['metric-card', 'chart', 'progress', 'callout']
    },
    'media-gallery': {
      label: '媒体展览',
      description: '图片、视频帧、案例与资料卡片',
      size: { width: 12, height: 0.16, depth: 7 },
      layout: { mode: 'grid', columns: 2, padding: 0.5, gap: 0.32 },
      style: { surface: 'paper', background: '#FFFFFF', accent: '#7469A4' },
      componentKinds: ['image', 'video-frame', 'media-card', 'document-card']
    },
    'exploded-view': {
      label: '装配拆解',
      description: '真实 3D 零件、层级装配与拆解 / 复位动画',
      size: { width: 14, height: 0.16, depth: 9 },
      layout: { mode: 'absolute', columns: 1, padding: 0.5, gap: 0.3 },
      style: { surface: 'matte', background: '#F5F8F6', accent: '#C18B45' },
      componentKinds: ['group', 'assembly-part', 'connector', 'callout']
    }
  };

  function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function resolvePanelPreset(panel) {
    if (!panel || !DEFINITIONS[panel.preset]) return panel;
    const definition = DEFINITIONS[panel.preset];
    return Object.assign({}, panel, {
      size: Object.assign({}, definition.size, panel.size || {}),
      layout: Object.assign({}, definition.layout, panel.layout || {}),
      style: Object.assign({}, definition.style, panel.style || {})
    });
  }

  function createPanelFromPreset(preset, options) {
    const definition = DEFINITIONS[preset];
    if (!definition) throw new Error('Unsupported or unimplemented panel preset: ' + preset);
    const opts = options || {};
    const id = opts.id || preset + '-panel';
    const accent = (opts.style && opts.style.accent) || definition.style.accent;
    const componentY = Number.isFinite(opts.componentY) ? opts.componentY : 0.285;

    function node(suffix, kind, title, content, x, z, width, depth, motion, delay) {
      const value = {
        id: id + '-' + suffix,
        kind: kind,
        title: title,
        content: content || {},
        layout: { position: [x, componentY, z], width: width, depth: depth },
        style: { accent: accent }
      };
      if (motion) value.motion = { enter: [{
        preset: motion, trigger: 'chapter-enter', duration: 620, delay: delay || 0, easing: 'ease-out'
      }] };
      return value;
    }

    let children = Array.isArray(opts.children) ? clone(opts.children) : [];
    if (!Array.isArray(opts.children) && preset === 'overview') {
      const metrics = opts.metrics || [
        { label: '核心维度', value: '04', description: '评估范围' },
        { label: '参与对象', value: '02', description: '对比方案' },
        { label: '当前状态', value: 'READY', description: '演示状态' }
      ];
      children = [
        node('heading', 'heading', opts.title || definition.label,
          { text: opts.title || definition.label, eyebrow: opts.eyebrow || 'OVERVIEW' }, 0, 2.15, 10, 0.72, 'rise', 0),
        node('summary', 'text', '主题摘要',
          { text: opts.summary || opts.description || '在这里说明本面板的核心主题、背景与讲解目标。' }, 0, 1.12, 10, 0.9, 'fade-in', 100)
      ];
      metrics.slice(0, 3).forEach(function (item, index) {
        children.push(node('metric-' + (index + 1), 'metric-card', item.label || '关键指标', {
          value: item.value === undefined ? '--' : item.value,
          unit: item.unit || '', description: item.description || '', trend: item.trend || ''
        }, -3.15 + index * 3.15, -0.55, 2.8, 1.2, 'rise', 180 + index * 100));
      });
      children.push(node('tags', 'badge', '重点标签', {
        text: (opts.tags || ['主题总览', '知识结构', '讲解入口']).join('  /  ')
      }, 0, -2.15, 5.2, 0.62, 'fade-in', 520));
    } else if (!Array.isArray(opts.children) && preset === 'comparison') {
      const items = opts.items || [
        { id: 'a', label: '方案 A', value: '92', unit: '分', description: '优势：响应快、覆盖较广', metrics: ['速度 · 高', '覆盖 · 高', '成本 · 中'] },
        { id: 'b', label: '方案 B', value: '88', unit: '分', description: '优势：稳定性好、资源占用低', metrics: ['速度 · 中', '覆盖 · 高', '成本 · 低'] }
      ];
      items.slice(0, 4).forEach(function (item, index) {
        children.push(node('option-' + (item.id || index + 1), 'comparison-card', item.label || item.title || ('方案 ' + (index + 1)), {
          value: item.value === undefined ? '' : item.value,
          unit: item.unit || '',
          description: item.description || '',
          metrics: item.metrics || [],
          status: item.status || '',
          highlight: !!item.highlight
        }, index % 2 === 0 ? -3.15 : 3.15, 0, 5.45, 4.05, 'scale-in', index * 160));
      });
      children.push(node('difference', 'callout', '对比结论', {
        text: opts.conclusion || '在这里归纳两组对象的主要差异与适用条件。'
      }, 0, -2.55, 10.8, 0.82, 'fade-in', 420));
    } else if (!Array.isArray(opts.children) && preset === 'process') {
      const steps = opts.steps || [
        { title: '数据输入', description: '准备输入资料' },
        { title: '执行处理', description: '运行核心流程' },
        { title: '生成结果', description: '汇总中间输出' },
        { title: '输出结论', description: '完成结果说明' }
      ];
      const visibleSteps = steps.slice(0, 6);
      const count = Math.max(1, visibleSteps.length);
      const start = -((count - 1) * 3.05) / 2;
      visibleSteps.forEach(function (step, index) {
        const x = start + index * 3.05;
        children.push(node('step-' + (index + 1), 'step-card', step.title || ('步骤 ' + (index + 1)), {
          text: step.description || step.text || '',
          number: String(index + 1).padStart(2, '0'),
          status: step.status || ''
        }, x, 0.15, 2.35, 1.55, 'rise', index * 140));
        if (index < count - 1) {
          const nextX = start + (index + 1) * 3.05;
          children.push({
            id: id + '-connector-' + (index + 1),
            kind: 'connector',
            content: { points: [[x + 1.18, 0.43, 0.15], [nextX - 1.18, 0.43, 0.15]] },
            style: { color: accent },
            motion: { enter: [{
              preset: 'draw-line', trigger: 'chapter-enter', duration: 520,
              delay: count * 140 + index * 100, easing: 'ease-out'
            }] }
          });
        }
      });
    } else if (!Array.isArray(opts.children) && preset === 'metrics') {
      const metrics = opts.metrics || [
        { label: '准确率', value: '96.8', unit: '%', description: '示意指标' },
        { label: '响应时间', value: '120', unit: 'ms', description: '示意指标' },
        { label: '运行成本', value: '0.08', unit: '$', description: '示意指标' }
      ];
      metrics.slice(0, 3).forEach(function (item, index) {
        children.push(node('metric-' + (index + 1), 'metric-card', item.label || ('指标 ' + (index + 1)), {
          value: item.value === undefined ? '--' : item.value,
          unit: item.unit || '', description: item.description || '', trend: item.trend || ''
        }, -4 + index * 4, 1.45, 3.55, 1.55, 'rise', index * 110));
      });
      children.push(node('chart', 'chart', opts.chartTitle || '趋势图', {
        chartType: opts.chartType || 'bar',
        data: opts.chartData || [42, 58, 51, 76, 68, 92],
        labels: opts.chartLabels || [],
        caption: opts.chartCaption || '示意数据'
      }, 0, -1.55, 6.2, 2.1, 'fade-in', 380));
      children.push(node('progress', 'progress', '完成进度', {
        value: Number.isFinite(opts.progress) ? opts.progress : 76,
        unit: '%', description: '阶段完成情况'
      }, -4.6, -1.55, 2.8, 1.05, 'rise', 500));
      children.push(node('insight', 'callout', '数据解读', {
        text: opts.insight || '结合关键指标与趋势，说明当前结果。'
      }, 4.6, -1.55, 2.8, 1.05, 'fade-in', 560));
    } else if (!Array.isArray(opts.children) && preset === 'media-gallery') {
      const items = opts.items || [
        { id: 'a', title: '案例资料 A', description: '图片、视频帧或外部案例', kind: 'image' },
        { id: 'b', title: '案例资料 B', description: '并列媒体对象', kind: 'video-frame' },
        { id: 'c', title: '项目文档', description: '文档与技术资料', kind: 'document-card' },
        { id: 'd', title: '补充素材', description: '更多图像或案例', kind: 'media-card' }
      ];
      items.slice(0, 6).forEach(function (item, index) {
        const col = index % 2, row = Math.floor(index / 2);
        children.push(node('media-' + (item.id || index + 1), item.kind || 'media-card', item.title || ('媒体 ' + (index + 1)), {
          src: item.src || item.imageUrl || '',
          alt: item.alt || item.title || '',
          caption: item.caption || '',
          text: item.description || item.text || '',
          mediaType: item.mediaType || '',
          duration: item.duration || ''
        }, col === 0 ? -2.85 : 2.85, row === 0 ? 1.45 : -1.35, 5.0, 2.15, 'scale-in', index * 130));
      });
    } else if (!Array.isArray(opts.children) && preset === 'exploded-view') {
      const parts = opts.parts || [
        { id: 'housing', title: '主壳体', shape: 'box', dimensions: [3.6, 0.62, 2.35], position: [0, 0.48, 0], explodeOffset: [0, -0.18, 0], color: '#718C83' },
        { id: 'top-cover', title: '顶部盖板', shape: 'box', dimensions: [3.35, 0.18, 2.12], position: [0, 0.91, 0], explodeOffset: [0, 1.15, 0], color: '#B7C9C1' },
        { id: 'rotor', title: '转子组件', shape: 'cylinder', dimensions: [1.08, 0.72, 1.08], position: [0, 1.35, 0], explodeOffset: [0, 1.55, 0], color: '#C18B45' },
        { id: 'input-shaft', title: '输入轴', shape: 'cylinder', dimensions: [0.38, 1.05, 0.38], position: [-1.82, 0.7, 0], explodeOffset: [-1.35, 0.22, 0], color: '#7A9CA4' },
        { id: 'output-shaft', title: '输出轴', shape: 'cylinder', dimensions: [0.38, 1.05, 0.38], position: [1.82, 0.7, 0], explodeOffset: [1.35, 0.22, 0], color: '#7A9CA4' },
        { id: 'left-bearing', title: '左轴承座', shape: 'box', dimensions: [0.62, 0.56, 0.72], position: [-1.28, 0.66, 0], explodeOffset: [-0.85, -0.08, 1.0], color: '#8C8AAE' },
        { id: 'right-bearing', title: '右轴承座', shape: 'box', dimensions: [0.62, 0.56, 0.72], position: [1.28, 0.66, 0], explodeOffset: [0.85, -0.08, 1.0], color: '#8C8AAE' }
      ];
      const assemblyParts = parts.map(function (part, index) {
        const position = part.position || [0, 0.5, 0];
        const dimensions = part.dimensions || [1, 0.5, 1];
        return {
          id: id + '-part-' + (part.id || index + 1),
          kind: 'assembly-part',
          title: part.title || ('装配零件 ' + (index + 1)),
          content: {
            shape: part.shape || 'box',
            dimensions: dimensions,
            explodeOffset: part.explodeOffset || [0, 0.8 + index * 0.12, 0],
            color: part.color || accent,
            metalness: part.metalness === undefined ? 0.28 : part.metalness,
            roughness: part.roughness === undefined ? 0.42 : part.roughness
          },
          layout: { position: position, width: dimensions[0], depth: dimensions[2] },
          style: { accent: part.color || accent, edgeColor: '#29443D' },
          motion: { enter: [] }
        };
      });
      children = [{
        id: id + '-assembly-root',
        kind: 'group',
        title: opts.assemblyTitle || '完整装配体',
        layout: { mode: 'absolute', position: [0, componentY, 0], width: 11.5, depth: 7.2 },
        motion: {
          enter: [{ preset: 'explode', trigger: 'explode', duration: opts.duration || 1250, delay: 0, easing: 'ease-in-out' }],
          emphasis: [{ preset: 'assemble', trigger: 'assemble', duration: opts.duration || 1050, delay: 0, easing: 'ease-in-out' }]
        },
        children: assemblyParts
      }];
      if (opts.showCaption !== false) {
        children.push(node('assembly-caption', 'callout', '装配关系', {
          text: opts.conclusion || '零件按照空间位置组成完整对象；拆解用于观察组成关系，组合用于恢复装配状态。'
        }, 0, -3.65, 10.2, 0.72, 'fade-in', 420));
      }
    }

    const panel = {
      id: id,
      type: opts.type || 'ground',
      preset: preset,
      title: opts.title || definition.label,
      description: opts.description || definition.description,
      transform: Object.assign({ position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, clone(opts.transform || {})),
      size: Object.assign({}, definition.size, opts.size || {}),
      layout: Object.assign({}, definition.layout, opts.layout || {}),
      style: Object.assign({}, definition.style, opts.style || {}),
      interaction: Object.assign({ selectable: true, focusable: true }, opts.interaction || {}),
      motion: clone(opts.motion || { enter: [{ preset: 'rise', trigger: 'chapter-enter', duration: 650, delay: 0, easing: 'ease-out' }] }),
      children: children
    };
    if (opts.sceneId) panel.sceneId = opts.sceneId;
    if (Number.isInteger(opts.chapter)) panel.chapter = opts.chapter;
    return panel;
  }

  global.SpatialPanelTemplates = {
    version: '8.5.2',
    definitions: DEFINITIONS,
    createPanelFromPreset: createPanelFromPreset,
    resolvePanelPreset: resolvePanelPreset,
    getPresets: function () {
      return Object.keys(DEFINITIONS).map(function (id) {
        const definition = DEFINITIONS[id];
        return { id: id, label: definition.label, description: definition.description, componentKinds: definition.componentKinds.slice(), implemented: true };
      });
    }
  };
})(window);
