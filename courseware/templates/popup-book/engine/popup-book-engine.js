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

  function mesh(geometry, color, x, y, z, parent = bookRoot) {
    const item = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true })
    );
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }

  function box(color, x, y, z, w, h, d, parent = bookRoot) {
    return mesh(new T.BoxGeometry(w, h, d), color, x, y, z, parent);
  }

  // ---------- FIXED HARDCOVER BOOK BASE ----------
  box(0x9b492e, 0, -0.24, 0, 13, 0.22, 6.4);
  for (const side of [-1, 1]) {
    box(0xd4cbb8, side * 3.19, -0.065, 0, 6.33, 0.23, 6.12);
    box(0xe8e1d2, side * 3.19, 0.075, 0, 6.33, 0.09, 6.12);
  }
  box(0xb88d54, 0, -0.07, 0.06, 0.13, 0.21, 6.45);
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 4; layer++) {
      box(0xe7d3ae, side * 3.19, -0.13 + layer * 0.043, 3.061, 6.3, 0.012, 0.012);
    }
  }
  box(0xad4e30, 0.13, -0.19, 3.63, 0.2, 0.04, 1.3);

  for (const side of [-1, 1]) {
    const inset = paperPrint(512, 480, p => {
      p.fillStyle = side < 0 ? '#dfd4bd' : '#e0d7c2';
      p.beginPath();
      p.roundRect(0, 0, 512, 480, 14);
      p.fill();
      if (side < 0) {
        p.fillStyle = '#514b3d';
        p.font = 'bold 16px "Songti SC", Georgia, serif';
        p.fillText('体重秤示数', 24, 38);
        p.font = 'italic 14px Georgia, serif';
        p.fillText('N = m (g + a)', 24, 58);
      }
    });
    inset.scale.set(5.98, 5.73, 1);
    inset.rotation.x = -Math.PI / 2;
    inset.position.set(side * 3.21, 0.123, 0);
    inset.castShadow = false;
    bookRoot.add(inset);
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

  // Chapter 0: Falling Apple
  const apple = mesh(new T.IcosahedronGeometry(0.39, 2), 0xb64d31, 0, 3, 0, inserts[0]);
  box(brass, -1.24, 2, 0, 0.22, 3.8, 0.24, inserts[0]);
  box(brass, -0.68, 3.78, 0, 1.35, 0.15, 0.19, inserts[0]);

  // Chapter 1: Force & Cart
  const cart = new T.Group();
  inserts[1].add(cart);
  box(0x438176, 0, 0.68, 0, 1.4, 0.64, 0.84, cart);
  for (const x of [-0.45, 0.45]) {
    for (const z of [-0.47, 0.47]) {
      const wheel = mesh(new T.CylinderGeometry(0.26, 0.26, 0.12, 20), ink, x, 0.38, z, cart);
      wheel.rotation.x = Math.PI / 2;
    }
  }
  box(brass, 0, 0.15, 0, 9, 0.08, 1.22, inserts[1]);

  // Chapter 2: Hooke's Law Spring
  const spring = new T.Group();
  inserts[2].add(spring);
  const springPoints = [];
  for (let i = 0; i <= 144; i++) {
    const a = i * Math.PI / 9;
    springPoints.push(new T.Vector3(0.23 * Math.cos(a), -i / 144, 0.23 * Math.sin(a)));
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(springPoints), 144, 0.035, 6, false), brass, 0, 0, 0, spring);
  spring.position.y = 3.8;
  box(ink, -1, 2, 0, 0.16, 3.8, 0.2, inserts[2]);
  box(ink, -0.5, 3.86, 0, 1.2, 0.15, 0.25, inserts[2]);
  const weight = box(0x397868, 0, 2, 0, 0.68, 0.66, 0.68, inserts[2]);

  // Chapter 3: Lever Balance
  const beam = new T.Group();
  beam.position.y = 1.35;
  inserts[3].add(beam);
  mesh(new T.ConeGeometry(0.8, 1.2, 4), brass, 0, 0.73, 0, inserts[3]);
  box(ink, 0, 0, 0, 5.8, 0.14, 0.5, beam);
  box(0xb87944, -1.6, 0.42, 0, 0.65, 0.65, 0.65, beam);
  const load = box(0xb87944, 1.6, 0.42, 0, 0.65, 0.65, 0.65, beam);

  // Chapter 4: Pendulum
  const pendulum = inserts[4];
  for (const x of [-1.5, 1.5]) box(brass, x, 2.05, 0, 0.17, 3.85, 0.22, pendulum);
  box(brass, 0, 4, 0, 3.24, 0.2, 0.24, pendulum);
  const pivot = new T.Group();
  pivot.position.y = 3.96;
  pendulum.add(pivot);
  const thread = box(ink, 0, -1, 0, 0.036, 1, 0.036, pivot);
  const bob = mesh(new T.IcosahedronGeometry(0.34, 1), 0xc17a36, 0, -2, 0, pivot);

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

  // Chapter 6: Satellite Orbit
  const space = inserts[6];
  const earth = mesh(new T.IcosahedronGeometry(1.24, 2), 0x437f7a, 0, 1.95, 0, space);
  const earthPos = earth.geometry.attributes.position;
  earth.geometry.setAttribute('color', new T.Float32BufferAttribute(
    Array.from(earthPos.array, (_, i) => {
      const v = Math.floor(i / 3);
      const land = Math.sin(earthPos.getX(v) * 4) + Math.cos(earthPos.getY(v) * 5) + Math.sin(earthPos.getZ(v) * 3) > 0.5;
      return land ? [1, 0.98, 0.54][i % 3] : [0.67, 0.88, 1][i % 3];
    }), 3
  ));
  earth.material.vertexColors = true;
  const orbit = new T.Group();
  orbit.position.y = 1.95;
  orbit.rotation.z = 0.19;
  space.add(orbit);
  const ring = mesh(new T.TorusGeometry(2.6, 0.022, 6, 96), 0xaa8847, 0, 0, 0, orbit);
  ring.rotation.x = Math.PI / 2;
  const satellite = new T.Group();
  orbit.add(satellite);
  box(0xd6ac58, 0, 0, 0, 0.35, 0.38, 0.35, satellite);
  for (const side of [-1, 1]) box(0x416581, side * 0.44, 0, 0, 0.5, 0.07, 0.38, satellite);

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
