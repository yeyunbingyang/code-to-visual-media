(function () {
  'use strict';

  const CFG = window.PIXEL_STORY_CONFIG;
  const PC = window.PixelCharacters;

  const W = 480;
  const H = 270;
  const cv = document.getElementById('stage-2d');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;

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

  // 预生成全部精细 48x48 角色图集
  const atlases = {};
  ['arlen', 'elda', 'garrick', 'vendor', 'boy', 'cat', 'chicken', 'chick', 'runner', 'boar', 'shroom', 'bee', 'travelerBack', 'fox'].forEach((k) => {
    atlases[k] = PC.buildCharacterAtlas(k);
  });

  function drawHudPortrait(canvasId, roleKey) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const pctx = c.getContext('2d');
    pctx.imageSmoothingEnabled = false;
    PC.drawPortrait(pctx, roleKey);
  }
  drawHudPortrait('rpg-hero-avatar', 'arlen');
  drawHudPortrait('rpg-npc-portrait', 'elda');

  function blit(roleKey, x, y, anim, frameIdx, facing, scale = 1) {
    const a = atlases[roleKey];
    if (!a) return;
    const dir = typeof facing === 'string' ? facing : (facing < 0 ? 'left' : 'right');
    const set = a[anim] || a.idle;
    const frames = set[dir] || set.down || set.right;
    const f = frames[Math.abs(Math.floor(frameIdx)) % frames.length];
    const sz = Math.round(48 * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(f, Math.round(x - sz / 2), Math.round(y - sz + 6 * scale), sz, sz);
  }

  function px(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function hash(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function drawGlow(cx, cy, r, rgbaInner) {
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, rgbaInner);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  function drawBubble(cx, cy, text, accent = '#c9382c') {
    const bx = Math.round(cx - 8), by = Math.round(cy - 14);
    px(bx, by, 16, 12, '#1d1514');
    px(bx + 1, by + 1, 14, 10, '#faf3e3');
    px(bx + 6, by + 12, 4, 2, '#1d1514');
    px(bx + 7, by + 11, 2, 2, '#faf3e3');
    ctx.fillStyle = accent;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 8, by + 6.5);
  }

  function drawPixelTree2D(cx, cy, scale = 1, palette = ['#26522b', '#397538', '#599e48', '#80bd59']) {
    const s = scale;
    // 树干
    px(cx - 5 * s, cy - 14 * s, 10 * s, 16 * s, '#3b2416');
    px(cx - 3 * s, cy - 13 * s, 6 * s, 14 * s, '#613c24');
    px(cx - 2 * s, cy - 12 * s, 2 * s, 12 * s, '#825436');
    // 多层次蓬松像素树冠簇
    const blobs = [
      [0, -24, 22, 14, palette[0]],
      [-12, -20, 14, 11, palette[0]],
      [12, -20, 14, 11, palette[0]],
      [0, -27, 20, 12, palette[1]],
      [-10, -22, 12, 9, palette[1]],
      [10, -22, 12, 9, palette[1]],
      [-4, -30, 13, 8, palette[2]],
      [6, -27, 10, 7, palette[2]],
      [-6, -32, 7, 4, palette[3]],
      [4, -30, 6, 3, palette[3]]
    ];
    blobs.forEach(([ox, oy, rw, rh, col]) => {
      px(cx + (ox - rw / 2) * s, cy + (oy - rh / 2) * s, rw * s, rh * s, col);
    });
  }

  // ====== 状态管理 ======
  const state = {
    mode: 'rpg',
    stopMotion: true,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    simTime: 0,
    keys: { left: false, right: false, up: false, down: false },
    rpg: {
      heroX: 238, heroY: 148, facing: 'up',
      activeNpcId: 'elda', solved: new Set(),
      npcPos: { elda: [158, 124], smith: [362, 152], signpost: [262, 104] }
    },
    plat: {
      px: 86, py: 158, vx: 0, vy: 0, facing: 'right', jumpsLeft: 2, onGround: true,
      coins: 0, crystalGot: false, cartX: 240, activeNode: 0,
      coinItems: [
        { x: 168, y: 126, got: false },
        { x: 196, y: 112, got: false },
        { x: 226, y: 106, got: false },
        { x: 266, y: 118, got: false },
        { x: 342, y: 116, got: false },
        { x: 386, y: 98, got: false }
      ]
    },
    ow: {
      panX: 0, targetPanX: 0, landmarkIdx: 0, dragging: false, lastX: 0
    }
  };

  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get('mode') && CFG.modes[urlParams.get('mode')]) state.mode = urlParams.get('mode');
  if (urlParams.get('reduced') === '1') state.reducedMotion = true;

  // =====================================================================
  // 第一幕：炉草镇故事（480x270 纯 2D 俯视斜角像素村落）
  // =====================================================================
  function renderRpg2D(steppedT, dt, frameCount) {
    // WASD 四向漫游
    let moving = false;
    const spd = 68 * dt;
    if (state.keys.left)  { state.rpg.heroX = Math.max(96, state.rpg.heroX - spd); state.rpg.facing = 'left'; moving = true; }
    if (state.keys.right) { state.rpg.heroX = Math.min(390, state.rpg.heroX + spd); state.rpg.facing = 'right'; moving = true; }
    if (state.keys.up)    { state.rpg.heroY = Math.max(96, state.rpg.heroY - spd); state.rpg.facing = 'up'; moving = true; }
    if (state.keys.down)  { state.rpg.heroY = Math.min(226, state.rpg.heroY + spd); state.rpg.facing = 'down'; moving = true; }

    // 1. 满屏多色阶像素草地与后方山坡
    px(0, 0, W, H, '#4a803b');
    px(0, 0, W, 72, '#3c6e35');
    px(0, 0, W, 38, '#305c30');
    // 草地纹理微粒与彩色野花
    for (let gy = 40; gy < H; gy += 8) {
      for (let gx = 4; gx < W; gx += 12) {
        const h = hash(gx, gy);
        if (h > 0.6) px(gx, gy, 3, 2, '#629c49');
        else if (h < 0.25) px(gx + 2, gy + 1, 2, 2, '#39692f');
      }
    }

    // 2. 东北方蜿蜒上山石阶古道 + 山顶三拱门遗迹
    for (let i = 0; i < 8; i++) {
      const sx = 280 + i * 11, sy = 96 - i * 9;
      px(sx, sy, 28 - i * 1.4, 8, '#8a7a64');
      px(sx + 1, sy + 1, 26 - i * 1.4, 6, '#c2b294');
    }
    // 山顶古遗迹三拱门（348..410, y=10..42）
    px(352, 16, 46, 22, '#667570');
    px(356, 10, 38, 10, '#8d9e98');
    px(365, 18, 20, 20, '#305c30'); // 中间拱洞
    px(372, 12, 6, 4, '#d9e3db');

    // 3. 千年古橡树（中上方）+ 四周浓密森林树冠
    drawPixelTree2D(228, 86, 1.45);
    drawPixelTree2D(284, 58, 1.05);
    drawPixelTree2D(326, 46, 0.95);
    drawPixelTree2D(28, 72, 1.25);
    drawPixelTree2D(448, 74, 1.15);

    // 4. 鹅卵石村道广场
    px(110, 118, 178, 56, '#8f7d65');
    px(114, 121, 170, 50, '#c7b597');
    px(195, 96, 86, 30, '#c7b597');
    px(228, 162, 74, 48, '#c7b597');
    for (let sy = 104; sy < 204; sy += 8) {
      for (let sx = 118; sx < 292; sx += 14) {
        const ox = (sy % 16 === 0) ? 4 : 0;
        if (sx + ox < 282 && (sy < 170 || sx > 224)) {
          px(sx + ox, sy, 9, 5, '#d9c9ad');
          px(sx + ox, sy + 5, 9, 1, '#9c8b72');
        }
      }
    }

    // 5. 蓝绿溪流与双级白浪瀑布（右侧与中下方）
    px(240, 186, 240, 84, '#1b6491');
    px(248, 192, 232, 78, '#2888bd');
    px(390, 126, 90, 86, '#2888bd');
    // 动态水纹与粉色睡莲
    const wShift = Math.floor(steppedT * 8) % 12;
    for (let wy = 196; wy < 264; wy += 9) {
      px(258 + ((wy * 7 + wShift) % 160), wy, 14, 2, '#78dcfa');
    }
    [[268, 242], [392, 224], [418, 212], [298, 254]].forEach(([lx, ly]) => {
      px(lx, ly, 12, 6, '#3f994a'); px(lx + 4, ly - 1, 4, 3, '#f7a3c4');
    });
    // 双级动态白浪瀑布（铁匠铺右侧）
    const wfShift = Math.floor(steppedT * 10) % 8;
    px(442, 134, 32, 34, '#4cc4f0');
    px(414, 174, 40, 32, '#4cc4f0');
    for (let k = 0; k < 4; k++) {
      px(446 + k * 7, 134 + ((wfShift + k * 2) % 8), 3, 24, '#e6f9ff');
      px(418 + k * 9, 174 + ((wfShift + k * 3) % 8), 4, 22, '#e6f9ff');
    }

    // 6. 精绘 2D 红瓦酒馆（左上方：陡坡红瓦 + 木梁山墙 + 鹿头牌 + 拱门红地毯 + 双暖灯 + 果蔬摊）
    // 酒馆主体白墙与木梁
    px(96, 56, 96, 68, '#362218');
    px(98, 58, 92, 64, '#e3d5bc');
    for (let bx = 100; bx <= 186; bx += 22) px(bx, 58, 4, 64, '#5e3d26');
    px(98, 86, 92, 4, '#5e3d26');
    // 鱼鳞红瓦坡顶与三角山墙
    for (let ry = 0; ry < 34; ry++) {
      const span = 12 + ry * 1.45;
      px(144 - span, 22 + ry, span * 2, 2, ry % 4 < 2 ? '#b84035' : '#8f2c24');
    }
    // 突出三角山墙 + 暖光阁楼窗
    for (let gy = 0; gy < 24; gy++) {
      px(144 - gy * 1.15, 34 + gy, gy * 2.3, 2, '#e8dcc6');
    }
    px(138, 44, 12, 12, '#3d2618'); px(140, 46, 8, 8, '#ffd975');
    // 红色鹿头牌 + 右侧旅店挂牌
    px(135, 62, 18, 15, '#8f2626'); px(140, 65, 8, 8, '#f7e8c8');
    px(182, 62, 20, 14, '#5e3d26'); px(184, 64, 16, 10, '#8a5d3b'); px(187, 68, 10, 4, '#f2e8d4');
    // 拱形石门洞 + 门口红地毯 + 双暖灯 + 紫花花箱
    px(132, 82, 26, 40, '#69676e');
    px(136, 86, 18, 36, '#24140c');
    px(130, 122, 30, 10, '#a62c2c');
    px(122, 92, 6, 8, '#ffe082'); px(162, 92, 6, 8, '#ffe082');
    const glowA = 0.24 + Math.sin(steppedT * 5) * 0.04;
    drawGlow(125, 96, 22, `rgba(255,196,92,${glowA})`);
    drawGlow(165, 96, 22, `rgba(255,196,92,${glowA})`);
    px(114, 114, 16, 10, '#613c24'); px(115, 109, 14, 6, '#9b6ae0');
    px(160, 114, 16, 10, '#613c24'); px(161, 109, 14, 6, '#9b6ae0');

    // 左侧二楼附楼与红白条纹果蔬摊
    px(30, 74, 66, 54, '#e0d2b8');
    px(44, 82, 16, 12, '#ffd975');
    // 红白条纹遮阳篷
    for (let sx = 34; sx < 98; sx += 8) {
      px(sx, 102, 4, 14, '#cc3a32');
      px(sx + 4, 102, 4, 14, '#f7efe3');
    }
    // 摊主老爷爷站在摊位后
    blit('vendor', 68, 128, 'idle', frameCount, 'down', 0.85);
    px(38, 124, 58, 16, '#694328');
    px(42, 120, 18, 6, '#3b68c4'); px(68, 120, 18, 6, '#d93832');

    // 7. 左下方木栅栏菜地（麦穗、卷心菜、稻草人、母鸡小鸡）
    px(8, 164, 102, 4, '#694328');
    px(8, 204, 102, 4, '#694328');
    for (let fx = 12; fx <= 106; fx += 18) px(fx, 160, 4, 48, '#54351e');
    // 金黄麦穗 + 卷心菜 + 稻草人
    for (let wx = 14; wx < 42; wx += 8) px(wx, 174, 5, 22, '#e8bc48');
    for (let cx = 50; cx < 94; cx += 14) {
      px(cx, 182, 9, 7, '#64b84b'); px(cx + 2, 194, 9, 7, '#529c3d');
    }
    px(48, 152, 4, 24, '#6b4428'); px(38, 160, 24, 4, '#6b4428');
    px(46, 157, 8, 5, '#cf3434'); px(42, 148, 16, 6, '#e6b64c');
    blit('chicken', 108, 206, 'idle', frameCount, 'right', 0.65);
    blit('chick', 124, 210, 'idle', frameCount + 1, 'left', 0.45);

    // 8. 蓝底白树旗帜 + 三向木路标
    px(130, 134, 3, 38, '#4f321e'); px(120, 140, 12, 20, '#2a4f8a'); px(124, 144, 4, 12, '#e8dfc8');
    px(260, 74, 4, 34, '#54351e');
    px(264, 76, 30, 7, '#754c2e'); px(264, 85, 26, 7, '#754c2e'); px(244, 94, 20, 7, '#754c2e');

    // 9. 敞开式水车铁匠铺（右侧）
    px(318, 96, 102, 58, '#4d4c54');
    px(322, 100, 94, 50, '#696770');
    // 灰瓦坡顶 + 石烟囱
    for (let ry = 0; ry < 26; ry++) {
      px(312 + ry * 0.5, 76 + ry, 114 - ry, 2, ry % 4 < 2 ? '#596175' : '#3d4352');
    }
    px(374, 56, 20, 24, '#8c8a92');
    // 蓝底交叉双锤牌 + 铁砧 + 旺火炉膛
    px(336, 98, 18, 18, '#2a4f8a'); px(341, 103, 8, 8, '#f0e6d0');
    px(332, 136, 16, 10, '#363b45');
    px(376, 122, 26, 24, '#361b12');
    px(380, 126, 18, 18, '#ff9824');
    px(384, 132, 10, 10, '#fff099');
    drawGlow(389, 136, 36, `rgba(255,148,42,${0.32 + Math.sin(steppedT * 7) * 0.06})`);
    // 旋转木制水车（铁匠铺右侧）
    ctx.save();
    ctx.translate(426, 152);
    ctx.rotate(-steppedT * 1.4);
    ctx.strokeStyle = '#5c3b22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 20, -Math.sin(a) * 20);
      ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
    }
    ctx.restore();
    // 火星粒子
    for (let i = 0; i < 8; i++) {
      const fr = (steppedT * 0.9 + i * 0.23) % 1;
      px(382 + (i % 4) * 5 + Math.sin(steppedT * 4 + i) * 3, 134 - fr * 28, 2, 2, '#ffe066');
    }

    // 10. 真正拱起的 2D 像素弧形石拱桥（正中下方）
    for (let bx = -36; bx <= 36; bx += 6) {
      const arch = Math.round(Math.cos((bx / 38) * (Math.PI / 2)) * 16);
      px(274 + bx, 174 - arch, 7, 22, '#7d7b82');
      px(274 + bx, 172 - arch, 7, 14, '#b8b6bd');
      px(274 + bx, 166 - arch, 7, 6, '#96949c');
    }
    // 桥下深色半圆桥洞
    ctx.fillStyle = '#0e2436';
    ctx.beginPath(); ctx.arc(274, 206, 20, Math.PI, 0); ctx.fill();
    px(244, 182, 8, 16, '#2a4f8a'); // 桥头蓝旗

    // 11. 全员 48x48 精细角色（按 Y 轴从远到近深度排序绘制！）
    const actors = [
      { role: 'elda', x: 145, y: 128, anim: 'idle', dir: 'down', scale: 0.85 },
      { role: 'garrick', x: 358, y: 150, anim: 'idle', dir: 'down', scale: 0.92 },
      { role: 'boy', x: 170, y: 156, anim: 'idle', dir: 'right', scale: 0.72 },
      { role: 'cat', x: 196, y: 162, anim: 'idle', dir: 'left', scale: 0.56 },
      { role: 'arlen', x: state.rpg.heroX, y: state.rpg.heroY, anim: moving ? 'walk' : 'idle', dir: state.rpg.facing, scale: 0.96 }
    ];
    actors.sort((a, b) => a.y - b.y);
    actors.forEach((ac, idx) => blit(ac.role, ac.x, ac.y, ac.anim, frameCount + idx, ac.dir, ac.scale));

    // 浮动交互气泡
    const bob = Math.round(Math.sin(steppedT * 4) * 2);
    drawBubble(145, 92 + bob, '!', '#c9382c');
    drawBubble(358, 110 + bob, '...', '#241b18');
    drawBubble(262, 68 + bob, '?', '#1f6e8c');

    // 同步右上角导览图箭头
    const mx = 14 + (state.rpg.heroX / W) * 74;
    const my = 12 + (state.rpg.heroY / H) * 48;
    const mpEl = document.getElementById('rpg-map-player');
    if (mpEl) mpEl.setAttribute('points', `${mx},${my - 4} ${mx + 3.5},${my + 3.5} ${mx - 3.5},${my + 3.5}`);
  }

  // =====================================================================
  // 第二幕：森林峡谷故事（480x270 4 层深度视差横版跳跃）
  // =====================================================================
  function renderPlatform2D(steppedT, dt, frameCount) {
    const p = state.plat;
    if (!state.reducedMotion) p.cartX = 240 + Math.sin(steppedT * 1.45) * 46;

    p.vx = 0;
    if (state.keys.left)  { p.vx = -125; p.facing = 'left'; }
    if (state.keys.right) { p.vx = 125;  p.facing = 'right'; }
    p.vy += 520 * dt;
    p.px = Math.max(20, Math.min(W - 24, p.px + p.vx * dt));
    p.py += p.vy * dt;

    const plats = [
      { x1: 0, x2: 182, y: 162 },
      { x1: p.cartX - 30, x2: p.cartX + 30, y: 184 },
      { x1: 308, x2: W, y: 146 }
    ];
    p.onGround = false;
    for (const pf of plats) {
      if (p.px >= pf.x1 && p.px <= pf.x2 && p.vy >= 0 && p.py >= pf.y - 6 && p.py <= pf.y + 14) {
        p.py = pf.y; p.vy = 0; p.onGround = true; p.jumpsLeft = 2;
      }
    }
    if (p.py > H + 20) { p.px = 86; p.py = 158; p.vy = 0; beep(240, 0.1); }

    const camOffset = (p.px / W - 0.5) * -24;

    // 层 1：蓝天梯度与远景像素白云
    for (let y = 0; y < H; y += 16) {
      const k = Math.floor(y / 32);
      const cols = ['#5aa5e8', '#75baf0', '#96cff7', '#b8e2fc', '#9dd1e8', '#7ab5cc', '#5c94ab', '#3f6e82', '#2b4f61'];
      px(0, y, W, 16, cols[Math.min(cols.length - 1, k)]);
    }
    [[60, 44, 62, 16], [240, 34, 84, 18], [390, 52, 66, 14]].forEach(([cx, cy, cw, ch]) => {
      px(cx + camOffset * 0.2, cy, cw, ch, '#f5fbff');
      px(cx + 8 + camOffset * 0.2, cy - 6, cw - 16, 8, '#ffffff');
    });

    // 层 2：远山与环形巨石遗迹瀑布
    const farX = camOffset * 0.35;
    for (let x = 0; x < W; x += 4) {
      const mh = 86 + Math.sin((x - farX) * 0.022) * 28 + Math.cos((x - farX) * 0.05) * 12;
      px(x, mh, 4, H - mh, '#5a94a8');
    }
    // 远景环形巨石遗迹 + 瀑布
    ctx.strokeStyle = '#7e9199'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(308 + farX, 62, 22, 0, Math.PI * 2); ctx.stroke();
    const wfS = Math.floor(steppedT * 10) % 8;
    px(298 + farX, 76, 20, 120, '#5ecdf2');
    px(220 + farX, 118, 22, 140, '#5ecdf2');
    for (let k = 0; k < 3; k++) {
      px(301 + k * 6 + farX, 76 + ((wfS + k * 2) % 8), 2, 110, '#e6faff');
      px(223 + k * 6 + farX, 118 + ((wfS + k * 2) % 8), 2, 130, '#e6faff');
    }
    // 中景远方石拱桥
    px(176 + camOffset * 0.55, 210, 138, 12, '#62788a');

    // 层 3：两侧精细岩石悬崖平台 + 绿草顶 + 垂挂绿藤
    // 左悬崖
    px(0, 162, 180, 108, '#5c4b44');
    px(0, 162, 180, 10, '#62ad44');
    px(0, 170, 180, 4, '#3f782e');
    for (let ry = 176; ry < H; ry += 12) for (let rx = 4; rx < 172; rx += 18) px(rx + (ry % 24 ? 6 : 0), ry, 14, 9, '#78635a');
    // 起点蓝色传送碑与红旗
    px(24, 132, 22, 30, '#7c8d9e'); px(30, 140, 10, 12, '#5cf2ff');
    drawGlow(35, 146, 22, 'rgba(92,242,255,0.34)');
    px(34, 106, 2, 26, '#69442a'); px(36, 108, 18, 10, '#d93832');

    // 右悬崖 + 木矿架 + 尖刺 + 紫水晶
    px(310, 146, 170, 124, '#5c4b44');
    px(310, 146, 170, 10, '#62ad44');
    px(310, 154, 170, 4, '#3f782e');
    for (let ry = 160; ry < H; ry += 12) for (let rx = 316; rx < W; rx += 18) px(rx + (ry % 24 ? 6 : 0), ry, 14, 9, '#78635a');
    // 垂挂绿藤
    [[166, 174, 34], [148, 174, 22], [322, 158, 38], [344, 158, 26]].forEach(([vx, vy, vh]) => px(vx, vy, 4, vh, '#3d8c38'));
    // 木箱与木矿井架
    px(382, 124, 22, 22, '#8c5a34'); px(384, 126, 18, 18, '#b07646');
    px(412, 74, 6, 72, '#5e3c22'); px(468, 74, 6, 72, '#5e3c22'); px(406, 70, 72, 8, '#754c2c');
    // 紫水晶祭坛
    const cBob = Math.round(Math.sin(steppedT * 4) * 3);
    drawGlow(444, 118 + cBob, 26, 'rgba(199,125,255,0.42)');
    px(438, 108 + cBob, 12, 20, '#c875ff'); px(441, 111 + cBob, 6, 14, '#f0d4ff');

    // 滑轨缆绳 + 移动滑轨木箱
    px(178, 192, 134, 3, '#3c424d');
    const cx = Math.round(p.cartX);
    px(cx - 28, 184, 56, 16, '#3b2416');
    px(cx - 26, 186, 52, 12, '#a36838');
    px(cx - 24, 187, 48, 3, '#d49a56');

    // 记忆碎片（金色光片）收集
    p.coinItems.forEach((c, idx) => {
      if (c.got) return;
      const b = Math.round(Math.sin(steppedT * 4.5 + idx) * 3);
      const cw = (frameCount + idx) % 4 === 0 ? 4 : 10;
      px(c.x - cw / 2 - 1, c.y + b - 6, cw + 2, 12, '#4a2e0d');
      px(c.x - cw / 2, c.y + b - 5, cw, 10, '#ffd54a');
      px(c.x - cw / 4, c.y + b - 3, Math.max(2, cw / 2), 4, '#fff6bd');
      if (Math.hypot(p.px - c.x, (p.py - 16) - c.y) < 18) {
        c.got = true; p.coins += 1;
        const cEl = document.getElementById('plat-coins');
        if (cEl) cEl.textContent = String(p.coins);
        beep(840, 0.06);
      }
    });
    if (!p.crystalGot && p.px > 422) {
      p.crystalGot = true;
      const gEl = document.getElementById('plat-crystal-state');
      if (gEl) gEl.textContent = '◆ 峡谷水晶：已点亮 ✓';
      beep(980, 0.14);
    }

    // 角色与生态精灵
    blit('boar', 132, 162, 'idle', frameCount, 'right', 0.72);
    blit('shroom', 346, 146, 'idle', frameCount + 1, 'left', 0.68);
    blit('bee', 396, 98 + Math.round(Math.sin(steppedT * 5) * 6), 'idle', frameCount, 'left', 0.62);
    const rAnim = !p.onGround ? 'jump' : (Math.abs(p.vx) > 1 ? 'walk' : 'idle');
    blit('runner', p.px, p.py, rAnim, frameCount, p.facing, 1.0);

    // 进度条与剧情节点更新
    const pct = Math.max(8, Math.min(100, Math.round((p.px / 445) * 100)));
    const pFill = document.getElementById('plat-prog-fill');
    if (pFill) pFill.style.width = pct + '%';
    const nodeIdx = p.px < 176 ? 0 : (p.px < 312 ? 1 : 2);
    if (nodeIdx !== p.activeNode) {
      p.activeNode = nodeIdx;
      const nd = CFG.modes.platform.nodes[nodeIdx];
      document.getElementById('plat-node-title').textContent = nd.title;
      document.getElementById('plat-node-text').textContent = nd.text;
    }
  }

  // =====================================================================
  // 第三幕：水晶尖塔（480x270 6 层视差史诗开放世界横卷）
  // =====================================================================
  function renderOpenWorld2D(steppedT, dt, frameCount) {
    state.ow.panX += (state.ow.targetPanX - state.ow.panX) * (state.reducedMotion ? 1 : Math.min(1, dt * 6));
    const pan = state.ow.panX;

    // 层 1：黄昏晚霞天空梯度 + 浅白巨月 + 发光夕阳 + 晚霞像素云海
    const skyBands = ['#4c578a', '#706b9e', '#9c7ea8', '#cc96ab', '#ebb0a4', '#fad1ab'];
    skyBands.forEach((col, i) => px(0, i * 24, W, 24, col));
    // 浅白巨月 & 夕阳
    ctx.fillStyle = 'rgba(235, 240, 255, 0.45)';
    ctx.beginPath(); ctx.arc(386 + pan * 8, 42, 24, 0, Math.PI * 2); ctx.fill();
    drawGlow(424 + pan * 10, 92, 44, 'rgba(255, 232, 166, 0.85)');
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath(); ctx.arc(424 + pan * 10, 92, 11, 0, Math.PI * 2); ctx.fill();
    [[40, 52, 86, 14], [190, 44, 96, 16], [310, 62, 74, 12]].forEach(([cx, cy, cw, ch]) => {
      px(cx + pan * 12, cy, cw, ch, '#f7d4d8');
      px(cx + 10 + pan * 12, cy - 5, cw - 20, 7, '#fff0ec');
    });

    // 层 2：北方多峰积雪山脉 + 峰顶青色水晶尖塔与光环
    const mX = pan * 22;
    const drawPeak = (cx, baseY, halfW, h, snowRatio) => {
      for (let r = 0; r < h; r++) {
        const w = Math.max(2, Math.round((r / h) * halfW * 2));
        const isSnow = r < h * snowRatio;
        px(cx - w / 2 + mX, baseY - h + r, w, 1, isSnow ? (r % 5 === 0 ? '#dce8f7' : '#f7fbff') : '#556c85');
      }
    };
    drawPeak(140, 146, 56, 74, 0.48);
    drawPeak(196, 148, 72, 96, 0.52);
    drawPeak(256, 148, 48, 62, 0.42);
    // 峰顶水晶尖塔 + 青色光环
    drawGlow(196 + mX, 50, 24, 'rgba(92, 245, 255, 0.55)');
    px(193 + mX, 40, 6, 14, '#7af7ff'); px(195 + mX, 42, 2, 10, '#ffffff');
    ctx.strokeStyle = 'rgba(130, 248, 255, 0.78)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(196 + mX, 52, 22, 5, 0, 0, Math.PI * 2); ctx.stroke();

    // 层 3：右侧海岸悬崖多塔城堡 + 海湾夕阳波光
    const cX = pan * 32;
    px(0, 144, W, 126, '#2a84b5');
    // 夕阳海面金色波光
    for (let wy = 148; wy < 210; wy += 6) {
      px(360 + cX + Math.sin(steppedT * 3 + wy) * 4, wy, 56 - (wy - 148) * 0.4, 2, '#ffe199');
    }
    // 海岸悬崖与白墙红顶城堡
    px(330 + cX, 116, 150, 42, '#5c6875');
    px(330 + cX, 114, 150, 5, '#4c874a');
    px(352 + cX, 92, 86, 24, '#dfd8cc');
    [[356, 76, 12, 24], [386, 68, 16, 32], [418, 78, 12, 22]].forEach(([tx, ty, tw, th]) => {
      px(tx + cX, ty, tw, th, '#ebe5da');
      for (let r = 0; r < 10; r++) px(tx + cX + tw / 2 - r * 0.75, ty - 10 + r, r * 1.5, 1, '#b83d3d');
    });

    // 层 4：中景风车农田 + 跨河石桥 + 河谷瀑布与水晶古拱门
    const midX = pan * 44;
    px(80 + midX, 134, 178, 56, '#4f8a43');
    px(142 + midX, 154, 48, 18, '#d9b14c'); // 金黄农田
    // 旋转风车
    px(174 + midX, 124, 14, 24, '#dfd5c3');
    ctx.save(); ctx.translate(181 + midX, 126); ctx.rotate(-steppedT * 1.1);
    ctx.fillStyle = '#f2e8d4';
    ctx.fillRect(-16, -2, 32, 4); ctx.fillRect(-2, -16, 4, 32);
    ctx.restore();
    // 跨河石桥
    px(252 + midX, 148, 74, 9, '#9c9aa0');
    // 河谷瀑布与青色水晶古拱门
    const wfS = Math.floor(steppedT * 8) % 6;
    px(224 + midX, 174, 26, 44, '#5ecdf2');
    for (let k = 0; k < 3; k++) px(228 + k * 7 + midX, 174 + ((wfS + k * 2) % 6), 2, 36, '#e6faff');
    px(304 + midX, 176, 86, 36, '#4a8544');
    ctx.strokeStyle = '#aba69e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(342 + midX, 182, 18, Math.PI, 0); ctx.stroke();
    drawGlow(342 + midX, 176, 22, 'rgba(92, 245, 255, 0.55)');
    px(338 + midX, 168, 8, 16, '#6bf5ff');

    // 层 5：前景红枫古树、废墟石柱、伏卧小狐狸与背影旅者！
    const fgX = pan * 62;
    px(-20 + fgX, 182, 256, 88, '#4e8a3f');
    px(-20 + fgX, 178, 256, 8, '#74b552');
    // 废墟石柱
    px(54 + fgX, 118, 22, 68, '#9e9a92'); px(58 + fgX, 122, 14, 60, '#bdb8af');
    px(88 + fgX, 136, 18, 50, '#9e9a92');
    // 茂密红枫古树（左上方）
    drawPixelTree2D(28 + fgX, 128, 1.9, ['#7d1f1d', '#b83828', '#e36e30', '#f7ae48']);
    // 伏卧橘红小狐狸 + 背影旅者（行囊睡袋+酒红金纹长披风）
    blit('fox', 46 + fgX, 198, 'idle', frameCount + 1, 'right', 0.72);
    blit('travelerBack', 168 + fgX, 204, 'idle', frameCount, 'up', 1.28);

    // 飘落像素红枫叶
    const leafCols = ['#d94632', '#eb7a34', '#f5b845'];
    for (let i = 0; i < 24; i++) {
      const fr = (steppedT * 0.24 + i * 0.19) % 1;
      const lx = ((i * 37 + fr * 180 + Math.sin(steppedT * 2 + i) * 14) % (W + 40)) - 20;
      const ly = fr * H;
      px(lx, ly, 4, 3, leafCols[i % 3]);
    }

    // 同步圆形雷达指针
    const arrow = document.getElementById('ow-radar-arrow');
    if (arrow) arrow.setAttribute('transform', `rotate(${Math.round(-pan * 38)} 50 50)`);
  }

  // ====== 故事对话与交互控制 ======
  function selectRpgNpc(npcId, moveHero = true) {
    const hs = CFG.modes.rpg.hotspots.find((h) => h.id === npcId) || CFG.modes.rpg.hotspots[0];
    state.rpg.activeNpcId = hs.id;
    if (moveHero && state.rpg.npcPos[hs.id]) {
      const [nx, ny] = state.rpg.npcPos[hs.id];
      state.rpg.heroX = nx + (nx < 240 ? 28 : -28);
      state.rpg.heroY = ny + 14;
      state.rpg.facing = nx < state.rpg.heroX ? 'left' : 'right';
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
            const pEl = document.getElementById('rpg-quest-prog');
            if (pEl) pEl.textContent = `已探索线索：${state.rpg.solved.size} / 3${state.rpg.solved.size === 3 ? ' · 本幕线索已齐备！' : ''}`;
            const bEl = document.getElementById('rpg-clue-badge');
            if (bEl) bEl.textContent = `故事线索：${state.rpg.solved.size} / 3`;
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

  function selectOpenWorldLandmark(idx) {
    const list = CFG.modes.openworld.landmarks;
    state.ow.landmarkIdx = (idx + list.length) % list.length;
    const lm = list[state.ow.landmarkIdx];
    const panMap = [0.35, -0.15, -0.65];
    state.ow.targetPanX = panMap[state.ow.landmarkIdx] || 0;
    document.getElementById('ow-c-mid').textContent = `◆ N · ${lm.name}`;
    document.getElementById('ow-chap-title').textContent = lm.chapter;
    document.getElementById('ow-chap-text').textContent = lm.summary;
    beep(620, 0.06);
  }

  function switchMode(modeId) {
    state.mode = modeId;
    document.body.className = `mode-${modeId}`;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === modeId));
    if (modeId === 'rpg') {
      state.rpg.heroX = 238; state.rpg.heroY = 152; state.rpg.facing = 'up';
      selectRpgNpc(state.rpg.activeNpcId, false);
    } else if (modeId === 'openworld') {
      const bar = document.getElementById('ow-landmarks-bar');
      bar.innerHTML = CFG.modes.openworld.landmarks
        .map((lm, i) => `<button class="px-btn" data-ow-lm="${i}">${i + 1}. ${lm.name}</button>`)
        .join('');
      bar.querySelectorAll('[data-ow-lm]').forEach((b) => b.addEventListener('click', () => selectOpenWorldLandmark(Number(b.dataset.owLm))));
      selectOpenWorldLandmark(state.ow.landmarkIdx);
    }
  }

  // 事件绑定
  document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));
  document.querySelectorAll('[data-rpg-npc]').forEach((b) => b.addEventListener('click', () => selectRpgNpc(b.dataset.rpgNpc, true)));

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

  // 开放世界鼠标左右拖拽视差平移
  cv.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'openworld') return;
    state.ow.dragging = true; state.ow.lastX = e.clientX;
  });
  window.addEventListener('pointermove', (e) => {
    if (!state.ow.dragging || state.mode !== 'openworld') return;
    const dx = e.clientX - state.ow.lastX; state.ow.lastX = e.clientX;
    state.ow.targetPanX = Math.max(-0.85, Math.min(0.85, state.ow.targetPanX + dx * 0.0025));
  });
  window.addEventListener('pointerup', () => { state.ow.dragging = false; });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || e.key === 'ArrowLeft') state.keys.left = true;
    if (k === 'd' || e.key === 'ArrowRight') state.keys.right = true;
    if (k === 'w' || e.key === 'ArrowUp') state.keys.up = true;
    if (k === 's' || e.key === 'ArrowDown') state.keys.down = true;
    if (state.mode === 'platform' && (k === ' ' || k === 'w' || e.key === 'ArrowUp')) {
      e.preventDefault();
      if (state.plat.jumpsLeft > 0) { state.plat.vy = -225; state.plat.jumpsLeft -= 1; state.plat.onGround = false; beep(620, 0.05); }
    }
    if (state.mode === 'platform' && k === 'r') { state.plat.px = 86; state.plat.py = 158; state.plat.vy = 0; }
    if (state.mode === 'rpg' && k === 'e') {
      const ids = CFG.modes.rpg.hotspots.map((h) => h.id);
      selectRpgNpc(ids[(ids.indexOf(state.rpg.activeNpcId) + 1) % ids.length], true);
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

  // 定格主循环
  let lastMs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    if (!state.reducedMotion) state.simTime += dt;

    const fps = state.reducedMotion ? 1 : (state.stopMotion ? 8 : 60);
    const frameCount = Math.floor(state.simTime * (fps >= 60 ? 12 : fps));
    const steppedT = fps >= 60 ? state.simTime : Math.floor(state.simTime * fps) / fps;

    if (state.mode === 'rpg') renderRpg2D(steppedT, dt, frameCount);
    else if (state.mode === 'platform') renderPlatform2D(steppedT, dt, frameCount);
    else renderOpenWorld2D(steppedT, dt, frameCount);

    requestAnimationFrame(tick);
  }

  switchMode(state.mode);
  requestAnimationFrame(tick);
  window.__pixelStory2D = { state, switchMode, selectRpgNpc, selectOpenWorldLandmark };
})();
