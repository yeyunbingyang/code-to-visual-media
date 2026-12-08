(function () {
  'use strict';

  const CFG = window.PIXEL_STORY_CONFIG;
  const PC = window.PixelCharacters;

  const canvas3d = document.getElementById('stage-3d');
  const canvas2d = document.getElementById('stage-2d');
  const ctx2d = canvas2d.getContext('2d');

  // Three.js 真 3D 渲染器（用于骨架 1 村庄 RPG 与骨架 3 史诗开放世界）
  const renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  function resize3D() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (camera) {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    }
  }

  let scene = new THREE.Scene();
  let camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
  resize3D();
  window.addEventListener('resize', resize3D);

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

  // 绘制像素头像与 NPC 立绘到 HUD Canvas
  function drawHudPortrait(canvasId, roleKey) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    PC.drawCharacterFrame(ctx, roleKey, 'idle', 0, 1);
  }
  drawHudPortrait('rpg-hero-avatar', 'scholar');
  drawHudPortrait('rpg-npc-portrait', 'guide');

  const state = {
    mode: 'rpg',
    stopMotion: true,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    simTime: 0,
    keys: { left: false, right: false, up: false, down: false },
    // RPG 状态
    rpg: {
      heroX: -0.2,
      heroY: -0.55,
      facing: 1,
      birdView: false,
      activeNpcId: 'elda',
      solved: new Set(),
      mp: 102
    },
    // 横版闯关状态
    plat: {
      px: 92, py: 214, vx: 0, vy: 0, facing: 1, jumpsLeft: 2, onGround: true,
      coins: 48, gems: 2, score: 7250,
      cartX: 300, cartDir: 1,
      coinItems: [
        { x: 185, y: 182, got: false },
        { x: 215, y: 162, got: false },
        { x: 248, y: 152, got: false },
        { x: 320, y: 170, got: false },
        { x: 465, y: 145, got: false },
        { x: 515, y: 120, got: false }
      ],
      crystalGot: false,
      activeNode: 0
    },
    // 开放世界状态
    ow: {
      yaw: 0,
      pitch: 0,
      viewPreset: 'eye',
      landmarkIdx: 0,
      dragging: false,
      lastX: 0,
      lastY: 0
    }
  };

  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get('mode') && CFG.modes[urlParams.get('mode')]) state.mode = urlParams.get('mode');
  if (urlParams.get('reduced') === '1') state.reducedMotion = true;

  // 纹理与图片预加载
  const texLoader = new THREE.TextureLoader();
  function loadPixelTexture(url) {
    const t = texLoader.load(url);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }

  const platBgImg = new Image();
  platBgImg.src = CFG.modes.platform.layerAsset;

  // 创建 3D 像素交互气泡 Sprite
  function makeBubbleSprite(symbol, color = '#ffe078') {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#191418'; ctx.fillRect(5, 3, 22, 20);
    ctx.fillStyle = '#f8f2e4'; ctx.fillRect(7, 5, 18, 16);
    ctx.fillStyle = '#191418'; ctx.fillRect(13, 23, 6, 4);
    ctx.fillStyle = color === '#ffe078' ? '#c9382c' : '#1b7a94';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 16, 13);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(0.72, 0.72, 1);
    return sp;
  }

  let active3D = null;

  // ================= 骨架 1：俯视村庄 RPG 3D 分层舞台 =================
  function buildRpgStage() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x161c22);
    s.add(new THREE.AmbientLight(0xffffff, 0.94));

    const tex = loadPixelTexture(CFG.modes.rpg.layerAsset);
    // 16:9 像素村落底景置于真实 3D 舞台平面
    const bgPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 9),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.0 })
    );
    bgPlane.position.set(0, 0, 0);
    s.add(bgPlane);

    // 铁匠铺炉火动态暖色点光源 + 火星粒子
    const forgeLight = new THREE.PointLight(0xff8c2b, 2.2, 6.5, 1.5);
    forgeLight.position.set(4.9, -0.35, 1.2);
    s.add(forgeLight);

    const sparks = [];
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd266 });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), sparkMat);
      m.userData = { x: 4.5 + (i % 5) * 0.22, baseY: -0.65, phase: i * 0.37 };
      s.add(m); sparks.push(m);
    }

    // 溪流水面像素闪光微粒
    const waterDots = [];
    const wMat = new THREE.MeshBasicMaterial({ color: 0xc2f2ff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), wMat);
      m.userData = { x: 2.2 + (i % 7) * 0.82, y: -3.4 + Math.floor(i / 7) * 0.75, phase: i * 0.51 };
      s.add(m); waterDots.push(m);
    }

    // 3 处 3D 悬浮交互气泡
    const bubbles = CFG.modes.rpg.hotspots.map((hs) => {
      const sp = makeBubbleSprite(hs.bubble, hs.bubble === '!' ? '#ffe078' : '#7ae8ff');
      sp.position.set(hs.pos[0], hs.pos[1] + 0.95, 0.45);
      sp.userData = { baseY: hs.pos[1] + 0.95, hs };
      s.add(sp);
      return sp;
    });

    // 24x32 精细定格主角（浮于 3D 舞台平面前方，带真实立体前后层级）
    const hero = PC.createThreePixelActor(THREE, 'scholar', 1.22);
    hero.sprite.position.set(state.rpg.heroX, state.rpg.heroY, 0.38);
    s.add(hero.sprite);

    return {
      scene: s,
      update(steppedT, dt, frameCount) {
        // 相机视角（常规正视 vs 3D 鸟瞰斜角）
        const tx = state.rpg.birdView ? state.rpg.heroX * 0.22 : state.rpg.heroX * 0.1;
        const ty = state.rpg.birdView ? -2.6 : state.rpg.heroY * 0.08;
        const tz = state.rpg.birdView ? 10.6 : 11.4;
        const lerp = state.reducedMotion ? 1 : Math.min(1, dt * 6);
        camera.position.lerp(new THREE.Vector3(tx, ty, tz), lerp);
        camera.lookAt(state.rpg.heroX * 0.08, state.rpg.heroY * 0.06, 0);

        // WASD 漫游
        let moving = false;
        const spd = 2.6 * dt;
        if (state.keys.left)  { state.rpg.heroX = Math.max(-5.2, state.rpg.heroX - spd); state.rpg.facing = -1; moving = true; }
        if (state.keys.right) { state.rpg.heroX = Math.min(5.2,  state.rpg.heroX + spd); state.rpg.facing = 1;  moving = true; }
        if (state.keys.up)    { state.rpg.heroY = Math.min(2.2,  state.rpg.heroY + spd); moving = true; }
        if (state.keys.down)  { state.rpg.heroY = Math.max(-2.4, state.rpg.heroY - spd); moving = true; }

        hero.sprite.position.set(state.rpg.heroX, state.rpg.heroY, 0.38);
        hero.setFrame(moving ? 'walk' : 'idle', frameCount, state.rpg.facing);

        // 实时更新右上角小地图蓝色箭头
        const mx = 50 + (state.rpg.heroX / 6.5) * 34;
        const my = 42 - (state.rpg.heroY / 3.5) * 20;
        const mpEl = document.getElementById('rpg-map-player');
        if (mpEl) mpEl.setAttribute('points', `${mx},${my - 4} ${mx + 3.5},${my + 3.5} ${mx - 3.5},${my + 3.5}`);

        // 铁匠炉火与火星定格动画
        forgeLight.intensity = 1.9 + Math.sin(steppedT * 7.5) * 0.45;
        sparks.forEach((sp) => {
          const frac = (steppedT * 0.8 + sp.userData.phase) % 1;
          sp.position.set(sp.userData.x + Math.sin(steppedT * 4 + sp.userData.phase) * 0.12, sp.userData.baseY + frac * 1.35, 0.32);
        });
        waterDots.forEach((wd) => {
          const dx = ((steppedT * 0.65 + wd.userData.phase) % 1) * 0.6;
          wd.position.set(wd.userData.x - dx, wd.userData.y, 0.25);
        });
        bubbles.forEach((b, i) => {
          b.position.y = b.userData.baseY + Math.sin(steppedT * 3.8 + i * 1.4) * 0.12;
        });
      }
    };
  }

  // ================= 骨架 3：第三人称史诗开放世界 3D 分层舞台 =================
  function buildOpenWorldStage() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x14172a);
    s.add(new THREE.AmbientLight(0xffffff, 0.96));

    const tex = loadPixelTexture(CFG.modes.openworld.layerAsset);
    // 高精史诗远景置于 3D 后景平面（DoubleSide 确保绝不被剔除），与前景 3D 地标光柱和飘叶形成真实纵深视差
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(18.8, 10.6),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    backdrop.position.set(0, 0.1, -2.6);
    s.add(backdrop);

    // 3 处真实 3D 地标能量光柱与旋转菱形浮标
    const markers = CFG.modes.openworld.landmarks.map((lm, i) => {
      const g = new THREE.Group();
      g.position.set(lm.pos[0], lm.pos[1], lm.pos[2]);
      const col = i === 2 ? 0xffcf6b : 0x5cf2ff;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.16, 2.2, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
      );
      pillar.position.y = 1.0;
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      diamond.position.y = 1.95;
      g.add(pillar, diamond);
      s.add(g);
      return { g, diamond, pillar, lm };
    });

    // 飘落像素红枫叶粒子（3D 空间前景层）
    const leaves = [];
    const leafColors = [0xd94b38, 0xe87a38, 0xf2b144];
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.08, 0.02),
        new THREE.MeshBasicMaterial({ color: leafColors[i % 3] })
      );
      m.userData = {
        x0: -6.5 + (i % 14) * 1.05,
        y0: 3.8 + (i % 5) * 0.7,
        z: 1.5 + (i % 4) * 0.8,
        phase: i * 0.43
      };
      s.add(m); leaves.push(m);
    }

    return {
      scene: s,
      update(steppedT, dt) {
        const viewZ = state.ow.viewPreset === 'bird' ? 11.8 : (state.ow.viewPreset === 'ground' ? 9.6 : 10.6);
        const viewY = state.ow.viewPreset === 'bird' ? 1.3 : (state.ow.viewPreset === 'ground' ? -0.35 : 0.15);
        const tgtPos = new THREE.Vector3(state.ow.yaw * 3.2, viewY + state.ow.pitch * 1.6, viewZ);
        const lerp = state.reducedMotion ? 1 : Math.min(1, dt * 6);
        camera.position.lerp(tgtPos, lerp);
        camera.lookAt(state.ow.yaw * 1.6, state.ow.pitch * 0.8, -2.5);

        // 地标浮标定格旋转与呼吸
        markers.forEach((mk, idx) => {
          const active = idx === state.ow.landmarkIdx;
          mk.diamond.rotation.y = steppedT * 1.8 + idx;
          mk.diamond.scale.setScalar(active ? 1.35 : 0.9);
          mk.pillar.material.opacity = active ? 0.56 : 0.24;
        });

        // 红枫叶定格飘落
        leaves.forEach((lf) => {
          const frac = (steppedT * 0.26 + lf.userData.phase) % 1;
          lf.position.set(
            lf.userData.x0 + Math.sin(steppedT * 1.8 + lf.userData.phase) * 0.85 + frac * 1.8,
            lf.userData.y0 - frac * 7.6,
            lf.userData.z
          );
          lf.rotation.z = steppedT * 2.2 + lf.userData.phase;
        });

        // 更新顶部罗盘与圆形雷达箭头
        const deg = Math.round(state.ow.yaw * 42);
        const arrow = document.getElementById('ow-radar-arrow');
        if (arrow) arrow.setAttribute('transform', `rotate(${deg} 50 50)`);
      }
    };
  }

  // ================= 骨架 2：横版森林峡谷 2D 视差物理闯关 =================
  const runnerAtlas = PC.buildCharacterAtlas('guide');

  function updateAndDrawPlatformer(steppedT, dt, frameCount) {
    const p = state.plat;
    const W = 640, H = 360;

    // 滑轨木箱往复移动
    if (!state.reducedMotion) {
      p.cartX = 310 + Math.sin(steppedT * 1.45) * 62;
    }

    // 玩家左右奔跑物理
    const moveSpd = 158;
    p.vx = 0;
    if (state.keys.left) { p.vx = -moveSpd; p.facing = -1; }
    if (state.keys.right) { p.vx = moveSpd; p.facing = 1; }

    p.vy += 680 * dt; // 重力
    p.px = Math.max(24, Math.min(W - 36, p.px + p.vx * dt));
    p.py += p.vy * dt;

    // 平台碰撞面（左悬崖 / 移动滑轨木箱 / 右悬崖）
    const platforms = [
      { x1: 10, x2: 235, y: 218 },
      { x1: p.cartX - 42, x2: p.cartX + 42, y: 238 },
      { x1: 405, x2: 630, y: 196 }
    ];
    p.onGround = false;
    for (const pf of platforms) {
      if (p.px >= pf.x1 && p.px <= pf.x2 && p.vy >= 0 && p.py >= pf.y - 8 && p.py <= pf.y + 18) {
        p.py = pf.y; p.vy = 0; p.onGround = true; p.jumpsLeft = 2;
      }
    }
    // 掉入瀑布峡谷则回到起点传送碑
    if (p.py > H + 30) {
      p.px = 92; p.py = 214; p.vy = 0; beep(240, 0.12);
    }

    // 吃金币与紫水晶判定
    p.coinItems.forEach((c) => {
      if (!c.got && Math.hypot(p.px - c.x, (p.py - 18) - c.y) < 22) {
        c.got = true; p.coins += 1; p.score += 150;
        document.getElementById('plat-coins').textContent = String(p.coins).padStart(3, '0');
        document.getElementById('plat-score').textContent = String(p.score).padStart(7, '0');
        beep(840, 0.06);
      }
    });
    if (!p.crystalGot && p.px > 548) {
      p.crystalGot = true; p.gems += 1; p.score += 1000;
      document.getElementById('plat-gems').textContent = String(p.gems).padStart(2, '0');
      document.getElementById('plat-score').textContent = String(p.score).padStart(7, '0');
      beep(980, 0.15);
    }

    // 根据横向进度更新关卡节点提示与顶部进度条
    const pct = Math.max(8, Math.min(100, Math.round((p.px / 580) * 100)));
    document.getElementById('plat-prog-fill').style.width = pct + '%';
    const nodeIdx = p.px < 225 ? 0 : (p.px < 425 ? 1 : 2);
    if (nodeIdx !== p.activeNode) {
      p.activeNode = nodeIdx;
      const nd = CFG.modes.platform.nodes[nodeIdx];
      document.getElementById('plat-node-title').textContent = nd.title;
      document.getElementById('plat-node-text').textContent = nd.text;
    }

    // ====== 绘制画面（自动裁去原图顶部 8.2% 旧栏，加视差偏移） ======
    ctx2d.imageSmoothingEnabled = false;
    ctx2d.fillStyle = '#182b47';
    ctx2d.fillRect(0, 0, W, H);

    if (platBgImg.complete && platBgImg.naturalWidth > 0) {
      const sy = Math.floor(platBgImg.naturalHeight * 0.082);
      const sh = platBgImg.naturalHeight - sy;
      const parallax = Math.round(((p.px / W) - 0.5) * -18);
      ctx2d.drawImage(platBgImg, 0, sy, platBgImg.naturalWidth, sh, parallax - 12, 30, W + 24, H - 30);
    }

    // 实时滑轨木箱机关（动态叠加在峡谷缆绳上）
    const cx = Math.round(p.cartX);
    ctx2d.fillStyle = '#2d1c12'; ctx2d.fillRect(cx - 38, 236, 76, 22);
    ctx2d.fillStyle = '#9c6234'; ctx2d.fillRect(cx - 36, 238, 72, 18);
    ctx2d.fillStyle = '#d49a56'; ctx2d.fillRect(cx - 34, 240, 68, 4);
    ctx2d.fillStyle = '#f8e6b8'; ctx2d.font = 'bold 11px monospace'; ctx2d.fillText('>>>', cx - 10, 251);

    // 旋转像素金币（定格闪动）
    p.coinItems.forEach((c, idx) => {
      if (c.got) return;
      const bob = Math.round(Math.sin(steppedT * 4.5 + idx) * 3);
      const w = (frameCount + idx) % 4 === 0 ? 6 : 12;
      ctx2d.fillStyle = '#3b240b'; ctx2d.fillRect(c.x - w / 2 - 1, c.y + bob - 7, w + 2, 14);
      ctx2d.fillStyle = '#ffd54a'; ctx2d.fillRect(c.x - w / 2, c.y + bob - 6, w, 12);
      ctx2d.fillStyle = '#fff5b8'; ctx2d.fillRect(c.x - w / 4, c.y + bob - 4, Math.max(2, w / 2), 4);
    });

    // 紫水晶呼吸光晕
    if (!p.crystalGot) {
      const glow = 16 + Math.sin(steppedT * 5) * 4;
      ctx2d.fillStyle = 'rgba(199, 125, 255, 0.32)';
      ctx2d.beginPath(); ctx2d.arc(572, 174, glow, 0, Math.PI * 2); ctx2d.fill();
    }

    // 绘制 24x32 精细定格主角（2x 像素放大，跳跃/奔跑/待机）
    const anim = (!p.onGround || Math.abs(p.vx) > 1) ? 'walk' : 'idle';
    const frames = runnerAtlas[anim][p.facing < 0 ? -1 : 1];
    const spriteCanvas = frames[Math.abs(frameCount) % frames.length];
    ctx2d.drawImage(spriteCanvas, Math.round(p.px - 24), Math.round(p.py - 58), 48, 64);
  }

  // ================= RPG 对话与问答逻辑 =================
  function selectRpgNpc(npcId) {
    const hs = CFG.modes.rpg.hotspots.find((h) => h.id === npcId) || CFG.modes.rpg.hotspots[0];
    state.rpg.activeNpcId = hs.id;
    state.rpg.heroX = hs.pos[0] + (hs.pos[0] < 0 ? 1.1 : -1.1);
    state.rpg.heroY = hs.pos[1] - 0.5;
    state.rpg.facing = hs.pos[0] < state.rpg.heroX ? -1 : 1;

    const roleMap = { elda: 'guide', smith: 'geologist', signpost: 'engineer' };
    drawHudPortrait('rpg-npc-portrait', roleMap[hs.id] || 'guide');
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
          const ok = Number(btn.dataset.ans) === hs.quiz.answer;
          if (ok) {
            state.rpg.solved.add(hs.id);
            state.rpg.mp = Math.min(112, state.rpg.mp + 10);
            document.getElementById('rpg-mp-val').textContent = `${state.rpg.mp} / 112`;
            document.getElementById('rpg-mp-fill').style.width = `${Math.round((state.rpg.mp / 112) * 100)}%`;
            document.getElementById('rpg-quest-prog').textContent = `已收集线索：${state.rpg.solved.size} / 3${state.rpg.solved.size === 3 ? ' · 任务达成！' : ''}`;
            qRow.innerHTML = `<span style="color:#7ef2a6;font-size:12.5px;font-weight:700;">✓ ${hs.quiz.feedback}</span>`;
            beep(780, 0.09);
          } else {
            btn.textContent = '再想想看 ↺';
            beep(260, 0.08);
          }
        });
      });
    }
    beep(540, 0.05);
  }

  // ================= 开放世界地标聚焦逻辑 =================
  function selectOpenWorldLandmark(idx) {
    const list = CFG.modes.openworld.landmarks;
    state.ow.landmarkIdx = (idx + list.length) % list.length;
    const lm = list[state.ow.landmarkIdx];
    state.ow.yaw = (lm.bearing - 24) / 48;
    document.getElementById('ow-c-mid').textContent = `◆ N · ${lm.name}`;
    document.getElementById('ow-chap-title').textContent = lm.chapter;
    document.getElementById('ow-chap-text').textContent = lm.summary;
    document.querySelectorAll('[data-ow-lm]').forEach((b, i) => b.classList.toggle('active', i === state.ow.landmarkIdx));
    beep(620, 0.06);
  }

  // ================= 模式切换 =================
  function switchMode(modeId) {
    state.mode = modeId;
    document.body.className = `mode-${modeId}`;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === modeId));

    if (modeId === 'platform') {
      canvas3d.style.display = 'none';
      canvas2d.style.display = 'block';
      active3D = null;
    } else {
      canvas3d.style.display = 'block';
      canvas2d.style.display = 'none';
      active3D = modeId === 'rpg' ? buildRpgStage() : buildOpenWorldStage();
      scene = active3D.scene;
      if (modeId === 'rpg') selectRpgNpc(state.rpg.activeNpcId);
      if (modeId === 'openworld') {
        const bar = document.getElementById('ow-landmarks-bar');
        bar.innerHTML = CFG.modes.openworld.landmarks
          .map((lm, i) => `<button class="px-btn" data-ow-lm="${i}">${i + 1}. ${lm.name}</button>`)
          .join('');
        bar.querySelectorAll('[data-ow-lm]').forEach((b) => b.addEventListener('click', () => selectOpenWorldLandmark(Number(b.dataset.owLm))));
        selectOpenWorldLandmark(state.ow.landmarkIdx);
      }
    }
  }

  // ================= 事件绑定 =================
  document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));
  document.querySelectorAll('[data-rpg-npc]').forEach((b) => b.addEventListener('click', () => selectRpgNpc(b.dataset.rpgNpc)));

  document.getElementById('btn-rpg-bird').addEventListener('click', () => {
    state.rpg.birdView = !state.rpg.birdView;
    beep(660, 0.05);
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
    btnStop.textContent = state.stopMotion ? '定格 8fps' : '顺滑 60fps';
  });

  const btnRed = document.getElementById('btn-reduced');
  btnRed.classList.toggle('active', state.reducedMotion);
  btnRed.addEventListener('click', () => {
    state.reducedMotion = !state.reducedMotion;
    btnRed.classList.toggle('active', state.reducedMotion);
  });

  // 开放世界鼠标拖拽环视
  canvas3d.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'openworld') return;
    state.ow.dragging = true; state.ow.lastX = e.clientX; state.ow.lastY = e.clientY;
  });
  canvas3d.addEventListener('pointermove', (e) => {
    if (!state.ow.dragging || state.mode !== 'openworld') return;
    const dx = e.clientX - state.ow.lastX, dy = e.clientY - state.ow.lastY;
    state.ow.lastX = e.clientX; state.ow.lastY = e.clientY;
    state.ow.yaw = Math.max(-0.95, Math.min(0.95, state.ow.yaw - dx * 0.003));
    state.ow.pitch = Math.max(-0.5, Math.min(0.5, state.ow.pitch + dy * 0.0025));
  });
  window.addEventListener('pointerup', () => { state.ow.dragging = false; });

  // 键盘事件
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || e.key === 'ArrowLeft') state.keys.left = true;
    if (k === 'd' || e.key === 'ArrowRight') state.keys.right = true;
    if (k === 'w' || e.key === 'ArrowUp') state.keys.up = true;
    if (k === 's' || e.key === 'ArrowDown') state.keys.down = true;

    if (state.mode === 'platform' && (k === ' ' || k === 'w' || e.key === 'ArrowUp')) {
      e.preventDefault();
      if (state.plat.jumpsLeft > 0) {
        state.plat.vy = -310; state.plat.jumpsLeft -= 1; state.plat.onGround = false; beep(620, 0.05);
      }
    }
    if (state.mode === 'platform' && k === 'r') {
      state.plat.px = 92; state.plat.py = 214; state.plat.vy = 0;
    }
    if (state.mode === 'rpg' && k === 'e') {
      const ids = CFG.modes.rpg.hotspots.map((h) => h.id);
      const next = ids[(ids.indexOf(state.rpg.activeNpcId) + 1) % ids.length];
      selectRpgNpc(next);
    }
    if (state.mode === 'openworld') {
      if (k === 'e') selectOpenWorldLandmark(state.ow.landmarkIdx + 1);
      if (k === '3') state.ow.viewPreset = 'bird';
      if (k === '2') state.ow.viewPreset = 'ground';
      if (k === '1') state.ow.viewPreset = 'eye';
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || e.key === 'ArrowLeft') state.keys.left = false;
    if (k === 'd' || e.key === 'ArrowRight') state.keys.right = false;
    if (k === 'w' || e.key === 'ArrowUp') state.keys.up = false;
    if (k === 's' || e.key === 'ArrowDown') state.keys.down = false;
  });

  // 主循环
  let lastMs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    if (!state.reducedMotion) state.simTime += dt;

    const fps = state.reducedMotion ? 1 : (state.stopMotion ? 8 : 60);
    const frameCount = Math.floor(state.simTime * (fps >= 60 ? 12 : fps));
    const steppedT = fps >= 60 ? state.simTime : Math.floor(state.simTime * fps) / fps;

    if (state.mode === 'platform') {
      updateAndDrawPlatformer(steppedT, dt, frameCount);
    } else if (active3D) {
      active3D.update(steppedT, dt, frameCount);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(tick);
  }

  switchMode(state.mode);
  requestAnimationFrame(tick);
  window.__pixelStory = { state, switchMode, selectRpgNpc, selectOpenWorldLandmark };
})();
