/* Spatial Canvas Engine · Panel Object System · Control Drawer, Edge Popover, Breadcrumb & Minimap */
(function(global) {
'use strict';

function mountControlOverlay({ spec, api }) {
  const panels = spec.panels || [];
  const relations = spec.relations || [];
  const panelsById = Object.fromEntries(panels.map(p => [p.id, p]));
  const models = global.PanelLayoutModels?.ORGANIZATION_MODELS || [];
  const expandModes = global.PanelMotionOrchestrator?.EXPAND_MODE_META || [];
  const connectorStyles = global.PanelConnectorGraph?.CONNECTOR_STYLES || [];
  const relTypes = global.PanelConnectorGraph?.RELATION_TYPES || {};

  // Clean up any prior mount
  ['pnControlToggle', 'pnControlDrawer', 'pnEdgeCard', 'pnBottomBar', 'pnMinimapBox'].forEach(id => {
    document.getElementById(id)?.remove();
  });

  // 1. Floating right-side toggle pill (avoids widening topbar & colliding with centered camera island)
  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'pnControlToggle';
  toggleBtn.type = 'button';
  toggleBtn.className = 'pn-control-trigger';
  toggleBtn.setAttribute('aria-expanded', 'true');
  toggleBtn.setAttribute('aria-controls', 'pnControlDrawer');
  toggleBtn.textContent = '连线与模型控制';
  document.body.appendChild(toggleBtn);

  // 2. Collapsible Right Control Drawer
  const drawer = document.createElement('aside');
  drawer.id = 'pnControlDrawer';
  drawer.className = 'pn-control-drawer';
  drawer.setAttribute('aria-label', '连线与模型控制');
  drawer.innerHTML = `
    <div class="pn-drawer-head">
      <h3>连线与模型控制</h3>
      <button type="button" class="pn-drawer-close" id="pnDrawerClose">收起</button>
    </div>
    <div class="pn-drawer-body">
      <section>
        <div class="pn-section-head">
          <h4 class="pn-section-title">组织模型（8 种）</h4>
          <button type="button" class="pn-link-btn" id="pnResetMixed">恢复默认混排</button>
        </div>
        <div class="pn-grid-2" id="pnModelGrid"></div>
      </section>
      <section>
        <div class="pn-section-head">
          <h4 class="pn-section-title">父子展开模式（4 种）</h4>
        </div>
        <div class="pn-grid-2" id="pnExpandGrid"></div>
      </section>
      <section>
        <div class="pn-section-head">
          <h4 class="pn-section-title">连线视觉风格（5 套）</h4>
        </div>
        <div class="pn-grid-2" id="pnStyleGrid"></div>
      </section>
      <section>
        <div class="pn-section-head">
          <h4 class="pn-section-title">7 类语义连线与路径</h4>
          <div class="pn-route-seg" role="group" aria-label="连线路径">
            <button type="button" data-pn-route="curve" class="is-active">曲线</button>
            <button type="button" data-pn-route="ortho">折线</button>
            <button type="button" data-pn-route="straight">直线</button>
          </div>
        </div>
        <div class="pn-rel-list" id="pnRelList"></div>
      </section>
      <section class="pn-action-row">
        <button type="button" class="pn-action-btn primary" id="pnReplayDraw">重播连线动画</button>
        <button type="button" class="pn-action-btn" id="pnFitAll">适配总览</button>
      </section>
    </div>
  `;
  document.body.appendChild(drawer);

  // 3. Edge Popover Card
  const edgeCard = document.createElement('div');
  edgeCard.id = 'pnEdgeCard';
  edgeCard.className = 'pn-edge-card';
  edgeCard.setAttribute('role', 'dialog');
  edgeCard.setAttribute('aria-label', '关系连线说明');
  edgeCard.hidden = true;
  edgeCard.innerHTML = `
    <div class="pn-edge-head">
      <span class="pn-edge-badge" id="pnEdgeBadge"></span>
      <button type="button" class="pn-drawer-close" id="pnEdgeClose" aria-label="关闭连线说明">✕</button>
    </div>
    <div class="pn-edge-title" id="pnEdgeTitle"></div>
    <p class="pn-edge-desc" id="pnEdgeDesc"></p>
    <div class="pn-action-row">
      <button type="button" class="pn-action-btn" id="pnEdgeGoSrc">定位起点</button>
      <button type="button" class="pn-action-btn primary" id="pnEdgeGoDst">定位终点</button>
    </div>
  `;
  document.body.appendChild(edgeCard);

  // 4. Bottom Breadcrumb & Mainline Controls
  const bottomBar = document.createElement('div');
  bottomBar.id = 'pnBottomBar';
  bottomBar.className = 'pn-bottom-bar';
  bottomBar.setAttribute('role', 'navigation');
  bottomBar.setAttribute('aria-label', '面板路径与主线切换');
  bottomBar.innerHTML = `
    <div class="pn-breadcrumb" id="pnBreadcrumb"></div>
    <div class="pn-nav-btns">
      <button type="button" id="pnReturnParent" disabled>↑ 返回父面板</button>
      <button type="button" id="pnSiblingNext" hidden>兄弟切换</button>
      <button type="button" id="pnPrevMain">← 上一主线</button>
      <button type="button" id="pnNextMain" class="primary">下一主线 →</button>
    </div>
  `;
  document.body.appendChild(bottomBar);

  // 5. Bottom-Right Live Minimap
  const minimapBox = document.createElement('div');
  minimapBox.id = 'pnMinimapBox';
  minimapBox.className = 'pn-minimap-box';
  minimapBox.innerHTML = `
    <div class="pn-minimap-head">
      <span>空间小地图</span>
      <span id="pnMinimapTag">mixed</span>
    </div>
    <canvas id="pnMinimapCanvas" class="pn-minimap-canvas" width="178" height="102" aria-label="三维面板空间小地图"></canvas>
  `;
  document.body.appendChild(minimapBox);

  // Populate 8 Organization Models
  const modelGrid = drawer.querySelector('#pnModelGrid');
  models.forEach(m => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pn-chip-btn';
    btn.dataset.pnModel = m.id;
    btn.innerHTML = `<strong>${m.label}</strong><small>${m.sub}</small>`;
    btn.onclick = () => api.setModel(m.id);
    modelGrid.appendChild(btn);
  });

  // Populate 4 Parent-Child Expand Modes
  const expandGrid = drawer.querySelector('#pnExpandGrid');
  expandModes.forEach(m => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pn-chip-btn';
    btn.dataset.pnExpand = m.id;
    btn.innerHTML = `<strong>${m.label}</strong><small>${m.id}</small>`;
    btn.title = m.desc;
    btn.onclick = () => api.setExpandMode(m.id);
    expandGrid.appendChild(btn);
  });

  // Populate 5 Connector Visual Styles
  const styleGrid = drawer.querySelector('#pnStyleGrid');
  connectorStyles.forEach(s => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pn-chip-btn';
    btn.dataset.pnStyle = s.id;
    btn.innerHTML = `<strong>${s.label}</strong><small>${s.sub}</small>`;
    btn.onclick = () => api.setConnectorStyle(s.id);
    styleGrid.appendChild(btn);
  });

  // Populate 7 Semantic Relation Filters
  const relList = drawer.querySelector('#pnRelList');
  Object.values(relTypes).forEach(rt => {
    const count = relations.filter(r => r.type === rt.id).length;
    const label = document.createElement('label');
    label.className = 'pn-rel-row';
    label.innerHTML = `
      <span class="pn-rel-left">
        <input type="checkbox" checked data-pn-rel="${rt.id}" />
        <span class="pn-rel-glyph" style="color:${rt.cssColor}">${rt.glyph}</span>
        <span>${rt.label}</span>
      </span>
      <span class="pn-rel-count">${count}</span>
    `;
    label.querySelector('input').onchange = e => api.toggleRelationType(rt.id, e.target.checked);
    relList.appendChild(label);
  });

  // Wire buttons
  function setDrawerOpen(open) {
    drawer.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
  }
  toggleBtn.onclick = () => setDrawerOpen(drawer.hidden);
  drawer.querySelector('#pnDrawerClose').onclick = () => setDrawerOpen(false);
  drawer.querySelector('#pnResetMixed').onclick = () => api.setModel('mixed');
  drawer.querySelector('#pnReplayDraw').onclick = () => api.replayConnectorDraw();
  drawer.querySelector('#pnFitAll').onclick = () => api.fitOverview();

  drawer.querySelectorAll('[data-pn-route]').forEach(btn => {
    btn.onclick = () => api.setRouteType(btn.dataset.pnRoute);
  });

  edgeCard.querySelector('#pnEdgeClose').onclick = () => api.selectEdge(null);
  bottomBar.querySelector('#pnReturnParent').onclick = () => api.returnParent();
  bottomBar.querySelector('#pnSiblingNext').onclick = () => api.switchSibling(1);
  bottomBar.querySelector('#pnPrevMain').onclick = () => api.stepMainline(-1);
  bottomBar.querySelector('#pnNextMain').onclick = () => api.stepMainline(1);

  // Esc handling: close edge card -> return parent panel
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!edgeCard.hidden) {
      api.selectEdge(null);
      return;
    }
    const st = api.getState();
    const cur = panelsById[st.currentPanelId];
    if (cur && cur.parentId) {
      api.returnParent();
    }
  });

  // Minimap click-to-jump
  const miniCanvas = minimapBox.querySelector('#pnMinimapCanvas');
  const miniCtx = miniCanvas.getContext('2d');
  let lastMiniPoints = [];

  miniCanvas.addEventListener('click', e => {
    const rect = miniCanvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (miniCanvas.width / rect.width);
    const my = (e.clientY - rect.top) * (miniCanvas.height / rect.height);
    let best = null;
    let bestD = 20;
    lastMiniPoints.forEach(pt => {
      const d = Math.hypot(mx - pt.x, my - pt.y);
      if (d < bestD) { bestD = d; best = pt.id; }
    });
    if (best) api.focusPanel(best, { animateCamera: true, animateDraw: true });
  });

  function showEdgeCard(rel) {
    const rt = relTypes[rel.type] || relTypes.branch;
    edgeCard.querySelector('#pnEdgeBadge').innerHTML = `<span style="color:${rt.cssColor};font-family:ui-monospace,monospace">${rt.glyph}</span> ${rt.label}`;
    edgeCard.querySelector('#pnEdgeTitle').textContent = `${rel.sourceId} → ${rel.targetId} · ${rel.label}`;
    edgeCard.querySelector('#pnEdgeDesc').textContent = rel.explanation || '';
    edgeCard.querySelector('#pnEdgeGoSrc').onclick = () => api.focusPanel(rel.sourceId, { animateCamera: true, animateDraw: true });
    edgeCard.querySelector('#pnEdgeGoDst').onclick = () => api.focusPanel(rel.targetId, { animateCamera: true, animateDraw: true });
    edgeCard.hidden = false;
  }

  function hideEdgeCard() {
    edgeCard.hidden = true;
  }

  function sync() {
    const st = api.getState();
    const cur = panelsById[st.currentPanelId];

    // Active model highlight
    drawer.querySelectorAll('[data-pn-model]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.pnModel === st.activeModel);
    });
    // Active expand mode highlight
    drawer.querySelectorAll('[data-pn-expand]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.pnExpand === st.expandMode);
    });
    // Active connector style highlight
    drawer.querySelectorAll('[data-pn-style]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.pnStyle === st.connectorStyle);
    });
    // Active route highlight
    drawer.querySelectorAll('[data-pn-route]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.pnRoute === st.routeType);
    });

    // Breadcrumb
    const chain = [];
    let ptr = cur;
    while (ptr) {
      chain.unshift(ptr);
      ptr = ptr.parentId ? panelsById[ptr.parentId] : null;
    }
    const bc = bottomBar.querySelector('#pnBreadcrumb');
    bc.innerHTML = '';
    const rootBtn = document.createElement('button');
    rootBtn.type = 'button';
    rootBtn.textContent = '主线总览';
    rootBtn.onclick = () => api.fitOverview();
    bc.appendChild(rootBtn);

    chain.forEach((item, idx) => {
      const sep = document.createElement('span');
      sep.textContent = '›';
      sep.style.opacity = '0.5';
      bc.appendChild(sep);
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${item.code} ${item.title}`;
      if (idx === chain.length - 1) b.className = 'is-current';
      b.onclick = () => api.focusPanel(item.id, { animateCamera: true, animateDraw: true });
      bc.appendChild(b);
    });

    bottomBar.querySelector('#pnReturnParent').disabled = !(cur && cur.parentId);
    const sibCount = cur && cur.parentId ? panels.filter(p => p.parentId === cur.parentId).length : 0;
    bottomBar.querySelector('#pnSiblingNext').hidden = sibCount < 2;
    minimapBox.querySelector('#pnMinimapTag').textContent = st.activeModel;
  }

  let currentTheme = 'atelier';
  function applyTheme(t) {
    currentTheme = t || 'atelier';
  }

  function syncLayout(leftInset, rightInset, courseMode) {
    const isImmersive = courseMode === 'immersive';
    const isPage = courseMode === 'page';
    const rOffset = (rightInset || 0) + 18;
    toggleBtn.style.right = `${rOffset}px`;
    toggleBtn.hidden = isImmersive;
    drawer.style.right = `${rOffset}px`;
    minimapBox.style.right = `${rOffset}px`;
    edgeCard.style.left = `${Math.max(18, (leftInset || 0) + 14)}px`;

    // Lift bottom breadcrumb bar cleanly above #courseDock if #courseDock is visible
    const dock = document.getElementById('courseDock');
    const dockVisible = dock && !dock.hidden;
    const dockHeight = dockVisible ? Math.ceil(dock.getBoundingClientRect().height) : 0;
    bottomBar.style.bottom = dockVisible ? `${dockHeight + 24}px` : '16px';
    bottomBar.hidden = isImmersive || isPage;
    minimapBox.hidden = isImmersive;
    if (isImmersive) {
      drawer.hidden = true;
      edgeCard.hidden = true;
    }
  }

  function renderMinimap() {
    if (minimapBox.hidden) return;
    const st = api.getState();
    const mw = miniCanvas.width;
    const mh = miniCanvas.height;
    const isDark = currentTheme === 'dark' || currentTheme === 'neon';

    miniCtx.clearRect(0, 0, mw, mh);
    miniCtx.fillStyle = isDark ? '#152024' : '#f5efe4';
    miniCtx.fillRect(0, 0, mw, mh);

    const coords = Object.values(st.panelPositions || {});
    if (!coords.length) return;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    coords.forEach(([x, , z]) => {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    });
    const padX = 16, padY = 14;
    const spanX = Math.max(10, maxX - minX);
    const spanZ = Math.max(10, maxZ - minZ);
    const mapX = x => padX + ((x - minX) / spanX) * (mw - padX * 2);
    const mapZ = z => padY + ((z - minZ) / spanZ) * (mh - padY * 2);

    // Draw visible connectors
    relations.forEach(rel => {
      if (!st.visibleRelTypes.has(rel.type)) return;
      const a = st.panelPositions[rel.sourceId];
      const b = st.panelPositions[rel.targetId];
      if (!a || !b) return;
      const rt = relTypes[rel.type] || relTypes.branch;
      miniCtx.strokeStyle = rt.cssColor;
      miniCtx.globalAlpha = rel.type === 'mainline' ? 0.85 : 0.48;
      miniCtx.lineWidth = rel.type === 'mainline' ? 1.8 : 1.0;
      miniCtx.beginPath();
      miniCtx.moveTo(mapX(a[0]), mapZ(a[2]));
      miniCtx.lineTo(mapX(b[0]), mapZ(b[2]));
      miniCtx.stroke();
    });
    miniCtx.globalAlpha = 1;

    // Draw panel nodes
    lastMiniPoints = [];
    panels.forEach(p => {
      const pos = st.panelPositions[p.id];
      if (!pos) return;
      const px = mapX(pos[0]);
      const py = mapZ(pos[2]);
      const isCur = p.id === st.currentPanelId;
      miniCtx.fillStyle = isCur ? '#9e2a22' : (p.level === 1 ? '#1d7a6e' : (isDark ? '#7fa2a6' : '#6c7c80'));
      const rw = isCur ? 11 : (p.level === 1 ? 8 : 6);
      const rh = isCur ? 7 : (p.level === 1 ? 5.5 : 4.5);
      miniCtx.fillRect(px - rw / 2, py - rh / 2, rw, rh);
      lastMiniPoints.push({ id: p.id, x: px, y: py });
    });
  }

  // Collapse drawer by default on narrow viewports so 3D canvas stays unobstructed
  if (global.innerWidth < 1180) {
    setDrawerOpen(false);
  }
  sync();

  return {
    sync,
    showEdgeCard,
    hideEdgeCard,
    applyTheme,
    syncLayout,
    renderMinimap
  };
}

global.PanelControlOverlay = {
  mountControlOverlay
};
})(window);
