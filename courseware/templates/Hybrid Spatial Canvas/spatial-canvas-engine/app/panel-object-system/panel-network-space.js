/* Spatial Canvas Engine · Panel Object System · Main Isolated 3D Space Controller */
(function(global) {
'use strict';

function makePanelSurfaceTexture(THREE, panel, { themeMode = 'atelier', isCurrent = false, isParentCtx = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 660;
  const ctx = canvas.getContext('2d');

  const isDark = themeMode === 'dark' || themeMode === 'neon';
  const bg = isDark ? (themeMode === 'neon' ? '#0f1b24' : '#182124') : '#fcf9f2';
  const headerBg = isDark ? '#202d31' : '#f3ece0';
  const ink = isDark ? '#edf5f3' : '#1d2d30';
  const muted = isDark ? '#9db2b5' : '#58696c';
  const accent = isCurrent ? '#9e2a22' : (isParentCtx ? '#1d7a6e' : (panel.accent || '#3b6ea5'));

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 660);

  // Header band (always kept legible even when child is open!)
  ctx.fillStyle = headerBg;
  ctx.fillRect(0, 0, 1024, 138);

  // Accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1024, 14);

  // Code badge
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(34, 34, 118, 72, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px ui-monospace,Consolas,monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(panel.code || panel.id, 93, 71);

  // Title & subtitle
  ctx.fillStyle = ink;
  ctx.font = '800 44px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(panel.title, 174, 64);

  ctx.fillStyle = muted;
  ctx.font = '600 26px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  ctx.fillText(panel.subtitle || '', 174, 108);

  // Level pill on right
  const lvlText = panel.level === 1 ? '一级主线 L1' : (panel.level === 2 ? '二级子面板 L2' : '三级嵌套 L3');
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(29,45,48,0.07)';
  ctx.beginPath();
  ctx.roundRect(790, 44, 198, 52, 26);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = '700 24px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(lvlText, 889, 71);

  // If panel does NOT have a 3D diagram occupying its surface, render crisp summary & tags on the slab
  if (!panel.diagramSpec) {
    ctx.fillStyle = ink;
    ctx.font = '500 30px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
    ctx.textAlign = 'left';
    const text = panel.summary || '';
    const maxW = 940;
    let line = '';
    let y = 215;
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW) {
        ctx.fillText(line, 42, y);
        line = ch;
        y += 48;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 42, y);

    // Tags
    let tx = 42;
    const ty = 550;
    (panel.tags || []).forEach(tag => {
      ctx.font = '700 24px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      const tw = ctx.measureText(tag).width + 38;
      ctx.fillStyle = isDark ? 'rgba(29,122,110,0.28)' : 'rgba(29,122,110,0.12)';
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, 48, 24);
      ctx.fill();
      ctx.fillStyle = isDark ? '#8be9db' : '#145a52';
      ctx.fillText(tag, tx + 19, ty + 25);
      tx += tw + 16;
    });
  } else {
    // Subtle diagram frame backdrop
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(29,45,48,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 162, 960, 466);
  }

  // Border outline
  ctx.strokeStyle = accent;
  ctx.lineWidth = isCurrent ? 14 : (isParentCtx ? 10 : 4);
  ctx.strokeRect(7, 7, 1010, 646);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPanelNetworkSpace({
  THREE,
  scene,
  renderer,
  camera,
  spec,
  reducedMotion = false,
  onPanelChange,
  onFocusCamera,
  onDiagramNodeSelect
}) {
  const root = new THREE.Group();
  root.name = 'PanelObjectSystemSpace';
  scene.add(root);

  const panelsGroup = new THREE.Group();
  panelsGroup.name = 'PanelModuleGroup';
  root.add(panelsGroup);

  const orchestrator = global.PanelMotionOrchestrator.createMotionOrchestrator({ reducedMotion });
  const connectors = global.PanelConnectorGraph.createConnectorGraph({ THREE, parentGroup: root });

  const panels = spec.panels || [];
  const relations = spec.relations || [];
  const mainline = spec.navigation?.mainline || [];
  const panelsById = Object.fromEntries(panels.map(p => [p.id, p]));

  let themeMode = 'atelier';
  let activeModel = 'mixed';
  let expandMode = 'spatial-branch';
  let currentPanelId = mainline[0] || panels[0]?.id || null;
  let selectedEdgeId = null;
  let selectedDiagramNode = null;

  const panelEntries = new Map(); // id -> { panel, group, bodyMesh, surfaceMesh, rimLine, diagram, basePos, targetPos, curScale, targetScale }
  const panelPickTargets = [];

  // Build 3D panel objects
  function buildPanels() {
    panels.forEach(panel => {
      const group = new THREE.Group();
      group.name = `Panel-${panel.id}`;
      const p = panel.transform.position;
      group.position.set(p.x, p.y, p.z);
      panelsGroup.add(group);

      const { width, height, depth } = panel.size;
      const bodyGeo = new THREE.BoxGeometry(width, depth, height);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: panel.level === 1 ? 0xded5c5 : 0xd0dad8,
        roughness: 0.65,
        metalness: 0.06,
        transparent: true,
        opacity: 1
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.position.y = depth * 0.5;
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      bodyMesh.userData = { pickKind: 'panel', panelId: panel.id };
      group.add(bodyMesh);

      const surfaceTex = makePanelSurfaceTexture(THREE, panel, { themeMode });
      const surfaceMat = new THREE.MeshBasicMaterial({ map: surfaceTex, transparent: true, opacity: 1 });
      const surfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.992, height * 0.992), surfaceMat);
      surfaceMesh.rotation.x = -Math.PI / 2;
      surfaceMesh.position.y = depth + 0.008;
      surfaceMesh.userData = { pickKind: 'panel', panelId: panel.id };
      group.add(surfaceMesh);

      panelPickTargets.push(bodyMesh, surfaceMesh);

      // Mount classic 3D diagram in panel-local coordinates if present
      let diagram = null;
      if (panel.diagramSpec && global.PanelClassicDiagrams3D) {
        diagram = global.PanelClassicDiagrams3D.buildClassicDiagram3D({
          THREE,
          diagramSpec: panel.diagramSpec,
          panel,
          themeMode
        });
        group.add(diagram.group);
      }

      panelEntries.set(panel.id, {
        panel,
        group,
        bodyMesh,
        bodyMat,
        surfaceMesh,
        surfaceMat,
        diagram,
        curPos: new THREE.Vector3(p.x, p.y, p.z),
        startPos: new THREE.Vector3(p.x, p.y, p.z),
        targetPos: new THREE.Vector3(p.x, p.y, p.z),
        curScale: 1,
        startScale: 1,
        targetScale: 1,
        curOpacity: 1,
        targetOpacity: 1,
        state: 'idle'
      });
    });
  }

  function getPanelBoxes(useTarget = false) {
    const map = new Map();
    panelEntries.forEach((entry, id) => {
      const pos = useTarget ? entry.targetPos : entry.curPos;
      const sc = useTarget ? entry.targetScale : entry.curScale;
      map.set(id, {
        pos: pos.clone(),
        w: entry.panel.size.width * sc,
        h: entry.panel.size.height * sc,
        depth: entry.panel.size.depth
      });
    });
    return map;
  }

  function refreshPanelTextures() {
    const cur = panelsById[currentPanelId];
    const parentId = cur?.parentId || null;
    panelEntries.forEach((entry, id) => {
      const oldTex = entry.surfaceMat.map;
      entry.surfaceMat.map = makePanelSurfaceTexture(THREE, entry.panel, {
        themeMode,
        isCurrent: id === currentPanelId,
        isParentCtx: id === parentId
      });
      entry.surfaceMat.needsUpdate = true;
      if (oldTex) oldTex.dispose();

      // Update slab side color for dark/light theme
      const isDark = themeMode === 'dark' || themeMode === 'neon';
      entry.bodyMat.color.setHex(
        id === currentPanelId ? 0x9e2a22
          : (id === parentId ? 0x1d7a6e : (isDark ? 0x26353a : 0xd8d0c0))
      );
    });
  }

  function rebuildConnectorsNow(useTarget = false) {
    connectors.rebuild(relations, getPanelBoxes(useTarget));
    connectors.setActiveContext(currentPanelId, selectedEdgeId);
  }

  function animateToLayout({ animateConnectors = true, duration = 620 } = {}) {
    orchestrator.cancelTrack('panel');
    orchestrator.cancelTrack('connector');

    const baseTargets = global.PanelLayoutModels.computeModelLayout(spec, activeModel);
    const curPanel = panelsById[currentPanelId];
    const choreographed = orchestrator.applyExpandChoreography(baseTargets, curPanel, panelsById, expandMode);

    panelEntries.forEach((entry, id) => {
      const goal = choreographed.get(id);
      if (!goal) return;
      entry.startPos.copy(entry.curPos);
      entry.targetPos.set(goal.position[0], goal.position[1], goal.position[2]);
      entry.startScale = entry.curScale;
      entry.targetScale = goal.scale;
      entry.targetOpacity = goal.opacity;
      entry.state = goal.state;
    });

    orchestrator.schedule('panel', {
      duration,
      easing: orchestrator.easeInOutCubic,
      onUpdate(t) {
        panelEntries.forEach(entry => {
          entry.curPos.lerpVectors(entry.startPos, entry.targetPos, t);
          entry.curScale = entry.startScale + (entry.targetScale - entry.startScale) * t;
          entry.group.position.copy(entry.curPos);
          entry.group.scale.setScalar(entry.curScale);
          entry.bodyMat.opacity = entry.curOpacity + (entry.targetOpacity - entry.curOpacity) * t;
          entry.surfaceMat.opacity = entry.bodyMat.opacity;
        });
        if (t >= 1) {
          panelEntries.forEach(e => { e.curOpacity = e.targetOpacity; });
        }
      },
      onComplete() {
        rebuildConnectorsNow(false);
        if (animateConnectors) {
          replayConnectorDraw();
        }
      }
    });

    if (orchestrator.isReduced()) {
      rebuildConnectorsNow(false);
      connectors.setDrawProgress(1);
    }
  }

  function replayConnectorDraw() {
    orchestrator.cancelTrack('connector');
    if (orchestrator.isReduced()) {
      connectors.setDrawProgress(1);
      return;
    }
    connectors.setDrawProgress(0.02);
    orchestrator.schedule('connector', {
      duration: 680,
      easing: orchestrator.easeOutCubic,
      onUpdate(t) {
        connectors.setDrawProgress(t);
      }
    });
  }

  function focusPanel(panelId, { animateCamera = true, animateDraw = true } = {}) {
    const p = panelsById[panelId];
    if (!p) return;
    currentPanelId = panelId;
    selectedEdgeId = null;
    selectedDiagramNode = null;

    // Clear diagram node highlights
    panelEntries.forEach(e => e.diagram?.highlightNode(null));

    refreshPanelTextures();
    animateToLayout({ animateConnectors: animateDraw });
    connectors.setActiveContext(currentPanelId, null);

    if (animateCamera && onFocusCamera) {
      const entry = panelEntries.get(panelId);
      const tPos = entry.targetPos.clone();
      let dist = p.level === 1 ? 18.5 : (p.level === 2 ? 15.5 : 13.5);
      if (p.parentId && expandMode === 'side-by-side') {
        const parEntry = panelEntries.get(p.parentId);
        if (parEntry) {
          tPos.lerp(parEntry.targetPos, 0.5);
          dist = 20.5;
        }
      }
      onFocusCamera([tPos.x, tPos.y + 0.2, tPos.z], dist, p);
    }

    if (onPanelChange) onPanelChange(p);
    overlay?.sync();
  }

  function fitOverview() {
    selectedEdgeId = null;
    connectors.setActiveContext(currentPanelId, null);
    if (onFocusCamera) {
      onFocusCamera([0, 0.2, 4.2], 62, null);
    }
    overlay?.hideEdgeCard();
  }

  function returnParent() {
    const cur = panelsById[currentPanelId];
    if (cur && cur.parentId) {
      focusPanel(cur.parentId, { animateCamera: true, animateDraw: true });
      return true;
    }
    return false;
  }

  function stepMainline(delta) {
    const cur = panelsById[currentPanelId];
    let root = cur;
    while (root && root.parentId) root = panelsById[root.parentId];
    const idx = Math.max(0, mainline.indexOf(root?.id || mainline[0]));
    const nextIdx = (idx + delta + mainline.length) % mainline.length;
    focusPanel(mainline[nextIdx], { animateCamera: true, animateDraw: true });
  }

  function switchSibling(delta) {
    const cur = panelsById[currentPanelId];
    if (!cur || !cur.parentId) return false;
    const sibs = panels.filter(p => p.parentId === cur.parentId);
    if (sibs.length < 2) return false;
    const idx = sibs.findIndex(s => s.id === cur.id);
    const next = sibs[(idx + delta + sibs.length) % sibs.length];
    focusPanel(next.id, { animateCamera: true, animateDraw: true });
    return true;
  }

  function setModel(modelId) {
    activeModel = modelId;
    animateToLayout({ animateConnectors: true, duration: 700 });
    overlay?.sync();
  }

  function setExpandMode(mode) {
    expandMode = mode;
    const cur = panelsById[currentPanelId];
    if (cur && !cur.parentId) {
      const firstChild = panels.find(p => p.parentId === cur.id);
      if (firstChild) {
        focusPanel(firstChild.id, { animateCamera: true, animateDraw: true });
        return;
      }
    }
    animateToLayout({ animateConnectors: true, duration: 580 });
    overlay?.sync();
  }

  function setRouteType(type) {
    connectors.setRouteType(type);
    rebuildConnectorsNow(false);
    replayConnectorDraw();
    overlay?.sync();
  }

  function setConnectorStyle(style) {
    connectors.setConnectorStyle(style);
    rebuildConnectorsNow(false);
    replayConnectorDraw();
    overlay?.sync();
  }

  function toggleRelationType(type, visible) {
    connectors.toggleType(type, visible);
    rebuildConnectorsNow(false);
    overlay?.sync();
  }

  function selectEdge(rel) {
    selectedEdgeId = rel ? rel.id : null;
    connectors.setActiveContext(currentPanelId, selectedEdgeId);
    if (rel) overlay?.showEdgeCard(rel);
    else overlay?.hideEdgeCard();
  }

  // Raycast clicking directly on renderer.domElement (distinguishing click vs orbit drag)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downPos = null;

  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    downPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', e => {
    if (!downPos || e.button !== 0) return;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (moved > 5) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    // Priority 1: Classic 3D diagram nodes inside panels
    const diagTargets = [];
    panelEntries.forEach(entry => {
      if (entry.diagram) diagTargets.push(...entry.diagram.pickTargets);
    });
    const diagHits = raycaster.intersectObjects(diagTargets, false);
    if (diagHits.length) {
      const info = diagHits[0].object.userData;
      const entry = panelEntries.get(info.panelId);
      entry?.diagram?.highlightNode(info.node.id);
      selectedDiagramNode = info;
      if (info.node.linkedPanelId && panelsById[info.node.linkedPanelId]) {
        focusPanel(info.node.linkedPanelId, { animateCamera: true, animateDraw: true });
      } else {
        if (currentPanelId !== info.panelId) focusPanel(info.panelId, { animateCamera: true, animateDraw: false });
        if (onDiagramNodeSelect) onDiagramNodeSelect(info);
        overlay?.sync();
      }
      return;
    }

    // Priority 2: 3D Connectors
    const edgeHits = raycaster.intersectObjects(connectors.getPickTargets(), false);
    if (edgeHits.length) {
      selectEdge(edgeHits[0].object.userData.relation);
      return;
    }

    // Priority 3: 3D Panel Modules
    const panelHits = raycaster.intersectObjects(panelPickTargets, false);
    if (panelHits.length) {
      const pid = panelHits[0].object.userData.panelId;
      focusPanel(pid, { animateCamera: true, animateDraw: true });
      return;
    }

    selectEdge(null);
  });

  // Build initial 3D scene
  buildPanels();
  refreshPanelTextures();
  rebuildConnectorsNow(false);

  // Mount Control Overlay, Breadcrumb Bar & Live Minimap
  const overlay = global.PanelControlOverlay
    ? global.PanelControlOverlay.mountControlOverlay({
      spec,
      api: {
        getState: () => ({
          currentPanelId,
          activeModel,
          expandMode,
          connectorStyle: connectors.getConnectorStyle(),
          routeType: connectors.getRouteType(),
          visibleRelTypes: connectors.getVisibleTypes(),
          selectedEdgeId,
          selectedDiagramNode,
          panelPositions: Object.fromEntries(
            [...panelEntries.entries()].map(([id, e]) => [id, [e.curPos.x, e.curPos.y, e.curPos.z]])
          )
        }),
        focusPanel,
        fitOverview,
        returnParent,
        stepMainline,
        switchSibling,
        setModel,
        setExpandMode,
        setConnectorStyle,
        setRouteType,
        toggleRelationType,
        replayConnectorDraw,
        selectEdge
      }
    })
    : null;

  function applyTheme(nextTheme) {
    themeMode = nextTheme || 'atelier';
    connectors.setThemeMode(themeMode);
    refreshPanelTextures();
    rebuildConnectorsNow(false);
    overlay?.applyTheme(themeMode);
  }

  function advance(now) {
    orchestrator.advance(now);
    connectors.advance(now, orchestrator.isReduced());
    overlay?.renderMinimap();
  }

  function syncLayout(leftInset, rightInset, courseMode) {
    overlay?.syncLayout(leftInset, rightInset, courseMode);
  }

  function getDebugState() {
    return {
      currentPanelId,
      activeModel,
      expandMode,
      connectorStyle: connectors.getConnectorStyle(),
      routeType: connectors.getRouteType(),
      visibleRelationTypes: [...connectors.getVisibleTypes()],
      selectedEdgeId,
      panelCount: panelEntries.size,
      relationCount: relations.length,
      panels: [...panelEntries.entries()].map(([id, e]) => ({
        id,
        level: e.panel.level,
        parentId: e.panel.parentId,
        position: [Number(e.curPos.x.toFixed(2)), Number(e.curPos.y.toFixed(2)), Number(e.curPos.z.toFixed(2))],
        scale: Number(e.curScale.toFixed(2)),
        state: e.state,
        hasDiagram: !!e.diagram
      }))
    };
  }

  return {
    root,
    advance,
    syncLayout,
    applyTheme,
    focusPanel,
    fitOverview,
    returnParent,
    stepMainline,
    switchSibling,
    setModel,
    setExpandMode,
    setConnectorStyle,
    setRouteType,
    toggleRelationType,
    replayConnectorDraw,
    selectEdge,
    setReducedMotion: flag => orchestrator.setReducedMotion(flag),
    getDebugState
  };
}

global.createPanelNetworkSpace = createPanelNetworkSpace;
})(window);
