/* Spatial Canvas Engine · Panel Object System · P0 Classic 3D Diagrams (Panel-Local Coordinates) */
(function(global) {
'use strict';

function makeLabelTexture(THREE, text, { bg = '#fdfbf7', fg = '#1e293b', border = '#9e2a22', hasLink = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 168;
  const ctx = canvas.getContext('2d');

  // Rounded card surface
  const r = 24;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 148, r);
  ctx.fill();
  ctx.lineWidth = hasLink ? 8 : 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = '700 44px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, hasLink ? 68 : 84);

  if (hasLink) {
    ctx.fillStyle = '#1d7a6e';
    ctx.font = '700 28px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
    ctx.fillText('↳ 点击钻入子面板', 256, 122);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Build a true 3D diagram group in panel-local coordinates (seated on panel top surface y = panelDepth).
 * Supports P0 5 classic diagram types: fishbone, tree, mind-map, flowchart, org-chart.
 */
function buildClassicDiagram3D({ THREE, diagramSpec, panel, themeMode = 'atelier' }) {
  const group = new THREE.Group();
  group.name = `Diagram-${diagramSpec.type}-${panel.id}`;
  // Offset slightly toward front half of panel so header stays clear at -Z
  const baseY = panel.size.depth + 0.04;
  group.position.set(0, baseY, 0.35);

  const isDark = themeMode === 'dark' || themeMode === 'neon';
  const cardBg = isDark ? '#1a2629' : '#fdfaf3';
  const cardFg = isDark ? '#eaf4f2' : '#1e293b';
  const lineColor = diagramSpec.type === 'fishbone' ? 0x9e2a22
    : diagramSpec.type === 'mind-map' ? 0x1d7a6e
    : diagramSpec.type === 'tree' ? 0x2563eb
    : diagramSpec.type === 'flowchart' ? 0xb45309
    : 0x3b6ea5;

  const nodeMeshes = new Map();
  const pickTargets = [];
  const nodeById = new Map();
  (diagramSpec.nodes || []).forEach(n => nodeById.set(n.id, n));

  const scaleX = (panel.size.width * 0.88) / 7.4;
  const scaleZ = (panel.size.height * 0.66) / 3.9;
  const toLocal = pos => new THREE.Vector3((pos.x || 0) * scaleX, (pos.y || 0) + 0.08, (pos.z || 0) * scaleZ);

  // 1. Special structural spine for Fishbone
  if (diagramSpec.type === 'fishbone') {
    const spineCurve = new THREE.LineCurve3(
      new THREE.Vector3(-3.3 * scaleX, 0.06, 0),
      new THREE.Vector3(2.8 * scaleX, 0.06, 0)
    );
    const spine = new THREE.Mesh(
      new THREE.TubeGeometry(spineCurve, 8, 0.048, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x9e2a22, roughness: 0.4 })
    );
    group.add(spine);
  }

  // 2. Render diagram-internal edges in 3D panel-local coordinates
  (diagramSpec.edges || []).forEach(edge => {
    const src = nodeById.get(edge.sourceId);
    const dst = nodeById.get(edge.targetId);
    if (!src || !dst) return;
    const a = toLocal(src.position);
    const b = toLocal(dst.position);

    let pts;
    if (diagramSpec.type === 'fishbone') {
      const joinX = Math.min(2.2 * scaleX, a.x + 0.9 * scaleX);
      pts = [a, new THREE.Vector3(joinX, 0.06, 0), b];
    } else if (edge.routeType === 'ortho' || diagramSpec.type === 'tree' || diagramSpec.type === 'org-chart') {
      const midZ = (a.z + b.z) * 0.5;
      pts = [a, new THREE.Vector3(a.x, 0.06, midZ), new THREE.Vector3(b.x, 0.06, midZ), b];
    } else if (edge.routeType === 'curve' || diagramSpec.type === 'mind-map') {
      const mid = a.clone().lerp(b, 0.5);
      mid.y += 0.14;
      pts = [a, mid, b];
    } else {
      pts = [a, b];
    }

    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.12);
    const isCollab = edge.type === 'collab';
    const edgeMat = new THREE.MeshStandardMaterial({
      color: isCollab ? 0x64748b : lineColor,
      roughness: 0.45,
      transparent: isCollab,
      opacity: isCollab ? 0.65 : 0.92
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, isCollab ? 0.022 : 0.03, 6, false), edgeMat);
    group.add(tube);
  });

  // 3. Render 3D diagram nodes
  (diagramSpec.nodes || []).forEach(node => {
    const pos = toLocal(node.position);
    const isPrimary = node.role === 'effect' || node.role === 'center' || node.role === 'root' || node.role === 'director';
    const isDiamond = node.shape === 'diamond' || node.role === 'decision';
    const hasLink = !!node.linkedPanelId;

    const w = isPrimary ? 1.52 : (node.role === 'leaf' || node.role === 'cause' ? 1.28 : 1.38);
    const d = isPrimary ? 0.62 : 0.52;
    const h = isPrimary ? 0.15 : 0.11;

    const nodeGroup = new THREE.Group();
    nodeGroup.position.set(pos.x, pos.y, pos.z);
    group.add(nodeGroup);

    const borderHex = hasLink ? '#1d7a6e' : (isPrimary ? '#9e2a22' : '#475569');
    const bodyColor = hasLink ? 0x1d7a6e : (isPrimary ? 0x9e2a22 : lineColor);

    let bodyGeo;
    if (isDiamond) {
      bodyGeo = new THREE.CylinderGeometry(0.46, 0.46, h, 4);
    } else {
      bodyGeo = new THREE.BoxGeometry(w, h, d);
    }
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      emissive: bodyColor,
      emissiveIntensity: hasLink ? 0.22 : 0.08,
      roughness: 0.42
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    if (isDiamond) body.rotation.y = Math.PI / 4;
    nodeGroup.add(body);

    // Top readable label plate
    const tex = makeLabelTexture(THREE, node.label, {
      bg: cardBg,
      fg: cardFg,
      border: borderHex,
      hasLink
    });
    const topPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.98, d * 0.96),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    topPlane.rotation.x = -Math.PI / 2;
    topPlane.position.y = h * 0.5 + 0.008;
    nodeGroup.add(topPlane);

    // Glowing drill-in pip if linkedPanelId exists
    if (hasLink) {
      const pip = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.55 })
      );
      pip.position.set(w * 0.44, h * 0.5 + 0.05, -d * 0.36);
      nodeGroup.add(pip);
    }

    // Raycast metadata
    const pickPayload = {
      pickKind: 'diagram-node',
      panelId: panel.id,
      diagramId: diagramSpec.diagramId,
      diagramType: diagramSpec.type,
      node
    };
    body.userData = pickPayload;
    topPlane.userData = pickPayload;
    pickTargets.push(body, topPlane);

    nodeMeshes.set(node.id, { node, nodeGroup, body, bodyMat, baseY: pos.y });
  });

  let selectedNodeId = null;

  function highlightNode(nodeId) {
    selectedNodeId = nodeId;
    nodeMeshes.forEach((entry, id) => {
      const active = id === nodeId;
      entry.nodeGroup.position.y = entry.baseY + (active ? 0.18 : 0);
      entry.bodyMat.emissiveIntensity = active ? 0.58 : (entry.node.linkedPanelId ? 0.22 : 0.08);
    });
  }

  return {
    group,
    pickTargets,
    highlightNode,
    getSelectedNodeId: () => selectedNodeId
  };
}

global.PanelClassicDiagrams3D = {
  buildClassicDiagram3D
};
})(window);
