(function () {
  'use strict';

  const DATA = window.HD2D_COURSEWARE_DATA;
  const PC = window.PixelCharacters;
  const canvas = document.getElementById('stage');
  const isStandalone = Boolean(canvas && canvas.tagName === 'CANVAS');

  // 内部低分辨率像素画布（16:9 整数倍缩放，保持 HD-2D 锐利像素边缘）
  const INTERNAL_W = 640;
  const INTERNAL_H = 360;
  const renderer = isStandalone ? new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true }) : null;
  if (renderer) {
    renderer.setSize(INTERNAL_W, INTERNAL_H, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const state = {
    sceneId: 'theater',
    stepIndex: 0,
    viewKey: 'bird',
    stopMotionFps: 8,
    mood: 'dusk',
    explode: 0.15,
    playing: true,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    panelOpen: true,
    keys: { left: false, right: false },
    simTime: 0,
    actorX: -0.6,
    actorFacing: 1,
    actorWalking: false
  };

  // URL 参数支持（?scene=theater|museum|tactical&view=bird|ground|eye&step=0&reduced=1）
  const urlParams = new URLSearchParams(location.search);
  if (isStandalone) {
    if (urlParams.get('scene') && DATA?.scenes?.[urlParams.get('scene')]) state.sceneId = urlParams.get('scene');
    if (urlParams.get('reduced') === '1') state.reducedMotion = true;
  }

  // 轨道相机状态（60fps 顺滑阻尼，不随主体定格卡顿）
  const camState = {
    curPos: new THREE.Vector3(12.8, 9.8, 14.8),
    tgtPos: new THREE.Vector3(12.8, 9.8, 14.8),
    curLook: new THREE.Vector3(0, 1.8, 0),
    tgtLook: new THREE.Vector3(0, 1.8, 0),
    yawOffset: 0,
    pitchOffset: 0,
    zoomScale: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0
  };

  let scene = new THREE.Scene();
  let camera = new THREE.PerspectiveCamera(34, INTERNAL_W / INTERNAL_H, 0.1, 120);
  let activeRig = null;

  // ====== 程序化 Nearest 像素纹理工具 ======
  function makePixelTex(size, drawFn, repX = 1, repY = 1) {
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

  function stoneTex(base, dark, light, rep = 2) {
    return makePixelTex(16, (ctx) => {
      ctx.fillStyle = base; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = dark;
      for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      for (let y = 0; y < 16; y += 8) {
        ctx.fillRect(4, y, 1, 4); ctx.fillRect(12, y, 1, 4);
        ctx.fillRect(0, y + 4, 1, 4); ctx.fillRect(8, y + 4, 1, 4);
      }
      ctx.fillStyle = light;
      ctx.fillRect(1, 1, 2, 1); ctx.fillRect(9, 5, 3, 1); ctx.fillRect(5, 9, 2, 1); ctx.fillRect(13, 13, 2, 1);
    }, rep, rep);
  }

  function grassTex(c1, c2, c3, rep = 4) {
    return makePixelTex(16, (ctx) => {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, 16, 16);
      const pts = [[1,2],[5,1],[11,3],[3,7],[8,6],[14,8],[2,12],[9,13],[13,14],[6,10]];
      pts.forEach(([x,y], i) => {
        ctx.fillStyle = i % 2 === 0 ? c2 : c3;
        ctx.fillRect(x, y, 2, 1);
        if (i % 3 === 0) ctx.fillRect(x, y + 1, 1, 1);
      });
    }, rep, rep);
  }

  function roofTex(c1, c2, c3, rep = 2) {
    return makePixelTex(16, (ctx) => {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4) {
        ctx.fillStyle = c2; ctx.fillRect(0, y + 3, 16, 1);
        ctx.fillStyle = c3; ctx.fillRect((y % 8 === 0 ? 1 : 5), y + 1, 3, 1);
      }
    }, rep, rep);
  }

  function windowTex(wall, dark, lit1, lit2, repX = 1, repY = 1) {
    return makePixelTex(16, (ctx) => {
      ctx.fillStyle = wall; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = dark;
      for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      [[2,2,lit1],[6,2,lit2],[11,2,lit1],[2,7,lit2],[7,7,lit1],[11,7,lit1],[3,12,lit1],[10,12,lit2]].forEach(([x,y,c]) => {
        ctx.fillStyle = c; ctx.fillRect(x, y, 2, 2);
      });
    }, repX, repY);
  }

  // ====== 场景 A：暖灯微缩剧场 ======
  function buildTheaterScene() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x1b2136);
    s.fog = new THREE.FogExp2(0x1b2136, 0.028);

    const hemi = new THREE.HemisphereLight(0x7c92c8, 0x261d1a, 0.72);
    s.add(hemi);
    const sun = new THREE.DirectionalLight(0xffb46b, 1.08);
    sun.position.set(-10, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
    s.add(sun);

    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex('#6f6d75', '#494750', '#94929b', 2), roughness: 0.92 });
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex('#3c5b45', '#4f7354', '#2c4636', 4), roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex('#8f4736', '#5e2b20', '#b8664f', 2), roughness: 0.85 });
    const woodMat = new THREE.MeshStandardMaterial({ map: stoneTex('#6f4c34', '#493020', '#8f6749', 1), roughness: 0.9 });
    const waterTex = grassTex('#1b3d54', '#2d5c7a', '#132a3b', 3);
    const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.24, metalness: 0.35 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(14.4, 1.4, 11.2), stoneMat);
    base.position.set(0, -0.7, 0); base.receiveShadow = true; s.add(base);

    const terraceL = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.72, 9.8), grassMat);
    terraceL.position.set(-3.9, 0.36, -0.2); terraceL.receiveShadow = true; terraceL.castShadow = true; s.add(terraceL);
    const terraceR = new THREE.Mesh(new THREE.BoxGeometry(6.3, 1.2, 9.8), grassMat);
    terraceR.position.set(3.6, 0.6, -0.4); terraceR.receiveShadow = true; terraceR.castShadow = true; s.add(terraceR);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 9.9), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.set(-0.3, 0.1, -0.2); water.receiveShadow = true; s.add(water);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 1.8), woodMat);
    bridge.position.set(-0.3, 0.8, 1.65); bridge.castShadow = true; bridge.receiveShadow = true; s.add(bridge);

    // 石砖灯塔与旋转光束
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.3, 2.1), stoneMat);
    tower.position.set(3.3, 3.35, -1.4); tower.castShadow = true; tower.receiveShadow = true; s.add(tower);
    const lanternRoom = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 1.42), new THREE.MeshBasicMaterial({ color: 0xffd57e }));
    lanternRoom.position.set(3.3, 5.95, -1.4); s.add(lanternRoom);
    const towerCap = new THREE.Mesh(new THREE.ConeGeometry(1.52, 1.15, 4), roofMat);
    towerCap.rotation.y = Math.PI / 4; towerCap.position.set(3.3, 7.0, -1.4); towerCap.castShadow = true; s.add(towerCap);

    const beamPivot = new THREE.Group();
    beamPivot.position.set(3.3, 5.95, -1.4);
    const beamMesh = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 8.2, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd17a, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    beamMesh.rotation.z = Math.PI / 2.25;
    beamMesh.position.set(-3.9, -0.6, 0);
    beamPivot.add(beamMesh);
    s.add(beamPivot);

    const towerLight = new THREE.PointLight(0xffaa44, 3.2, 16, 1.4);
    towerLight.position.set(3.3, 5.95, -1.4); towerLight.castShadow = true; s.add(towerLight);

    // 驿站小屋
    const house = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.9, 2.3),
      new THREE.MeshStandardMaterial({ map: windowTex('#7e7670', '#544e4a', '#ffcb6b', '#ffe19c', 1, 1), roughness: 0.9 })
    );
    house.position.set(-3.7, 1.66, -1.5); house.castShadow = true; house.receiveShadow = true; s.add(house);
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.35, 4), roofMat);
    hRoof.rotation.y = Math.PI / 4; hRoof.position.set(-3.7, 3.25, -1.5); hRoof.castShadow = true; s.add(hRoof);

    // 桥头路灯
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), woodMat);
    post.position.set(1.05, 1.52, 0.95); s.add(post);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.3), new THREE.MeshBasicMaterial({ color: 0xffdc88 }));
    bulb.position.set(1.05, 2.28, 0.95); s.add(bulb);
    const bridgeLight = new THREE.PointLight(0xffa842, 2.2, 9, 1.5);
    bridgeLight.position.set(1.05, 2.28, 0.95); s.add(bridgeLight);

    // 像素松树
    const treeMat = new THREE.MeshStandardMaterial({ map: grassTex('#294639', '#3a5f4a', '#1d3228', 2), roughness: 0.95 });
    [[-5.2, 0.72, 2.1], [-4.5, 0.72, 3.1], [5.4, 1.2, 1.8], [1.4, 1.2, -3.2], [5.2, 1.2, -3.0]].forEach(([x,y,z]) => {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), woodMat);
      trunk.position.set(x, y + 0.35, z); s.add(trunk);
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.3), treeMat);
      l1.position.set(x, y + 1.0, z); l1.castShadow = true; s.add(l1);
      const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 0.85), treeMat);
      l2.position.set(x, y + 1.75, z); l2.castShadow = true; s.add(l2);
    });

    // 24x32 精细像素人物立牌（提灯学者 + 山谷向导）+ 学者随身提灯实时光源
    const scholar = PC.createThreePixelActor(THREE, 'scholar', 1.85);
    scholar.sprite.position.set(-0.6, 1.82, 1.65);
    s.add(scholar.sprite);

    const scholarLight = new THREE.PointLight(0xffba52, 1.8, 6.5, 1.6);
    scholarLight.position.set(-0.2, 2.0, 1.9);
    s.add(scholarLight);

    const guide = PC.createThreePixelActor(THREE, 'guide', 1.85);
    guide.sprite.position.set(2.4, 2.12, 1.5);
    guide.setFrame('idle', 0, -1);
    s.add(guide.sprite);

    // 暖色微尘粒子
    const pGeo = new THREE.BufferGeometry();
    const pArr = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) {
      pArr[i * 3] = Math.sin(i * 12.7) * 6.2;
      pArr[i * 3 + 1] = 1.4 + (i % 8) * 0.75;
      pArr[i * 3 + 2] = Math.cos(i * 7.3) * 5.0;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffd78a, size: 0.14 }));
    s.add(dust);

    return {
      scene: s,
      applyMood(mood) {
        if (mood === 'day') {
          s.background.setHex(0x8bb6d6); s.fog.color.setHex(0x8bb6d6);
          hemi.intensity = 1.1; sun.color.setHex(0xfff4d6); sun.intensity = 1.35;
          towerLight.intensity = 0.8; bridgeLight.intensity = 0.5;
        } else if (mood === 'night') {
          s.background.setHex(0x0b1020); s.fog.color.setHex(0x0b1020);
          hemi.intensity = 0.34; sun.color.setHex(0x6d92cc); sun.intensity = 0.42;
          towerLight.intensity = 4.2; bridgeLight.intensity = 3.0;
        } else {
          s.background.setHex(0x1b2136); s.fog.color.setHex(0x1b2136);
          hemi.intensity = 0.72; sun.color.setHex(0xffb46b); sun.intensity = 1.08;
          towerLight.intensity = 3.2; bridgeLight.intensity = 2.2;
        }
      },
      update(steppedT, rawDt, frameCount) {
        // 旋转灯塔光束（定格步进）
        beamPivot.rotation.y = steppedT * 0.55;
        // 水面像素波纹步进
        waterTex.offset.y = (steppedT * 0.12) % 1;
        // 人物漫游（支持 A/D 手动控制，否则在第 4 步自动沿桥散步）
        let moving = false;
        const speed = 2.1 * rawDt;
        if (state.keys.left) { state.actorX = Math.max(-4.5, state.actorX - speed); state.actorFacing = -1; moving = true; }
        else if (state.keys.right) { state.actorX = Math.min(2.0, state.actorX + speed); state.actorFacing = 1; moving = true; }
        else if (state.stepIndex === 3 && state.playing && !state.reducedMotion) {
          const cycle = Math.sin(steppedT * 0.75);
          const nextX = -0.6 + cycle * 2.1;
          state.actorFacing = nextX >= state.actorX ? 1 : -1;
          state.actorX = nextX;
          moving = true;
        }
        // 根据 X 坐标匹配真实 3D 地形高度（左台 0.72 / 木桥 0.92 / 右台 1.2）
        const groundY = state.actorX < -2.1 ? 0.72 : (state.actorX > 1.3 ? 1.2 : 0.92);
        scholar.sprite.position.set(state.actorX, groundY + 0.92, 1.65);
        scholarLight.position.set(state.actorX + state.actorFacing * 0.4, groundY + 1.1, 1.9);
        scholar.setFrame(moving ? 'walk' : 'idle', frameCount, state.actorFacing);
        guide.setFrame('idle', frameCount + 2, -1);
        // 微尘轻微漂浮
        dust.position.y = Math.sin(steppedT * 0.9) * 0.16;
      }
    };
  }

  // ====== 场景 B：像素博物实验室（分层剖面） ======
  function buildMuseumScene() {
    const s = new THREE.Scene();
    s.background = null;

    const amb = new THREE.AmbientLight(0xffffff, 0.76); s.add(amb);
    const dir = new THREE.DirectionalLight(0xfff6e5, 1.15);
    dir.position.set(9, 16, 10); dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -11; dir.shadow.camera.right = 11;
    dir.shadow.camera.top = 11; dir.shadow.camera.bottom = -11;
    s.add(dir);

    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xe4ddd0, roughness: 0.9 });
    const bedrockMat = new THREE.MeshStandardMaterial({ map: stoneTex('#595e68', '#3e424b', '#737985', 2), roughness: 0.92 });
    const aquiferMat = new THREE.MeshStandardMaterial({ map: grassTex('#2fa3b8', '#4bc1d4', '#218296', 3), transparent: true, opacity: 0.86, roughness: 0.25 });
    const soilMat = new THREE.MeshStandardMaterial({ map: stoneTex('#8e6a4b', '#6c4f36', '#a88261', 2), roughness: 0.95 });
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex('#5c9452', '#74ad66', '#46783e', 3), roughness: 0.9 });
    const riverMat = new THREE.MeshStandardMaterial({ map: grassTex('#3aa9c9', '#67cae6', '#2989a6', 2), roughness: 0.2 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.35, 9.6), plinthMat);
    plinth.position.set(0, -1.65, 0); plinth.receiveShadow = true; s.add(plinth);

    const layerBedrock = new THREE.Group();
    const bedrock = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.1, 8.2), bedrockMat);
    bedrock.castShadow = true; bedrock.receiveShadow = true;
    layerBedrock.add(bedrock); s.add(layerBedrock);

    const layerAquifer = new THREE.Group();
    const aquifer = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.85, 8.2), aquiferMat);
    aquifer.castShadow = true; aquifer.receiveShadow = true;
    layerAquifer.add(aquifer); s.add(layerAquifer);

    const layerSurface = new THREE.Group();
    const soil = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.85, 8.2), soilMat);
    soil.castShadow = true; soil.receiveShadow = true; layerSurface.add(soil);
    const grassBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.32, 8.2), grassMat);
    grassBase.position.y = 0.58; grassBase.receiveShadow = true; layerSurface.add(grassBase);

    const m1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 4.4), grassMat);
    m1.position.set(-1.8, 1.26, -1.6); m1.castShadow = true; m1.receiveShadow = true; layerSurface.add(m1);
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 2.8), grassMat);
    m2.position.set(-2.1, 2.26, -1.9); m2.castShadow = true; m2.receiveShadow = true; layerSurface.add(m2);
    const snow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.6), new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.8 }));
    snow.position.set(-2.1, 2.96, -1.9); snow.castShadow = true; layerSurface.add(snow);

    const lake = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 3.4), riverMat);
    lake.position.set(2.0, 0.64, 1.8); layerSurface.add(lake);

    const treeMat = new THREE.MeshStandardMaterial({ map: grassTex('#386e46', '#4e8a5c', '#295434', 2), roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32 });
    [[-2.6, 0.74, 1.8], [-1.5, 0.74, 2.6], [1.6, 0.74, -2.2], [2.7, 0.74, -1.4]].forEach(([x,y,z]) => {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.55, 0.26), trunkMat);
      tr.position.set(x, y + 0.25, z); layerSurface.add(tr);
      const lf = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), treeMat);
      lf.position.set(x, y + 0.9, z); lf.castShadow = true; layerSurface.add(lf);
    });

    // 地质勘探员立牌（随地表层一同升降）
    const geologist = PC.createThreePixelActor(THREE, 'geologist', 1.75);
    geologist.sprite.position.set(-0.2, 1.62, 2.7);
    layerSurface.add(geologist.sprite);
    s.add(layerSurface);

    // 悬浮像素云层 + 雨滴 + 蒸发水汽
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 1.6), cloudMat);
    c1.position.set(-1.2, 0, -1.0); c1.castShadow = true; cloudGroup.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.3), cloudMat);
    c2.position.set(-0.2, 0.2, -0.6); c2.castShadow = true; cloudGroup.add(c2);
    s.add(cloudGroup);

    const rainDrops = [];
    const rainMat = new THREE.MeshBasicMaterial({ color: 0x2f98bd });
    for (let i = 0; i < 12; i++) {
      const drop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), rainMat);
      drop.userData = { x: -2.0 + (i % 4) * 0.55, z: -1.5 + Math.floor(i / 4) * 0.55, phase: i * 0.27 };
      s.add(drop); rainDrops.push(drop);
    }
    const evapDots = [];
    const evapMat = new THREE.MeshBasicMaterial({ color: 0xe68735 });
    for (let i = 0; i < 8; i++) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), evapMat);
      dot.userData = { x: 1.2 + (i % 3) * 0.8, z: 1.1 + Math.floor(i / 3) * 0.7, phase: i * 0.35 };
      s.add(dot); evapDots.push(dot);
    }

    return {
      scene: s,
      applyMood(mood) {
        if (mood === 'night') {
          amb.intensity = 0.38; dir.color.setHex(0x88b4e6); dir.intensity = 0.65;
        } else if (mood === 'dusk') {
          amb.intensity = 0.62; dir.color.setHex(0xffbe7a); dir.intensity = 1.05;
        } else {
          amb.intensity = 0.78; dir.color.setHex(0xfff6e5); dir.intensity = 1.18;
        }
      },
      update(steppedT, rawDt, frameCount) {
        const ex = state.explode;
        layerBedrock.position.y = -0.85;
        layerAquifer.position.y = 0.12 + ex * 0.85;
        layerSurface.position.y = 0.98 + ex * 1.75;
        cloudGroup.position.y = 4.6 + ex * 1.8 + Math.sin(steppedT * 1.1) * 0.12;

        // 雨滴定格下落
        rainDrops.forEach((d) => {
          const frac = (steppedT * 0.9 + d.userData.phase) % 1;
          d.position.set(d.userData.x, cloudGroup.position.y - 0.3 - frac * 2.4, d.userData.z);
        });
        // 蒸发粒子定格上升
        evapDots.forEach((d) => {
          const frac = (steppedT * 0.55 + d.userData.phase) % 1;
          d.position.set(d.userData.x, layerSurface.position.y + 0.9 + frac * 2.5, d.userData.z);
        });
        geologist.setFrame('idle', frameCount, 1);
      }
    };
  }

  // ====== 场景 C：夜幕像素战术沙盘 ======
  function buildTacticalScene() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x0b111e);
    s.fog = new THREE.FogExp2(0x0b111e, 0.022);

    const hemi = new THREE.HemisphereLight(0x426f9e, 0x0d1320, 0.78); s.add(hemi);
    const dir = new THREE.DirectionalLight(0x7cc8ff, 0.88);
    dir.position.set(-8, 15, 10); dir.castShadow = true; s.add(dir);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 0.8, 13.6),
      new THREE.MeshStandardMaterial({ map: stoneTex('#1b2638', '#111926', '#2a3c57', 4), roughness: 0.9 })
    );
    board.position.set(0, -0.4, 0); board.receiveShadow = true; s.add(board);

    const grid = new THREE.GridHelper(13.6, 14, 0x267e96, 0x1a3048);
    grid.position.y = 0.02; s.add(grid);

    const mat1 = new THREE.MeshStandardMaterial({ map: windowTex('#222e42', '#161f2e', '#3ef0ff', '#ffbe55', 1, 1), emissive: 0x163344, emissiveIntensity: 0.55, roughness: 0.8 });
    const mat2 = new THREE.MeshStandardMaterial({ map: windowTex('#273347', '#182233', '#ffbe55', '#3ef0ff', 1, 2), emissive: 0x262018, emissiveIntensity: 0.45, roughness: 0.85 });

    [
      [-4.2, 1.5, -3.5, 2.2, 3.0, 2.2, mat1],
      [-1.4, 1.0, -4.1, 2.0, 2.0, 2.0, mat2],
      [3.8, 1.8, -3.2, 2.4, 3.6, 2.2, mat1],
      [-4.3, 0.9, 1.8, 2.2, 1.8, 2.6, mat2],
      [4.1, 1.2, 2.2, 2.2, 2.4, 2.2, mat1],
      [1.2, 0.8, 4.0, 2.4, 1.6, 1.8, mat2]
    ].forEach(([x,y,z,w,h,d,m]) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; s.add(mesh);
    });

    const hub = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.8, 2.3), mat1);
    hub.position.set(0, 1.9, 0); hub.castShadow = true; s.add(hub);
    const hubCore = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 1.1), new THREE.MeshBasicMaterial({ color: 0x5ff6ff }));
    hubCore.position.set(0, 4.5, 0); s.add(hubCore);
    const hubLight = new THREE.PointLight(0x38e2f5, 3.4, 16, 1.3);
    hubLight.position.set(0, 4.6, 0); s.add(hubLight);

    const routeDefs = [
      { a: [0, 4.4, 0], b: [-4.2, 3.2, -3.5], col: 0x3ef0ff, hex: '#3ef0ff', rx: 36, ry: 22 },
      { a: [0, 4.4, 0], b: [3.8, 3.8, -3.2],  col: 0xffbe55, hex: '#ffbe55', rx: 104, ry: 24 },
      { a: [0, 4.4, 0], b: [4.1, 2.6, 2.2],   col: 0x3ef0ff, hex: '#3ef0ff', rx: 98, ry: 52 },
      { a: [0, 4.4, 0], b: [-4.3, 2.0, 1.8],  col: 0xffbe55, hex: '#ffbe55', rx: 40, ry: 50 }
    ];

    const routeObjs = routeDefs.map((rd) => {
      const mid = [(rd.a[0] + rd.b[0]) / 2, Math.max(rd.a[1], rd.b[1]) + 1.8, (rd.a[2] + rd.b[2]) / 2];
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...rd.a), new THREE.Vector3(...mid), new THREE.Vector3(...rd.b));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)), new THREE.LineBasicMaterial({ color: rd.col }));
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: rd.col }));
      beacon.position.set(rd.b[0], rd.b[1] + 0.35, rd.b[2]);
      const pulse = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      s.add(line, beacon, pulse);
      return { curve, line, beacon, pulse, rd };
    });

    // 两名 24x32 光网巡检员定格巡逻
    const eng1 = PC.createThreePixelActor(THREE, 'engineer', 1.75);
    eng1.sprite.position.set(-1.8, 0.92, 2.1); s.add(eng1.sprite);
    const eng2 = PC.createThreePixelActor(THREE, 'scholar', 1.75);
    eng2.sprite.position.set(2.2, 0.92, 0.6); s.add(eng2.sprite);

    return {
      scene: s,
      applyMood(mood) {
        if (mood === 'day') {
          s.background.setHex(0x22324d); s.fog.color.setHex(0x22324d); hemi.intensity = 1.2;
        } else if (mood === 'dusk') {
          s.background.setHex(0x131b2e); s.fog.color.setHex(0x131b2e); hemi.intensity = 0.95;
        } else {
          s.background.setHex(0x0b111e); s.fog.color.setHex(0x0b111e); hemi.intensity = 0.78;
        }
      },
      update(steppedT, rawDt, frameCount) {
        const stepCfg = DATA.scenes.tactical.steps[state.stepIndex];
        const activeCount = stepCfg.activeRoutes || 4;
        let radarHtml = '';
        routeObjs.forEach((ro, idx) => {
          const on = idx < activeCount;
          ro.line.visible = on; ro.beacon.visible = on; ro.pulse.visible = on;
          if (on) {
            const p = ro.curve.getPoint((steppedT * 0.55 + idx * 0.23) % 1);
            ro.pulse.position.copy(p);
            radarHtml += `<line x1="70" y1="37" x2="${ro.rd.rx}" y2="${ro.rd.ry}" stroke="${ro.rd.hex}" stroke-width="1.3" stroke-dasharray="3 2"/>` +
                         `<rect x="${ro.rd.rx - 2.5}" y="${ro.rd.ry - 2.5}" width="5" height="5" fill="${ro.rd.hex}"/>`;
          }
        });
        document.getElementById('radar-lines').innerHTML = radarHtml;

        // 巡检员沿主街定格走动
        const walkX = -1.8 + Math.sin(steppedT * 0.7) * 1.4;
        const dir1 = Math.cos(steppedT * 0.7) >= 0 ? 1 : -1;
        eng1.sprite.position.set(walkX, 0.92, 2.2);
        eng1.setFrame(state.playing && !state.reducedMotion ? 'walk' : 'idle', frameCount, dir1);
        eng2.setFrame('idle', frameCount + 1, -1);
      }
    };
  }

  // Register unified real-instance stage adapter for host spatial canvas
  window.COURSEWARE_MODULES?.register({
    id: 'hd2d-pixel-courseware',
    mode: 'native-3d-stage',
    mount(ctx) {
      const { THREE: T, instanceId, normalize, applyClipping, reducedMotion } = ctx;
      const rig = instanceId === 'museum'
        ? buildMuseumScene()
        : (instanceId === 'tactical' ? buildTacticalScene() : buildTheaterScene());
      const root = new T.Group();
      root.name = `hd2d-${instanceId || 'theater'}`;

      // Transfer real meshes, groups, and pixel character sprites (exclude global directional/hemi/point lights to stay within WebGL light budget)
      const children = [...rig.scene.children];
      for (const child of children) {
        if (child.isLight) continue;
        root.add(child);
      }

      normalize(root, { padX: 0.94, padZ: 0.92, padY: 1.0, floorOffset: 0.04 });
      applyClipping(root);

      let simTime = 0;
      let lastFrame = -1;
      return {
        root,
        tick(dt) {
          if (reducedMotion.matches) {
            if (lastFrame < 0) {
              lastFrame = 0;
              rig.update(0, 0, 0);
            }
            return;
          }
          simTime += dt;
          const fps = 8; // Authentic 8fps stop-motion cadence
          const frame = Math.floor(simTime * fps);
          if (frame !== lastFrame) {
            lastFrame = frame;
            rig.update(frame / fps, 1 / fps, frame);
          }
        },
        dispose() {}
      };
    }
  });

  if (!isStandalone) return;

  // ====== 场景切换与 UI 同步 ======
  function setCameraPreset(viewKey, instant = false) {
    const sc = DATA.scenes[state.sceneId];
    const key = viewKey === 'reset' ? sc.defaultView : viewKey;
    const preset = sc.views[key] || sc.views.bird;
    state.viewKey = key;
    camState.tgtPos.set(...preset.pos);
    camState.tgtLook.set(...preset.target);
    camState.yawOffset = 0;
    camState.pitchOffset = 0;
    camState.zoomScale = 1.0;
    if (instant || state.reducedMotion) {
      camState.curPos.copy(camState.tgtPos);
      camState.curLook.copy(camState.tgtLook);
    }
    document.querySelectorAll('[data-view]').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === key);
    });
  }

  function applyStep(idx, instantCam = false) {
    const sc = DATA.scenes[state.sceneId];
    state.stepIndex = Math.max(0, Math.min(sc.steps.length - 1, idx));
    const st = sc.steps[state.stepIndex];
    document.getElementById('info-tag').textContent = st.tag;
    document.getElementById('info-text').textContent = st.text;
    document.getElementById('info-metrics').innerHTML = st.metrics
      .map(([k, v]) => `<div class="info-metric"><span>${k}</span><strong>${v}</strong></div>`)
      .join('');
    if (typeof st.explode === 'number') {
      state.explode = st.explode;
      document.getElementById('explode-slider').value = String(Math.round(st.explode * 100));
      document.getElementById('explode-val').textContent = Math.round(st.explode * 100) + '%';
    }
    if (st.mood) setMood(st.mood);
    setCameraPreset(st.view || sc.defaultView, instantCam);
    document.querySelectorAll('.step-btn').forEach((b, i) => b.classList.toggle('active', i === state.stepIndex));
  }

  function setMood(mood) {
    state.mood = mood;
    if (activeRig && activeRig.applyMood) activeRig.applyMood(mood);
    document.querySelectorAll('[data-mood]').forEach((b) => b.classList.toggle('active', b.dataset.mood === mood));
  }

  function loadScene(sceneId) {
    state.sceneId = sceneId;
    const sc = DATA.scenes[sceneId];
    document.body.className = sc.theme;
    document.querySelectorAll('[data-scene]').forEach((b) => {
      const on = b.dataset.scene === sceneId;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    if (sceneId === 'theater') activeRig = buildTheaterScene();
    else if (sceneId === 'museum') activeRig = buildMuseumScene();
    else activeRig = buildTacticalScene();
    scene = activeRig.scene;

    document.getElementById('explode-wrap').style.display = sceneId === 'museum' ? 'flex' : 'none';
    document.getElementById('char-hint').style.display = sceneId === 'theater' ? 'block' : 'none';

    const list = document.getElementById('step-list');
    list.innerHTML = sc.steps
      .map((st, i) => `<button class="step-btn${i === 0 ? ' active' : ''}" data-step="${i}"><span class="step-dot"></span>${st.title}</button>`)
      .join('');
    list.querySelectorAll('.step-btn').forEach((b) => b.addEventListener('click', () => applyStep(Number(b.dataset.step))));

    applyStep(0, true);
  }

  // ====== 交互事件绑定 ======
  document.querySelectorAll('[data-scene]').forEach((b) => b.addEventListener('click', () => loadScene(b.dataset.scene)));
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setCameraPreset(b.dataset.view)));
  document.querySelectorAll('[data-mood]').forEach((b) => b.addEventListener('click', () => setMood(b.dataset.mood)));
  document.querySelectorAll('[data-fps]').forEach((b) => b.addEventListener('click', () => {
    state.stopMotionFps = Number(b.dataset.fps);
    document.getElementById('fps-label').textContent = state.stopMotionFps >= 60 ? '顺滑 60fps' : `${state.stopMotionFps} fps`;
    document.querySelectorAll('[data-fps]').forEach((x) => x.classList.toggle('active', x === b));
  }));

  document.getElementById('explode-slider').addEventListener('input', (e) => {
    state.explode = Number(e.target.value) / 100;
    document.getElementById('explode-val').textContent = e.target.value + '%';
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    state.playing = !state.playing;
    document.getElementById('btn-play').textContent = state.playing ? '❚❚' : '▶';
  });

  document.getElementById('btn-toggle-panel').addEventListener('click', () => {
    state.panelOpen = !state.panelOpen;
    document.getElementById('side-panel').classList.toggle('collapsed', !state.panelOpen);
    document.getElementById('btn-toggle-panel').classList.toggle('active', state.panelOpen);
  });

  const chkReduced = document.getElementById('chk-reduced');
  chkReduced.checked = state.reducedMotion;
  chkReduced.addEventListener('change', () => { state.reducedMotion = chkReduced.checked; });

  // 鼠标拖拽环视 & 滚轮缩放
  canvas.addEventListener('pointerdown', (e) => {
    camState.dragging = true; camState.lastX = e.clientX; camState.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!camState.dragging) return;
    const dx = e.clientX - camState.lastX, dy = e.clientY - camState.lastY;
    camState.lastX = e.clientX; camState.lastY = e.clientY;
    camState.yawOffset -= dx * 0.007;
    camState.pitchOffset = Math.max(-0.45, Math.min(0.45, camState.pitchOffset + dy * 0.005));
  });
  canvas.addEventListener('pointerup', () => { camState.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    camState.zoomScale = Math.max(0.65, Math.min(1.55, camState.zoomScale + e.deltaY * 0.0008));
  }, { passive: false });

  // 键盘快捷键
  window.addEventListener('keydown', (e) => {
    if (e.key === 'a' || e.key === 'A') state.keys.left = true;
    if (e.key === 'd' || e.key === 'D') state.keys.right = true;
    if (e.key === '3') setCameraPreset('bird');
    if (e.key === '2') setCameraPreset('ground');
    if (e.key === '1') setCameraPreset('eye');
    if (e.key === '0') setCameraPreset('reset');
    if (e.key === 'ArrowRight') applyStep(state.stepIndex + 1);
    if (e.key === 'ArrowLeft') applyStep(state.stepIndex - 1);
    if (e.key === ' ') { e.preventDefault(); document.getElementById('btn-play').click(); }
    if (e.key === 'i' || e.key === 'I') document.getElementById('btn-toggle-panel').click();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.key === 'd' || e.key === 'D') state.keys.right = false;
  });

  // ====== 主渲染循环（主体定格步进 + 相机顺滑阻尼） ======
  let lastMs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    if (state.playing && !state.reducedMotion) state.simTime += dt;

    // 定格时间量化（8fps / 12fps 整步阶梯，60fps 顺滑）
    const fps = state.reducedMotion ? 1 : state.stopMotionFps;
    const frameCount = Math.floor(state.simTime * (fps >= 60 ? 12 : fps));
    const steppedT = fps >= 60 ? state.simTime : Math.floor(state.simTime * fps) / fps;

    // 相机目标位置应用拖拽偏转与缩放
    const rel = camState.tgtPos.clone().sub(camState.tgtLook).multiplyScalar(camState.zoomScale);
    rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), camState.yawOffset);
    rel.y = Math.max(1.2, rel.y + camState.pitchOffset * 8.0);
    const desiredPos = camState.tgtLook.clone().add(rel);

    const lerpAmt = state.reducedMotion ? 1 : Math.min(1, dt * 7.5);
    camState.curPos.lerp(desiredPos, lerpAmt);
    camState.curLook.lerp(camState.tgtLook, lerpAmt);
    camera.position.copy(camState.curPos);
    camera.lookAt(camState.curLook);

    if (activeRig) activeRig.update(steppedT, dt, frameCount);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  loadScene(state.sceneId);
  if (urlParams.get('step')) applyStep(Number(urlParams.get('step')), true);
  if (urlParams.get('view')) setCameraPreset(urlParams.get('view'), true);
  requestAnimationFrame(tick);

  window.__hd2d = { state, loadScene, applyStep, setCameraPreset, setMood };
})();
