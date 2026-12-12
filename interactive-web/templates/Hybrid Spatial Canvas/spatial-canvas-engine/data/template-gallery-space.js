(function (global) {
  'use strict';

  const portal = global.COURSEWARE_PORTAL;
  const templates = Object.values(portal.templates);
  const categoryOrder = ['canvas', 'sandbox-3d', '2d'];
  const categories = categoryOrder.filter(cat => templates.some(item => item.category === cat));
  for (const item of templates) {
    if (!categories.includes(item.category)) categories.push(item.category);
  }
  const rowZStep = 11.2;
  const colXStep = 13.2;
  const maxPerRow = 3;

  // Split categories with >3 items into clean visual sub-rows while keeping 1 architectural guide per category
  const visualRows = [];
  const categoryRowMeta = new Map();
  categories.forEach((category, catIdx) => {
    const items = templates.filter(item => item.category === category);
    const firstRowIdx = visualRows.length;
    for (let i = 0; i < items.length; i += maxPerRow) {
      visualRows.push({ category, catIdx, items: items.slice(i, i + maxPerRow) });
    }
    categoryRowMeta.set(category, { catIdx, firstRowIdx, count: items.length, label: items[0]?.categoryLabel || category });
  });

  const boards = visualRows.flatMap((vRow, rowIndex) => vRow.items.map((template, column) => {
    const x = (column - (vRow.items.length - 1) / 2) * colXStep;
    const z = (rowIndex - (visualRows.length - 1) / 2) * rowZStep;
    return {
      id: template.id,
      title: template.title,
      subtitle: template.subtitle,
      category: template.category,
      categoryLabel: template.categoryLabel,
      tags: template.tags || [],
      thumb: '../../../' + template.thumb,
      instances: portal.listVisibleInstances(template.id),
      x,
      z,
      width: 11.4,
      depth: 7.0,
      center: [x, 1.8, z]
    };
  }));

  const ROW_ACCENTS = {
    'canvas': '#846fd6',
    'sandbox-3d': '#ec7532',
    '2d': '#22a55b'
  };

  const rowGuides = categories.map((category, catIdx) => {
    const meta = categoryRowMeta.get(category);
    const firstVisual = visualRows[meta.firstRowIdx];
    const z = (meta.firstRowIdx - (visualRows.length - 1) / 2) * rowZStep;
    const xs = firstVisual.items.map((_, column) => (column - (firstVisual.items.length - 1) / 2) * colXStep);
    return {
      index: catIdx,
      code: String(catIdx + 1).padStart(2, '0'),
      category,
      label: meta.label,
      accent: ROW_ACCENTS[category] || '#846fd6',
      count: meta.count,
      z,
      minX: Math.min(...xs) - 5.7,
      maxX: Math.max(...xs) + 5.7
    };
  });

  const anchor = global.location.hash.slice(1);
  const anchorIndex = boards.findIndex(board => board.id === anchor);
  const initialBoard = boards[Math.max(0, anchorIndex)];
  const url = new URL(global.location.href);
  const returnView = url.searchParams.get('galleryView');
  const arrivalFromCatalog = anchorIndex < 0 && url.searchParams.get('space') === 'template-gallery'
    && url.searchParams.get('arrival') === '2d';
  if (arrivalFromCatalog) {
    url.searchParams.delete('arrival');
    try { global.history.replaceState(global.history.state, '', url); } catch {}
  }

  global.TEMPLATE_GALLERY_COURSEWARE_CONFIG = {
    schemaVersion: 1,
    configVersion: '2.1.0',
    spaceType: 'template-gallery',
    meta: {
      id: 'template-gallery',
      title: '全模板三维画布总览',
      description: '按空间形态浏览全部可视化交互网页三维展台与全息主屏。',
      language: 'zh-CN'
    },
    initialState: {
      activeChapter: Math.max(0, anchorIndex),
      activeContentParent: initialBoard.id,
      storyMode: 'browse',
      arrivalFromCatalog,
      returnBoard: anchorIndex >= 0 ? initialBoard.id : null,
      returnView: ['bird', 'front'].includes(returnView) ? returnView : 'ground',
      returnOrigin: url.searchParams.get('galleryOrigin') === 'bird' ? 'bird' : 'ground'
    },
    camera: {
      initial: {
        target: [0, 0, 3.6],
        azimuth: 0,
        elevation: 46,
        distance: 62,
        fov: 39,
        mode: 'ground'
      }
    },
    layout: {
      templateShowcase: { width: 28, height: 8.6, radius: 20, screenY: 6.95, screenZ: -6.0 },
      rowGuides,
      panels: Object.fromEntries(boards.map(board => [board.id, board])),
      chapterAxis: {
        id: 'chapterAxis', hidden: true, startX: -24, endX: 24, z: -18,
        lineY: 0.2, nodeY: 0.3, arrowY: 0.35, labelY: 0.7, labelZOffset: 0, center: [0, 0, 0]
      },
      modules: {},
      cards: {}
    },
    chapters: boards.map(board => ({
      part: board.categoryLabel,
      title: board.title,
      body: portal.templates[board.id].subtitle,
      focus: board.id,
      target: board.center,
      distance: 18
    })),
    contentObjects: boards.map(board => ({
      id: board.id, label: board.title, meta: board.categoryLabel,
      kind: 'template-gallery', focus: board.id,
      desc: portal.templates[board.id].subtitle,
      children: []
    })),
    relationExamples: {},
    relationGraph: {},
    relationLayouts: {}
  };
})(window);
