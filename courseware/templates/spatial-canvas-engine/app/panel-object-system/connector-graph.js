/* Spatial Canvas Engine · Panel Object System · 7 Semantic 3D Connectors × 5 Switchable Visual Styles */
(function(global) {
'use strict';

const CONNECTOR_STYLES = [
  { id: 'ribbon',         label: '建筑珐琅扁带', sub: '方案 A · 默认' },
  { id: 'pcb-bus',        label: '电路正交母线', sub: '方案 B · 规整' },
  { id: 'glass-fiber',    label: '磨砂光导纤维', sub: '方案 C · 通透' },
  { id: 'silk-pin',       label: '策展丝线铆钉', sub: '方案 D · 轻盈' },
  { id: 'embossed-track', label: '浮雕双轨导槽', sub: '方案 E · 醒目' }
];

const RELATION_TYPES = {
  mainline: {
    id: 'mainline',
    label: '主线',
    glyph: '━━▶',
    color: 0x9e2a22,
    hiColor: 0xd96b5b,
    cssColor: '#9e2a22',
    halfWidth: 0.095,
    yLift: 0.08,
    dashed: false,
    doubleRail: false,
    arrowScale: 1.15
  },
  branch: {
    id: 'branch',
    label: '分支',
    glyph: '╰─▶',
    color: 0x1d7a6e,
    hiColor: 0x4ec4b4,
    cssColor: '#1d7a6e',
    halfWidth: 0.072,
    yLift: 0.11,
    dashed: false,
    doubleRail: false,
    arrowScale: 1.0
  },
  parallel: {
    id: 'parallel',
    label: '并列',
    glyph: '═══',
    color: 0x3b6ea5,
    hiColor: 0x7cb0e8,
    cssColor: '#3b6ea5',
    halfWidth: 0.058,
    yLift: 0.09,
    dashed: false,
    doubleRail: true,
    arrowScale: 0.88
  },
  convergence: {
    id: 'convergence',
    label: '汇合',
    glyph: '❯━▶',
    color: 0xb45309,
    hiColor: 0xf59e0b,
    cssColor: '#b45309',
    halfWidth: 0.076,
    yLift: 0.14,
    dashed: false,
    doubleRail: false,
    arrowScale: 1.05
  },
  dependency: {
    id: 'dependency',
    label: '依赖',
    glyph: '╌╌▶',
    color: 0x6d28d9,
    hiColor: 0xa78bfa,
    cssColor: '#6d28d9',
    halfWidth: 0.056,
    yLift: 0.36,
    dashed: true,
    dashStep: 0.62,
    doubleRail: false,
    arrowScale: 0.96
  },
  'cross-reference': {
    id: 'cross-reference',
    label: '交叉引用',
    glyph: '┄┄▶',
    color: 0x0369a1,
    hiColor: 0x38bdf8,
    cssColor: '#0369a1',
    halfWidth: 0.05,
    yLift: 0.88,
    dashed: true,
    dashStep: 0.44,
    doubleRail: false,
    arrowScale: 0.92
  },
  feedback: {
    id: 'feedback',
    label: '反馈回环',
    glyph: '↩─▶',
    color: 0xc2410c,
    hiColor: 0xfb923c,
    cssColor: '#c2410c',
    halfWidth: 0.068,
    yLift: 0.46,
    dashed: true,
    dashStep: 0.56,
    doubleRail: false,
    arrowScale: 1.05
  }
};

function createConnectorGraph({ THREE, parentGroup }) {
  const root = new THREE.Group();
  root.name = 'PanelConnectorGroup';
  parentGroup.add(root);

  const visibleTypes = new Set(Object.keys(RELATION_TYPES));
  let connectorStyle = 'ribbon'; // 'ribbon' | 'pcb-bus' | 'glass-fiber' | 'silk-pin' | 'embossed-track'
  let routeType = 'curve';       // 'curve' | 'ortho' | 'straight'
  let themeMode = 'atelier';
  let drawProgress = 1;
  let selectedEdgeId = null;
  let activePanelId = null;

  const edgeEntries = new Map();
  const pickTargets = [];
  const animatedHubs = [];

  // Build reusable flat ribbon geometry along any 3D curve (horizontal ribbon with subtle thickness)
  function createFlatRibbonGeometry(curve, halfW, thickness, segments = 40) {
    const pts = curve.getPoints(segments);
    const up = new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();

    const positions = [];
    const normals = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const p = pts[i];
      if (i === 0) tan.subVectors(pts[1], pts[0]);
      else if (i === segments) tan.subVectors(pts[i], pts[i - 1]);
      else tan.subVectors(pts[i + 1], pts[i - 1]);
      tan.y = 0;
      if (tan.lengthSq() < 1e-6) tan.set(1, 0, 0);
      tan.normalize();
      right.crossVectors(tan, up).normalize();

      const lx = p.x - right.x * halfW, lz = p.z - right.z * halfW;
      const rx = p.x + right.x * halfW, rz = p.z + right.z * halfW;
      const topY = p.y + thickness * 0.5;
      const botY = p.y - thickness * 0.5;

      // 4 vertices per cross section: 0=topL, 1=topR, 2=botR, 3=botL
      positions.push(lx, topY, lz, rx, topY, rz, rx, botY, rz, lx, botY, lz);
      normals.push(0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0);
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 4, b = (i + 1) * 4;
      // Top face
      indices.push(a + 0, a + 1, b + 1, a + 0, b + 1, b + 0);
      // Right side bevel
      indices.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
      // Left side bevel
      indices.push(a + 3, a + 0, b + 0, a + 3, b + 0, b + 3);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Sleek flat swallowtail arrowhead (replaces chunky ConeGeometry)
  function createSwallowtailArrowMesh(color, scale = 1, emissiveIntensity = 0.14) {
    const s = 0.24 * scale;
    const shape = new THREE.Shape();
    shape.moveTo(0, s * 1.18);          // sharp tip (+Y in 2D, rotated to +Z / tangent)
    shape.lineTo(s * 0.78, -s * 0.85);  // right wing
    shape.lineTo(0, -s * 0.42);         // swallowtail notch
    shape.lineTo(-s * 0.78, -s * 0.85); // left wing
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.055 * scale,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2
    });
    // Orient so flat plane lies in XZ and tip points along +Y (for quaternion.setFromUnitVectors(0,1,0))
    geo.center();
    geo.rotateX(0); // tip already points +Y!
    // Wait: we want the flat face parallel to XZ when pointing horizontally!
    // If tip points +Y, rotating around X by 0 means flat face is XY; when aligned to horizontal tangent,
    // we'll orient via lookAt / basis matrix in placeArrow()!
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity,
      roughness: 0.34,
      metalness: 0.12
    });
    return new THREE.Mesh(geo, mat);
  }

  // Orient a flat arrow (whose tip is +Y and face normal is +Z) to lie flat in XZ pointing along `dir`
  function placeFlatArrow(mesh, pos, dir) {
    const forward = dir.clone();
    if (forward.lengthSq() < 1e-6) forward.set(0, 0, 1);
    forward.normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, up);
    if (right.lengthSq() < 1e-5) right.set(1, 0, 0);
    right.normalize();
    const trueUp = new THREE.Vector3().crossVectors(right, forward).normalize();
    // Basis: X = right, Y = forward (arrow tip), Z = trueUp (flat face normal)
    const m = new THREE.Matrix4().makeBasis(right, forward, trueUp);
    mesh.position.copy(pos);
    mesh.quaternion.setFromRotationMatrix(m);
  }

  function makePillTexture(label, bgHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 84;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 72, 36);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 43);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createPortSocket(pos, color, style, isDark) {
    const g = new THREE.Group();
    g.position.copy(pos);
    const ringBg = isDark ? 0x1c282c : 0xfcf9f2;

    if (style === 'pcb-bus') {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.06, 0.14),
        new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25 })
      );
      g.add(pad);
      return g;
    }

    if (style === 'silk-pin') {
      // Brass rivet pinhead
      const outer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.14, 0.05, 18),
        new THREE.MeshStandardMaterial({ color: 0xc59b46, roughness: 0.3, metalness: 0.65 })
      );
      const inner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.068, 14),
        new THREE.MeshStandardMaterial({ color: 0xf6e2a8, roughness: 0.25, metalness: 0.7 })
      );
      g.add(outer, inner);
      return g;
    }

    if (style === 'glass-fiber') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.032, 10, 22),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.65, roughness: 0.2 })
      );
      halo.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      g.add(halo, core);
      return g;
    }

    // Dual-ring architectural socket (ribbon & embossed-track)
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.155, 0.045, 20),
      new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.18 })
    );
    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.052, 18),
      new THREE.MeshStandardMaterial({ color: ringBg, roughness: 0.6 })
    );
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.065, 14),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.2 })
    );
    g.add(base, well, pin);
    return g;
  }

  function disposeGroup(g) {
    g.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(m => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }

  function clear() {
    disposeGroup(root);
    while (root.children.length) root.remove(root.children[0]);
    edgeEntries.clear();
    pickTargets.length = 0;
    animatedHubs.length = 0;
  }

  // Decide exit/entry side & outward unit normal for each relation
  function getSideMeta(srcBox, dstBox, relType) {
    const dx = dstBox.pos.x - srcBox.pos.x;
    const dz = dstBox.pos.z - srcBox.pos.z;
    if (relType === 'feedback') {
      return {
        srcSide: 'right', dstSide: 'right',
        srcNormal: new THREE.Vector3(1, 0, 0),
        dstNormal: new THREE.Vector3(1, 0, 0)
      };
    }
    if (relType === 'cross-reference' || relType === 'dependency') {
      return {
        srcSide: 'back', dstSide: 'back',
        srcNormal: new THREE.Vector3(0, 0, -1),
        dstNormal: new THREE.Vector3(0, 0, -1)
      };
    }
    if (Math.abs(dx) >= Math.abs(dz) * 1.15) {
      const s = dx >= 0 ? 1 : -1;
      return {
        srcSide: s > 0 ? 'right' : 'left',
        dstSide: s > 0 ? 'left' : 'right',
        srcNormal: new THREE.Vector3(s, 0, 0),
        dstNormal: new THREE.Vector3(-s, 0, 0)
      };
    }
    const sz = dz >= 0 ? 1 : -1;
    return {
      srcSide: sz > 0 ? 'front' : 'back',
      dstSide: sz > 0 ? 'back' : 'front',
      srcNormal: new THREE.Vector3(0, 0, sz),
      dstNormal: new THREE.Vector3(0, 0, -sz)
    };
  }

  function pointOnSide(box, side, offset = 0, yOffset = 0) {
    const y = box.pos.y + box.depth * 0.55 + yOffset;
    if (side === 'right') return new THREE.Vector3(box.pos.x + box.w * 0.5, y, box.pos.z + offset);
    if (side === 'left')  return new THREE.Vector3(box.pos.x - box.w * 0.5, y, box.pos.z + offset);
    if (side === 'front') return new THREE.Vector3(box.pos.x + offset, y, box.pos.z + box.h * 0.5);
    return new THREE.Vector3(box.pos.x + offset, y, box.pos.z - box.h * 0.5);
  }

  // Build rounded orthogonal polyline sampled into a single crash-free CatmullRomCurve3
  function buildFilletedOrthoCurve(waypoints, filletR = 0.65) {
    if (waypoints.length < 3) return new THREE.CatmullRomCurve3(waypoints);
    const sampled = [];
    const pushUnique = pt => {
      if (!sampled.length || sampled[sampled.length - 1].distanceToSquared(pt) > 1e-4) {
        sampled.push(pt.clone());
      }
    };
    let prev = waypoints[0].clone();
    pushUnique(prev);
    for (let i = 1; i < waypoints.length - 1; i++) {
      const curr = waypoints[i];
      const next = waypoints[i + 1];
      const v1 = new THREE.Vector3().subVectors(curr, prev);
      const v2 = new THREE.Vector3().subVectors(next, curr);
      const l1 = v1.length(), l2 = v2.length();
      const r = Math.min(filletR, l1 * 0.42, l2 * 0.42);
      if (r < 0.05) {
        pushUnique(curr);
        prev = curr.clone();
        continue;
      }
      const pBefore = curr.clone().addScaledVector(v1.normalize(), -r);
      const pAfter = curr.clone().addScaledVector(v2.normalize(), r);
      pushUnique(pBefore);
      const arc = new THREE.QuadraticBezierCurve3(pBefore, curr.clone(), pAfter);
      arc.getPoints(6).forEach(pushUnique);
      prev = pAfter;
    }
    pushUnique(waypoints[waypoints.length - 1]);
    if (sampled.length < 2) return new THREE.LineCurve3(waypoints[0], waypoints[waypoints.length - 1]);
    return new THREE.CatmullRomCurve3(sampled, false, 'centripetal', 0.05);
  }

  function buildCurve(startPort, endPort, srcNormal, dstNormal, rel, hubPos, usePcbBus) {
    const meta = RELATION_TYPES[rel.type] || RELATION_TYPES.branch;
    const lift = meta.yLift;
    const standoff = 0.28; // stop cleanly before target port rim!
    const start = startPort.clone().addScaledVector(srcNormal, 0.08);
    const end = endPort.clone().addScaledVector(dstNormal, standoff);

    if (rel.type === 'feedback') {
      const outerX = Math.max(start.x, end.x) + 4.3;
      const y = Math.max(start.y, end.y) + lift;
      return buildFilletedOrthoCurve([
        start,
        new THREE.Vector3(outerX, y, start.z),
        new THREE.Vector3(outerX, y, end.z),
        end
      ], 1.1);
    }

    if (rel.type === 'convergence' && hubPos) {
      const c1 = start.clone().addScaledVector(srcNormal, 1.4);
      c1.y += lift * 0.6;
      const c2 = hubPos.clone().add(new THREE.Vector3(0, 0, -0.55));
      const p1 = new THREE.CubicBezierCurve3(start, c1, c2, hubPos);
      const pts = [...p1.getPoints(16), end.clone()];
      return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.12);
    }

    // Precision PCB Bus or explicit Ortho mode: perpendicular trunk + filleted 90° bus!
    if (usePcbBus || routeType === 'ortho') {
      const y = Math.max(start.y, end.y) + lift;
      if (Math.abs(srcNormal.z) > 0.5 && Math.abs(dstNormal.z) > 0.5) {
        const midZ = (start.z + end.z) * 0.5;
        return buildFilletedOrthoCurve([
          start,
          new THREE.Vector3(start.x, y, midZ),
          new THREE.Vector3(end.x, y, midZ),
          end
        ], 0.72);
      }
      const midX = (start.x + end.x) * 0.5;
      return buildFilletedOrthoCurve([
        start,
        new THREE.Vector3(midX, y, start.z),
        new THREE.Vector3(midX, y, end.z),
        end
      ], 0.72);
    }

    if (routeType === 'straight') {
      const mid = start.clone().lerp(end, 0.5);
      mid.y += lift * 0.55;
      return new THREE.QuadraticBezierCurve3(start, mid, end);
    }

    // Default Curve: True Perpendicular-Tangent Cubic Bezier S-Curve!
    const dist = start.distanceTo(end);
    const tangentLen = Math.max(1.35, Math.min(dist * 0.42, 4.8));
    const cp1 = start.clone().addScaledVector(srcNormal, tangentLen);
    const cp2 = end.clone().addScaledVector(dstNormal, tangentLen);

    const archY = Math.max(start.y, end.y) + lift + (rel.type === 'cross-reference' ? 1.1 : 0.08);
    cp1.y = archY;
    cp2.y = archY;

    if (rel.type === 'cross-reference') {
      cp1.z -= 3.2;
      cp2.z -= 3.2;
    } else if (rel.type === 'dependency') {
      cp1.z -= 1.6;
      cp2.z -= 1.6;
    }

    return new THREE.CubicBezierCurve3(start, cp1, cp2, end);
  }

  function rebuild(relations, panelBoxes) {
    clear();
    const isDark = themeMode === 'dark' || themeMode === 'neon';
    const usePcbBus = connectorStyle === 'pcb-bus';

    // 1. Pre-group outgoing ports on the same (panelId, side) so branches never jam into one dot!
    const sideMetaMap = new Map();
    const outGroups = new Map();
    relations.forEach(rel => {
      const srcBox = panelBoxes.get(rel.sourceId);
      const dstBox = panelBoxes.get(rel.targetId);
      if (!srcBox || !dstBox) return;
      const sm = getSideMeta(srcBox, dstBox, rel.type);
      sideMetaMap.set(rel.id, sm);
      const key = `${rel.sourceId}:${sm.srcSide}`;
      if (!outGroups.has(key)) outGroups.set(key, []);
      outGroups.get(key).push({ rel, dstBox });
    });

    // Sort sibling outgoing edges left-to-right (or top-to-bottom) so connectors never cross!
    const portOffsets = new Map();
    outGroups.forEach((list, key) => {
      const side = key.split(':')[1];
      const horizontal = side === 'front' || side === 'back';
      list.sort((a, b) => horizontal ? (a.dstBox.pos.x - b.dstBox.pos.x) : (a.dstBox.pos.z - b.dstBox.pos.z));
      const spacing = usePcbBus ? 0 : 0.72; // PCB Bus shares a single clean trunk + diamond Via Hub!
      list.forEach((item, idx) => {
        portOffsets.set(item.rel.id, (idx - (list.length - 1) / 2) * spacing);
      });
    });

    // 2. Convergence Hubs + PCB Bus Via Hubs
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
        dst.pos.y + dst.depth * 0.55 + RELATION_TYPES.convergence.yLift,
        (sz / count + dst.pos.z) * 0.5
      );
      convHubs.set(targetId, hubPos);

      if (visibleTypes.has('convergence')) {
        const hubMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({
            color: RELATION_TYPES.convergence.color,
            emissive: RELATION_TYPES.convergence.color,
            emissiveIntensity: 0.22,
            roughness: 0.3
          })
        );
        hubMesh.position.copy(hubPos);
        root.add(hubMesh);
        animatedHubs.push(hubMesh);
      }
    });

    // PCB Bus Via Hubs (diamond nodes where shared branch trunk splits horizontally)
    if (usePcbBus) {
      outGroups.forEach((list, key) => {
        if (list.length < 2) return;
        const [panelId, side] = key.split(':');
        if (side !== 'front') return;
        const srcBox = panelBoxes.get(panelId);
        if (!srcBox) return;
        const branchList = list.filter(i => i.rel.type === 'branch' && visibleTypes.has('branch'));
        if (branchList.length < 2) return;
        const startP = pointOnSide(srcBox, 'front', 0);
        const avgDstZ = branchList.reduce((acc, i) => acc + (i.dstBox.pos.z - i.dstBox.h * 0.5), 0) / branchList.length;
        const splitPos = new THREE.Vector3(startP.x, startP.y + RELATION_TYPES.branch.yLift, (startP.z + avgDstZ) * 0.5);
        const via = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.08, 0.28),
          new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0xb45309, emissiveIntensity: 0.2, roughness: 0.35 })
        );
        via.rotation.y = Math.PI / 4;
        via.position.copy(splitPos);
        root.add(via);
      });
    }

    // 3. Build every relation in the active connectorStyle
    relations.forEach(rel => {
      const meta = RELATION_TYPES[rel.type] || RELATION_TYPES.branch;
      const srcBox = panelBoxes.get(rel.sourceId);
      const dstBox = panelBoxes.get(rel.targetId);
      const sm = sideMetaMap.get(rel.id);
      if (!srcBox || !dstBox || !sm) return;

      const group = new THREE.Group();
      group.visible = visibleTypes.has(rel.type);
      root.add(group);

      const startOff = portOffsets.get(rel.id) || 0;
      const startPort = pointOnSide(srcBox, sm.srcSide, startOff);
      const endPort = pointOnSide(dstBox, sm.dstSide, 0);
      const hubPos = convHubs.get(rel.targetId) || null;
      const curve = buildCurve(startPort, endPort, sm.srcNormal, sm.dstNormal, rel, hubPos, usePcbBus);

      const mainMat = new THREE.MeshStandardMaterial({
        color: meta.color,
        emissive: meta.color,
        emissiveIntensity: connectorStyle === 'glass-fiber' ? 0.65 : 0.12,
        roughness: connectorStyle === 'ribbon' ? 0.36 : 0.45,
        metalness: connectorStyle === 'pcb-bus' ? 0.22 : 0.08,
        transparent: true,
        opacity: 0.96
      });

      const lineMeshes = [];

      // Style-specific geometry builder
      if (meta.dashed) {
        const totalLen = curve.getLength();
        const step = meta.dashStep || 0.55;
        const count = Math.max(5, Math.floor(totalLen / (step * 1.55)));
        for (let i = 0; i < count; i++) {
          const t0 = i / count;
          const t1 = Math.min(1, t0 + 0.60 / count);
          const subCurve = new THREE.LineCurve3(curve.getPoint(t0), curve.getPoint(t1));
          const segGeo = (connectorStyle === 'ribbon' || connectorStyle === 'embossed-track' || connectorStyle === 'pcb-bus')
            ? createFlatRibbonGeometry(subCurve, meta.halfWidth * 0.85, 0.036, 2)
            : new THREE.TubeGeometry(subCurve, 2, connectorStyle === 'silk-pin' ? 0.024 : 0.034, 8, false);
          const dashMesh = new THREE.Mesh(segGeo, mainMat);
          dashMesh.userData.tProgress = t0;
          group.add(dashMesh);
          lineMeshes.push(dashMesh);
        }
      } else if (connectorStyle === 'ribbon' || connectorStyle === 'pcb-bus') {
        const hw = connectorStyle === 'pcb-bus' ? meta.halfWidth * 0.82 : meta.halfWidth;
        const ribbon = new THREE.Mesh(createFlatRibbonGeometry(curve, hw, 0.042, 42), mainMat);
        group.add(ribbon);
        lineMeshes.push(ribbon);

        // Soft ground shadow ribbon right on floor for tactile 3D float!
        const shadowPts = curve.getPoints(32).map(p => new THREE.Vector3(p.x, 0.014, p.z + 0.06));
        const shadowGeo = createFlatRibbonGeometry(new THREE.CatmullRomCurve3(shadowPts), hw * 1.15, 0.008, 32);
        const shadowMat = new THREE.MeshBasicMaterial({
          color: isDark ? 0x000000 : 0x263235,
          transparent: true,
          opacity: isDark ? 0.36 : 0.14,
          depthWrite: false
        });
        const shadowRibbon = new THREE.Mesh(shadowGeo, shadowMat);
        group.add(shadowRibbon);

        if (meta.doubleRail) {
          const offsetPts = curve.getPoints(28).map(p => new THREE.Vector3(p.x, p.y, p.z + 0.24));
          const rail2 = new THREE.Mesh(createFlatRibbonGeometry(new THREE.CatmullRomCurve3(offsetPts), hw * 0.78, 0.036, 28), mainMat);
          group.add(rail2);
          lineMeshes.push(rail2);
        }
      } else if (connectorStyle === 'glass-fiber') {
        // Outer frosted glass sheath
        const sheathMat = new THREE.MeshStandardMaterial({
          color: meta.hiColor,
          roughness: 0.18,
          metalness: 0.05,
          transparent: true,
          opacity: isDark ? 0.28 : 0.22,
          depthWrite: false
        });
        const sheath = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, meta.halfWidth * 1.35, 12, false), sheathMat);
        group.add(sheath);
        lineMeshes.push(sheath);

        // Bright thin inner core filament
        const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.026, 8, false), mainMat);
        group.add(core);
        lineMeshes.push(core);
      } else if (connectorStyle === 'silk-pin') {
        // Ultra-fine crisp matte silk thread + dashed ground projection
        const thread = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.025, 8, false), mainMat);
        group.add(thread);
        lineMeshes.push(thread);

        const groundPts = curve.getPoints(32).map(p => new THREE.Vector3(p.x, 0.016, p.z));
        const gLineGeo = new THREE.BufferGeometry().setFromPoints(groundPts);
        const gLineMat = new THREE.LineDashedMaterial({
          color: isDark ? 0x94a3b8 : 0x475569,
          dashSize: 0.18,
          gapSize: 0.16,
          transparent: true,
          opacity: 0.35
        });
        const gLine = new THREE.Line(gLineGeo, gLineMat);
        gLine.computeLineDistances();
        group.add(gLine);
      } else {
        // embossed-track: wide cream/slate base track + inset colored core ribbon + midpoint pill!
        const baseColor = isDark ? 0x2c3e43 : 0xffffff;
        const baseTrackMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.55,
          transparent: true,
          opacity: 0.94
        });
        const baseTrack = new THREE.Mesh(createFlatRibbonGeometry(curve, meta.halfWidth * 1.75, 0.032, 42), baseTrackMat);
        baseTrack.position.y = -0.012;
        group.add(baseTrack);
        lineMeshes.push(baseTrack);

        const coreRibbon = new THREE.Mesh(createFlatRibbonGeometry(curve, meta.halfWidth * 0.85, 0.046, 42), mainMat);
        group.add(coreRibbon);
        lineMeshes.push(coreRibbon);
      }

      // Port Sockets at both ends
      group.add(createPortSocket(startPort, meta.color, connectorStyle, isDark));
      group.add(createPortSocket(endPort, meta.color, connectorStyle, isDark));

      // Arrowhead (flat swallowtail dart, placed at midpoint for silk-pin or cleanly before port for others)
      const arrow = createSwallowtailArrowMesh(meta.color, meta.arrowScale, connectorStyle === 'glass-fiber' ? 0.55 : 0.16);
      const arrowT = connectorStyle === 'silk-pin' ? 0.52 : 0.99;
      placeFlatArrow(arrow, curve.getPoint(arrowT), curve.getTangent(arrowT));
      group.add(arrow);

      let startArrow = null;
      if (rel.direction === 'bidirectional') {
        startArrow = createSwallowtailArrowMesh(meta.color, meta.arrowScale * 0.88);
        placeFlatArrow(startArrow, curve.getPoint(0.03), curve.getTangent(0.03).negate());
        group.add(startArrow);
      }

      // Midpoint directional pill badge for embossed-track
      if (connectorStyle === 'embossed-track') {
        const midPt = curve.getPoint(0.5);
        const pillTex = makePillTexture(`${meta.label} ▸`, meta.cssColor);
        const pillMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1.18, 0.38),
          new THREE.MeshBasicMaterial({ map: pillTex, transparent: true })
        );
        pillMesh.rotation.x = -Math.PI / 2;
        pillMesh.position.set(midPt.x, midPt.y + 0.06, midPt.z);
        group.add(pillMesh);
      }

      // Flowing pulse bead for glass-fiber, mainline, convergence, feedback
      let pulse = null;
      if (connectorStyle === 'glass-fiber' || rel.type === 'mainline' || rel.type === 'feedback' || rel.type === 'convergence') {
        pulse = new THREE.Mesh(
          new THREE.SphereGeometry(connectorStyle === 'glass-fiber' ? 0.08 : 0.065, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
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
        mat: mainMat,
        lineMeshes,
        arrow,
        arrowT,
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
      const { rel, group, mat, lineMeshes, arrow, arrowT, startArrow, curve } = entry;
      group.visible = visibleTypes.has(rel.type);
      if (!group.visible) return;

      const isSelected = selectedEdgeId === rel.id;
      const isAttached = activePanelId && (rel.sourceId === activePanelId || rel.targetId === activePanelId);
      mat.opacity = isSelected ? 1.0 : (isAttached ? 0.98 : (activePanelId ? 0.42 : 0.92));
      mat.emissiveIntensity = isSelected ? 0.58 : (connectorStyle === 'glass-fiber' ? 0.65 : (isAttached ? 0.22 : 0.1));

      const p = Math.max(0.02, Math.min(1, drawProgress));
      if (entry.meta.dashed) {
        lineMeshes.forEach(m => { m.visible = (m.userData.tProgress || 0) <= p; });
      } else {
        lineMeshes.forEach(m => {
          if (m.geometry && m.geometry.index) {
            const total = m.geometry.index.count;
            m.geometry.setDrawRange(0, Math.floor(total * p));
          }
        });
      }
      const tipT = Math.max(0.02, Math.min(arrowT, p));
      placeFlatArrow(arrow, curve.getPoint(tipT), curve.getTangent(tipT));
      arrow.visible = p > 0.12;
      if (startArrow) startArrow.visible = p > 0.25;
    });
  }

  function advance(now, reducedMotion) {
    if (reducedMotion) {
      edgeEntries.forEach(e => { if (e.pulse) e.pulse.visible = false; });
      return;
    }
    const t = (now * 0.00026) % 1;
    let idx = 0;
    edgeEntries.forEach(e => {
      idx++;
      if (!e.pulse || !e.group.visible) return;
      e.pulse.visible = drawProgress >= 0.98;
      const phase = (t + idx * 0.17) % 1;
      e.pulse.position.copy(e.curve.getPoint(phase));
    });
    animatedHubs.forEach(h => { h.rotation.y = now * 0.0012; });
  }

  return {
    CONNECTOR_STYLES,
    RELATION_TYPES,
    root,
    rebuild,
    advance,
    getPickTargets: () => pickTargets.filter(m => m.parent?.visible),
    setConnectorStyle(style) { connectorStyle = style || 'ribbon'; },
    getConnectorStyle: () => connectorStyle,
    setThemeMode(t) { themeMode = t || 'atelier'; },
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
  CONNECTOR_STYLES,
  RELATION_TYPES,
  createConnectorGraph
};
})(window);
