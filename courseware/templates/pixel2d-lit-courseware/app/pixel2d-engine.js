(function () {
  'use strict';

  const PC = window.PixelCharacters;
  const W = 426, H = 240;
  const domCanvas = document.getElementById('px-canvas');
  const isStandalone = Boolean(domCanvas && domCanvas.tagName === 'CANVAS');
  const cv = isStandalone ? domCanvas : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;

  // 预生成精细 24x32 像素角色帧图集
  const atlases = {
    scholar: PC.buildCharacterAtlas('scholar'),
    geologist: PC.buildCharacterAtlas('geologist'),
    engineer: PC.buildCharacterAtlas('engineer')
  };

  // Web Audio 轻量 8-bit 提示音合成器
  let audioCtx = null;
  function playChime(freq = 520, dur = 0.07) {
    if (!state.soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  const SCENES = {
    canal: {
      theme: '',
      steps: [
        { title: '1. 水利地形分层', tag: 'STEP 01 · 4 层深度视差', text: '远山雾气、中景河堤、石砌拱桥与前景暗影分层排布，形成清晰的 2.5D 像素纵深。', mood: 'dawn', channel: 'final' },
        { title: '2. 闸口光影与倒影', tag: 'STEP 02 · 2D 法线受光与水面涟漪', text: '黄昏提灯与随身提灯实时照亮砖墙凹凸法线，下方运河逐像素映射动态波纹倒影。按 A / D 控制学者漫游！', mood: 'dusk', channel: 'final' },
        { title: '3. 深夜单光源对比', tag: 'STEP 03 · 深夜色温与提灯锚点', text: '切换至深夜模式，环境照度压暗后，桥头暖灯、青色河标与学者提灯构成清晰的光影焦点。', mood: 'night', channel: 'final' },
        { title: '4. 光照通道剖析', tag: 'STEP 04 · 延迟光照教学视图', text: '切换到「光照通道」可直接剥离固有色，直观展示 2D 延迟光照引擎如何计算每一像素的光照衰减与色阶量化。', mood: 'dusk', channel: 'light' }
      ]
    },
    shaft: {
      theme: 'theme-cyan',
      steps: [
        { title: '1. 岩层横剖面', tag: 'STEP 01 · 沉积岩层与洞窟结构', text: '清晰呈现 4 层不同色相与肌理的沉积岩剖面、顶部钟乳石与底层地下暗河。', angle: 68, haze: 45, lamp: 70, channel: 'final' },
        { title: '2. 丁达尔体积光柱', tag: 'STEP 02 · 入射角与雾气散射', text: '调节右侧「太阳入射角」与「洞窟空气雾度」，实时观察体积光柱倾角、飘浮微尘与水面反光斑联动。', angle: 56, haze: 82, lamp: 85, channel: 'final' },
        { title: '3. 法线与遮挡视图', tag: 'STEP 03 · 遮挡边界教学', text: '切换顶部「遮挡通道 / 法线通道」可看到哪些岩壁像素参与遮光、哪些表面朝向光源。', angle: 72, haze: 55, lamp: 80, channel: 'occluder' },
        { title: '4. 洞壁暖光补光', tag: 'STEP 04 · 冷暖双光对比', text: '提高壁灯暖光强度，与竖井冷白日光形成强烈冷暖对比，地质勘探员在安全帽头灯下作业。', angle: 66, haze: 60, lamp: 115, channel: 'final' }
      ]
    },
    workshop: {
      theme: '',
      steps: [
        { title: '1. 单光源照明', tag: 'STEP 01 · 桌面暖色台灯', text: '仅开启桌面台灯，观察单一点光源在木质墙板、实验台与书架上的像素色阶衰减范围。', sw: { desk: true, prism: false, sconce: false, moon: false } },
        { title: '2. 冷暖双光叠加', tag: 'STEP 02 · 星象棱镜与台灯混色', text: '同时点亮中央青色星象棱镜与暖黄台灯，点击左侧按钮可自由开关 4 路光源实时验证混色效果。', sw: { desk: true, prism: true, sconce: true, moon: false } },
        { title: '3. 窗外月光补光', tag: 'STEP 03 · 星空夜窗冷光', text: '开启窗外月光后，左侧窗棂投下冷蓝补光，模拟真实夜晚室内外光比关系。', sw: { desk: true, prism: true, sconce: false, moon: true } },
        { title: '4. 光照通道核验', tag: 'STEP 04 · 纯光照场查看', text: '切至顶部「光照通道」观察多光源叠加后的亮度分布与自发光核心。', sw: { desk: true, prism: true, sconce: true, moon: true }, channel: 'light' }
      ]
    }
  };

  const state = {
    sceneId: 'canal',
    stepIndex: 0,
    channel: 'final',
    mood: 'dusk',
    stopMotionFps: 8,
    playing: true,
    soundOn: true,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    panelOpen: true,
    simTime: 0,
    keys: { left: false, right: false },
    charX: 124,
    charFacing: 1,
    angle: 68,
    haze: 55,
    lamp: 80,
    sw: { desk: true, prism: true, sconce: true, moon: false }
  };

  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get('scene') && SCENES[urlParams.get('scene')]) state.sceneId = urlParams.get('scene');
  if (urlParams.get('reduced') === '1') state.reducedMotion = true;

  function hash(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function quant(v, steps = 18) {
    return Math.max(0, Math.min(255, Math.round((v / 255) * steps) * (255 / steps)));
  }

  function writePixel(x, y, r, g, b) {
    const i = (y * W + x) * 4;
    data[i] = quant(r, 18);
    data[i + 1] = quant(g, 18);
    data[i + 2] = quant(b, 18);
    data[i + 3] = 255;
  }

  // 把 24x32 精细像素角色合成到 Canvas 上（1:1 整数像素缩放）
  function blitCharacter(roleKey, x, y, anim, frameIdx, facing, scale = 1) {
    const dir = facing < 0 ? -1 : 1;
    const frames = atlases[roleKey][anim][dir];
    const f = frames[Math.abs(frameIdx) % frames.length];
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(f, Math.round(x), Math.round(y), 24 * scale, 32 * scale);
  }

  // ====== 渲染场景 1：横版视差光照探索（古运河石闸） ======
  const bufR = new Float32Array(W * H);
  const bufG = new Float32Array(W * H);
  const bufB = new Float32Array(W * H);

  function renderCanal(steppedT, frameCount, moving) {
    const waterY = 178;
    const moodCfg = state.mood === 'dawn'
      ? { skyA: [64, 88, 128], skyB: [158, 124, 108], amb: 1.12, lampScale: 0.55 }
      : state.mood === 'night'
      ? { skyA: [10, 14, 28], skyB: [22, 30, 52], amb: 0.45, lampScale: 1.35 }
      : { skyA: [24, 30, 54], skyB: [54, 66, 94], amb: 0.82, lampScale: 1.0 };

    const flicker = 0.94 + Math.sin(steppedT * 5.0) * 0.06;
    const lamps = [
      { x: state.charX + (state.charFacing > 0 ? 22 : 2), y: 138, r: 78, col: [255, 188, 96], p: 1.25 * moodCfg.lampScale * flicker },
      { x: 266, y: 130, r: 105, col: [255, 182, 92], p: 1.4 * moodCfg.lampScale * flicker },
      { x: 344, y: 146, r: 68, col: [105, 224, 245], p: 0.95 * moodCfg.lampScale }
    ];

    for (let y = 0; y < waterY; y++) {
      const t = Math.floor((y / waterY) * 7) / 7;
      const skyR = moodCfg.skyA[0] + (moodCfg.skyB[0] - moodCfg.skyA[0]) * t;
      const skyG = moodCfg.skyA[1] + (moodCfg.skyB[1] - moodCfg.skyA[1]) * t;
      const skyB = moodCfg.skyA[2] + (moodCfg.skyB[2] - moodCfg.skyA[2]) * t;

      for (let x = 0; x < W; x++) {
        let ar = skyR, ag = skyG, ab = skyB;
        let nx = 0, ny = -1, matLit = 0, occ = 0;

        const m1 = 96 + Math.sin(x * 0.018) * 24 + Math.cos(x * 0.043) * 10;
        if (y > m1) { ar = 44 * moodCfg.amb; ag = 51 * moodCfg.amb; ab = 72 * moodCfg.amb; matLit = 0.25; }

        const m2 = 122 + Math.sin(x * 0.028 + 1.4) * 16 + Math.sin(x * 0.07) * 5;
        if (y > m2) { ar = 54 * moodCfg.amb; ag = 60 * moodCfg.amb; ab = 78 * moodCfg.amb; matLit = 0.45; }

        const onWall = (x > 95 && x < 330 && y > 106);
        const arch1 = Math.hypot((x - 165) * 0.85, (y - 178)) < 26;
        const arch2 = Math.hypot((x - 245) * 0.85, (y - 178)) < 26;
        const roof = (x > 258 && x < 318 && y > 82 && y <= 106 && Math.abs(x - 288) < (y - 80) * 1.4);

        if (roof) {
          const tile = ((y >> 2) % 2 === 0) ? 1.0 : 0.82;
          ar = 108 * tile * moodCfg.amb; ag = 58 * tile * moodCfg.amb; ab = 52 * tile * moodCfg.amb;
          nx = (x < 288) ? -0.6 : 0.6; ny = -0.8; matLit = 1.0; occ = 1;
        } else if (onWall && !arch1 && !arch2) {
          const bx = (x + ((y >> 3) % 2) * 6) % 12;
          const by = y % 8;
          const mortar = (bx === 0 || by === 0);
          const grain = hash(x >> 1, y >> 1) * 12;
          ar = (mortar ? 58 : 92 + grain) * moodCfg.amb;
          ag = (mortar ? 56 : 85 + grain * 0.9) * moodCfg.amb;
          ab = (mortar ? 64 : 88 + grain * 0.8) * moodCfg.amb;
          nx = mortar ? 0 : (bx < 3 ? -0.45 : 0.35);
          ny = mortar ? 0.5 : -0.4;
          matLit = 1.0; occ = 1;
          if (x > 276 && x < 298 && y > 118 && y < 138 && (x % 10 > 1) && (y % 10 > 1)) {
            ar = 255; ag = 205; ab = 115; matLit = 0;
          }
        }

        if ((x <= 98 && y > 144) || (x >= 326 && y > 148)) {
          const gs = hash(x >> 2, y >> 2);
          ar = (36 + gs * 14) * moodCfg.amb; ag = (50 + gs * 18) * moodCfg.amb; ab = (48 + gs * 12) * moodCfg.amb;
          matLit = 0.85; occ = 1;
        }
        if (y > 164 - Math.max(0, (55 - x) * 0.45) && x < 72) {
          ar = 14; ag = 17; ab = 26; matLit = 0.1; occ = 1;
        }

        let lr = 0, lg = 0, lb = 0;
        if (matLit > 0) {
          for (const L of lamps) {
            const dx = L.x - x, dy = L.y - y;
            const dist = Math.hypot(dx, dy);
            if (dist < L.r) {
              const att = Math.pow(1 - dist / L.r, 1.7) * L.p * matLit;
              const ndl = Math.max(0.35, (dx * nx + dy * ny) / (dist + 0.001) * 0.5 + 0.65);
              lr += L.col[0] * att * ndl; lg += L.col[1] * att * ndl; lb += L.col[2] * att * ndl;
            }
          }
        }
        for (let li = 1; li < lamps.length; li++) {
          const L = lamps[li];
          const d = Math.hypot(x - L.x, y - L.y);
          if (d < 3.2) { ar = 255; ag = 244; ab = 200; }
          else if (d < 14) {
            const gl = Math.pow(1 - d / 14, 2.2) * 0.65 * moodCfg.lampScale;
            lr += L.col[0] * gl; lg += L.col[1] * gl; lb += L.col[2] * gl;
          }
        }

        let r = ar + lr, g = ag + lg, b = ab + lb;
        if (state.channel === 'light') { r = 28 + lr * 1.15; g = 30 + lg * 1.15; b = 36 + lb * 1.15; }
        else if (state.channel === 'normal') { r = (nx * 0.5 + 0.5) * 255; g = (ny * 0.5 + 0.5) * 255; b = 200; }
        else if (state.channel === 'occluder') { r = g = b = occ ? 235 : 24; }

        const idx = y * W + x;
        bufR[idx] = r; bufG[idx] = g; bufB[idx] = b;
        writePixel(x, y, r, g, b);
      }
    }

    // 实时动态波纹倒影
    const wavePhase = steppedT * 3.2;
    for (let y = waterY; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dy = y - waterY;
        const wave = Math.round(Math.sin(dy * 0.45 + x * 0.08 + wavePhase) * (1.4 + dy * 0.07));
        const sx = Math.max(0, Math.min(W - 1, x + wave));
        const sy = Math.max(0, waterY - 1 - Math.floor(dy * 0.85));
        const idx = sy * W + sx;
        const stripe = ((dy + Math.floor(steppedT * 4)) % 4 === 0) ? 1.12 : 0.92;
        writePixel(x, y, bufR[idx] * 0.52 * stripe + 10, bufG[idx] * 0.62 * stripe + 18, bufB[idx] * 0.78 * stripe + 28);
      }
    }

    ctx.putImageData(img, 0, 0);
    if (state.channel === 'final') {
      blitCharacter('scholar', state.charX, 114, moving ? 'walk' : 'idle', frameCount, state.charFacing, 1);
    }
  }

  // ====== 渲染场景 2：竖井光影与地质剖面实验 ======
  function renderShaft(steppedT, frameCount) {
    const slope = Math.cos((state.angle * Math.PI) / 180) / Math.max(0.25, Math.sin((state.angle * Math.PI) / 180));
    const hazeAmt = state.haze / 100;
    const lampAmt = state.lamp / 100;
    const dustShift = Math.floor(steppedT * 6);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const strata = Math.sin(y * 0.14 + Math.sin(x * 0.04) * 1.4);
        const cavLeft = 112 + Math.sin(y * 0.06) * 18 + (y > 140 ? -36 : 0);
        const cavRight = 298 + Math.cos(y * 0.05) * 16 + (y > 130 ? 48 : 0);
        const isCavity = (x > cavLeft && x < cavRight && y < 192);
        const isWater = (isCavity && y > 172);
        const isShaftOpen = (x > 168 && x < 232 && y < 50);

        let ar, ag, ab, nx = 0, ny = 0, occ = 0;
        if (!isCavity && !isShaftOpen) {
          const band = Math.floor((y + strata * 6) / 22) % 4;
          const cols = [[56, 54, 66], [76, 62, 56], [48, 60, 68], [66, 58, 52]];
          const c = cols[Math.abs(band)];
          const n = hash(x >> 1, y >> 1) * 12;
          ar = c[0] + n; ag = c[1] + n; ab = c[2] + n;
          occ = 1;
          nx = x < 200 ? 0.6 : -0.6; ny = -0.2;
        } else if (isWater) {
          const rip = Math.sin(x * 0.25 + y * 0.6 + steppedT * 3.5) * 12;
          ar = 22; ag = 68 + rip; ab = 96 + rip;
          nx = 0; ny = -1;
        } else {
          const bg = hash(x >> 2, y >> 2) * 10;
          ar = 20 + bg; ag = 25 + bg; ab = 36 + bg;
          const stal = 24 + Math.abs(Math.sin(x * 0.18)) * 22;
          if (y < stal && !(x > 168 && x < 232)) { ar = 34; ag = 38; ab = 50; occ = 1; }
        }

        let lr = 0, lg = 0, lb = 0;
        const shaftCenter = 200 + y * slope * 0.65;
        const shaftHalf = 26 + y * 0.13;
        if (Math.abs(x - shaftCenter) < shaftHalf && y < 194 && (isCavity || isShaftOpen)) {
          const edge = 1 - Math.abs(x - shaftCenter) / shaftHalf;
          const beam = Math.pow(edge, 0.72) * (1 - y / 265) * (0.45 + hazeAmt * 0.75);
          lr += 165 * beam; lg += 215 * beam; lb += 238 * beam;
          if (hash(x >> 1, (y - dustShift) >> 1) > 0.992) { lr += 190; lg += 200; lb += 210; }
        }

        const splashX = 200 + 178 * slope * 0.65;
        const splashDist = Math.hypot((x - splashX) * 0.55, (y - 178) * 1.4);
        if (splashDist < 34) {
          const s = Math.pow(1 - splashDist / 34, 1.8) * (0.85 + hazeAmt * 0.45);
          lr += 150 * s; lg += 220 * s; lb += 245 * s;
        }

        const ld = Math.hypot(x - 132, y - 148);
        if (ld < 72 && lampAmt > 0) {
          const att = Math.pow(1 - ld / 72, 1.8) * 1.2 * lampAmt;
          lr += 255 * att; lg += 162 * att; lb += 72 * att;
        }
        if (ld < 3 && lampAmt > 0.05) { ar = 255; ag = 244; ab = 200; }

        let r = ar + lr, g = ag + lg, b = ab + lb;
        if (state.channel === 'light') { r = 20 + lr * 1.2; g = 22 + lg * 1.2; b = 28 + lb * 1.2; }
        else if (state.channel === 'normal') { r = (nx * 0.5 + 0.5) * 255; g = (ny * 0.5 + 0.5) * 255; b = 210; }
        else if (state.channel === 'occluder') { r = g = b = occ ? 235 : 22; }
        writePixel(x, y, r, g, b);
      }
    }

    ctx.putImageData(img, 0, 0);
    if (state.channel === 'final') {
      blitCharacter('geologist', 142, 142, 'idle', frameCount, 1, 1);
    }
  }

  // ====== 渲染场景 3：室内多灯互动实验舱 ======
  function renderWorkshop(steppedT, frameCount) {
    const pulse = 0.92 + Math.sin(steppedT * 3.5) * 0.08;
    const lights = [];
    if (state.sw.desk) lights.push({ x: 112, y: 124, r: 98, col: [255, 182, 86], p: 1.35 * pulse });
    if (state.sw.prism) lights.push({ x: 224, y: 92, r: 115, col: [105, 226, 255], p: 1.25 * pulse });
    if (state.sw.sconce) lights.push({ x: 326, y: 118, r: 88, col: [255, 165, 92], p: 1.15 });
    if (state.sw.moon) lights.push({ x: 86, y: 78, r: 125, col: [98, 152, 245], p: 0.95 });

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let ar = 44, ag = 36, ab = 40, nx = 0, ny = 0, occ = 0;
        if (y % 14 === 0) { ar -= 10; ag -= 8; ab -= 8; ny = 0.5; }
        const grain = hash(x >> 2, y >> 1) * 7;
        ar += grain; ag += grain * 0.8; ab += grain * 0.7;

        if (x > 58 && x < 114 && y > 44 && y < 114) {
          const frame = (x < 62 || x > 110 || y < 48 || y > 110 || Math.abs(x - 86) < 2 || Math.abs(y - 78) < 2);
          if (frame) { ar = 54; ag = 40; ab = 34; occ = 1; }
          else {
            ar = 18; ag = 28; ab = 54;
            if (hash(x, y) > 0.985) { ar = 225; ag = 238; ab = 255; }
          }
        }
        if (x > 296 && x < 388 && y > 56 && y < 168) {
          const shelf = ((y - 56) % 24 < 3) || x < 300 || x > 384;
          if (shelf) { ar = 68; ag = 46; ab = 34; occ = 1; }
          else {
            const bk = Math.floor(x / 7) % 4;
            const bcols = [[112,52,48],[56,88,92],[122,96,52],[72,62,94]];
            ar = bcols[bk][0]; ag = bcols[bk][1]; ab = bcols[bk][2];
          }
        }
        if (y > 144 && y < 180 && x > 62 && x < 300) {
          ar = y < 150 ? 96 : 64; ag = y < 150 ? 66 : 44; ab = y < 150 ? 48 : 34;
          ny = y < 150 ? -0.9 : 0; occ = 1;
        }
        if (y >= 180) {
          const fy = (y - 180) % 8 === 0 ? 0.78 : 1.0;
          ar = 44 * fy; ag = 34 * fy; ab = 36 * fy; ny = -0.8; occ = 1;
        }

        const orbDist = Math.hypot(x - 224, y - 92);
        if (orbDist < 14 && orbDist > 11) { ar = 175; ag = 228; ab = 250; }
        if (Math.abs(x - 224) < 2 && y > 106 && y < 146) { ar = 132; ag = 112; ab = 78; occ = 1; }

        let lr = 0, lg = 0, lb = 0;
        for (const L of lights) {
          const d = Math.hypot(x - L.x, y - L.y);
          if (d < L.r) {
            const att = Math.pow(1 - d / L.r, 1.75) * L.p;
            lr += L.col[0] * att; lg += L.col[1] * att; lb += L.col[2] * att;
          }
        }
        if (state.sw.prism && orbDist < 6) { ar = 215; ag = 252; ab = 255; }
        if (state.sw.desk && Math.hypot(x - 112, y - 124) < 4) { ar = 255; ag = 244; ab = 198; }
        if (state.sw.sconce && Math.hypot(x - 326, y - 118) < 3.5) { ar = 255; ag = 236; ab = 184; }

        let r = ar + lr, g = ag + lg, b = ab + lb;
        if (state.channel === 'light') { r = 18 + lr * 1.25; g = 20 + lg * 1.25; b = 24 + lb * 1.25; }
        else if (state.channel === 'normal') { r = (nx * 0.5 + 0.5) * 255; g = (ny * 0.5 + 0.5) * 255; b = 210; }
        else if (state.channel === 'occluder') { r = g = b = occ ? 235 : 22; }
        writePixel(x, y, r, g, b);
      }
    }

    ctx.putImageData(img, 0, 0);
    if (state.channel === 'final') {
      blitCharacter('engineer', 162, 152, 'idle', frameCount, 1, 1);
    }
  }

  // Register unified live-2d-canvas-texture module for Spatial Canvas Host
  window.COURSEWARE_MODULES?.register({
    id: 'pixel2d-lit-courseware',
    mode: 'live-2d-canvas-texture',
    mount(ctxMount) {
      const { THREE: T, bounds, instanceId, reducedMotion, applyClipping } = ctxMount;
      const sceneKey = ['canal', 'shaft', 'workshop'].includes(instanceId) ? instanceId : 'canal';
      const surf = document.createElement('canvas');
      surf.width = W;
      surf.height = H;
      const surfCtx = surf.getContext('2d');

      function renderOnce(t, frame) {
        const prevScene = state.sceneId;
        const prevMood = state.mood;
        const prevChan = state.channel;
        state.sceneId = sceneKey;
        state.mood = 'dusk';
        state.channel = 'final';
        state.actorX = 185 + Math.sin(t * 0.55) * 42;
        state.actorFacing = Math.cos(t * 0.55) >= 0 ? 1 : -1;
        if (sceneKey === 'canal') renderCanal(t, frame, !reducedMotion.matches);
        else if (sceneKey === 'shaft') renderShaft(t, frame);
        else renderWorkshop(t, frame);
        surfCtx.drawImage(cv, 0, 0);
        state.sceneId = prevScene;
        state.mood = prevMood;
        state.channel = prevChan;
      }

      renderOnce(0, 0);
      const tex = new T.CanvasTexture(surf);
      tex.colorSpace = T.SRGBColorSpace;
      tex.minFilter = T.NearestFilter;
      tex.magFilter = T.NearestFilter;
      tex.generateMipmaps = false;

      const root = new T.Group();
      root.name = `pixel2d-live-${sceneKey}`;
      const planeW = bounds.width * 0.96;
      const planeD = planeW * (H / W);
      const mesh = new T.Mesh(
        new T.PlaneGeometry(planeW, Math.min(bounds.depth * 0.96, planeD)),
        new T.MeshBasicMaterial({ map: tex, toneMapped: false })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.08;
      root.add(mesh);

      // Subtle 3D glowing bezel around live 2D pixel screen
      const frame = new T.LineSegments(
        new T.EdgesGeometry(new T.BoxGeometry(planeW + 0.08, 0.16, Math.min(bounds.depth * 0.96, planeD) + 0.08)),
        new T.LineBasicMaterial({ color: 0x4cc7e8 })
      );
      frame.position.y = 0.08;
      root.add(frame);

      applyClipping(root);

      let accum = 0;
      let frameIdx = 0;
      return {
        root,
        tick(dt) {
          if (reducedMotion.matches) return;
          accum += dt;
          if (accum < 0.12) return; // ~8fps authentic pixel cadence
          accum = 0;
          frameIdx += 1;
          renderOnce(frameIdx * 0.12, frameIdx);
          tex.needsUpdate = true;
        },
        dispose() {
          tex.dispose();
        }
      };
    }
  });

  if (!isStandalone) return;

  // ====== UI 控制同步 ======
  function syncSwitches() {
    const names = { desk: '桌面台灯', prism: '星象棱镜', sconce: '书架壁灯', moon: '窗外月光' };
    document.querySelectorAll('[data-sw]').forEach((b) => {
      const k = b.dataset.sw;
      const on = !!state.sw[k];
      b.classList.toggle('on', on);
      b.textContent = `${names[k]}：${on ? '开' : '关'}`;
    });
  }

  function setChannel(ch) {
    state.channel = ch;
    document.querySelectorAll('[data-channel]').forEach((b) => b.classList.toggle('active', b.dataset.channel === ch));
  }

  function setMood(m) {
    state.mood = m;
    document.querySelectorAll('[data-mood]').forEach((b) => b.classList.toggle('active', b.dataset.mood === m));
  }

  function applyStep(idx) {
    const sc = SCENES[state.sceneId];
    state.stepIndex = Math.max(0, Math.min(sc.steps.length - 1, idx));
    const st = sc.steps[state.stepIndex];
    document.getElementById('info-tag').textContent = st.tag;
    document.getElementById('info-text').textContent = st.text;
    if (st.mood) setMood(st.mood);
    if (st.channel) setChannel(st.channel); else setChannel('final');
    if (typeof st.angle === 'number') {
      state.angle = st.angle; document.getElementById('rng-angle').value = st.angle;
      document.getElementById('val-angle').textContent = st.angle + '°';
    }
    if (typeof st.haze === 'number') {
      state.haze = st.haze; document.getElementById('rng-haze').value = st.haze;
      document.getElementById('val-haze').textContent = st.haze + '%';
    }
    if (typeof st.lamp === 'number') {
      state.lamp = st.lamp; document.getElementById('rng-lamp').value = st.lamp;
      document.getElementById('val-lamp').textContent = st.lamp + '%';
    }
    if (st.sw) { Object.assign(state.sw, st.sw); syncSwitches(); }
    document.querySelectorAll('.step-btn').forEach((b, i) => b.classList.toggle('active', i === state.stepIndex));
    playChime(460 + state.stepIndex * 65, 0.06);
  }

  function loadScene(sceneId) {
    state.sceneId = sceneId;
    const sc = SCENES[sceneId];
    document.body.className = sc.theme || '';
    document.querySelectorAll('[data-scene]').forEach((b) => {
      const on = b.dataset.scene === sceneId;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.getElementById('mood-block').style.display = sceneId === 'canal' ? 'block' : 'none';
    document.getElementById('shaft-controls').style.display = sceneId === 'shaft' ? 'flex' : 'none';
    document.getElementById('workshop-switches').style.display = sceneId === 'workshop' ? 'grid' : 'none';

    const list = document.getElementById('step-list');
    list.innerHTML = sc.steps
      .map((st, i) => `<button class="step-btn${i === 0 ? ' active' : ''}" data-step="${i}"><span class="step-dot"></span>${st.title}</button>`)
      .join('');
    list.querySelectorAll('.step-btn').forEach((b) => b.addEventListener('click', () => applyStep(Number(b.dataset.step))));

    applyStep(0);
  }

  // 事件绑定
  document.querySelectorAll('[data-scene]').forEach((b) => b.addEventListener('click', () => loadScene(b.dataset.scene)));
  document.querySelectorAll('[data-channel]').forEach((b) => b.addEventListener('click', () => { setChannel(b.dataset.channel); playChime(620, 0.05); }));
  document.querySelectorAll('[data-mood]').forEach((b) => b.addEventListener('click', () => { setMood(b.dataset.mood); playChime(540, 0.05); }));
  document.querySelectorAll('[data-fps]').forEach((b) => b.addEventListener('click', () => {
    state.stopMotionFps = Number(b.dataset.fps);
    document.getElementById('fps-label').textContent = state.stopMotionFps >= 60 ? '顺滑 60fps' : `${state.stopMotionFps} fps`;
    document.querySelectorAll('[data-fps]').forEach((x) => x.classList.toggle('active', x === b));
  }));
  document.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.sw;
    state.sw[k] = !state.sw[k];
    syncSwitches();
    playChime(state.sw[k] ? 680 : 380, 0.06);
  }));

  document.getElementById('rng-angle').addEventListener('input', (e) => {
    state.angle = Number(e.target.value); document.getElementById('val-angle').textContent = state.angle + '°';
  });
  document.getElementById('rng-haze').addEventListener('input', (e) => {
    state.haze = Number(e.target.value); document.getElementById('val-haze').textContent = state.haze + '%';
  });
  document.getElementById('rng-lamp').addEventListener('input', (e) => {
    state.lamp = Number(e.target.value); document.getElementById('val-lamp').textContent = state.lamp + '%';
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    state.playing = !state.playing;
    document.getElementById('btn-play').textContent = state.playing ? '❚❚' : '▶';
  });
  document.getElementById('btn-panel').addEventListener('click', () => {
    state.panelOpen = !state.panelOpen;
    document.getElementById('side-panel').classList.toggle('collapsed', !state.panelOpen);
    document.getElementById('btn-panel').classList.toggle('active', state.panelOpen);
  });
  document.getElementById('chk-sound').addEventListener('change', (e) => { state.soundOn = e.target.checked; });
  const chkRed = document.getElementById('chk-reduced');
  chkRed.checked = state.reducedMotion;
  chkRed.addEventListener('change', () => { state.reducedMotion = chkRed.checked; });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'a' || e.key === 'A') state.keys.left = true;
    if (e.key === 'd' || e.key === 'D') state.keys.right = true;
    if (e.key === 'ArrowRight') applyStep(state.stepIndex + 1);
    if (e.key === 'ArrowLeft') applyStep(state.stepIndex - 1);
    if (e.key === ' ') { e.preventDefault(); document.getElementById('btn-play').click(); }
    if (e.key === 'i' || e.key === 'I') document.getElementById('btn-panel').click();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.key === 'd' || e.key === 'D') state.keys.right = false;
  });

  // ====== 定格主循环 ======
  let lastMs = performance.now();
  let lastRenderedFrame = -1;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    if (state.playing && !state.reducedMotion) state.simTime += dt;

    let moving = false;
    if (state.sceneId === 'canal') {
      if (state.keys.left) { state.charX = Math.max(92, state.charX - dt * 52); state.charFacing = -1; moving = true; }
      else if (state.keys.right) { state.charX = Math.min(286, state.charX + dt * 52); state.charFacing = 1; moving = true; }
    }

    const fps = state.reducedMotion ? 1 : state.stopMotionFps;
    const frameCount = Math.floor(state.simTime * (fps >= 60 ? 12 : fps));
    const steppedT = fps >= 60 ? state.simTime : Math.floor(state.simTime * fps) / fps;

    // 仅在定格步进帧变化或有交互输入时重绘，节能且保持纯粹定格感
    const frameSig = `${state.sceneId}_${state.channel}_${state.mood}_${frameCount}_${Math.round(state.charX)}_${state.angle}_${state.haze}_${state.lamp}_${JSON.stringify(state.sw)}`;
    if (frameSig !== lastRenderedFrame) {
      lastRenderedFrame = frameSig;
      if (state.sceneId === 'canal') renderCanal(steppedT, frameCount, moving);
      else if (state.sceneId === 'shaft') renderShaft(steppedT, frameCount);
      else renderWorkshop(steppedT, frameCount);
    }

    requestAnimationFrame(loop);
  }

  loadScene(state.sceneId);
  if (urlParams.get('step')) applyStep(Number(urlParams.get('step')));
  if (urlParams.get('channel')) setChannel(urlParams.get('channel'));
  requestAnimationFrame(loop);

  window.__pixel2d = { state, loadScene, applyStep, setChannel, setMood };
})();
