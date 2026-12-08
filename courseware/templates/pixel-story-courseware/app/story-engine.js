(function () {
  'use strict';

  const CFG = window.PIXEL_STORY_CONFIG;
  const PC = window.PixelCharacters;

  const canvas3d = document.getElementById('stage-3d');
  const INTERNAL_W = 720;
  const INTERNAL_H = 405;

  // 统一真 3D 像素化渲染器（640x360 整数倍像素缩放 + 真实三维阴影）
  const renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setSize(INTERNAL_W, INTERNAL_H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, INTERNAL_W / INTERNAL_H, 0.1, 160);

  // 轻量 8-bit 提示音
  let audioCtx = null;
  function beep(freq = 580, dur = 0.07) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(0.055, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function drawHudPortrait(canvasId, roleKey) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    PC.drawPortrait(ctx, roleKey);
  }
  drawHudPortrait('rpg-hero-avatar', 'arlen');
  drawHudPortrait('rpg-npc-portrait', 'elda');

  // ====== 程序化像素材质工具（零外部图片，纯代码 Nearest 像素肌理） ======
  function makePxTex(size, drawFn, repX = 1, repY = 1) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    return tex;
  }

  function stoneMat(base, dark, light, rep = 2) {
    return new THREE.MeshStandardMaterial({
      map: makePxTex(16, (ctx) => {
        ctx.fillStyle = base; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = dark;
        for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
        for (let y = 0; y < 16; y += 8) {
          ctx.fillRect(4, y, 1, 4); ctx.fillRect(12, y, 1, 4);
          ctx.fillRect(0, y + 4, 1, 4); ctx.fillRect(8, y + 4, 1, 4);
        }
        ctx.fillStyle = light;
        ctx.fillRect(1, 1, 3, 1); ctx.fillRect(9, 5, 3, 1); ctx.fillRect(5, 9, 2, 1); ctx.fillRect(13, 13, 2, 1);
      }, rep, rep),
      roughness: 0.92
    });
  }

  function grassMat(c1, c2, c3, rep = 4) {
    return new THREE.MeshStandardMaterial({
      map: makePxTex(16, (ctx) => {
        ctx.fillStyle = c1; ctx.fillRect(0, 0, 16, 16);
        [[1,2],[5,1],[11,3],[3,7],[8,6],[14,8],[2,12],[9,13],[13,14],[6,10]].forEach(([x, y], i) => {
          ctx.fillStyle = i % 2 === 0 ? c2 : c3;
          ctx.fillRect(x, y, 2, 1);
          if (i % 3 === 0) ctx.fillRect(x, y + 1, 1, 1);
        });
      }, rep, rep),
      roughness: 0.94
    });
  }

  function roofMat(c1, c2, c3, rep = 2) {
    return new THREE.MeshStandardMaterial({
      map: makePxTex(16, (ctx) => {
        ctx.fillStyle = c1; ctx.fillRect(0, 0, 16, 16);
        for (let y = 0; y < 16; y += 4) {
          ctx.fillStyle = c2; ctx.fillRect(0, y + 3, 16, 1);
          ctx.fillStyle = c3; ctx.fillRect((y % 8 === 0 ? 1 : 5), y + 1, 3, 1);
        }
      }, rep, rep),
      roughness: 0.85
    });
  }

  function timberWallMat(wall, beam, win) {
    return new THREE.MeshStandardMaterial({
      map: makePxTex(16, (ctx) => {
        ctx.fillStyle = wall; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
        ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
        ctx.fillRect(7, 0, 2, 16);
        if (win) {
          ctx.fillStyle = '#3b281c'; ctx.fillRect(3, 4, 4, 5); ctx.fillRect(10, 4, 4, 5);
          ctx.fillStyle = win; ctx.fillRect(4, 5, 2, 3); ctx.fillRect(11, 5, 2, 3);
        }
      }, 1, 1),
      roughness: 0.9
    });
  }

  function makeBubbleSprite(symbol, accent = '#c9382c') {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#191418'; ctx.fillRect(5, 3, 22, 20);
    ctx.fillStyle = '#faf3e3'; ctx.fillRect(7, 5, 18, 16);
    ctx.fillStyle = '#191418'; ctx.fillRect(13, 23, 6, 4);
    ctx.fillStyle = accent;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 16, 13);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(0.85, 0.85, 1);
    return sp;
  }

  function addPixelTree(parent, x, y, z, leafColor1, leafColor2, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.36 * scale, 1.0 * scale, 0.36 * scale), stoneMat('#66452e', '#472e1e', '#825a3d', 1));
    trunk.position.y = 0.5 * scale; trunk.castShadow = true; g.add(trunk);
    const lm = grassMat(leafColor1, leafColor2, '#1e3322', 2);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.55 * scale, 1.05 * scale, 1.55 * scale), lm);
    c1.position.y = 1.35 * scale; c1.castShadow = true; c1.receiveShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.05 * scale, 0.85 * scale, 1.05 * scale), lm);
    c2.position.y = 2.1 * scale; c2.castShadow = true; g.add(c2);
    parent.add(g);
    return g;
  }

  // ====== 通用状态与轨道相机（60fps 顺滑，主体 8fps 定格） ======
  const state = {
    mode: 'rpg',
    viewKey: 'bird',
    stopMotion: true,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    simTime: 0,
    keys: { left: false, right: false, up: false, down: false },
    rpg: { heroX: -0.6, heroZ: 0.6, facing: 1, activeNpcId: 'elda', solved: new Set(), mp: 102 },
    plat: {
      px: -5.8, py: 0.0, vx: 0, vy: 0, facing: 1, jumpsLeft: 2, onGround: true,
      coins: 48, gems: 2, score: 7250, cartX: 0, crystalGot: false, activeNode: 0
    },
    ow: { landmarkIdx: 0 }
  };

  const cam = {
    curPos: new THREE.Vector3(12, 10, 14),
    tgtPos: new THREE.Vector3(12, 10, 14),
    curLook: new THREE.Vector3(0, 1, 0),
    tgtLook: new THREE.Vector3(0, 1, 0),
    yaw: 0, pitch: 0, zoom: 1.0,
    dragging: false, lastX: 0, lastY: 0
  };

  const VIEW_PRESETS = {
    rpg: {
      bird:   { pos: [-0.3, 11.4, 15.6], target: [0.0, 1.1, -1.5] },
      ground: { pos: [0.2, 4.8, 11.8],   target: [0.0, 1.4, -1.4] },
      eye:    { pos: [-5.2, 2.5, 6.4],   target: [1.4, 1.8, -1.4] }
    },
    platform: {
      bird:   { pos: [0.0, 7.6, 17.8],   target: [0.0, 1.2, 0.0] },
      ground: { pos: [0.0, 2.2, 16.5],   target: [0.0, 1.3, 0.0] },
      eye:    { pos: [-7.5, 2.8, 13.5],  target: [1.2, 1.4, 0.0] }
    },
    openworld: {
      bird:   { pos: [-4.8, 14.5, 20.5], target: [0.8, 2.2, -4.2] },
      ground: { pos: [-5.8, 4.8, 11.4],  target: [1.2, 2.4, -5.0] },
      eye:    { pos: [-4.4, 3.4, 9.2],   target: [0.6, 2.4, -6.5] }
    }
  };

  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get('mode') && VIEW_PRESETS[urlParams.get('mode')]) state.mode = urlParams.get('mode');
  if (urlParams.get('view') && ['bird', 'ground', 'eye'].includes(urlParams.get('view'))) state.viewKey = urlParams.get('view');
  if (urlParams.get('reduced') === '1') state.reducedMotion = true;

  let activeRig = null;

  // =====================================================================
  // 骨架 1：炉草镇村庄 RPG（满屏 100% 真实 Three.js 3D 村落山谷场景）
  // =====================================================================
  function buildRpg3D() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x4c7c48);
    s.fog = new THREE.FogExp2(0x7ca68c, 0.012);

    s.add(new THREE.HemisphereLight(0xfff4d6, 0x2f472d, 0.88));
    const sun = new THREE.DirectionalLight(0xffebc2, 1.25);
    sun.position.set(-9, 18, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
    sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
    s.add(sun);

    const gMat = grassMat('#4e873e', '#6ca84e', '#38692f', 10);
    const hillMat = grassMat('#3f7336', '#568f45', '#2d5728', 8);
    const roadMat = stoneMat('#c4b292', '#948266', '#ded0b4', 5);
    const bridgeStone = stoneMat('#9c9aa0', '#69676e', '#c4c2c9', 2);
    const darkWood = stoneMat('#593a24', '#382214', '#785034', 1);
    const redRoof = roofMat('#b54236', '#7d2820', '#db6656', 3);
    const grayRoof = roofMat('#545b6e', '#383d4d', '#737c94', 2);

    const waterTex = makePxTex(16, (ctx) => {
      ctx.fillStyle = '#2587bd'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#6ad4f5'; ctx.fillRect(2, 3, 5, 1); ctx.fillRect(9, 10, 5, 1);
      ctx.fillStyle = '#186291'; ctx.fillRect(0, 14, 16, 2);
    }, 4, 5);
    const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.22, metalness: 0.2 });

    const fallTex = makePxTex(16, (ctx) => {
      ctx.fillStyle = '#3fb8eb'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#e0f8ff'; ctx.fillRect(2, 0, 4, 16); ctx.fillRect(10, 0, 3, 16);
    }, 1, 2);
    const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.92 });

    // 1. 满屏连续 3D 山谷草地 + 后方阶梯山坡（彻底消除孤岛空边！）
    const mainGround = new THREE.Mesh(new THREE.BoxGeometry(44, 1.4, 34), gMat);
    mainGround.position.set(0, -0.7, -4); mainGround.receiveShadow = true; s.add(mainGround);

    // 后方左/中/右连绵草坡
    const backSlope1 = new THREE.Mesh(new THREE.BoxGeometry(44, 3.2, 12), hillMat);
    backSlope1.position.set(0, 1.2, -13.5); backSlope1.receiveShadow = true; s.add(backSlope1);
    const backSlope2 = new THREE.Mesh(new THREE.BoxGeometry(44, 5.2, 10), hillMat);
    backSlope2.position.set(0, 3.2, -21.0); s.add(backSlope2);

    // 蓝绿溪流河道（从右侧铁匠铺瀑布流经石拱桥下方至中前方）
    const riverMain = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 11.5), waterMat);
    riverMain.rotation.x = -Math.PI / 2; riverMain.rotation.z = -0.35;
    riverMain.position.set(3.2, 0.04, 4.0); riverMain.receiveShadow = true; s.add(riverMain);
    const riverEast = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 7.5), waterMat);
    riverEast.rotation.x = -Math.PI / 2;
    riverEast.position.set(8.2, 0.04, 1.4); riverEast.receiveShadow = true; s.add(riverEast);

    // 铁匠铺旁双级动态 3D 白浪瀑布
    const wfTop = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), fallMat);
    wfTop.position.set(9.2, 1.1, -1.8); wfTop.rotation.y = -0.3; s.add(wfTop);
    const wfLow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.8), fallMat);
    wfLow.position.set(7.8, 0.7, 1.5); wfLow.rotation.y = -0.35; s.add(wfLow);

    // 2. 鹅卵石村道 + 右上方蜿蜒上山石阶古道
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.08, 6.2), roadMat);
    plaza.position.set(-1.0, 0.05, 0.2); plaza.receiveShadow = true; s.add(plaza);
    const bridgeApproach = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 3.4), roadMat);
    bridgeApproach.position.set(1.2, 0.05, 2.5); bridgeApproach.receiveShadow = true; s.add(bridgeApproach);
    // 蜿蜒向东北山坡延伸的 3D 石阶
    for (let si = 0; si < 9; si++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6 - si * 0.08, 0.25, 1.4), roadMat);
      step.position.set(1.8 + si * 0.52, 0.1 + si * 0.34, -3.4 - si * 1.15);
      step.receiveShadow = true; s.add(step);
    }

    // 山顶三拱门古遗迹（右上方石阶尽头）
    const ruinX = 6.2, ruinY = 3.2, ruinZ = -13.2;
    [-2.0, -0.8, 0.8, 2.0].forEach((dx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.8, 0.55), bridgeStone);
      col.position.set(ruinX + dx, ruinY + 1.4, ruinZ); col.castShadow = true; s.add(col);
    });
    const rArch = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.28, 6, 10, Math.PI), bridgeStone);
    rArch.position.set(ruinX, ruinY + 2.7, ruinZ); s.add(rArch);
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 0.7), bridgeStone);
    rTop.position.set(ruinX, ruinY + 2.75, ruinZ); s.add(rTop);

    // 3. 真正向上隆起的 3D 弧形石拱桥（正中下方，桥洞清晰可见！）
    const archPts = [-2.1, -1.4, -0.7, 0.0, 0.7, 1.4, 2.1];
    archPts.forEach((ax) => {
      const h = Math.cos((ax / 2.2) * (Math.PI / 2)) * 0.95;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.36, 2.5), bridgeStone);
      seg.position.set(2.3 + ax, 0.28 + h, 3.3);
      seg.castShadow = true; seg.receiveShadow = true; s.add(seg);
      [-1.15, 1.15].forEach((dz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.55, 0.24), bridgeStone);
        rail.position.set(2.3 + ax, 0.68 + h, 3.3 + dz); rail.castShadow = true; s.add(rail);
      });
    });
    // 桥洞阴影弧（凸显拱桥镂空感）
    const archVoid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 2.2, 12, 1, false, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x0d2130 })
    );
    archVoid.rotation.x = Math.PI / 2; archVoid.rotation.z = Math.PI;
    archVoid.position.set(2.3, 0.06, 3.3); s.add(archVoid);

    // 4. 精雕红瓦酒馆（左上方：双坡红瓦 + 三角木梁山墙 + 拱形红毯门 + 鹿头牌 + 旅店挂牌 + 左附楼果蔬摊）
    const innX = -4.2, innZ = -2.4;
    const innWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.2, 3.8), timberWallMat('#e6d9c2', '#5c3c26', '#ffd675'));
    innWall.position.set(innX, 1.6, innZ); innWall.castShadow = true; innWall.receiveShadow = true; s.add(innWall);
    // 双坡陡峭红瓦屋顶（严丝合缝 + 屋脊红梁 + 精确三角形木梁山墙，零穿模）
    const roofSlopeL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 4.5), redRoof);
    roofSlopeL.position.set(innX - 1.32, 4.18, innZ); roofSlopeL.rotation.z = 0.65; roofSlopeL.castShadow = true; s.add(roofSlopeL);
    const roofSlopeR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 4.5), redRoof);
    roofSlopeR.position.set(innX + 1.32, 4.18, innZ); roofSlopeR.rotation.z = -0.65; roofSlopeR.castShadow = true; s.add(roofSlopeR);
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 4.65), redRoof);
    ridgeBeam.position.set(innX, 5.18, innZ); ridgeBeam.castShadow = true; s.add(ridgeBeam);
    // 精确三角形山墙（完全嵌在双坡屋顶之下）
    const triShape = new THREE.Shape();
    triShape.moveTo(-2.35, 0); triShape.lineTo(2.35, 0); triShape.lineTo(0, 1.88); triShape.closePath();
    const gableMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(triShape, { depth: 3.7, bevelEnabled: false }),
      timberWallMat('#e8dcc6', '#5c3c26', null)
    );
    gableMesh.position.set(innX, 3.18, innZ - 1.85);
    s.add(gableMesh);
    // 阁楼暖光小窗
    const atticWin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.16), new THREE.MeshBasicMaterial({ color: 0xffd875 }));
    atticWin.position.set(innX, 3.92, innZ + 1.88); s.add(atticWin);
    // 石砌拱门深洞 + 门口红地毯
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.85, 0.35), bridgeStone);
    doorFrame.position.set(innX, 0.92, innZ + 1.9); s.add(doorFrame);
    const doorVoid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.55, 0.4), new THREE.MeshBasicMaterial({ color: 0x26160c }));
    doorVoid.position.set(innX, 0.78, innZ + 1.92); s.add(doorVoid);
    const redRug = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.15), new THREE.MeshStandardMaterial({ color: 0xa62c2c }));
    redRug.position.set(innX, 0.06, innZ + 2.65); s.add(redRug);
    // 红色鹿头木招牌 + 右侧旅店挂牌
    const deerSign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.16), new THREE.MeshStandardMaterial({ color: 0x8f2828 }));
    deerSign.position.set(innX, 2.55, innZ + 2.02); s.add(deerSign);
    const deerAntler = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.2), new THREE.MeshBasicMaterial({ color: 0xf7e8c8 }));
    deerAntler.position.set(innX, 2.55, innZ + 2.04); s.add(deerAntler);
    const bedSign = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.14), darkWood);
    bedSign.position.set(innX + 2.4, 2.6, innZ + 1.9); s.add(bedSign);
    // 门前暖灯 + 紫花花箱
    [-1.15, 1.15].forEach((dx) => {
      const lmp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), new THREE.MeshBasicMaterial({ color: 0xffe082 }));
      lmp.position.set(innX + dx, 1.9, innZ + 2.1); s.add(lmp);
      const boxP = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.55), darkWood);
      boxP.position.set(innX + dx * 1.4, 0.25, innZ + 2.25); s.add(boxP);
      const flw = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: 0x9966d9 }));
      flw.position.set(innX + dx * 1.4, 0.6, innZ + 2.25); s.add(flw);
    });
    const innLight = new THREE.PointLight(0xffb44d, 2.0, 9, 1.5);
    innLight.position.set(innX, 2.0, innZ + 2.6); s.add(innLight);

    // 左侧二楼附楼 + 红白条纹果蔬摊（苹果/蓝莓箱 + 木桶）
    const annex = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 2.8), timberWallMat('#dfd1b8', '#5c3c26', '#ffd675'));
    annex.position.set(-7.6, 1.25, -1.6); annex.castShadow = true; s.add(annex);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.24, 1.65),
      new THREE.MeshStandardMaterial({
        map: makePxTex(16, (ctx) => {
          for (let x = 0; x < 16; x += 4) { ctx.fillStyle = (x % 8 === 0) ? '#cc3b33' : '#f7efe3'; ctx.fillRect(x, 0, 4, 16); }
        }, 2, 1),
        roughness: 0.85
      })
    );
    awning.position.set(-7.3, 1.75, 0.2); awning.rotation.x = 0.28; awning.castShadow = true; s.add(awning);
    const stallDesk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 1.0), darkWood);
    stallDesk.position.set(-7.3, 0.42, 0.45); stallDesk.castShadow = true; s.add(stallDesk);
    const redFruit = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.6), new THREE.MeshStandardMaterial({ color: 0xd93832 }));
    redFruit.position.set(-6.7, 0.96, 0.55); s.add(redFruit);
    const blueFruit = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.6), new THREE.MeshStandardMaterial({ color: 0x3b68c4 }));
    blueFruit.position.set(-7.8, 0.96, 0.55); s.add(blueFruit);

    // 5. 敞开式木柱水车铁匠铺（右侧：灰瓦双坡顶 + 蓝底双锤旗 + 铁砧 + 旺火炉膛 + 大水车）
    const smX = 5.4, smZ = -1.2;
    const smBack = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 2.2), stoneMat('#6b6a72', '#4a4952', '#8e8d96', 2));
    smBack.position.set(smX, 1.2, smZ - 0.8); smBack.castShadow = true; s.add(smBack);
    const smRoofL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 4.2), grayRoof);
    smRoofL.position.set(smX - 1.1, 3.0, smZ); smRoofL.rotation.z = 0.52; smRoofL.castShadow = true; s.add(smRoofL);
    const smRoofR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 4.2), grayRoof);
    smRoofR.position.set(smX + 1.1, 3.0, smZ); smRoofR.rotation.z = -0.52; smRoofR.castShadow = true; s.add(smRoofR);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.8, 0.95), bridgeStone);
    chimney.position.set(smX + 1.1, 3.4, smZ - 1.2); chimney.castShadow = true; s.add(chimney);
    // 敞开前木柱 + 蓝底交叉双锤牌
    [-1.7, 1.7].forEach((dx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 0.24), darkWood);
      col.position.set(smX + dx, 1.2, smZ + 1.3); s.add(col);
    });
    const hammerBanner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.14), new THREE.MeshStandardMaterial({ color: 0x2a4f8a }));
    hammerBanner.position.set(smX - 1.1, 2.35, smZ + 1.4); s.add(hammerBanner);
    // 旺火炉膛 + 3D 铁砧
    const forgeGlow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.35), new THREE.MeshBasicMaterial({ color: 0xffa836 }));
    forgeGlow.position.set(smX + 0.95, 0.85, smZ + 0.45); s.add(forgeGlow);
    const forgeLight = new THREE.PointLight(0xff7f24, 3.2, 10, 1.4);
    forgeLight.position.set(smX + 0.9, 1.3, smZ + 1.2); forgeLight.castShadow = true; s.add(forgeLight);
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.45), stoneMat('#3d424d', '#24272e', '#656c7a', 1));
    anvil.position.set(smX - 0.8, 0.38, smZ + 0.85); anvil.castShadow = true; s.add(anvil);

    // 大型辐射木制水车（泡在铁匠铺右侧瀑布溪流中）
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(smX + 2.35, 1.05, smZ + 0.65);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.16, 6, 14), darkWood);
    rim.rotation.y = Math.PI / 2; wheelGroup.add(rim);
    for (let i = 0; i < 6; i++) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.8, 0.18), darkWood);
      spk.rotation.x = (i * Math.PI) / 6; wheelGroup.add(spk);
    }
    s.add(wheelGroup);

    const sparks = [];
    const spMat = new THREE.MeshBasicMaterial({ color: 0xffe070 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), spMat);
      m.userData = { x: smX + 0.6 + (i % 4) * 0.24, z: smZ + 0.7 + (i % 3) * 0.15, phase: i * 0.37 };
      s.add(m); sparks.push(m);
    }

    // 6. 左下角木栅栏菜地（金黄麦穗 + 6颗翠绿卷心菜 + 稻草人）
    const fenceBars = [
      [-6.5, 0.45, 2.0, 5.2, 0.14, 0.14],
      [-6.5, 0.45, 5.2, 5.2, 0.14, 0.14],
      [-4.0, 0.45, 3.6, 0.14, 0.14, 3.2]
    ];
    fenceBars.forEach(([fx, fy, fz, fw, fh, fd]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), darkWood);
      b.position.set(fx, fy, fz); b.castShadow = true; s.add(b);
    });
    const soilBed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.8), stoneMat('#61442e', '#473120', '#7a583d', 2));
    soilBed.position.set(-6.5, 0.06, 3.6); s.add(soilBed);
    // 金黄麦穗（左侧）+ 翠绿卷心菜（右侧）
    const wheatM = new THREE.MeshStandardMaterial({ color: 0xe3b842, roughness: 0.9 });
    for (let wi = 0; wi < 4; wi++) {
      const wh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.55), wheatM);
      wh.position.set(-8.1 + (wi % 2) * 0.75, 0.48, 3.0 + Math.floor(wi / 2) * 1.1); s.add(wh);
    }
    const cabM = new THREE.MeshStandardMaterial({ color: 0x62b548, roughness: 0.9 });
    for (let gx = 0; gx < 3; gx++) for (let gz = 0; gz < 2; gz++) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.55), cabM);
      cab.position.set(-6.3 + gx * 0.82, 0.28, 3.0 + gz * 1.1); cab.castShadow = true; s.add(cab);
    }
    // 稻草人（草帽+红领巾）
    const scPole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.14), darkWood);
    scPole.position.set(-7.1, 0.88, 2.7); s.add(scPole);
    const scArm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.16), darkWood);
    scArm.position.set(-7.1, 1.25, 2.7); s.add(scArm);
    const scScarf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.45), new THREE.MeshStandardMaterial({ color: 0xcc3434 }));
    scScarf.position.set(-7.1, 1.38, 2.7); s.add(scScarf);
    const scHat = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.38, 4), new THREE.MeshStandardMaterial({ color: 0xe3b44f }));
    scHat.position.set(-7.1, 1.78, 2.7); s.add(scHat);

    // 7. 蓝底白树旗帜 + 三向木路标 + 溪流睡莲 + 彩色花丛
    [[-3.6, 2.0], [0.5, 3.6]].forEach(([bx, bz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.14), darkWood);
      p.position.set(bx, 1.05, bz); s.add(p);
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.62), new THREE.MeshStandardMaterial({ color: 0x294d8c }));
      cl.position.set(bx, 1.45, bz + 0.32); s.add(cl);
    });
    const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.3, 0.22), darkWood);
    signPost.position.set(1.25, 1.15, -3.2); signPost.castShadow = true; s.add(signPost);
    [1.95, 1.5, 1.05].forEach((sy, i) => {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 0.12), darkWood);
      sb.position.set(1.75 - (i === 2 ? 0.65 : 0), sy, -3.2); s.add(sb);
    });
    const lotusM = new THREE.MeshStandardMaterial({ color: 0x48a34e });
    const lotusF = new THREE.MeshBasicMaterial({ color: 0xf79ec0 });
    [[2.4, 0.08, 5.4], [5.8, 0.08, 4.4], [6.8, 0.08, 3.6]].forEach(([lx, ly, lz]) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.65), lotusM);
      pad.position.set(lx, ly, lz); s.add(pad);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), lotusF);
      fl.position.set(lx, ly + 0.12, lz); s.add(fl);
    });
    const flowerCols = [0xeb5e78, 0xffdf59, 0xa875eb, 0xffffff];
    [[-1.8, 2.8], [-1.2, -2.5], [0.2, -3.5], [0.8, 1.2], [-4.6, 1.4], [3.6, -2.2]].forEach(([fx, fz], i) => {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), new THREE.MeshBasicMaterial({ color: flowerCols[i % 4] }));
      fl.position.set(fx, 0.18, fz); s.add(fl);
    });

    // 8. 千年古橡树（酒馆右侧正中后方）与四周浓密 3D 森林树冠
    addPixelTree(s, -0.5, 0, -5.8, '#2d6630', '#4d9444', 2.25);
    addPixelTree(s, -9.8, 0, -2.2, '#2d6330', '#488a42', 1.75);
    addPixelTree(s, -8.5, 0, -6.5, '#28592b', '#3f7d3b', 1.9);
    addPixelTree(s, -4.5, 0.8, -8.8, '#2b5e2e', '#458240', 2.0);
    addPixelTree(s, 3.5, 1.0, -9.2, '#306632', '#4b8c44', 1.85);
    addPixelTree(s, 10.2, 0.4, -5.5, '#2a5c2e', '#43803e', 1.95);
    addPixelTree(s, 11.2, 0, 2.6, '#2d6330', '#478742', 1.6);

    // 9. 全阵容 48x48 原图人物与生态精灵！
    const hero = PC.createThreePixelActor(THREE, 'arlen', 1.75);
    s.add(hero.sprite);
    const elda = PC.createThreePixelActor(THREE, 'elda', 1.65);
    elda.sprite.position.set(innX, 0.85, innZ + 2.55); s.add(elda.sprite);
    const smith = PC.createThreePixelActor(THREE, 'garrick', 1.82);
    smith.sprite.position.set(smX + 0.1, 0.9, smZ + 1.55); s.add(smith.sprite);
    const vendor = PC.createThreePixelActor(THREE, 'vendor', 1.6);
    vendor.sprite.position.set(-7.3, 0.85, -0.15); s.add(vendor.sprite);
    const boy = PC.createThreePixelActor(THREE, 'boy', 1.38);
    boy.sprite.position.set(-2.6, 0.68, 1.35); s.add(boy.sprite);
    const cat = PC.createThreePixelActor(THREE, 'cat', 1.02);
    cat.sprite.position.set(-1.6, 0.5, 1.75); s.add(cat.sprite);
    const chicken = PC.createThreePixelActor(THREE, 'chicken', 0.95);
    chicken.sprite.position.set(-4.6, 0.46, 4.1); s.add(chicken.sprite);
    const chick1 = PC.createThreePixelActor(THREE, 'chick', 0.62);
    chick1.sprite.position.set(-3.9, 0.32, 4.35); s.add(chick1.sprite);

    const npcCoords = { elda: [innX, 0, innZ + 2.55], smith: [smX + 0.1, 0, smZ + 1.55], signpost: [1.25, 0, -3.2] };
    const bubbles = CFG.modes.rpg.hotspots.map((hs) => {
      const [bx, by, bz] = npcCoords[hs.id];
      const sp = makeBubbleSprite(hs.bubble, hs.bubble === '!' ? '#c9382c' : '#241b18');
      sp.position.set(bx, by + 2.15, bz);
      sp.userData = { baseY: by + 2.15, id: hs.id };
      s.add(sp);
      return sp;
    });

    return {
      scene: s,
      npcCoords,
      update(steppedT, dt, frameCount) {
        wheelGroup.rotation.x = -steppedT * 1.45;
        waterTex.offset.y = (steppedT * 0.28) % 1;
        fallTex.offset.y = (steppedT * 0.75) % 1;
        forgeLight.intensity = 2.8 + Math.sin(steppedT * 7.5) * 0.55;
        sparks.forEach((sp) => {
          const frac = (steppedT * 0.9 + sp.userData.phase) % 1;
          sp.position.set(sp.userData.x + Math.sin(steppedT * 4 + sp.userData.phase) * 0.14, 0.8 + frac * 1.8, sp.userData.z);
        });
        bubbles.forEach((b, i) => { b.position.y = b.userData.baseY + Math.sin(steppedT * 4.0 + i) * 0.12; });

        // WASD 真 3D 村道与弧形石桥漫游（走上石桥自动随弧拱抬升！）
        let moving = false;
        const spd = 3.6 * dt;
        if (state.keys.left)  { state.rpg.heroX = Math.max(-7.5, state.rpg.heroX - spd); state.rpg.facing = -1; moving = true; }
        if (state.keys.right) { state.rpg.heroX = Math.min(7.8,  state.rpg.heroX + spd); state.rpg.facing = 1;  moving = true; }
        if (state.keys.up)    { state.rpg.heroZ = Math.max(-5.2, state.rpg.heroZ - spd); moving = true; }
        if (state.keys.down)  { state.rpg.heroZ = Math.min(5.2,  state.rpg.heroZ + spd); moving = true; }

        let hy = 0.08;
        if (state.rpg.heroX > 0.1 && state.rpg.heroX < 4.5 && Math.abs(state.rpg.heroZ - 3.3) < 1.5) {
          const ax = state.rpg.heroX - 2.3;
          hy = 0.46 + Math.max(0, Math.cos((ax / 2.2) * (Math.PI / 2)) * 0.95);
        }
        hero.sprite.position.set(state.rpg.heroX, hy + 0.86, state.rpg.heroZ);
        hero.setFrame(moving ? 'walk' : 'idle', frameCount, state.rpg.facing);
        elda.setFrame('idle', frameCount + 1, 1);
        smith.setFrame('idle', frameCount + 2, -1);
        vendor.setFrame('idle', frameCount, 1);
        boy.setFrame('idle', frameCount + 1, 1);
        cat.setFrame('idle', frameCount, -1);
        chicken.setFrame('idle', frameCount + 2, 1);
        chick1.setFrame('idle', frameCount, -1);

        const mx = 50 + (state.rpg.heroX / 8.5) * 38;
        const my = 38 + (state.rpg.heroZ / 6.5) * 26;
        const mpEl = document.getElementById('rpg-map-player');
        if (mpEl) mpEl.setAttribute('points', `${mx},${my - 4} ${mx + 3.5},${my + 3.5} ${mx - 3.5},${my + 3.5}`);
      }
    };
  }

  // =====================================================================
  // 骨架 2：森林峡谷闯关（100% 真实 Three.js 3D 立体峡谷与跳跃物理）
  // =====================================================================
  function buildPlatform3D() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x88c4eb);
    s.fog = new THREE.FogExp2(0x9bd0f0, 0.015);

    s.add(new THREE.HemisphereLight(0xe4f6ff, 0x2e4538, 0.88));
    const sun = new THREE.DirectionalLight(0xfff5d8, 1.2);
    sun.position.set(10, 18, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); s.add(sun);

    const cliffRock = stoneMat('#6b5a52', '#4a3d37', '#8c786e', 2);
    const cliffGrass = grassMat('#5ea844', '#7bc458', '#428031', 3);
    const woodM = stoneMat('#855632', '#59381f', '#ab7348', 1);
    const fallTex = makePxTex(16, (ctx) => {
      ctx.fillStyle = '#4cbbe8'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d4f6ff'; ctx.fillRect(3, 0, 3, 16); ctx.fillRect(11, 0, 2, 16);
    }, 1, 3);
    const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.88 });

    // 左悬崖 3D 平台（X: -9.5..-3.0, 顶面 Y = 0）
    const leftCliff = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.5, 4.2), cliffRock);
    leftCliff.position.set(-6.3, -3.4, 0); leftCliff.castShadow = true; leftCliff.receiveShadow = true; s.add(leftCliff);
    const leftTop = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.45, 4.4), cliffGrass);
    leftTop.position.set(-6.3, -0.22, 0); leftTop.receiveShadow = true; s.add(leftTop);

    // 起点发光传送碑 + 红旗
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.7), stoneMat('#7b8a99', '#4f5d6b', '#a8b7c7', 1));
    beacon.position.set(-7.6, 0.75, -0.6); beacon.castShadow = true; s.add(beacon);
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.76), new THREE.MeshBasicMaterial({ color: 0x5cf5ff }));
    rune.position.set(-7.6, 0.75, -0.6); s.add(rune);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), woodM);
    pole.position.set(-7.6, 2.1, -0.6); s.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.08), new THREE.MeshStandardMaterial({ color: 0xd93b3b }));
    flag.position.set(-7.15, 2.52, -0.6); s.add(flag);

    // 右悬崖 3D 平台（X: 3.2..9.6, 顶面 Y = 0.6）
    const rightCliff = new THREE.Mesh(new THREE.BoxGeometry(6.6, 7.1, 4.2), cliffRock);
    rightCliff.position.set(6.5, -3.1, 0); rightCliff.castShadow = true; rightCliff.receiveShadow = true; s.add(rightCliff);
    const rightTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 4.4), cliffGrass);
    rightTop.position.set(6.5, 0.38, 0); rightTop.receiveShadow = true; s.add(rightTop);

    // 右侧木质矿井脚手架与发光紫水晶终点祭坛
    [5.2, 8.2].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), woodM);
      p.position.set(px, 2.4, -0.8); p.castShadow = true; s.add(p);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 1.6), woodM);
    beam.position.set(6.7, 4.1, -0.8); beam.castShadow = true; s.add(beam);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshBasicMaterial({ color: 0xc875ff })
    );
    crystal.position.set(7.4, 1.7, 0); s.add(crystal);
    const crystalLight = new THREE.PointLight(0xc875ff, 2.6, 7, 1.5);
    crystalLight.position.set(7.4, 1.8, 0.6); s.add(crystalLight);

    // 峡谷中间滑轨缆绳 + 真 3D 移动滑轨木箱机关
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 0.14), stoneMat('#494f59', '#2f343b', '#6d7582', 1));
    rail.position.set(0.0, -0.55, 0); s.add(rail);
    const cart = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 1.8), woodM);
    cart.position.set(0.0, -0.45, 0); cart.castShadow = true; cart.receiveShadow = true; s.add(cart);

    // 悬空 3D 旋转像素金币（6 枚）
    const coinCoords = [[-2.2, 1.4], [-1.1, 2.0], [0.0, 2.2], [1.2, 1.9], [2.4, 1.6], [4.6, 1.8]];
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x7a5100, roughness: 0.3, metalness: 0.5 });
    const coinMeshes = coinCoords.map(([cx, cy]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 10), coinMat);
      m.rotation.x = Math.PI / 2;
      m.position.set(cx, cy, 0);
      m.userData = { baseY: cy, got: false };
      s.add(m);
      return m;
    });

    // 远景多层次阶梯 3D 群山 + 立体像素白云 + 环形遗迹高台（告别大灰块！）
    const mtnFar = grassMat('#4c7c94', '#6397b0', '#386278', 3);
    const mtnMid = grassMat('#3f7864', '#55967e', '#2d5c4c', 3);
    [[-9, -0.5, -16, 7.5, 11], [-2.5, 0.5, -18, 9.5, 14], [5.5, 0.2, -17, 8.5, 13], [11.5, -1.0, -15, 7.0, 10]].forEach(([mx, my, mz, r, h]) => {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtnFar);
      peak.position.set(mx, my + h / 2 - 4, mz); s.add(peak);
    });
    const ruinPlateau = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 6.2, 6), mtnMid);
    ruinPlateau.position.set(1.2, 2.2, -13.2); s.add(ruinPlateau);
    const ringRuin = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.42, 6, 14), stoneMat('#8a9aa6', '#5e6d78', '#b0c0cc', 2));
    ringRuin.position.set(1.2, 7.2, -12.8); s.add(ringRuin);

    // 立体像素白云
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.9 });
    [[-6.5, 6.8, -14, 3.6, 1.0], [6.8, 7.4, -15, 4.2, 1.1], [-1.2, 8.2, -17, 3.2, 0.9]].forEach(([cx, cy, cz, cw, ch]) => {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 1.4), cloudMat);
      cl.position.set(cx, cy, cz); s.add(cl);
    });

    // 悬崖垂挂绿藤 + 右侧木箱与金属尖刺
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b8c3b });
    [[-3.1, -1.5, 2.15, 2.6], [-4.5, -1.2, 2.15, 1.8], [3.5, -1.0, 2.15, 2.8], [5.1, -0.8, 2.15, 2.0]].forEach(([vx, vy, vz, vh]) => {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.24, vh, 0.14), vineMat);
      v.position.set(vx, vy, vz); s.add(v);
    });
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), woodM);
    crate1.position.set(5.8, 1.08, -0.5); crate1.castShadow = true; s.add(crate1);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), woodM);
    crate2.position.set(5.8, 1.98, -0.5); crate2.castShadow = true; s.add(crate2);
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xd9e2eb, metalness: 0.5, roughness: 0.35 });
    for (let si = 0; si < 4; si++) {
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 4), spikeMat);
      spk.position.set(6.5 + si * 0.48, 0.92, 1.45); s.add(spk);
    }

    // 三道动态 3D 瀑布
    [[-1.6, 0.2, -9.5, 1.4, 9.5], [1.4, 1.8, -10.2, 1.6, 11.5], [0.2, -3.5, -6.5, 1.8, 7.0]].forEach(([x, y, z, w, h]) => {
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fallMat);
      wf.position.set(x, y, z); s.add(wf);
    });
    const bgBridge = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.8, 1.8), stoneMat('#6a7c8c', '#4b5a68', '#8c9eb0', 2));
    bgBridge.position.set(0, -3.2, -7.2); s.add(bgBridge);

    addPixelTree(s, -8.4, 0, -1.6, '#2d6634', '#468a4b', 1.4);
    addPixelTree(s, 8.6, 0.6, -1.6, '#2d6634', '#468a4b', 1.25);

    // 32x44 原图专属人物与生态怪：红围巾护目镜少女 + 红鬃野猪 + 蘑菇怪 + 大黄蜂
    const runner = PC.createThreePixelActor(THREE, 'runner', 1.95);
    runner.sprite.position.set(state.plat.px, state.plat.py + 0.98, 0.72);
    s.add(runner.sprite);
    const boar = PC.createThreePixelActor(THREE, 'boar', 1.35);
    boar.sprite.position.set(-4.1, 0.65, 0.55); s.add(boar.sprite);
    const shroom = PC.createThreePixelActor(THREE, 'shroom', 1.25);
    shroom.sprite.position.set(4.5, 1.22, 0.5); s.add(shroom.sprite);
    const bee = PC.createThreePixelActor(THREE, 'bee', 1.1);
    bee.sprite.position.set(5.8, 3.0, 0.4); s.add(bee.sprite);

    return {
      scene: s,
      update(steppedT, dt, frameCount) {
        const p = state.plat;
        fallTex.offset.y = (steppedT * 0.65) % 1;
        crystal.rotation.y = steppedT * 2.0;
        crystal.position.y = 1.7 + Math.sin(steppedT * 3.5) * 0.16;

        // 3D 滑轨木箱往复滑动
        if (!state.reducedMotion) p.cartX = Math.sin(steppedT * 1.45) * 1.85;
        cart.position.x = p.cartX;

        // 真实 3D 平台跳跃物理（X/Y 轴）
        p.vx = 0;
        if (state.keys.left)  { p.vx = -5.2; p.facing = -1; }
        if (state.keys.right) { p.vx = 5.2;  p.facing = 1; }
        p.vy -= 19.5 * dt;
        p.px = Math.max(-9.0, Math.min(8.8, p.px + p.vx * dt));
        p.py += p.vy * dt;

        const plats = [
          { x1: -9.5, x2: -2.8, y: 0.0 },
          { x1: p.cartX - 1.3, x2: p.cartX + 1.3, y: -0.08 },
          { x1: 3.1, x2: 9.6, y: 0.6 }
        ];
        p.onGround = false;
        for (const pf of plats) {
          if (p.px >= pf.x1 && p.px <= pf.x2 && p.vy <= 0 && p.py <= pf.y + 0.25 && p.py >= pf.y - 0.65) {
            p.py = pf.y; p.vy = 0; p.onGround = true; p.jumpsLeft = 2;
          }
        }
        if (p.py < -5.5) { p.px = -6.2; p.py = 0.0; p.vy = 0; beep(240, 0.1); }

        runner.sprite.position.set(p.px, p.py + 0.98, 0.72);
        const rAnim = !p.onGround ? 'jump' : (Math.abs(p.vx) > 0.1 ? 'walk' : 'idle');
        runner.setFrame(rAnim, frameCount, p.facing);
        boar.setFrame('idle', frameCount, 1);
        shroom.setFrame('idle', frameCount + 1, -1);
        bee.sprite.position.y = 2.95 + Math.sin(steppedT * 5.2) * 0.28;
        bee.setFrame('idle', frameCount, -1);

        // 金币旋转与收集
        coinMeshes.forEach((cm, i) => {
          if (cm.userData.got) return;
          cm.rotation.z = steppedT * 3.0 + i;
          cm.position.y = cm.userData.baseY + Math.sin(steppedT * 4 + i) * 0.12;
          if (Math.hypot(p.px - cm.position.x, (p.py + 0.9) - cm.position.y) < 0.95) {
            cm.userData.got = true; cm.visible = false;
            p.coins += 1; p.score += 150;
            document.getElementById('plat-coins').textContent = String(p.coins).padStart(3, '0');
            document.getElementById('plat-score').textContent = String(p.score).padStart(7, '0');
            beep(840, 0.06);
          }
        });
        if (!p.crystalGot && Math.hypot(p.px - 7.4, p.py - 0.6) < 1.3) {
          p.crystalGot = true; crystal.scale.setScalar(1.35);
          p.gems += 1; p.score += 1000;
          document.getElementById('plat-gems').textContent = String(p.gems).padStart(2, '0');
          document.getElementById('plat-score').textContent = String(p.score).padStart(7, '0');
          beep(980, 0.14);
        }

        const pct = Math.max(8, Math.min(100, Math.round(((p.px + 9.0) / 17.0) * 100)));
        document.getElementById('plat-prog-fill').style.width = pct + '%';
        const nodeIdx = p.px < -2.4 ? 0 : (p.px < 3.4 ? 1 : 2);
        if (nodeIdx !== p.activeNode) {
          p.activeNode = nodeIdx;
          const nd = CFG.modes.platform.nodes[nodeIdx];
          document.getElementById('plat-node-title').textContent = nd.title;
          document.getElementById('plat-node-text').textContent = nd.text;
        }
      }
    };
  }

  // =====================================================================
  // 骨架 3：水晶尖塔史诗开放世界（100% 真实 Three.js 3D 大陆沙盘）
  // =====================================================================
  function buildOpenWorld3D() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0xcfa6c9);
    s.fog = new THREE.FogExp2(0xd8b4cf, 0.014);

    s.add(new THREE.HemisphereLight(0xffdfb8, 0x3a4854, 0.85));
    const sunset = new THREE.DirectionalLight(0xffb878, 1.3);
    sunset.position.set(16, 12, -14); sunset.castShadow = true;
    sunset.shadow.mapSize.set(1024, 1024); s.add(sunset);

    const terrainG = grassMat('#558746', '#72a858', '#3e6935', 8);
    const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.8 });
    const ruinStone = stoneMat('#9c9994', '#706d68', '#c2beb8', 2);
    const castleWall = stoneMat('#d9d2c7', '#a89f92', '#f2ece2', 2);
    const castleRoof = roofMat('#a83b3b', '#752525', '#cc5656', 2);
    const riverTex = makePxTex(16, (ctx) => {
      ctx.fillStyle = '#3395c4'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#85e0ff'; ctx.fillRect(2, 4, 6, 1); ctx.fillRect(8, 11, 5, 1);
    }, 4, 6);
    const riverM = new THREE.MeshStandardMaterial({ map: riverTex, roughness: 0.2, metalness: 0.25 });

    // 大陆基底与河谷水面
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), riverM);
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.3, -6); s.add(sea);

    // 前景瞭望高地（主角与红枫古树、废墟石柱）
    const cliffFront = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 8.0), terrainG);
    cliffFront.position.set(-4.6, 1.0, 4.2); cliffFront.receiveShadow = true; cliffFront.castShadow = true; s.add(cliffFront);
    [-7.8, -6.4].forEach((rx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 0.65), ruinStone);
      col.position.set(rx, 4.0, 3.0); col.castShadow = true; s.add(col);
    });
    // 红枫古树
    addPixelTree(s, -8.2, 2.6, 2.0, '#c9462c', '#eb7a38', 1.65);

    // 32x44 背影旅者（行囊睡袋+背剑+金纹酒红长披风）+ 伏卧橘红小狐狸（置在废墟石台显眼处）
    const hero = PC.createThreePixelActor(THREE, 'travelerBack', 2.15);
    hero.sprite.position.set(-3.4, 3.65, 4.6); s.add(hero.sprite);
    const fox = PC.createThreePixelActor(THREE, 'fox', 1.25);
    fox.sprite.position.set(-6.0, 3.25, 3.6); s.add(fox.sprite);

    // 中景风车田园半岛 + 旋转风车
    const midLand = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.6, 9.0), terrainG);
    midLand.position.set(-4.2, 0.2, -5.5); midLand.receiveShadow = true; s.add(midLand);
    const millTower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 2.6, 8), castleWall);
    millTower.position.set(-5.2, 2.3, -4.8); millTower.castShadow = true; s.add(millTower);
    const blades = new THREE.Group();
    blades.position.set(-5.2, 3.2, -4.15);
    const bladeMat = stoneMat('#d9ccb4', '#a89a82', '#f5ebd8', 1);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.7, 0.08), bladeMat);
      b.position.y = 0.85;
      const piv = new THREE.Group(); piv.rotation.z = (i * Math.PI) / 2; piv.add(b);
      blades.add(piv);
    }
    s.add(blades);

    // 地标 1：北方多峰积雪山脉 + 峰顶发光水晶尖塔与青色光环
    const rockMountainMat = stoneMat('#5a6e82', '#3d4c5c', '#7a90a6', 3);
    const mBase = new THREE.Mesh(new THREE.ConeGeometry(6.2, 8.2, 6), rockMountainMat);
    mBase.position.set(-3.2, 3.6, -15.2); mBase.castShadow = true; s.add(mBase);
    const mSnow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.0, 6), snowM);
    mSnow.position.set(-3.2, 5.8, -15.2); s.add(mSnow);
    // 左右积雪副峰
    [[-8.2, 2.2, -16.2, 4.4, 5.8], [2.4, 2.0, -16.5, 4.2, 5.4]].forEach(([sx, sy, sz, sr, sh]) => {
      const sub = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 5), rockMountainMat);
      sub.position.set(sx, sy, sz); s.add(sub);
      const subSnow = new THREE.Mesh(new THREE.ConeGeometry(sr * 0.52, sh * 0.48, 5), snowM);
      subSnow.position.set(sx, sy + sh * 0.27, sz); s.add(subSnow);
    });
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshBasicMaterial({ color: 0x6af6ff }));
    spire.position.set(-3.2, 8.6, -15.2); s.add(spire);
    const spireHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.14, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x7ef6ff, transparent: true, opacity: 0.78 })
    );
    spireHalo.rotation.x = Math.PI / 2.2;
    spireHalo.position.set(-3.2, 8.0, -15.2); s.add(spireHalo);
    const spireLight = new THREE.PointLight(0x5cf2ff, 3.2, 16, 1.3);
    spireLight.position.set(-3.2, 8.6, -15.2); s.add(spireLight);

    // 远景黄昏夕阳、浅白巨月与立体晚霞像素云海
    const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff0b8 }));
    sunOrb.position.set(16.5, 5.5, -24); s.add(sunOrb);
    const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 14), new THREE.MeshBasicMaterial({ color: 0xe6e8f5, transparent: true, opacity: 0.55 }));
    moonOrb.position.set(11.0, 12.2, -25); s.add(moonOrb);
    const pinkCloudMat = new THREE.MeshBasicMaterial({ color: 0xf7d8dc, transparent: true, opacity: 0.82 });
    [[-11, 8.8, -21, 7, 1.4], [3.5, 9.6, -22, 8.5, 1.6], [14, 8.5, -21, 6, 1.3]].forEach(([cx, cy, cz, cw, ch]) => {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 1.5), pinkCloudMat);
      cl.position.set(cx, cy, cz); s.add(cl);
    });

    // 地标 2：河谷水晶古拱门
    const archIsland = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 4.8), terrainG);
    archIsland.position.set(4.2, 0.1, -1.8); archIsland.receiveShadow = true; s.add(archIsland);
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.32, 6, 12, Math.PI), ruinStone);
    archRing.position.set(4.2, 1.4, -1.8); archRing.castShadow = true; s.add(archRing);
    const archCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0x4ef0ff }));
    archCore.position.set(4.2, 1.65, -1.8); s.add(archCore);

    // 地标 3：日落海岸城堡
    const castCliff = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.2, 6.4), stoneMat('#6b6c75', '#4b4c54', '#8e909c', 3));
    castCliff.position.set(9.2, 1.1, -9.8); castCliff.receiveShadow = true; s.add(castCliff);
    const keep = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 3.4), castleWall);
    keep.position.set(9.2, 3.9, -9.8); keep.castShadow = true; s.add(keep);
    [[-1.8, -1.3], [1.8, -1.3], [0, 0]].forEach(([dx, dz], i) => {
      const h = i === 2 ? 3.8 : 2.8;
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.1), castleWall);
      t.position.set(9.2 + dx, 2.7 + h / 2, -9.8 + dz); t.castShadow = true; s.add(t);
      const r = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.3, 4), castleRoof);
      r.rotation.y = Math.PI / 4; r.position.set(9.2 + dx, 2.7 + h + 0.65, -9.8 + dz); s.add(r);
    });

    // 跨河石桥与帆船
    const riverBridge = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 1.1), ruinStone);
    riverBridge.position.set(1.2, 0.55, -7.2); s.add(riverBridge);
    const boat = new THREE.Group();
    boat.position.set(6.4, 0.0, -5.2);
    boat.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.52), stoneMat('#6b442a', '#4a2e1c', '#8c5b3b', 1)));
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.75), snowM);
    sail.position.set(0, 0.72, 0); boat.add(sail);
    s.add(boat);

    // 3D 飘落红枫叶
    const leaves = [];
    const lCols = [0xd94b38, 0xeb7a38, 0xf2b144];
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: lCols[i % 3] }));
      m.userData = { x0: -9 + (i % 12) * 1.4, y0: 5 + (i % 5) * 1.1, z0: 2 + (i % 4) * 1.1, phase: i * 0.41 };
      s.add(m); leaves.push(m);
    }

    // 远景森林树丛
    addPixelTree(s, -1.8, 1.0, -4.5, '#3b733e', '#529452', 1.1);
    addPixelTree(s, -6.5, 1.0, -6.5, '#4c803b', '#6ba34e', 1.0);
    addPixelTree(s, 5.8, 0.65, -0.6, '#2b5e42', '#3d7d59', 1.05);

    const landmarkTargets = [
      { pos: [-3.2, 5.5, -14.5], camPos: [-4.2, 7.2, 5.5] },
      { pos: [4.2, 1.6, -1.8],   camPos: [-3.6, 5.2, 8.2] },
      { pos: [9.2, 4.2, -9.8],   camPos: [0.2, 6.8, 5.2] }
    ];

    return {
      scene: s,
      landmarkTargets,
      update(steppedT, dt, frameCount) {
        blades.rotation.z = -steppedT * 1.15;
        riverTex.offset.y = (steppedT * 0.2) % 1;
        spire.rotation.y = steppedT * 1.6;
        archCore.rotation.y = -steppedT * 2.0;
        archCore.position.y = 1.65 + Math.sin(steppedT * 3.2) * 0.18;
        boat.position.x = 6.4 + Math.sin(steppedT * 0.35) * 1.5;
        hero.setFrame('idle', frameCount, 1);
        fox.setFrame('idle', frameCount + 1, 1);

        leaves.forEach((lf) => {
          const frac = (steppedT * 0.25 + lf.userData.phase) % 1;
          lf.position.set(
            lf.userData.x0 + Math.sin(steppedT * 1.8 + lf.userData.phase) * 0.9 + frac * 2.2,
            lf.userData.y0 - frac * 5.2,
            lf.userData.z0
          );
          lf.rotation.z = steppedT * 2.4 + lf.userData.phase;
        });

        const deg = Math.round(cam.yaw * 55);
        const arrow = document.getElementById('ow-radar-arrow');
        if (arrow) arrow.setAttribute('transform', `rotate(${deg} 50 50)`);
      }
    };
  }

  // ====== 视角预设与交互控制 ======
  function setViewPreset(viewKey, instant = false) {
    state.viewKey = viewKey;
    const p = VIEW_PRESETS[state.mode][viewKey] || VIEW_PRESETS[state.mode].bird;
    cam.tgtPos.set(...p.pos);
    cam.tgtLook.set(...p.target);
    cam.yaw = 0; cam.pitch = 0; cam.zoom = 1.0;
    if (instant || state.reducedMotion) {
      cam.curPos.copy(cam.tgtPos);
      cam.curLook.copy(cam.tgtLook);
    }
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewKey));
  }

  function selectRpgNpc(npcId, moveHero = true) {
    const hs = CFG.modes.rpg.hotspots.find((h) => h.id === npcId) || CFG.modes.rpg.hotspots[0];
    state.rpg.activeNpcId = hs.id;
    if (moveHero && activeRig && activeRig.npcCoords && activeRig.npcCoords[hs.id]) {
      const [nx, , nz] = activeRig.npcCoords[hs.id];
      state.rpg.heroX = nx + (nx < 0 ? 1.8 : -1.8);
      state.rpg.heroZ = nz + 0.6;
      state.rpg.facing = nx < state.rpg.heroX ? -1 : 1;
    }

    const roleMap = { elda: 'elda', smith: 'garrick', signpost: 'arlen' };
    drawHudPortrait('rpg-npc-portrait', roleMap[hs.id] || 'elda');
    document.getElementById('rpg-speaker').textContent = hs.speaker;
    document.getElementById('rpg-dialog-text').textContent = hs.dialog;

    const qRow = document.getElementById('rpg-quiz-row');
    if (state.rpg.solved.has(hs.id)) {
      qRow.innerHTML = `<span style="color:#7ef2a6;font-size:12.5px;font-weight:700;">✓ ${hs.quiz.feedback}</span>`;
    } else {
      qRow.innerHTML = `<div style="width:100%;font-size:12.5px;color:#ffd98a;margin-bottom:2px;">${hs.quiz.question}</div>` +
        hs.quiz.options.map((opt, idx) => `<button class="px-btn" data-ans="${idx}">${opt}</button>`).join('');
      qRow.querySelectorAll('[data-ans]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (Number(btn.dataset.ans) === hs.quiz.answer) {
            state.rpg.solved.add(hs.id);
            state.rpg.mp = Math.min(112, state.rpg.mp + 10);
            document.getElementById('rpg-mp-val').textContent = `${state.rpg.mp} / 112`;
            document.getElementById('rpg-mp-fill').style.width = `${Math.round((state.rpg.mp / 112) * 100)}%`;
            document.getElementById('rpg-quest-prog').textContent = `已收集线索：${state.rpg.solved.size} / 3${state.rpg.solved.size === 3 ? ' · 任务达成！' : ''}`;
            qRow.innerHTML = `<span style="color:#7ef2a6;font-size:12.5px;font-weight:700;">✓ ${hs.quiz.feedback}</span>`;
            beep(780, 0.09);
          } else {
            btn.textContent = '再想想看 ↺'; beep(260, 0.08);
          }
        });
      });
    }
    beep(540, 0.05);
  }

  function selectOpenWorldLandmark(idx, moveCam = true) {
    const list = CFG.modes.openworld.landmarks;
    state.ow.landmarkIdx = (idx + list.length) % list.length;
    const lm = list[state.ow.landmarkIdx];
    document.getElementById('ow-c-mid').textContent = `◆ N · ${lm.name}`;
    document.getElementById('ow-chap-title').textContent = lm.chapter;
    document.getElementById('ow-chap-text').textContent = lm.summary;
    if (moveCam && activeRig && activeRig.landmarkTargets) {
      const t = activeRig.landmarkTargets[state.ow.landmarkIdx];
      cam.tgtPos.set(...t.camPos);
      cam.tgtLook.set(...t.pos);
      cam.yaw = 0; cam.pitch = 0;
    }
    beep(620, 0.06);
  }

  function switchMode(modeId) {
    state.mode = modeId;
    document.body.className = `mode-${modeId}`;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === modeId));

    if (modeId === 'rpg') activeRig = buildRpg3D();
    else if (modeId === 'platform') activeRig = buildPlatform3D();
    else activeRig = buildOpenWorld3D();
    scene = activeRig.scene;

    setViewPreset(modeId === 'platform' ? 'ground' : state.viewKey, true);
    if (modeId === 'rpg') {
      state.rpg.heroX = 0.25; state.rpg.heroZ = 0.75; state.rpg.facing = 1;
      selectRpgNpc(state.rpg.activeNpcId, false);
    }
    if (modeId === 'openworld') {
      const bar = document.getElementById('ow-landmarks-bar');
      bar.innerHTML = CFG.modes.openworld.landmarks
        .map((lm, i) => `<button class="px-btn" data-ow-lm="${i}">${i + 1}. ${lm.name}</button>`)
        .join('');
      bar.querySelectorAll('[data-ow-lm]').forEach((b) => b.addEventListener('click', () => selectOpenWorldLandmark(Number(b.dataset.owLm), true)));
      selectOpenWorldLandmark(state.ow.landmarkIdx, false);
    }
  }

  // 事件绑定
  document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setViewPreset(b.dataset.view)));
  document.querySelectorAll('[data-rpg-npc]').forEach((b) => b.addEventListener('click', () => selectRpgNpc(b.dataset.rpgNpc)));

  document.getElementById('btn-rpg-bird').addEventListener('click', () => {
    setViewPreset(state.viewKey === 'bird' ? 'ground' : 'bird');
  });
  document.getElementById('btn-rpg-heal').addEventListener('click', () => {
    state.rpg.mp = 112;
    document.getElementById('rpg-mp-val').textContent = '112 / 112';
    document.getElementById('rpg-mp-fill').style.width = '100%';
    beep(880, 0.08);
  });

  const btnStop = document.getElementById('btn-stopmotion');
  btnStop.addEventListener('click', () => {
    state.stopMotion = !state.stopMotion;
    btnStop.classList.toggle('active', state.stopMotion);
    btnStop.textContent = state.stopMotion ? '定格 8fps' : '顺滑';
  });
  const btnRed = document.getElementById('btn-reduced');
  btnRed.classList.toggle('active', state.reducedMotion);
  btnRed.addEventListener('click', () => {
    state.reducedMotion = !state.reducedMotion;
    btnRed.classList.toggle('active', state.reducedMotion);
  });

  // 全部 3 种模式均支持 3D 鼠标拖拽环视 & 滚轮缩放
  canvas3d.addEventListener('pointerdown', (e) => {
    cam.dragging = true; cam.lastX = e.clientX; cam.lastY = e.clientY;
    canvas3d.setPointerCapture(e.pointerId);
  });
  canvas3d.addEventListener('pointermove', (e) => {
    if (!cam.dragging) return;
    const dx = e.clientX - cam.lastX, dy = e.clientY - cam.lastY;
    cam.lastX = e.clientX; cam.lastY = e.clientY;
    cam.yaw -= dx * 0.006;
    cam.pitch = Math.max(-0.45, Math.min(0.45, cam.pitch + dy * 0.004));
  });
  canvas3d.addEventListener('pointerup', () => { cam.dragging = false; });
  canvas3d.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.zoom = Math.max(0.6, Math.min(1.6, cam.zoom + e.deltaY * 0.0008));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || e.key === 'ArrowLeft') state.keys.left = true;
    if (k === 'd' || e.key === 'ArrowRight') state.keys.right = true;
    if (k === 'w' || e.key === 'ArrowUp') state.keys.up = true;
    if (k === 's' || e.key === 'ArrowDown') state.keys.down = true;
    if (k === '3') setViewPreset('bird');
    if (k === '2') setViewPreset('ground');
    if (k === '1') setViewPreset('eye');

    if (state.mode === 'platform' && (k === ' ' || k === 'w' || e.key === 'ArrowUp')) {
      e.preventDefault();
      if (state.plat.jumpsLeft > 0) {
        state.plat.vy = 8.4; state.plat.jumpsLeft -= 1; state.plat.onGround = false; beep(620, 0.05);
      }
    }
    if (state.mode === 'platform' && k === 'r') {
      state.plat.px = -6.2; state.plat.py = 0.0; state.plat.vy = 0;
    }
    if (state.mode === 'rpg' && k === 'e') {
      const ids = CFG.modes.rpg.hotspots.map((h) => h.id);
      selectRpgNpc(ids[(ids.indexOf(state.rpg.activeNpcId) + 1) % ids.length]);
    }
    if (state.mode === 'openworld' && k === 'e') selectOpenWorldLandmark(state.ow.landmarkIdx + 1);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || e.key === 'ArrowLeft') state.keys.left = false;
    if (k === 'd' || e.key === 'ArrowRight') state.keys.right = false;
    if (k === 'w' || e.key === 'ArrowUp') state.keys.up = false;
    if (k === 's' || e.key === 'ArrowDown') state.keys.down = false;
  });

  // 主循环（主体 8fps 定格 + 3D 相机 60fps 顺滑）
  let lastMs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    if (!state.reducedMotion) state.simTime += dt;

    const fps = state.reducedMotion ? 1 : (state.stopMotion ? 8 : 60);
    const frameCount = Math.floor(state.simTime * (fps >= 60 ? 12 : fps));
    const steppedT = fps >= 60 ? state.simTime : Math.floor(state.simTime * fps) / fps;

    const rel = cam.tgtPos.clone().sub(cam.tgtLook).multiplyScalar(cam.zoom);
    rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), cam.yaw);
    rel.y = Math.max(1.2, rel.y + cam.pitch * 8.0);
    const desiredPos = cam.tgtLook.clone().add(rel);

    const lerp = state.reducedMotion ? 1 : Math.min(1, dt * 7);
    cam.curPos.lerp(desiredPos, lerp);
    cam.curLook.lerp(cam.tgtLook, lerp);
    camera.position.copy(cam.curPos);
    camera.lookAt(cam.curLook);

    if (activeRig) activeRig.update(steppedT, dt, frameCount);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  switchMode(state.mode);
  requestAnimationFrame(tick);
  window.__pixelStory3D = { state, switchMode, setViewPreset, selectRpgNpc, selectOpenWorldLandmark };
})();
