/* Spatial Canvas Engine · Panel Object System · 7 Semantic 3D Connectors & Path Routing */
(function(global) {
'use strict';

const RELATION_TYPES = {
  mainline: {
    id: 'mainline',
    label: '主线',
    glyph: '━━▶',
    color: 0x9e2a22,
    cssColor: '#9e2a22',
    radius: 0.082,
    yLift: 0.22,
    dashed: false,
    doubleRail: false,
    arrowScale: 1.25
  },
  branch: {
    id: 'branch',
    label: '分支',
    glyph: '╰─▶',
    color: 0x1d7a6e,
    cssColor: '#1d7a6e',
    radius: 0.055,
    yLift: 0.36,
    dashed: false,
    doubleRail: false,
    arrowScale: 1.0
  },
  parallel: {
    id: 'parallel',
    label: '并列',
    glyph: '═══',
    color: 0x3b6ea5,
    cssColor: '#3b6ea5',
    radius: 0.042,
    yLift: 0.30,
    dashed: false,
    doubleRail: true,
    arrowScale: 0.85
  },
  convergence: {
    id: 'convergence',
    label: '汇合',
    glyph: '❯━▶',
    color: 0xb45309,
    cssColor: '#b45309',
    radius: 0.062,
    yLift: 0.48,
    dashed: false,
    doubleRail: false,
    arrowScale: 1.1
  },
  dependency: {
    id: 'dependency',
    label: '依赖',
    glyph: '╌╌▶',
    color: 0x7c3aed,
    cssColor: '#7c3aed',
    radius: 0.046,
    yLift: 0.88,
    dashed: true,
    dashStep: 0.55,
    doubleRail: false,
    arrowScale: 0.98
  },
  'cross-reference': {
    id: 'cross-reference',
    label: '交叉引用',
    glyph: '┄┄▶',
    color: 0x0284c7,
    cssColor: '#0284c7',
    radius: 0.04,
    yLift: 1.55,
    dashed: true,
    dashStep: 0.38,
    doubleRail: false,
    arrowScale: 0.92
  },
  feedback: {
    id: 'feedback',
    label: '反馈回环',
    glyph: '↩─▶',
    color: 0xc2410c,
    cssColor: '#c2410c',
    radius: 0.056,
    yLift: 1.12,
    dashed: true,
    dashStep: 0.48,
    doubleRail: false,
    arrowScale: 1.12
  }
};

function createConnectorGraph({ THREE, parentGroup }) {
  const root = new THREE.Group();
  root.name = 'PanelConnectorGroup';
  parentGroup.add(root);

  const visibleTypes = new Set(Object.keys(RELATION_TYPES));
  let routeType = 'curve'; // 'curve' | 'ortho' | 'straight'
  let drawProgress = 1;
  let selectedEdgeId = null;
  let activePanelId = null;

  const edgeEntries = new Map(); // relId -> { rel, group, pickMesh, pulse, curve, arrow, label }
  const pickTargets = [];
  const hubMeshes = [];

  function disposeGroup(g) {
    g.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  function clear() {
    disposeGroup(root);
    while (root.children.length) root.remove(root.children[0]);
    edgeEntries.clear();
    pickTargets.length = 0;
    hubMeshes.length = 0;
  }

  /**
   * Select optimal 6-direction panel anchors in world space based on relative panel offset.
   */
  function pickAnchors(srcBox, dstBox, relType) {
    const dx = dstBox.pos.x - srcBox.pos.x;
    const dz = dstBox.pos.z - srcBox.pos.z;
    const sy = srcBox.pos.y + srcBox.depth * 0.65;
    const dy = dstBox.pos.y + dstBox.depth * 0.65;

    if (relType === 'feedback') {
      return {
        start: new THREE.Vector3(srcBox.pos.x + srcBox.w * 0.5, sy, srcBox.pos.z),
        end: new THREE.Vector3(dstBox.pos.x + dstBox.w * 0.5, dy, dstBox.pos.z + dstBox.h * 0.2)
      };
    }

    if (Math.abs(dx) >= Math.abs(dz) * 1.15) {
      const sign = dx >= 0 ? 1 : -1;
      return {
        start: new THREE.Vector3(srcBox.pos.x + sign * srcBox.w * 0.5, sy, srcBox.pos.z),
        end: new THREE.Vector3(dstBox.pos.x - sign * dstBox.w * 0.5, dy, dstBox.pos.z)
      };
    }
    const signZ = dz >= 0 ? 1 : -1;
    return {
      start: new THREE.Vector3(srcBox.pos.x, sy, srcBox.pos.z + signZ * srcBox.h * 0.5),
      end: new THREE.Vector3(dstBox.pos.x, dy, dstBox.pos.z - signZ * dstBox.h * 0.5)
    };
  }

  function buildCurvePoints(start, end, rel, hubPos) {
    const meta = RELATION_TYPES[rel.type] || RELATION_TYPES.branch;
    const lift = meta.yLift;
    const mode = routeType;

    if (rel.type === 'feedback') {
      const outerX = Math.max(start.x, end.x) + 4.4;
      const p1 = new THREE.Vector3(outerX, Math.max(start.y, end.y) + lift, start.z + 0.5);
      const p2 = new THREE.Vector3(outerX, Math.max(start.y, end.y) + lift, end.z - 0.4);
      return [start, p1, p2, end];
    }

    if (rel.type === 'convergence' && hubPos) {
      const mid = new THREE.Vector3((start.x + hubPos.x) * 0.5, Math.max(start.y, hubPos.y) + lift * 0.5, (start.z + hubPos.z) * 0.5);
      return [start, mid, hubPos, end];
    }

    if (mode === 'straight') {
      const mid = start.clone().lerp(end, 0.5);
      mid.y += lift * 0.42;
      return [start, mid, end];
    }

    if (mode === 'ortho') {
      const mx = (start.x + end.x) * 0.5;
      const mz = (start.z + end.z) * 0.5;
      const y = Math.max(start.y, end.y) + lift;
      if (Math.abs(end.x - start.x) > Math.abs(end.z - start.z)) {
        return [
          start,
          new THREE.Vector3(mx, y, start.z),
          new THREE.Vector3(mx, y, end.z),
          end
        ];
      }
      return [
        start,
        new THREE.Vector3(start.x, y, mz),
        new THREE.Vector3(end.x, y, mz),
        end
      ];
    }

    // Default: smooth 3D spatial curve with Y avoidance
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + lift + (rel.type === 'cross-reference' ? 1.45 : 0.28);
    if (rel.type === 'cross-reference') {
      mid.z -= 3.8;
    } else if (rel.type === 'dependency') {
      mid.z -= 1.8;
    }
    return [start, mid, end];
  }

  function buildArrowMesh(color, scale) {
    const geo = new THREE.ConeGeometry(0.16 * scale, 0.42 * scale, 12);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.18,
      roughness: 0.35
    });
    return new THREE.Mesh(geo, mat);
  }

  function rebuild(relations, panelBoxes) {
    clear();

    // Detect convergence groups (multiple convergence edges sharing targetId)
    const convGroups = new Map();
    relations.forEach(rel => {
      if (rel.type === 'convergence') {
        if (!convGroups.has(rel.targetId)) convGroups.set(rel.targetId, []);
        convGroups.get(rel.targetId).push(rel);
      }
    });
    const convHubs = new Map();
    convGroups.forEach((rels, targetId) => {
      if (rels.length < 2) return;
      const dst = panelBoxes.get(targetId);
      if (!dst) return;
      let sx = 0, sz = 0, count = 0;
      rels.forEach(r => {
        const s = panelBoxes.get(r.sourceId);
        if (s) { sx += s.pos.x; sz += s.pos.z; count++; }
      });
      if (!count) return;
      const hubPos = new THREE.Vector3(
        (sx / count + dst.pos.x) * 0.5,
        dst.pos.y + RELATION_TYPES.convergence.yLift + 0.12,
        (sz / count + dst.pos.z) * 0.5
      );
      convHubs.set(targetId, hubPos);

      if (visibleTypes.has('convergence')) {
        const hubMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28, 1),
          new THREE.MeshStandardMaterial({
            color: RELATION_TYPES.convergence.color,
            emissive: RELATION_TYPES.convergence.color,
            emissiveIntensity: 0.25,
            roughness: 0.3
          })
        );
        hubMesh.position.copy(hubPos);
        root.add(hubMesh);
        hubMeshes.push(hubMesh);
      }
    });

    relations.forEach(rel => {
      const meta = RELATION_TYPES[rel.type] || RELATION_TYPES.branch;
      const srcBox = panelBoxes.get(rel.sourceId);
      const dstBox = panelBoxes.get(rel.targetId);
      if (!srcBox || !dstBox) return;

      const group = new THREE.Group();
      group.visible = visibleTypes.has(rel.type);
      root.add(group);

      const { start, end } = pickAnchors(srcBox, dstBox, rel.type);
      const hubPos = convHubs.get(rel.targetId) || null;
      const pts = buildCurvePoints(start, end, rel, hubPos);
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', routeType === 'ortho' ? 0.08 : 0.5);

      const mat = new THREE.MeshStandardMaterial({
        color: meta.color,
        emissive: meta.color,
        emissiveIntensity: 0.14,
        roughness: 0.42,
        transparent: true,
        opacity: 0.9
      });

      const lineMeshes = [];
      if (meta.dashed) {
        // Segmented 3D dash tubes for unmistakable non-color semantic distinction
        const totalLen = curve.getLength();
        const segLen = meta.dashStep || 0.5;
        const count = Math.max(4, Math.floor(totalLen / (segLen * 1.65)));
        for (let i = 0; i < count; i++) {
          const t0 = i / count;
          const t1 = Math.min(1, t0 + 0.58 / count);
          const pA = curve.getPoint(t0);
          const pB = curve.getPoint(t1);
          const segCurve = new THREE.LineCurve3(pA, pB);
          const dashMesh = new THREE.Mesh(new THREE.TubeGeometry(segCurve, 2, meta.radius, 8, false), mat);
          dashMesh.userData.tProgress = t0;
          group.add(dashMesh);
          lineMeshes.push(dashMesh);
        }
      } else {
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, meta.radius, 10, false), mat);
        group.add(tube);
        lineMeshes.push(tube);

        if (meta.doubleRail) {
          const offsetPts = pts.map(p => new THREE.Vector3(p.x, p.y, p.z + 0.24));
          const rail2 = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetPts), 24, meta.radius * 0.82, 8, false),
            mat
          );
          group.add(rail2);
          lineMeshes.push(rail2);
        }
      }

      // Source anchor bead (branch / dependency diamond)
      const anchorGeo = rel.type === 'dependency'
        ? new THREE.OctahedronGeometry(0.14, 0)
        : new THREE.SphereGeometry(0.11, 10, 10);
      const anchorBead = new THREE.Mesh(anchorGeo, mat);
      anchorBead.position.copy(start);
      group.add(anchorBead);

      // End arrowhead
      const arrow = buildArrowMesh(meta.color, meta.arrowScale);
      const endTip = curve.getPoint(0.98);
      const endTan = curve.getTangent(0.98).normalize();
      arrow.position.copy(endTip);
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan);
      group.add(arrow);

      // Bidirectional secondary arrow at start
      let startArrow = null;
      if (rel.direction === 'bidirectional') {
        startArrow = buildArrowMesh(meta.color, meta.arrowScale * 0.85);
        const stTip = curve.getPoint(0.03);
        const stTan = curve.getTangent(0.03).normalize().negate();
        startArrow.position.copy(stTip);
        startArrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stTan);
        group.add(startArrow);
      }

      // Subtle animated pulse sphere on mainline / feedback / convergence
      let pulse = null;
      if (rel.type === 'mainline' || rel.type === 'feedback' || rel.type === 'convergence') {
        pulse = new THREE.Mesh(
          new THREE.SphereGeometry(meta.radius * 1.65, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
        );
        group.add(pulse);
      }

      // Invisible thickened raycast tube for effortless clicking
      const pickMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.28, 6, false),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      pickMesh.userData = { pickKind: 'connector', relation: rel };
      group.add(pickMesh);
      pickTargets.push(pickMesh);

      edgeEntries.set(rel.id, {
        rel,
        meta,
        group,
        mat,
        lineMeshes,
        arrow,
        startArrow,
        pulse,
        curve,
        pickMesh
      });
    });

    applyHighlightAndProgress();
  }

  function applyHighlightAndProgress() {
    edgeEntries.forEach(entry => {
      const { rel, group, mat, lineMeshes, arrow, startArrow, curve } = entry;
      group.visible = visibleTypes.has(rel.type);
      if (!group.visible) return;

      const isSelected = selectedEdgeId === rel.id;
      const isAttached = activePanelId && (rel.sourceId === activePanelId || rel.targetId === activePanelId);
      const baseOpacity = isSelected ? 1.0 : (isAttached ? 0.96 : (activePanelId ? 0.34 : 0.78));
      mat.opacity = baseOpacity;
      mat.emissiveIntensity = isSelected ? 0.55 : (isAttached ? 0.26 : 0.08);

      const p = Math.max(0.02, Math.min(1, drawProgress));
      if (entry.meta.dashed) {
        lineMeshes.forEach(m => {
          m.visible = (m.userData.tProgress || 0) <= p;
        });
      } else {
        lineMeshes.forEach(m => {
          if (m.geometry && m.geometry.index) {
            const total = m.geometry.index.count;
            m.geometry.setDrawRange(0, Math.floor(total * p));
          }
        });
      }
      const tipT = Math.max(0.02, Math.min(0.98, p));
      arrow.position.copy(curve.getPoint(tipT));
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(tipT).normalize());
      arrow.visible = p > 0.08;
      if (startArrow) startArrow.visible = p > 0.25;
    });
  }

  function advance(now, reducedMotion) {
    if (reducedMotion) {
      edgeEntries.forEach(e => { if (e.pulse) e.pulse.visible = false; });
      return;
    }
    const t = (now * 0.00028) % 1;
    edgeEntries.forEach((e, idx) => {
      if (!e.pulse || !e.group.visible) return;
      e.pulse.visible = drawProgress >= 0.98;
      const phase = (t + idx * 0.17) % 1;
      e.pulse.position.copy(e.curve.getPoint(phase));
    });
    hubMeshes.forEach(h => {
      h.rotation.y = now * 0.0012;
    });
  }

  return {
    RELATION_TYPES,
    root,
    rebuild,
    advance,
    getPickTargets: () => pickTargets.filter(m => m.parent?.visible),
    setRouteType(next) { routeType = next; },
    getRouteType: () => routeType,
    setVisibleTypes(set) {
      visibleTypes.clear();
      set.forEach(t => visibleTypes.add(t));
      applyHighlightAndProgress();
    },
    toggleType(type, visible) {
      if (visible) visibleTypes.add(type);
      else visibleTypes.delete(type);
      applyHighlightAndProgress();
    },
    getVisibleTypes: () => new Set(visibleTypes),
    setDrawProgress(val) {
      drawProgress = val;
      applyHighlightAndProgress();
    },
    setActiveContext(panelId, edgeId) {
      activePanelId = panelId;
      selectedEdgeId = edgeId;
      applyHighlightAndProgress();
    }
  };
}

global.PanelConnectorGraph = {
  RELATION_TYPES,
  createConnectorGraph
};
})(window);
