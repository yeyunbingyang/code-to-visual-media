/* Courseware Shared · Dual-Mode Cross-Template Portal Bridge (HTTP + file:// compatible) */
(function (global) {
  'use strict';

  const TEMPLATE_DIRECTORY = {
    'spatial-canvas-engine': {
      id: 'spatial-canvas-engine',
      seal: '展',
      title: '空间课件 · 连线画布',
      port: 8769,
      relFromTemplates: '../spatial-canvas-engine/index.html'
    },
    'papercraft-diorama': {
      id: 'papercraft-diorama',
      seal: '纸',
      title: '立体纸艺微缩箱',
      port: 8775,
      relFromTemplates: '../papercraft-diorama/index.html'
    },
    'map-sandbox': {
      id: 'map-sandbox',
      seal: '图',
      title: '三维地图沙盘引擎',
      port: 8776,
      relFromTemplates: '../map-sandbox/index.html'
    },
    'popup-book': {
      id: 'popup-book',
      seal: '书',
      title: '三维翻页立体书',
      port: 8777,
      relFromTemplates: '../popup-book/index.html'
    },
    'isometric-scroll': {
      id: 'isometric-scroll',
      seal: '卷',
      title: '等轴测工笔古建长卷',
      port: 8778,
      relFromTemplates: '../isometric-scroll/index.html'
    }
  };

  function resolveTemplateUrl(targetId, queryParams = {}) {
    const entry = TEMPLATE_DIRECTORY[targetId];
    if (!entry) return '';

    let baseUrl;
    if (global.location.protocol === 'file:') {
      baseUrl = new URL(entry.relFromTemplates, global.location.href);
    } else if (global.location.hostname === '127.0.0.1' || global.location.hostname === 'localhost') {
      // If hosted from repo root (/courseware/templates/...), stay on same origin; otherwise switch local template port
      if (global.location.pathname.includes('/templates/')) {
        baseUrl = new URL(entry.relFromTemplates, global.location.href);
      } else {
        baseUrl = new URL(`http://${global.location.hostname}:${entry.port}/index.html`);
      }
    } else {
      baseUrl = new URL(entry.relFromTemplates, global.location.href);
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
        returnLabel: p.get('returnLabel') || '返回原画布',
        returnNode: p.get('returnNode') || ''
      };
    } catch {
      return null;
    }
  }

  function openTemplatePortal(targetId, opts = {}) {
    const query = {
      ...(opts.params || {}),
      returnTo: opts.includeReturn !== false ? global.location.href : undefined,
      returnLabel: opts.returnLabel || '返回连线画布',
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
    if (!ctx || !container) return null;
    if (container.querySelector('#portalReturnBtn')) return container.querySelector('#portalReturnBtn');

    const btn = document.createElement('button');
    btn.id = 'portalReturnBtn';
    btn.type = 'button';
    btn.className = 'cur-btn outline cur-return-btn';
    btn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><path d="M9.5 3.5 5 8l4.5 4.5"/><path d="M5.5 8h7"/></svg><span>${ctx.returnLabel}</span>`;
    btn.addEventListener('click', () => {
      global.location.href = ctx.returnTo;
    });
    container.prepend(btn);
    return btn;
  }

  global.COURSEWARE_PORTAL = {
    templates: TEMPLATE_DIRECTORY,
    resolveTemplateUrl,
    getReturnContext,
    openTemplatePortal,
    mountReturnButton
  };
})(window);
