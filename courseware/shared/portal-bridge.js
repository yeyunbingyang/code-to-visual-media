/* Courseware Shared · Unified Registry & Dual-Mode Cross-Template Portal Bridge (HTTP + file:// compatible) */
(function (global) {
  'use strict';

  const TEMPLATE_DIRECTORY = {
    'spatial-canvas-engine': {
      id: 'spatial-canvas-engine',
      seal: '空',
      title: '三维空间画布引擎',
      subtitle: '多视角三维展厅 · 主线与分支讲解画布',
      category: 'canvas',
      categoryLabel: '空间画布与沙盘',
      tags: ['鸟瞰/地面/平视', '四面板展厅', '多空间隔离'],
      port: 8769,
      thumb: 'shared/thumbnails/spatial-hall.jpg',
      relFromHub: './templates/spatial-canvas-engine/index.html',
      relFromTemplates: '../spatial-canvas-engine/index.html'
    },
    'popup-book': {
      id: 'popup-book',
      seal: '书',
      title: '三维翻页立体书',
      subtitle: '真实书脊折页 · 力学七章立体纸艺机关',
      category: 'paper',
      categoryLabel: '纸艺与古建',
      tags: ['书脊折页', '力学七章', '多材质皮肤'],
      port: 8777,
      thumb: 'shared/thumbnails/popup-book.jpg',
      relFromHub: './templates/popup-book/index.html',
      relFromTemplates: '../popup-book/index.html'
    },
    'papercraft-diorama': {
      id: 'papercraft-diorama',
      seal: '纸',
      title: '立体纸艺微缩箱',
      subtitle: '铰链折叠展开 · 移轴微距三维纸艺沙盘',
      category: 'paper',
      categoryLabel: '纸艺与古建',
      tags: ['折叠铰链', '移轴微距', '折页纸艺'],
      port: 8775,
      thumb: 'shared/thumbnails/papercraft-diorama.jpg',
      relFromHub: './templates/papercraft-diorama/index.html',
      relFromTemplates: '../papercraft-diorama/index.html'
    },
    'map-sandbox': {
      id: 'map-sandbox',
      seal: '图',
      title: '三维地图推演沙盘',
      subtitle: '解放战争三维拼图沙盘 · 张骞出使西域路线',
      category: 'canvas',
      categoryLabel: '空间画布与沙盘',
      tags: ['真实地形', '时序推演', '双实例切换'],
      port: 8776,
      thumb: 'shared/thumbnails/map-sandbox.jpg',
      relFromHub: './templates/map-sandbox/index.html',
      relFromTemplates: '../map-sandbox/index.html'
    },
    'isometric-scroll': {
      id: 'isometric-scroll',
      seal: '卷',
      title: '等轴测古建长卷',
      subtitle: '正交等轴真三维宋风古建 · 宣平门与官署礼仪',
      category: 'paper',
      categoryLabel: '纸艺与古建',
      tags: ['等轴测真3D', '三时辰光影', '古建长卷'],
      port: 8778,
      thumb: 'shared/thumbnails/isometric-scroll.jpg',
      relFromHub: './templates/isometric-scroll/index.html',
      relFromTemplates: '../isometric-scroll/index.html'
    },
    'gongbi-glb-sandbox': {
      id: 'gongbi-glb-sandbox',
      seal: '苑',
      title: '工笔青绿沙盘 · Blender GLB',
      subtitle: 'Blender 5.2 精雕 GLB + 三通道工笔水彩 · 全园五景 / 上院 MVP',
      category: 'paper',
      categoryLabel: '纸艺与古建',
      badge: 'Blender GLB · 3D',
      tags: ['工笔水彩三通道', 'Blender GLB', '双实例切换'],
      port: 18778,
      thumb: 'shared/thumbnails/gongbi-glb-sandbox.jpg',
      relFromHub: './templates/gongbi-glb-sandbox/index.html',
      relFromTemplates: '../gongbi-glb-sandbox/index.html'
    },
    'hd2d-pixel-courseware': {
      id: 'hd2d-pixel-courseware',
      seal: '景',
      title: '像素风 · 3D 微缩剧场',
      subtitle: '真三维空间与像素贴图 · 暖灯剧场 / 博物实验室 / 夜幕沙盘',
      category: 'pixel',
      categoryLabel: '像素风',
      badge: '像素风 · 3D',
      tags: ['3D 真三维', '定格节奏', '三场景切换'],
      port: 8781,
      thumb: 'shared/thumbnails/hd2d-pixel-courseware.jpg',
      relFromHub: './templates/hd2d-pixel-courseware/index.html',
      relFromTemplates: '../hd2d-pixel-courseware/index.html'
    },
    'pixel2d-lit-courseware': {
      id: 'pixel2d-lit-courseware',
      seal: '光',
      title: '像素风 · 2D 光照互动',
      subtitle: '二维四通道实时光照教学 · 横版视差 / 竖井光影 / 实验舱',
      category: 'pixel',
      categoryLabel: '像素风',
      badge: '像素风 · 2D',
      tags: ['2D 光照', '四通道视图', '定格角色'],
      port: 8783,
      thumb: 'shared/thumbnails/pixel2d-lit-courseware.jpg',
      relFromHub: './templates/pixel2d-lit-courseware/index.html',
      relFromTemplates: '../pixel2d-lit-courseware/index.html'
    }
  };

  function isInsideTemplates() {
    return global.location.pathname.includes('/templates/');
  }

  function resolveHubUrl() {
    if (isInsideTemplates()) {
      return new URL('../../index.html', global.location.href).toString();
    }
    return new URL('./index.html', global.location.href).toString();
  }

  function resolveTemplateUrl(targetId, queryParams = {}) {
    const entry = TEMPLATE_DIRECTORY[targetId];
    if (!entry) return '';

    let baseUrl;
    if (global.location.protocol === 'file:') {
      baseUrl = new URL(isInsideTemplates() ? entry.relFromTemplates : entry.relFromHub, global.location.href);
    } else if (global.location.hostname === '127.0.0.1' || global.location.hostname === 'localhost') {
      if (isInsideTemplates()) {
        baseUrl = new URL(entry.relFromTemplates, global.location.href);
      } else {
        baseUrl = new URL(entry.relFromHub, global.location.href);
      }
    } else {
      baseUrl = new URL(isInsideTemplates() ? entry.relFromTemplates : entry.relFromHub, global.location.href);
    }

    Object.entries(queryParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        baseUrl.searchParams.set(k, String(v));
      }
    });
    return baseUrl.toString();
  }

  function getReturnContext() {
    try {
      const p = new URLSearchParams(global.location.search);
      const returnTo = p.get('returnTo');
      if (!returnTo) return null;
      return {
        returnTo,
        returnLabel: p.get('returnLabel') || '返回课件总入口',
        returnNode: p.get('returnNode') || ''
      };
    } catch {
      return null;
    }
  }

  function openHub(opts = {}) {
    const url = resolveHubUrl();
    if (opts.newWindow) global.open(url, '_blank', 'noopener');
    else global.location.href = url;
  }

  function openTemplatePortal(targetId, opts = {}) {
    const query = {
      ...(opts.params || {}),
      returnTo: opts.includeReturn !== false ? global.location.href : undefined,
      returnLabel: opts.returnLabel || (isInsideTemplates() ? '返回空间画布' : '返回课件总入口'),
      returnNode: opts.returnNode || ''
    };
    const url = resolveTemplateUrl(targetId, query);
    if (!url) return;
    if (opts.newWindow) {
      global.open(url, '_blank', 'noopener');
    } else {
      global.location.href = url;
    }
  }

  function mountReturnButton(container) {
    const ctx = getReturnContext();
    if (!container) return null;
    if (container.querySelector('#portalReturnBtn')) return container.querySelector('#portalReturnBtn');

    const targetUrl = ctx ? ctx.returnTo : resolveHubUrl();
    const label = ctx ? ctx.returnLabel : '返回总入口';

    const btn = document.createElement('button');
    btn.id = 'portalReturnBtn';
    btn.type = 'button';
    btn.className = 'cur-btn outline cur-return-btn';
    btn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><path d="M9.5 3.5 5 8l4.5 4.5"/><path d="M5.5 8h7"/></svg><span>${label}</span>`;
    btn.addEventListener('click', () => {
      global.location.href = targetUrl;
    });
    container.prepend(btn);
    return btn;
  }

  global.COURSEWARE_PORTAL = {
    templates: TEMPLATE_DIRECTORY,
    resolveHubUrl,
    openHub,
    resolveTemplateUrl,
    getReturnContext,
    openTemplatePortal,
    mountReturnButton
  };
})(window);
