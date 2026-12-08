/* Spatial Canvas Engine · 3D Mechanics Pop-up Book Panel */
(function(global){
'use strict';

const MECHANICS_CHAPTERS = [
  {id:'book-apple', title:'苹果的落下', formula:'h = ½gt²', paramLabel:'释放高度', options:['1.4 m','2.2 m','3.0 m'], note:'观察苹果在下落后半程经过的距离。'},
  {id:'book-cart', title:'推一辆小车', formula:'F = ma', paramLabel:'推力', options:['2 N','3 N','4 N'], note:'同一辆小车受到的推力越大，相同时间内走得越远。'},
  {id:'book-spring', title:'弹簧的伸长', formula:'F = kx', paramLabel:'悬挂载荷', options:['1 N','2 N','3 N'], note:'在弹性限度内，增加载荷会使弹簧伸得更长。'},
  {id:'book-lever', title:'杠杆的平衡', formula:'τ = Fr', paramLabel:'右侧力臂', options:['短','等长','长'], note:'两侧砝码等重，力臂较长的一侧下沉。'},
  {id:'book-pendulum', title:'摆锤的节拍', formula:'T ≈ 2π√(L/g)', paramLabel:'摆长', options:['1.30 m','2.08 m','2.86 m'], note:'改变摆线长度，观察摆锤往返的节奏。'},
  {id:'book-elevator', title:'电梯里的体重秤', formula:'N = m (g + a)', paramLabel:'电梯运动', options:[], note:'选择电梯的运动方式，预测示数，再播放验证。'},
  {id:'book-satellite', title:'环绕地球', formula:'T = 2πr / v', paramLabel:'演示倍速', options:['0.5×','1×','2×'], note:'观察卫星沿倾斜轨道绕行，倍速只改变演示时间。'}
];

const ELEVATOR_EXPERIMENTS = [
  {name:'加速上升', acceleration:2, direction:'向上', prediction:'变大'},
  {name:'匀速上升', acceleration:0, direction:'为零', prediction:'不变'},
  {name:'减速上升', acceleration:-2, direction:'向下', prediction:'变小'},
  {name:'加速下降', acceleration:-2, direction:'向下', prediction:'变小', descending:true},
  {name:'匀速下降', acceleration:0, direction:'为零', prediction:'不变', descending:true},
  {name:'减速下降', acceleration:2, direction:'向上', prediction:'变大', descending:true}
];

function createMechanicsBookPanel({
  THREE,
  layout,
  boardGroup,
  reducedMotion,
  standalone = false,
  onChapterChange,
  onOrbitStep,
  onOrbitReset
}) {
  const T = THREE;
  const SCALE = 0.72;
  const bookRoot = new T.Group();
  bookRoot.name = '力学立体书';
  // Hardcover bottom is at local y = -0.35; board top is y = 0.22.
  bookRoot.position.set(0, 0.22 + 0.35 * SCALE + 0.004, 0.08);
  bookRoot.scale.setScalar(SCALE);
  boardGroup.add(bookRoot);

  // Subtle local warm fill light to bring out paper folds and brass highlights.
  const bookLight = new T.PointLight(0xfff4df, 0.55, 16, 1.5);
  bookLight.position.set(-2.5, 6.2, 4.2);
  bookRoot.add(bookLight);

  function paperPrint(width, height, paint) {
    const sheet = document.createElement('canvas');
    sheet.width = width;
    sheet.height = height;
    const pen = sheet.getContext('2d');
    paint(pen);
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshStandardMaterial({
      map: texture,
      side: T.DoubleSide,
      alphaTest: 0.45,
      roughness: 0.96
    });
    const card = new T.Mesh(new T.PlaneGeometry(1, 1), material);
    card.castShadow = card.receiveShadow = true;
    return card;
  }

  function townStrip(ink, buildings) {
    for (const [x, w, h, kind, color] of buildings) {
      const base = 249, top = base - h;
      ink.save();
      ink.translate(x, 0);
      ink.beginPath();
      ink.moveTo(0, base);
      ink.lineTo(0, top);
      if (kind === 'dome') {
        ink.bezierCurveTo(0, top - 28, w * 0.26, top - 47, w * 0.46, top - 48);
        ink.lineTo(w * 0.5, top - 70);
        ink.lineTo(w * 0.55, top - 48);
        ink.bezierCurveTo(w * 0.84, top - 43, w, top - 24, w, top);
      } else if (kind === 'steps') {
        for (const [dx, dy] of [[0.14, 0], [0.14, -10], [0.28, -10], [0.28, -20], [0.72, -20], [0.72, -10], [0.86, -10], [0.86, 0]]) {
          ink.lineTo(w * dx, top + dy);
        }
      } else if (kind === 'gable') {
        ink.lineTo(w * 0.5, top - 26);
      }
      ink.lineTo(w, top);
      ink.lineTo(w, base);
      ink.closePath();
      ink.strokeStyle = '#f6efdf';
      ink.lineJoin = 'round';
      ink.lineWidth = 10;
      ink.stroke();
      ink.fillStyle = color;
      ink.fill();
      ink.save();
      ink.clip();
      for (let j = 0; j < 700; j++) {
        const px = ((j * 71) % 811) / 811 * w;
        const py = base - ((j * 317) % 821) / 821 * (h + 70);
        ink.fillStyle = j % 2 ? '#ffebc620' : '#35201318';
        ink.fillRect(px, py, 1 + j % 3, 2);
      }
      ink.restore();
      for (let row = 0; row < Math.max(1, Math.floor(h / 32)); row++) {
        for (let col = 0; col < 3; col++) {
          const wx = w * (0.12 + col * 0.29);
          const wy = base - 11 - row * 26;
          ink.fillStyle = '#e9c889';
          ink.beginPath();
          ink.moveTo(wx, wy);
          ink.lineTo(wx, wy - 10);
          ink.quadraticCurveTo(wx + w * 0.08, wy - 23, wx + w * 0.16, wy - 10);
          ink.lineTo(wx + w * 0.16, wy);
          ink.fill();
        }
      }
      ink.restore();
    }
  }

  function passengerPrint(p) {
    p.lineCap = 'round';
    p.lineJoin = 'round';
    function silhouette(points, fill) {
      p.beginPath();
      points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
      p.strokeStyle = '#f7ecdb';
      p.lineWidth = 4;
      p.stroke();
      p.fillStyle = fill;
      p.fill();
    }
    silhouette([[70,89],[108,89],[106,162],[99,173],[90,170],[89,113],[85,167],[72,170],[69,161]], '#465371');
    silhouette([[69,47],[80,40],[97,40],[110,49],[121,62],[156,74],[153,80],[115,74],[107,65],[107,94],[69,94],[69,65],[56,77],[22,82],[20,75],[51,65]], '#405783');
    silhouette([[78,19],[100,20],[101,31],[95,43],[88,48],[79,41],[75,30]], '#e6b18c');
    silhouette([[75,27],[74,17],[80,11],[99,12],[104,18],[100,28],[96,20],[81,23],[78,32]], '#443830');
    silhouette([[72,162],[84,163],[84,172],[66,173],[66,169]], '#e8dfd1');
    silhouette([[94,163],[105,162],[112,169],[111,172],[93,172]], '#e8dfd1');
    p.strokeStyle = '#d1c8b4';
    p.lineWidth = 2;
    p.beginPath();
    p.moveTo(76, 45); p.lineTo(88, 54); p.lineTo(99, 45);
    p.moveTo(88, 54); p.lineTo(88, 91);
    p.stroke();
  }

  function mesh(geometry, colorOrMat, x, y, z, parent = bookRoot) {
    const material = colorOrMat && colorOrMat.isMaterial
      ? colorOrMat
      : new T.MeshStandardMaterial({ color: colorOrMat, roughness: 0.86, flatShading: false });
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }

  function box(colorOrMat, x, y, z, w, h, d, parent = bookRoot) {
    return mesh(new T.BoxGeometry(w, h, d), colorOrMat, x, y, z, parent);
  }

  // ---------- HIGH-CRAFT PBR MATERIAL & PROCEDURAL TEXTURE LIBRARY ----------
  function makeWoodTexture(baseHex, grainHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = grainHex;
    for (let i = 0; i < 68; i++) {
      ctx.globalAlpha = 0.08 + (i % 5) * 0.03;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      const y0 = (i / 68) * 256;
      ctx.moveTo(0, y0);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y0 + Math.sin(x * 0.04 + i) * 3.5);
      }
      ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return tex;
  }

  function makeLeatherTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#7c2e22');
    g.addColorStop(0.5, '#68241a');
    g.addColorStop(1, '#551c14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle woven bookcloth / leather pebble texture
    ctx.fillStyle = 'rgba(255, 224, 185, 0.035)';
    for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 512, 1);
    ctx.fillStyle = 'rgba(20, 8, 5, 0.05)';
    for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 512);
    // Gilded gold double perimeter tooling
    ctx.strokeStyle = 'rgba(218, 178, 102, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 476, 476);
    ctx.strokeStyle = 'rgba(218, 178, 102, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 456, 456);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function makePageEdgeTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e7decb';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 110, 78, 0.24)' : 'rgba(255, 250, 238, 0.35)';
      ctx.fillRect(0, y, 256, 1.4);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }

  const matLeather = new T.MeshStandardMaterial({ map: makeLeatherTexture(), roughness: 0.74, metalness: 0.06 });
  const matSpineLeather = new T.MeshStandardMaterial({ color: 0x5d2017, roughness: 0.68, metalness: 0.08 });
  const matBrass = new T.MeshStandardMaterial({ color: 0xc99c52, roughness: 0.28, metalness: 0.76 });
  const matDarkBronze = new T.MeshStandardMaterial({ color: 0x2c3835, roughness: 0.36, metalness: 0.56 });
  const matSteel = new T.MeshStandardMaterial({ color: 0xcfd6d8, roughness: 0.24, metalness: 0.82 });
  const matWalnut = new T.MeshStandardMaterial({ map: makeWoodTexture('#6b472d', '#3e2615'), roughness: 0.58, metalness: 0.05 });
  const matMaple = new T.MeshStandardMaterial({ map: makeWoodTexture('#d8bc90', '#9f7b4c'), roughness: 0.54, metalness: 0.04 });
  const matEnamelRed = new T.MeshStandardMaterial({ color: 0xb93728, roughness: 0.24, metalness: 0.08 });
  const matEnamelTeal = new T.MeshStandardMaterial({ color: 0x2c6e63, roughness: 0.30, metalness: 0.12 });
  const matPageEdge = new T.MeshStandardMaterial({ map: makePageEdgeTexture(), roughness: 0.90, metalness: 0.02 });
  const matRibbon = new T.MeshStandardMaterial({ color: 0x9e251d, roughness: 0.42, metalness: 0.08, side: T.DoubleSide });

  // ---------- REFINED HARDCOVER BOOK BASE (CURVED SPINE, BRASS CORNERS, ARCHED PAGES) ----------
  // Left & Right beveled leather covers + curved spine cylinder with 5 raised binding ribs
  box(matLeather, -3.32, -0.24, 0, 6.46, 0.20, 6.56);
  box(matLeather, 3.32, -0.24, 0, 6.46, 0.20, 6.56);
  const spineGeo = new T.CylinderGeometry(0.32, 0.32, 6.58, 24, 1, false, Math.PI * 0.5, Math.PI);
  const spineMesh = mesh(spineGeo, matSpineLeather, 0, -0.22, 0);
  spineMesh.rotation.x = Math.PI / 2;
  // 5 raised gilded spine ribs & endbands
  for (const rz of [-2.4, -1.2, 0, 1.2, 2.4]) {
    const rib = mesh(new T.TorusGeometry(0.325, 0.028, 8, 20, Math.PI), matBrass, 0, -0.22, rz);
    rib.rotation.z = Math.PI;
  }
  // 8 Antique Brass Corner Protectors (top & bottom of all 4 outer cover corners)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * 6.42;
      const cz = sz * 3.16;
      box(matBrass, cx - sx * 0.18, -0.23, cz, 0.54, 0.23, 0.24);
      box(matBrass, cx, -0.23, cz - sz * 0.18, 0.24, 0.23, 0.54);
    }
  }
  // Central brass spine gutter rod
  mesh(new T.CylinderGeometry(0.065, 0.065, 6.26, 16), matBrass, 0, -0.05, 0).rotation.x = Math.PI / 2;

  // Multi-tiered arched page blocks with striated paper fore-edges
  function makeArchedPageBlock(side) {
    const geo = new T.BoxGeometry(6.28, 0.26, 6.12, 24, 1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -3.14 .. +3.14
      const ly = pos.getY(i);
      const u = side > 0 ? (lx + 3.14) / 6.28 : (3.14 - lx) / 6.28; // 0 at spine -> 1 at outer edge
      const arch = Math.sin(u * Math.PI) * 0.085 - (1 - u) * 0.045;
      if (ly > 0) pos.setY(i, ly + arch);
    }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, [matPageEdge, matPageEdge, new T.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.94 }), matPageEdge, matPageEdge, matPageEdge]);
    m.position.set(side * 3.18, -0.015, 0);
    m.castShadow = m.receiveShadow = true;
    bookRoot.add(m);
    return m;
  }
  makeArchedPageBlock(-1);
  makeArchedPageBlock(1);

  // Curved swallowtail silk ribbon bookmark draping over front edge
  const ribbonCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.06, -0.06, 2.85),
    new T.Vector3(0.14, -0.08, 3.22),
    new T.Vector3(0.22, -0.22, 3.56),
    new T.Vector3(0.28, -0.33, 4.18)
  ]);
  const ribbonGeo = new T.PlaneGeometry(0.26, 1.55, 2, 16);
  const rPos = ribbonGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const v = (rPos.getY(i) + 0.775) / 1.55; // 0..1
    const pt = ribbonCurve.getPoint(v);
    const xOff = rPos.getX(i);
    // Swallowtail notch at the very tip
    const tipNotch = v > 0.88 && Math.abs(xOff) < 0.04 ? -0.14 : 0;
    rPos.setXYZ(i, pt.x + xOff, pt.y + 0.01, pt.z + tipNotch);
  }
  ribbonGeo.computeVertexNormals();
  const ribbonMesh = new T.Mesh(ribbonGeo, matRibbon);
  ribbonMesh.castShadow = true;
  bookRoot.add(ribbonMesh);

  // Dynamic Per-Chapter Curatorial Printed Left & Right Spreads (curved to match page arch!)
  const spreadCanvases = [-1, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 480;
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return { canvas: c, ctx: c.getContext('2d'), tex };
  });

  [-1, 1].forEach((side, idx) => {
    const pGeo = new T.PlaneGeometry(5.96, 5.72, 24, 1);
    pGeo.rotateX(-Math.PI / 2);
    const pos = pGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const u = side > 0 ? (lx + 2.98) / 5.96 : (2.98 - lx) / 5.96;
      const arch = Math.sin(u * Math.PI) * 0.085 - (1 - u) * 0.045;
      pos.setY(i, arch);
    }
    pGeo.computeVertexNormals();
    const sheet = new T.Mesh(pGeo, new T.MeshStandardMaterial({ map: spreadCanvases[idx].tex, roughness: 0.94 }));
    sheet.position.set(side * 3.19, 0.122, 0);
    sheet.receiveShadow = true;
    bookRoot.add(sheet);
  });

  function refreshBookSpreads(chIdx) {
    const ch = MECHANICS_CHAPTERS[chIdx] || MECHANICS_CHAPTERS[0];
    [-1, 1].forEach((side, idx) => {
      const { canvas: c, ctx: p, tex } = spreadCanvases[idx];
      // Warm cotton archival page tone with gentle center-gutter vignette
      const grad = p.createLinearGradient(side < 0 ? 512 : 0, 0, side < 0 ? 0 : 512, 0);
      grad.addColorStop(0, '#cfc3a9');
      grad.addColorStop(0.14, '#efe7d6');
      grad.addColorStop(1, '#f7f1e3');
      p.fillStyle = grad;
      p.fillRect(0, 0, c.width, c.height);

      // Double hairline curatorial frame
      p.strokeStyle = 'rgba(64, 52, 36, 0.34)';
      p.lineWidth = 2.5;
      p.strokeRect(18, 18, c.width - 36, c.height - 36);
      p.strokeStyle = 'rgba(64, 52, 36, 0.14)';
      p.lineWidth = 1.2;
      p.strokeRect(25, 25, c.width - 50, c.height - 50);

      // Subtle drafting grid watermark
      p.strokeStyle = 'rgba(110, 96, 72, 0.06)';
      p.lineWidth = 1;
      for (let gx = 48; gx < c.width - 36; gx += 32) {
        p.beginPath(); p.moveTo(gx, 30); p.lineTo(gx, c.height - 30); p.stroke();
      }
      for (let gy = 48; gy < c.height - 36; gy += 32) {
        p.beginPath(); p.moveTo(30, gy); p.lineTo(c.width - 30, gy); p.stroke();
      }

      if (side < 0) {
        // Left page header: Chapter index, title & formula
        p.fillStyle = '#9e2a22';
        p.fillRect(36, 36, 6, 38);
        p.fillStyle = '#2b241b';
        p.font = 'bold 21px "Songti SC", Georgia, serif';
        p.fillText(chIdx === 5 ? '体重秤示数' : ch.title, 52, 56);
        p.fillStyle = '#6f5c43';
        p.font = 'italic bold 16px Georgia, serif';
        p.fillText(ch.formula, 52, 78);
        // Bottom-left folio number
        p.fillStyle = '#786954';
        p.font = 'bold 14px Georgia, serif';
        p.fillText(`— ${String(chIdx * 2 + 1).padStart(2, '0')} —`, 36, c.height - 34);
      } else {
        // Right page running head & folio number
        p.fillStyle = '#786954';
        p.font = 'bold 13px Georgia, serif';
        p.textAlign = 'right';
        p.fillText(`PLATE 0${chIdx + 1} · MECHANICS`, c.width - 36, 48);
        p.fillText(`— ${String(chIdx * 2 + 2).padStart(2, '0')} —`, c.width - 36, c.height - 34);
        p.textAlign = 'left';
      }
      tex.needsUpdate = true;
    });
  }

  // ---------- 7 POP-UP CHAPTER INSERTS ----------
  const inserts = Array.from({ length: 7 }, (_, i) => {
    const g = new T.Group();
    g.name = MECHANICS_CHAPTERS[i].title;
    bookRoot.add(g);
    return g;
  });

  const brass = 0x996a3a;
  const ink = 0x26483e;

  // Helper: Calibrated vertical ruler plaque texture
  function makeRulerPlaque(w, h, ticks, unit) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = '#6e583b';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 506);
    ctx.fillStyle = '#2d2419';
    ctx.font = 'bold 22px Georgia, serif';
    for (let i = 0; i <= ticks; i++) {
      const y = 480 - (i / ticks) * 440;
      const major = i % 2 === 0;
      ctx.fillRect(6, y - 2, major ? 42 : 24, major ? 4 : 2.5);
      if (major) ctx.fillText(`${(i * 0.5).toFixed(1)}${unit}`, 54, y + 7);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.BoxGeometry(w, h, 0.05), new T.MeshStandardMaterial({ map: tex, roughness: 0.72 }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  // ===== CHAPTER 01: 苹果的落下 (Newton's Orchard Pop-up + Calibrated Drop Tower) =====
  const ch0 = inserts[0];
  // Sculpted smooth glazed apple with stem & emerald leaf
  const apple = new T.Group();
  apple.position.set(0, 3, 0);
  ch0.add(apple);
  const appleBody = mesh(new T.SphereGeometry(0.40, 28, 20), matEnamelRed, 0, 0, 0, apple);
  appleBody.scale.set(1.04, 0.92, 1.04);
  const appleStem = mesh(new T.CylinderGeometry(0.028, 0.036, 0.24, 10), matWalnut, 0.02, 0.42, 0, apple);
  appleStem.rotation.z = -0.18;
  const appleLeaf = mesh(new T.SphereGeometry(0.16, 12, 8), matEnamelTeal, 0.14, 0.44, 0.02, apple);
  appleLeaf.scale.set(1.3, 0.32, 0.65);
  appleLeaf.rotation.z = 0.42;

  // Walnut base + turned brass drop-tower column + crossarm + release ring + vertical ruler
  box(matWalnut, -0.55, 0.22, 0, 2.35, 0.16, 1.45, ch0);
  mesh(new T.CylinderGeometry(0.09, 0.12, 3.72, 20), matBrass, -1.24, 2.12, 0, ch0);
  mesh(new T.CylinderGeometry(0.22, 0.26, 0.18, 20), matBrass, -1.24, 0.36, 0, ch0);
  mesh(new T.CylinderGeometry(0.065, 0.065, 1.42, 16), matBrass, -0.60, 3.86, 0, ch0).rotation.z = Math.PI / 2;
  mesh(new T.TorusGeometry(0.12, 0.03, 10, 24), matBrass, 0, 3.80, 0, ch0).rotation.x = Math.PI / 2;
  const ch0Ruler = makeRulerPlaque(0.46, 3.45, 6, 'm');
  ch0Ruler.position.set(-0.78, 2.02, -0.18);
  ch0.add(ch0Ruler);
  // Cushioned brass landing target pad directly beneath apple
  mesh(new T.CylinderGeometry(0.62, 0.72, 0.10, 28), matEnamelTeal, 0, 0.20, 0, ch0);
  mesh(new T.TorusGeometry(0.56, 0.035, 10, 32), matBrass, 0, 0.25, 0, ch0).rotation.x = Math.PI / 2;
  // Papercraft orchard silhouette tree backdrop
  const orchardBack = paperPrint(512, 320, p => {
    p.fillStyle = '#5c422c';
    p.fillRect(210, 140, 92, 175);
    const blobs = [[165, 130, 84, '#4e7348'], [256, 98, 102, '#5c8452'], [345, 136, 82, '#476a42'], [220, 146, 74, '#6a945b']];
    blobs.forEach(([x, y, r, col]) => {
      p.beginPath(); p.arc(x, y, r, 0, Math.PI * 2);
      p.fillStyle = '#f6efdf'; p.fill();
      p.beginPath(); p.arc(x, y, r - 6, 0, Math.PI * 2);
      p.fillStyle = col; p.fill();
    });
  });
  orchardBack.scale.set(4.8, 3.2, 1);
  orchardBack.position.set(1.85, 1.72, -1.75);
  ch0.add(orchardBack);

  // ===== CHAPTER 02: 推一辆小车 (Precision Dynamics Cart + Dual-Rail Calibrated Track) =====
  const ch1 = inserts[1];
  const cart = new T.Group();
  ch1.add(cart);
  // Multi-part walnut & enameled dynamics cart with brass bumper, brass mass blocks & spoked wheels
  box(matWalnut, 0, 0.56, 0, 1.56, 0.16, 0.92, cart);
  box(matEnamelTeal, 0, 0.80, 0, 1.38, 0.34, 0.80, cart);
  box(matBrass, 0.82, 0.60, 0, 0.10, 0.22, 0.86, cart);
  box(matBrass, -0.82, 0.60, 0, 0.10, 0.22, 0.86, cart);
  for (const bx of [-0.28, 0.28]) {
    mesh(new T.CylinderGeometry(0.18, 0.20, 0.28, 20), matBrass, bx, 1.10, 0, cart);
  }
  for (const x of [-0.48, 0.48]) {
    for (const z of [-0.50, 0.50]) {
      const wheel = mesh(new T.CylinderGeometry(0.28, 0.28, 0.11, 24), matDarkBronze, x, 0.42, z, cart);
      wheel.rotation.x = Math.PI / 2;
      const hub = mesh(new T.CylinderGeometry(0.12, 0.12, 0.13, 16), matBrass, x, 0.42, z, cart);
      hub.rotation.x = Math.PI / 2;
    }
  }
  // Dual polished steel rails + walnut sleepers + calibrated distance bed + end bumpers
  box(matMaple, 0, 0.18, 0, 9.6, 0.10, 1.48, ch1);
  for (const rz of [-0.48, 0.48]) {
    mesh(new T.CylinderGeometry(0.045, 0.045, 9.4, 14), matSteel, 0, 0.26, rz, ch1).rotation.z = Math.PI / 2;
  }
  for (let sx = -4.4; sx <= 4.4; sx += 0.8) {
    box(matWalnut, sx, 0.23, 0, 0.14, 0.04, 1.34, ch1);
  }
  for (const ex of [-4.72, 4.72]) {
    box(matDarkBronze, ex, 0.48, 0, 0.18, 0.54, 1.42, ch1);
    box(matEnamelRed, ex - Math.sign(ex) * 0.12, 0.52, 0, 0.08, 0.28, 0.92, ch1);
  }

  // ===== CHAPTER 03: 弹簧的伸长 (Hooke's Law Precision Stand + Chrome Coil + Brass Cylinder Mass) =====
  const ch2 = inserts[2];
  const spring = new T.Group();
  ch2.add(spring);
  const springPoints = [];
  for (let i = 0; i <= 180; i++) {
    const a = i * Math.PI / 9;
    springPoints.push(new T.Vector3(0.24 * Math.cos(a), -i / 180, 0.24 * Math.sin(a)));
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(springPoints), 180, 0.036, 12, false), matSteel, 0, 0, 0, spring);
  spring.position.y = 3.8;

  // Heavy bronze pedestal + turned brass upright + calibrated ruler plaque
  box(matWalnut, -0.5, 0.22, 0, 2.5, 0.18, 1.55, ch2);
  mesh(new T.CylinderGeometry(0.085, 0.11, 3.82, 20), matDarkBronze, -1.06, 2.15, 0, ch2);
  mesh(new T.CylinderGeometry(0.20, 0.24, 0.20, 20), matBrass, -1.06, 0.36, 0, ch2);
  box(matDarkBronze, -0.52, 3.92, 0, 1.35, 0.14, 0.22, ch2);
  mesh(new T.TorusGeometry(0.09, 0.025, 10, 20), matBrass, 0, 3.84, 0, ch2);
  const ch2Ruler = makeRulerPlaque(0.46, 3.35, 6, 'N');
  ch2Ruler.position.set(0.66, 2.02, -0.14);
  ch2.add(ch2Ruler);

  // Turned brass hanging weight with eyelet ring
  const weight = new T.Group();
  weight.position.set(0, 2, 0);
  ch2.add(weight);
  mesh(new T.CylinderGeometry(0.32, 0.36, 0.68, 28), matBrass, 0, 0, 0, weight);
  mesh(new T.TorusGeometry(0.34, 0.035, 10, 28), matDarkBronze, 0, -0.26, 0, weight).rotation.x = Math.PI / 2;
  mesh(new T.TorusGeometry(0.11, 0.028, 10, 20), matBrass, 0, 0.40, 0, weight);

  // ===== CHAPTER 04: 杠杆的平衡 (Museum Brass Balance Scale + Graduated Beam + Turned Masses) =====
  const ch3 = inserts[3];
  // Carved walnut plinth + brass knife-edge fulcrum pedestal
  box(matWalnut, 0, 0.22, 0, 3.4, 0.18, 1.65, ch3);
  mesh(new T.CylinderGeometry(0.36, 0.56, 0.22, 24), matDarkBronze, 0, 0.40, 0, ch3);
  const fulcrumPrism = mesh(new T.ConeGeometry(0.56, 0.92, 4), matBrass, 0, 0.92, 0, ch3);
  fulcrumPrism.rotation.y = Math.PI / 4;

  const beam = new T.Group();
  beam.position.y = 1.38;
  ch3.add(beam);
  // Graduated satin maple & dark-bronze balance beam with center brass pivot & red pointer needle
  box(matMaple, 0, 0, 0, 6.0, 0.14, 0.46, beam);
  box(matDarkBronze, 0, -0.05, 0, 6.04, 0.05, 0.50, beam);
  for (let tx = -2.4; tx <= 2.4; tx += 0.8) {
    box(matBrass, tx, 0.08, 0, 0.04, 0.03, 0.48, beam);
  }
  mesh(new T.ConeGeometry(0.06, 0.58, 12), matEnamelRed, 0, 0.36, 0, beam);
  mesh(new T.CylinderGeometry(0.12, 0.12, 0.54, 16), matBrass, 0, 0, 0, beam).rotation.x = Math.PI / 2;

  // Fixed left brass mass + sliding right brass mass (`load`)
  function makeBalanceMass(xPos) {
    const g = new T.Group();
    g.position.set(xPos, 0.42, 0);
    beam.add(g);
    mesh(new T.CylinderGeometry(0.40, 0.44, 0.08, 24), matDarkBronze, 0, -0.32, 0, g);
    mesh(new T.CylinderGeometry(0.29, 0.33, 0.56, 24), matBrass, 0, 0, 0, g);
    mesh(new T.SphereGeometry(0.11, 16, 12), matBrass, 0, 0.34, 0, g);
    return g;
  }
  makeBalanceMass(-1.6);
  const load = makeBalanceMass(1.6);

  // ===== CHAPTER 05: 摆锤的节拍 (Classical Pendulum Arch Portal + Protractor Arc + Brass Bob) =====
  const pendulum = inserts[4];
  // Walnut base + twin turned brass pillars + arched crown + rear degree protractor
  box(matWalnut, 0, 0.22, 0, 4.2, 0.18, 1.65, pendulum);
  for (const x of [-1.62, 1.62]) {
    mesh(new T.CylinderGeometry(0.18, 0.24, 0.22, 20), matDarkBronze, x, 0.40, 0, pendulum);
    mesh(new T.CylinderGeometry(0.095, 0.11, 3.62, 20), matBrass, x, 2.22, 0, pendulum);
    mesh(new T.SphereGeometry(0.15, 16, 12), matBrass, x, 4.14, 0, pendulum);
  }
  box(matWalnut, 0, 4.02, 0, 3.65, 0.20, 0.30, pendulum);
  mesh(new T.CylinderGeometry(0.14, 0.14, 0.36, 16), matBrass, 0, 3.96, 0, pendulum).rotation.x = Math.PI / 2;

  // Rear brass protractor arc showing swing angle
  const protractor = paperPrint(400, 220, p => {
    p.strokeStyle = '#6c563a';
    p.lineWidth = 4;
    p.beginPath(); p.arc(200, 16, 172, 0.15 * Math.PI, 0.85 * Math.PI); p.stroke();
    p.fillStyle = '#3c3022';
    p.font = 'bold 18px Georgia, serif';
    p.textAlign = 'center';
    for (let deg = -30; deg <= 30; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const x1 = 200 + Math.sin(a) * 155, y1 = 16 + Math.cos(a) * 155;
      const x2 = 200 + Math.sin(a) * 174, y2 = 16 + Math.cos(a) * 174;
      p.beginPath(); p.moveTo(x1, y1); p.lineTo(x2, y2); p.stroke();
      p.fillText(`${deg}°`, 200 + Math.sin(a) * 192, 22 + Math.cos(a) * 192);
    }
  });
  protractor.scale.set(3.2, 1.75, 1);
  protractor.position.set(0, 2.95, -0.22);
  pendulum.add(protractor);

  const pivot = new T.Group();
  pivot.position.y = 3.96;
  pendulum.add(pivot);
  const thread = mesh(new T.CylinderGeometry(0.022, 0.022, 1, 10), matSteel, 0, -1, 0, pivot);
  const bob = new T.Group();
  bob.position.set(0, -2, 0);
  pivot.add(bob);
  mesh(new T.SphereGeometry(0.36, 32, 24), matBrass, 0, 0, 0, bob);
  mesh(new T.TorusGeometry(0.36, 0.024, 10, 28), matDarkBronze, 0, 0, 0, bob).rotation.x = Math.PI / 2;

  // Chapter 5: Elevator Scale (Default Featured Chapter)
  const elev = inserts[5];
  const backTown = paperPrint(950, 256, p => townStrip(p, [
    [12,65,102,'flat','#ba903e'],[74,72,131,'steps','#665746'],[170,85,70,'gable','#bb7842'],
    [244,99,123,'dome','#c69c55'],[333,72,130,'flat','#b19154'],[397,73,102,'gable','#915c39'],
    [465,91,85,'steps','#a37b4e'],[550,97,128,'dome','#cba05b'],[657,53,130,'gable','#906538'],
    [723,85,88,'steps','#84734f'],[812,86,116,'flat','#ae874d']
  ]));
  backTown.scale.set(10.9, 3, 1);
  backTown.position.set(2.75, 1.57, -2.42);
  elev.add(backTown);

  const frontTown = paperPrint(950, 256, p => townStrip(p, [
    [4,81,45,'gable','#645443'],[81,82,61,'gable','#87603c'],[160,67,46,'flat','#c49754'],
    [226,91,48,'gable','#574b3c'],[312,76,57,'gable','#845437'],[385,79,43,'flat','#be9456'],
    [458,86,67,'gable','#715a40'],[541,96,57,'gable','#9c754d'],[633,83,73,'gable','#514a40'],
    [716,75,49,'gable','#b77c43'],[790,93,56,'gable','#835938'],[880,60,48,'gable','#674933']
  ]));
  frontTown.scale.set(10.9, 3, 1);
  frontTown.position.set(2.44, 1.58, -2.1);
  elev.add(frontTown);

  box(0xc5bca8, 3.2, 0.131, 1.85, 5.9, 0.02, 0.41, elev);
  for (let x = 0.52; x < 6; x += 0.62) box(0xfff1d5, x, 0.15, 1.85, 0.27, 0.012, 0.033, elev);
  for (const [x, z] of [[-5.4, -1.7], [0.9, 1.9], [5.5, 1.7]]) {
    box(0x705034, x, 0.4, z, 0.14, 0.6, 0.14, elev);
    if (x < 0) {
      for (let layer = 0; layer < 3; layer++) {
        mesh(new T.ConeGeometry(0.36 - layer * 0.07, 0.55, 5), [0x536f49, 0x627e51, 0x72905c][layer], x, 0.53 + layer * 0.26, z, elev);
      }
      continue;
    }
    mesh(new T.IcosahedronGeometry(0.52), 0x80964e, x, 0.99, z, elev);
  }
  for (const x of [2, 3.72]) for (const z of [-0.64, 0.65]) box(brass, x, 2.55, z, 0.11, 4.9, 0.11, elev);
  for (const y of [0.24, 2.55, 4.88]) box(brass, 2.86, y, -0.64, 1.82, 0.12, 0.11, elev);
  const roof = mesh(new T.ConeGeometry(1.64, 1.03, 4), 0xcd6238, 2.86, 5.51, 0, elev);
  roof.rotation.y = Math.PI / 4 + 0.22;
  roof.scale.set(1.09, 1, 0.94);

  const car = new T.Group();
  car.position.x = 2.86;
  elev.add(car);
  box(ink, 0, 0.06, 0, 1.56, 0.13, 1.16, car);
  box(0x3d8071, 0, 0.68, -0.53, 1.56, 1.28, 0.1, car);
  box(ink, 0, 1.38, 0, 1.56, 0.10, 0.72, car);
  for (const x of [-0.72, 0.72]) box(0x56867b, x, 0.69, 0.49, 0.07, 1.32, 0.07, car);
  const person = paperPrint(180, 180, passengerPrint);
  person.scale.set(1.13, 1.13, 1);
  person.position.set(0, 0.72, 0.51);
  person.material.emissive.setHex(0x4b443d);
  car.add(person);

  box(0xd1c7af, 2.86, 2.55, -0.72, 1.68, 4.78, 0.05, elev);
  for (const y of [1.94, 3.20]) box(brass, 2.86, y, 0.65, 1.8, 0.065, 0.08, elev);
  const cable = box(ink, 2.86, 3, 0, 0.04, 1, 0.04, elev);

  const dialX = -3.12, dialZ = 0.65;
  mesh(new T.CylinderGeometry(1.59, 1.60, 0.025, 80), 0x594c3e, dialX, 0.15, dialZ, elev);
  mesh(new T.CylinderGeometry(1.57, 1.57, 0.02, 80), 0xeee6d6, dialX, 0.173, dialZ, elev);
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24 - 0.5) * Math.PI * 1.5;
    const tick = box(ink, dialX + 1.42 * Math.sin(a), 0.195, dialZ - 1.42 * Math.cos(a), 0.03, 0.02, i % 4 ? 0.12 : 0.23, elev);
    tick.rotation.y = -a;
  }
  const needle = new T.Group();
  needle.position.set(dialX, 0.23, dialZ);
  elev.add(needle);
  box(0xb74726, 0, 0, -0.65, 0.065, 0.04, 1.36, needle);
  mesh(new T.CylinderGeometry(0.1, 0.1, 0.07, 16), ink, dialX, 0.25, dialZ, elev);

  const face = document.createElement('canvas');
  face.width = face.height = 512;
  const print = face.getContext('2d');
  const dialTexture = new T.CanvasTexture(face);
  dialTexture.colorSpace = T.SRGBColorSpace;
  const plate = new T.Mesh(
    new T.PlaneGeometry(3.15, 3.15),
    new T.MeshBasicMaterial({ map: dialTexture, transparent: true, depthWrite: false })
  );
  plate.rotation.x = -Math.PI / 2;
  plate.position.set(dialX, 0.205, dialZ);
  elev.add(plate);

  const tag = document.createElement('canvas');
  tag.width = 320;
  tag.height = 92;
  const tagInk = tag.getContext('2d');
  const tagMap = new T.CanvasTexture(tag);
  tagMap.colorSpace = T.SRGBColorSpace;
  const plaque = new T.Sprite(new T.SpriteMaterial({ map: tagMap }));
  plaque.position.set(1.42, 0.79, 0.54);
  plaque.scale.set(1.24, 0.36, 1);
  car.add(plaque);

  for (const [x, height] of [[-0.9, 3.4], [4.9, 4.1]]) {
    box(0xc6b88d, x, height / 2, -2.55, 0.026, height, 0.026, elev);
    for (const [dx, dy, r] of [[-0.3, 0, 0.28], [0, 0.12, 0.36], [0.33, 0, 0.26]]) {
      const puff = mesh(new T.SphereGeometry(r, 20, 12), 0xece4d2, x + dx, height + dy, -2.55, elev);
      puff.scale.z = 0.10;
      puff.material.flatShading = false;
    }
  }

  // ===== CHAPTER 07: 环绕地球 (Antique Celestial Globe + Atmosphere Halo + Gold-Foil Satellite) =====
  const space = inserts[6];
  // Vintage painted globe CanvasTexture (continents + ocean + lat/lon graticule)
  const globeCanvas = document.createElement('canvas');
  globeCanvas.width = 512; globeCanvas.height = 256;
  const gctx = globeCanvas.getContext('2d');
  const oceanGrad = gctx.createLinearGradient(0, 0, 0, 256);
  oceanGrad.addColorStop(0, '#2a5a68');
  oceanGrad.addColorStop(0.5, '#357482');
  oceanGrad.addColorStop(1, '#264d59');
  gctx.fillStyle = oceanGrad;
  gctx.fillRect(0, 0, 512, 256);
  // Stylized antique cartographic continents (organic coastal polygons + subtle cloud wisps)
  const continents = [
    // Americas
    [[74,48],[108,42],[134,58],[124,84],[106,96],[112,114],[136,126],[154,148],[144,186],[128,214],[114,208],[118,170],[102,136],[92,112],[78,94],[64,72]],
    // Eurasia
    [[232,46],[274,38],[336,42],[394,48],[436,64],[426,96],[404,116],[376,122],[348,132],[326,118],[296,114],[268,98],[242,96],[226,74]],
    // Africa
    [[236,104],[272,102],[298,118],[308,144],[294,178],[274,202],[258,196],[250,164],[234,136]],
    // Australia
    [[384,158],[422,154],[438,176],[424,196],[390,192],[376,174]],
    // Greenland & Polar ice
    [[148,26],[184,22],[192,44],[164,52],[144,40]]
  ];
  gctx.fillStyle = '#c8b47c';
  gctx.strokeStyle = '#655333';
  gctx.lineWidth = 2;
  gctx.lineJoin = 'round';
  continents.forEach(poly => {
    gctx.beginPath();
    poly.forEach(([x, y], i) => (i ? gctx.lineTo(x, y) : gctx.moveTo(x, y)));
    gctx.closePath();
    gctx.fill();
    gctx.stroke();
  });
  // Soft atmospheric cloud wisps
  gctx.fillStyle = 'rgba(255, 250, 238, 0.22)';
  [[95,70,38,7],[290,82,44,8],[380,130,36,6],[180,155,48,7]].forEach(([cx,cy,rx,ry]) => {
    gctx.beginPath(); gctx.ellipse(cx, cy, rx, ry, -0.1, 0, Math.PI * 2); gctx.fill();
  });
  // Graticule grid
  gctx.strokeStyle = 'rgba(246, 236, 208, 0.24)';
  gctx.lineWidth = 1;
  for (let gx = 0; gx < 512; gx += 32) { gctx.beginPath(); gctx.moveTo(gx, 0); gctx.lineTo(gx, 256); gctx.stroke(); }
  for (let gy = 32; gy < 256; gy += 32) { gctx.beginPath(); gctx.moveTo(0, gy); gctx.lineTo(512, gy); gctx.stroke(); }
  const globeTex = new T.CanvasTexture(globeCanvas);
  globeTex.colorSpace = T.SRGBColorSpace;

  // Brass astrolabe stand + smooth Earth globe + subtle translucent atmosphere shell
  mesh(new T.CylinderGeometry(0.75, 0.92, 0.16, 28), matWalnut, 0, 0.22, 0, space);
  mesh(new T.CylinderGeometry(0.10, 0.16, 0.65, 16), matBrass, 0, 0.56, 0, space);
  const meridianArc = mesh(new T.TorusGeometry(1.42, 0.045, 10, 48, Math.PI), matBrass, 0, 1.98, 0, space);
  meridianArc.rotation.z = -Math.PI * 0.5 + 0.18;

  const earth = mesh(
    new T.SphereGeometry(1.24, 44, 32),
    new T.MeshStandardMaterial({ map: globeTex, roughness: 0.56, metalness: 0.06 }),
    0, 1.98, 0, space
  );
  const atmo = new T.Mesh(
    new T.SphereGeometry(1.31, 36, 24),
    new T.MeshBasicMaterial({ color: 0x8cd0e6, transparent: true, opacity: 0.14, depthWrite: false })
  );
  atmo.position.copy(earth.position);
  space.add(atmo);

  const orbit = new T.Group();
  orbit.position.y = 1.98;
  orbit.rotation.z = 0.22;
  space.add(orbit);
  const ring = mesh(new T.TorusGeometry(2.6, 0.028, 10, 96), matBrass, 0, 0, 0, orbit);
  ring.rotation.x = Math.PI / 2;

  // Detailed gold-foil octagonal satellite + parabolic dish + gridded blue solar panels
  const solarCanvas = document.createElement('canvas');
  solarCanvas.width = 128; solarCanvas.height = 64;
  const sctx = solarCanvas.getContext('2d');
  sctx.fillStyle = '#1b3e6b';
  sctx.fillRect(0, 0, 128, 64);
  sctx.strokeStyle = '#7bb4e8';
  sctx.lineWidth = 2;
  for (let x = 0; x <= 128; x += 16) { sctx.beginPath(); sctx.moveTo(x, 0); sctx.lineTo(x, 64); sctx.stroke(); }
  for (let y = 0; y <= 64; y += 16) { sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(128, y); sctx.stroke(); }
  const solarTex = new T.CanvasTexture(solarCanvas);
  solarTex.colorSpace = T.SRGBColorSpace;
  const matSolar = new T.MeshStandardMaterial({ map: solarTex, roughness: 0.22, metalness: 0.45 });

  const satellite = new T.Group();
  orbit.add(satellite);
  mesh(new T.CylinderGeometry(0.24, 0.24, 0.42, 8), matBrass, 0, 0, 0, satellite);
  const dish = mesh(new T.ConeGeometry(0.20, 0.12, 16, 1, true), matSteel, 0, 0.28, 0, satellite);
  dish.rotation.x = Math.PI;
  for (const side of [-1, 1]) {
    mesh(new T.CylinderGeometry(0.02, 0.02, 0.26, 8), matSteel, side * 0.28, 0, 0, satellite).rotation.z = Math.PI / 2;
    box(matSolar, side * 0.68, 0, 0, 0.66, 0.04, 0.36, satellite);
  }

  // Bending Page-Turn Leaf
  const leafGeometry = new T.PlaneGeometry(6.33, 6.1, 40, 1);
  leafGeometry.rotateX(-Math.PI / 2);
  leafGeometry.translate(3.165, 0, 0);
  const leaf = new T.Mesh(
    leafGeometry,
    new T.MeshStandardMaterial({ color: 0xf3e4c3, side: T.DoubleSide, roughness: 0.92 })
  );
  leaf.castShadow = leaf.receiveShadow = true;
  leaf.position.y = 0.15;
  bookRoot.add(leaf);
  leaf.visible = false;
  const flatLeaf = leafGeometry.attributes.position.array.slice();

  let lastForce;
  function printDial(value) {
    if (value === lastForce) return;
    lastForce = value;
    print.clearRect(0, 0, 512, 512);
    print.textAlign = 'center';
    print.fillStyle = '#423826';
    print.font = 'bold 22px Georgia, serif';
    for (let n = 0; n <= 1200; n += 200) {
      const a = (n / 1200 - 0.5) * 1.5 * Math.PI;
      print.fillText(String(n), 256 + 179 * Math.sin(a), 263 - 179 * Math.cos(a));
    }
    print.font = 'italic bold 42px Georgia, serif';
    print.fillText(value === null ? '? N' : value + ' N', 256, 365);
    dialTexture.needsUpdate = true;

    tagInk.fillStyle = '#f8e9c9';
    tagInk.fillRect(0, 0, 320, 92);
    tagInk.strokeStyle = '#996a3a';
    tagInk.lineWidth = 6;
    tagInk.strokeRect(3, 3, 314, 86);
    tagInk.fillStyle = '#382b19';
    tagInk.font = 'bold 42px "Songti SC", Georgia, serif';
    tagInk.textAlign = 'center';
    tagInk.fillText('示数 ' + (value ?? '?') + ' N', 160, 62);
    tagMap.needsUpdate = true;
  }

  function updateElevatorMesh(liftVal, forceVal) {
    printDial(forceVal);
    car.position.y = 0.21 + liftVal * 3.14;
    const top = car.position.y + 1.44;
    cable.scale.y = Math.max(0.05, 5.03 - top);
    cable.position.y = (5.03 + top) / 2;
    needle.visible = forceVal !== null;
    if (forceVal !== null) {
      needle.rotation.y = (0.5 - forceVal / 1200) * Math.PI * 1.5;
    }
  }

  function applyTurnPose(from, to, t) {
    const angle = Math.PI * (to > from ? t : 1 - t);
    const position = leafGeometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = flatLeaf[i * 3];
      const bend = angle + 0.33 * Math.sin(angle) * (1 - x / 6.33);
      position.setXY(i, x * Math.cos(bend), x * Math.sin(bend));
    }
    position.needsUpdate = true;
    leafGeometry.computeVertexNormals();
    leafGeometry.computeBoundingSphere();
    leaf.visible = t > 0 && t < 1;
    inserts.forEach((group, idx) => {
      group.visible = idx === (t < 0.5 ? from : to);
      group.scale.y = Math.max(0.002, Math.abs(Math.cos(t * Math.PI)));
    });
  }

  function applyLabPose(chapterIndex, level, time) {
    const progress = Math.min(1, time);
    apple.position.y = 0.52 + (1.4 + 0.8 * level) * (1 - progress * progress);
    cart.position.x = -3 + progress * progress * (2 + level);
    spring.scale.y = 1 + progress * (0.4 + 0.4 * level);
    weight.position.y = 3.47 - spring.scale.y;
    load.position.x = 0.8 + 0.8 * level;
    beam.rotation.z = (1 - level) * 0.13 * progress;
    const distance = 1.3 + level * 0.78;
    thread.scale.y = distance;
    thread.position.y = -distance / 2;
    bob.position.y = -distance;
    pivot.rotation.z = 0.36 * Math.cos(time * Math.sqrt(10 / distance));
    const satTime = chapterIndex === 6 ? time * [0.5, 1, 2][level] : time;
    satellite.position.set(2.6 * Math.cos(satTime), 0, 2.6 * Math.sin(satTime));
    satellite.rotation.y = -satTime;
  }

  // ---------- INTERACTIVE DOCK UI ----------
  const dock = document.createElement('section');
  dock.className = 'mechanics-book-dock';
  dock.setAttribute('aria-label', '力学立体书实验控制');
  dock.hidden = true;
  dock.innerHTML = `
    <div class="mb-chapter-col">
      <div class="mb-chapter-meta">
        <span class="mb-chapter-count" id="mbCount">06 / 07</span>
        <i class="mb-chapter-formula" id="mbFormula">N = m (g + a)</i>
      </div>
      <strong class="mb-chapter-title" id="mbTitle">电梯里的体重秤</strong>
      <div class="mb-pager">
        <button type="button" class="mb-icon-btn" id="mbPrev" aria-label="上一章">←</button>
        <div class="mb-slider-wrap">
          <input type="range" id="mbSlider" min="0" max="6" value="5" aria-label="切换立体书章节">
          <span class="mb-stops" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b><b></b></span>
        </div>
        <button type="button" class="mb-icon-btn" id="mbNext" aria-label="下一章">→</button>
      </div>
    </div>
    <div class="mb-exp-col">
      <div id="mbElevatorPanel" class="mb-elevator-panel">
        <div class="mb-row" id="mbMotions" role="group" aria-label="选择电梯运动"></div>
        <div class="mb-row mb-row-verify">
          <div class="mb-predictions" id="mbAnswers" role="group" aria-label="预测示数"></div>
          <button type="button" class="mb-primary-btn" id="mbRun">播放验证</button>
          <output class="mb-reading" id="mbOutput">600 N</output>
        </div>
        <p class="mb-status" id="mbStatus" role="status">乘客质量 60 kg，选择运动并预测体重秤示数。</p>
      </div>
      <div id="mbLabPanel" class="mb-lab-panel" hidden>
        <div class="mb-row">
          <label class="mb-param-label" for="mbSetting" id="mbParamLabel">释放高度</label>
          <input type="range" id="mbSetting" min="0" max="2" step="1" value="1">
          <output class="mb-reading" id="mbLabValue">2.2 m</output>
          <button type="button" class="mb-primary-btn" id="mbLabPlay">开始演示</button>
        </div>
        <p class="mb-status" id="mbLabNote"></p>
      </div>
    </div>
    <div class="mb-tools-col">
      <div class="mb-orbit-group" role="group" aria-label="立体书视角旋转">
        <button type="button" data-mb-orbit="-1" aria-label="向左旋转">左转</button>
        <button type="button" data-mb-orbit="0" aria-label="复位视角">复位</button>
        <button type="button" data-mb-orbit="1" aria-label="向右旋转">右转</button>
      </div>
      <div class="mb-audio-group">
        <button type="button" id="mbSfx" aria-pressed="false">音效</button>
        <button type="button" id="mbMusic" aria-pressed="false">配乐</button>
      </div>
      <span class="mb-tip">拖页角翻页 · 右键旋转</span>
    </div>
  `;
  document.body.appendChild(dock);

  const elCount = dock.querySelector('#mbCount');
  const elFormula = dock.querySelector('#mbFormula');
  const elTitle = dock.querySelector('#mbTitle');
  const elPrev = dock.querySelector('#mbPrev');
  const elNext = dock.querySelector('#mbNext');
  const elSlider = dock.querySelector('#mbSlider');
  const elElevPanel = dock.querySelector('#mbElevatorPanel');
  const elLabPanel = dock.querySelector('#mbLabPanel');
  const elMotions = dock.querySelector('#mbMotions');
  const elAnswers = dock.querySelector('#mbAnswers');
  const elRun = dock.querySelector('#mbRun');
  const elOutput = dock.querySelector('#mbOutput');
  const elStatus = dock.querySelector('#mbStatus');
  const elParamLabel = dock.querySelector('#mbParamLabel');
  const elSetting = dock.querySelector('#mbSetting');
  const elLabValue = dock.querySelector('#mbLabValue');
  const elLabPlay = dock.querySelector('#mbLabPlay');
  const elLabNote = dock.querySelector('#mbLabNote');
  const elSfx = dock.querySelector('#mbSfx');
  const elMusic = dock.querySelector('#mbMusic');

  // ---------- STATE ----------
  let active = false;
  let page = 5;
  let expIndex = 0;
  let prediction = '';
  let lift = 0;
  let force = 600;
  let turnAnim = null;
  let carAnim = null;
  let labPlaying = false;
  let labElapsed = 0;
  let audioCtx = null;
  let musicTimer = null;

  function playTone(hz, duration, volume) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(now + duration);
  }

  function playSfx() {
    if (elSfx.getAttribute('aria-pressed') === 'true') playTone(530, 0.16, 0.04);
  }

  function stopAudioLoop() {
    clearInterval(musicTimer);
    musicTimer = null;
    elMusic.setAttribute('aria-pressed', 'false');
  }

  for (const btn of [elSfx, elMusic]) {
    btn.addEventListener('click', async () => {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      await audioCtx.resume();
      const enabled = btn.getAttribute('aria-pressed') === 'false';
      btn.setAttribute('aria-pressed', String(enabled));
      if (btn === elSfx) {
        if (enabled) playSfx();
        return;
      }
      clearInterval(musicTimer);
      musicTimer = null;
      if (enabled) {
        let beat = 0;
        const notes = [196, 246.94, 293.66, 246.94, 220, 261.63, 329.63, 261.63];
        const chime = () => playTone(notes[beat++ % notes.length], 0.85, 0.03);
        chime();
        musicTimer = setInterval(chime, 900);
      }
    });
  }

  const motionButtons = ELEVATOR_EXPERIMENTS.map((item, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = item.name;
    b.addEventListener('click', () => selectExperiment(idx, true));
    elMotions.appendChild(b);
    return b;
  });

  const answerButtons = ['变大', '不变', '变小'].map((label, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => {
      carAnim = null;
      lift = ELEVATOR_EXPERIMENTS[expIndex].descending ? 1 : 0;
      force = 600;
      elOutput.textContent = '600 N';
      updateElevatorMesh(lift, force);
      prediction = label;
      answerButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === idx)));
      elStatus.textContent = `已预测「${label}」，点击「播放验证」查看轿厢运动与示数。`;
    });
    elAnswers.appendChild(b);
    return b;
  });

  function selectExperiment(idx, preview = false) {
    expIndex = idx;
    carAnim = null;
    prediction = '';
    motionButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === idx)));
    answerButtons.forEach(btn => btn.setAttribute('aria-pressed', 'false'));
    const exp = ELEVATOR_EXPERIMENTS[idx];
    lift = exp.descending ? 1 : 0;
    if (preview && !reducedMotion.matches) {
      force = null;
      elOutput.textContent = '待验证';
      elStatus.textContent = '观察轿厢运动，选择预测或直接点击「播放验证」查看示数。';
      updateElevatorMesh(lift, force);
      carAnim = { exp, start: performance.now(), duration: 3000 };
    } else {
      force = 600;
      elOutput.textContent = '600 N';
      elStatus.textContent = '乘客质量 60 kg，选择运动可试看，也可预测后运行验证。';
      updateElevatorMesh(lift, force);
    }
  }

  elRun.addEventListener('click', () => {
    const exp = ELEVATOR_EXPERIMENTS[expIndex];
    force = 60 * (10 + exp.acceleration);
    elOutput.textContent = force + ' N';
    const verdict = prediction ? (prediction === exp.prediction ? '预测正确。' : '再想一想。') : '';
    const sign = exp.acceleration < 0 ? '−' : '+';
    elStatus.textContent = `${verdict}加速度${exp.direction}，N = 60 × (10 ${sign} ${Math.abs(exp.acceleration)}) = ${force} N。`;
    lift = exp.descending ? 1 : 0;
    updateElevatorMesh(lift, force);
    carAnim = { exp, start: performance.now(), duration: 3000 };
  });

  function stopLab() {
    labPlaying = false;
    elLabPlay.textContent = '开始演示';
  }

  function updateLabUI() {
    const ch = MECHANICS_CHAPTERS[page];
    const level = Number(elSetting.value);
    applyLabPose(page, level, labElapsed);
    elLabValue.textContent = ch.options[level] || '';
  }

  elSetting.addEventListener('input', updateLabUI);
  elLabPlay.addEventListener('click', () => {
    if (labPlaying) {
      stopLab();
      return;
    }
    if (page < 4 && labElapsed >= 1) labElapsed = 0;
    labPlaying = true;
    elLabPlay.textContent = '暂停演示';
  });

  function syncChapterUI() {
    const ch = MECHANICS_CHAPTERS[page];
    refreshBookSpreads(page);
    elCount.textContent = String(page + 1).padStart(2, '0') + ' / 07';
    elFormula.textContent = ch.formula;
    elTitle.textContent = ch.title;
    elSlider.value = String(page);
    elPrev.disabled = page === 0;
    elNext.disabled = page === 6;
    const isElevator = page === 5;
    elElevPanel.hidden = !isElevator;
    elLabPanel.hidden = isElevator;
    if (isElevator) {
      selectExperiment(expIndex, false);
    } else {
      elSetting.value = '1';
      labElapsed = 0;
      elParamLabel.textContent = ch.paramLabel;
      elLabNote.textContent = ch.note;
      updateLabUI();
    }
  }

  function flipTo(target, notify = true) {
    if (target < 0 || target >= MECHANICS_CHAPTERS.length || target === page) return;
    stopLab();
    carAnim = null;
    playSfx();
    const from = page;
    if (reducedMotion.matches) {
      page = target;
      turnAnim = null;
      applyTurnPose(page, page, 1);
      syncChapterUI();
      if (notify && onChapterChange) onChapterChange(page, MECHANICS_CHAPTERS[page]);
      return;
    }
    turnAnim = { from, to: target, start: performance.now(), duration: 820, notify };
  }

  elPrev.addEventListener('click', () => flipTo(page - 1));
  elNext.addEventListener('click', () => flipTo(page + 1));
  elSlider.addEventListener('change', () => flipTo(Number(elSlider.value)));

  dock.querySelectorAll('[data-mb-orbit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dir = Number(btn.dataset.mbOrbit);
      if (dir === 0) onOrbitReset?.();
      else onOrbitStep?.(dir);
    });
  });

  // Initialize default Chapter 6 (Elevator)
  applyTurnPose(5, 5, 1);
  syncChapterUI();

  // Raycast helper for dragging book page edges directly in 3D space
  const localPlane = new T.Plane(new T.Vector3(0, 1, 0), -0.12);
  const invMat = new T.Matrix4();
  const localRay = new T.Ray();
  const hitPt = new T.Vector3();

  function detectPageEdge(raycaster) {
    if (!active) return 0;
    bookRoot.updateWorldMatrix(true, false);
    invMat.copy(bookRoot.matrixWorld).invert();
    localRay.copy(raycaster.ray).applyMatrix4(invMat);
    if (!localRay.intersectPlane(localPlane, hitPt)) return 0;
    if (Math.abs(hitPt.z) <= 3.1 && Math.abs(hitPt.x) > 4.6 && Math.abs(hitPt.x) < 6.5) {
      return Math.sign(hitPt.x);
    }
    return 0;
  }

  return {
    chapters: MECHANICS_CHAPTERS,
    group: bookRoot,
    get currentChapter() { return page; },
    setActive(isActive, viewMode) {
      active = isActive;
      if (!isActive) {
        stopLab();
        stopAudioLoop();
        carAnim = null;
        dock.hidden = true;
      } else {
        dock.hidden = viewMode === 'bird';
      }
    },
    syncLayout(isActive, viewMode, leftInset, rightInset, bottomInset) {
      active = isActive;
      const show = standalone ? isActive : (isActive && viewMode !== 'bird');
      dock.hidden = !show;
      if (!show) return;
      dock.style.setProperty('--mb-left', Math.round(leftInset) + 'px');
      dock.style.setProperty('--mb-right', Math.round(rightInset) + 'px');
      dock.style.setProperty('--mb-bottom', Math.round(bottomInset) + 'px');
    },
    goToChapterById(childId) {
      const idx = MECHANICS_CHAPTERS.findIndex(c => c.id === childId);
      if (idx >= 0) flipTo(idx, false);
    },
    flipBy(delta) {
      flipTo(page + delta, true);
    },
    detectPageEdge,
    advance(now, dt) {
      if (turnAnim) {
        const raw = Math.min(1, (now - turnAnim.start) / turnAnim.duration);
        const eased = raw * raw * (3 - 2 * raw);
        applyTurnPose(turnAnim.from, turnAnim.to, eased);
        if (raw >= 1) {
          page = turnAnim.to;
          const shouldNotify = turnAnim.notify;
          turnAnim = null;
          syncChapterUI();
          if (shouldNotify && onChapterChange) onChapterChange(page, MECHANICS_CHAPTERS[page]);
        }
      }
      if (carAnim) {
        const t = Math.min(1, (now - carAnim.start) / carAnim.duration);
        const { exp } = carAnim;
        const along = exp.descending ? -exp.acceleration : exp.acceleration;
        let travel = t;
        if (along > 0) travel = t * t;
        if (along < 0) travel = t * (2 - t);
        lift = exp.descending ? 1 - travel : travel;
        updateElevatorMesh(lift, force);
        if (t >= 1) carAnim = null;
      }
      if (labPlaying && page !== 5) {
        labElapsed += dt;
        updateLabUI();
        if (page < 4 && labElapsed >= 1) {
          stopLab();
        }
      }
    }
  };
}

global.MECHANICS_BOOK_CHAPTERS = MECHANICS_CHAPTERS;
global.createMechanicsBookPanel = createMechanicsBookPanel;
global.createPopupBookPanel = createMechanicsBookPanel;
})(window);
