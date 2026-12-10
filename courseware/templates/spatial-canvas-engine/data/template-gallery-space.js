(function (global) {
  'use strict';

  const portal = global.COURSEWARE_PORTAL;
  const templates = Object.values(portal.templates);
  const categories = [...new Set(templates.map(item => item.category))];
  const rows = categories.map(category => templates.filter(item => item.category === category));
  const rowZStep = 11.4;
  const colXStep = 13.4;

  const zoneBands = rows.map((row, rowIndex) => {
    const z = (rowIndex - (rows.length - 1) / 2) * rowZStep;
    const width = Math.max(1, row.length) * colXStep + 2.4;
    const first = row[0];
    return {
      category: first.category,
      label: first.categoryLabel,
      x: 0,
      z,
      width,
      depth: 9.2
    };
  });

  const boards = rows.flatMap((row, rowIndex) => row.map((template, column) => {
    const x = (column - (row.length - 1) / 2) * colXStep;
    const z = (rowIndex - (rows.length - 1) / 2) * rowZStep;
    return {
      id: template.id,
      title: template.title,
      subtitle: template.subtitle,
      category: template.category,
      categoryLabel: template.categoryLabel,
      tags: template.tags || [],
      thumb: '../../' + template.thumb,
      instances: portal.listVisibleInstances(template.id),
      x,
      z,
      width: 11.4,
      depth: 7.0,
      center: [x, 1.8, z]
    };
  }));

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
    configVersion: '2.0.0',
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
        target: [-2.0, 0, 0],
        azimuth: 0,
        elevation: 45,
        distance: 48,
        fov: 38,
        mode: 'ground'
      }
    },
    layout: {
      templateShowcase: { width: 28, height: 8.6, radius: 20, screenY: 5.5, screenZ: -7 },
      zoneBands,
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
