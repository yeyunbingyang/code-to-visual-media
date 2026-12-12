/* Song-dynasty Gongbi (工笔淡彩) HD Texture & 2.5D Hand-Inked Sprite Library */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  function finishTex(T, canvas, repX = 1, repY = 1) {
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = 8;
    return tex;
  }

  function loadDataUriTexture(T, dataUri, repX = 1, repY = 1, flipX = false) {
    const tex = new T.Texture();
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = repX > 1 || flipX ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    tex.wrapT = repY > 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    tex.repeat.set(flipX ? -repX : repX, repY);
    if (flipX) tex.offset.x = 1;
    tex.anisotropy = 8;
    const img = new Image();
    img.onload = () => {
      tex.image = img;
      tex.needsUpdate = true;
    };
    img.src = dataUri;
    return tex;
  }

  // Deterministic pseudo-random for consistent Gongbi hand-drawn tremor
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Rice-paper watercolor wash + fiber grain base
  function paintPaperGrain(ctx, w, h, seed = 42, strength = 0.08) {
    const rnd = mulberry32(seed);
    for (let i = 0; i < 650; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 10 + rnd() * 38;
      ctx.fillStyle = rnd() > 0.5
        ? `rgba(255,248,232,${(strength * 0.45 * rnd()).toFixed(3)})`
        : `rgba(72,56,42,${(strength * 0.35 * rnd()).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 360; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const len = 6 + rnd() * 20;
      const ang = rnd() * Math.PI;
      ctx.strokeStyle = `rgba(92,76,58,${(strength * 0.5 * rnd()).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  // 1. Song-dynasty cylindrical roof tiles (Uses HD AI Gongbi asset if bundled!)
  function createRoofTileTexture(T, repX = 4, repY = 3) {
    const bundle = global.SONG_CITY_ASSETS;
    if (bundle && bundle.roofTiles) {
      return loadDataUriTexture(T, bundle.roofTiles, repX, repY, false);
    }
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#4c5052';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 16, cw = 512 / cols, rows = 20, rh = 512 / rows;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0.0, '#2c3032');
      g.addColorStop(0.28, '#585d5f');
      g.addColorStop(0.55, '#6a7072');
      g.addColorStop(0.85, '#3b3f41');
      g.addColorStop(1.0, '#222628');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, cw, 512);
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        ctx.strokeStyle = 'rgba(22,24,26,0.68)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x + cw * 0.5, y + rh * 0.72, cw * 0.44, 0.14 * Math.PI, 0.86 * Math.PI);
        ctx.stroke();
      }
    }
    paintPaperGrain(ctx, 512, 512, 101, 0.10);
    return finishTex(T, c, repX, repY);
  }

  // 2. Weathered Song-dynasty grey-beige fortress wall bricks (手绘青砖城墙)
  function createBrickTexture(T, repX = 4, repY = 2, tone = '#b9b2a4') {
    const [c, ctx] = makeCanvas(512, 512);
    const rnd = mulberry32(202);
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 20, rh = 512 / rows, bw = 64;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const offset = (r % 2) * (bw * 0.5);
      for (let x = -bw; x < 512 + bw; x += bw) {
        const v = (rnd() - 0.5) * 26;
        const warm = (rnd() - 0.5) * 10;
        const cr = Math.min(242, Math.max(125, 186 + v + warm));
        const cg = Math.min(236, Math.max(120, 179 + v));
        const cb = Math.min(224, Math.max(112, 165 + v - warm * 0.5));
        ctx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
        ctx.fillRect(x + offset + 1.5, y + 1.5, bw - 3, rh - 3);
        // Subtle Gongbi watercolor edge wash inside brick
        ctx.fillStyle = `rgba(66,54,42,${(0.05 + rnd() * 0.08).toFixed(3)})`;
        ctx.fillRect(x + offset + 1.5, y + rh - 5.5, bw - 3, 4);
      }
    }
    // Hand-inked mortar lines with subtle organic tremor
    ctx.strokeStyle = 'rgba(72,62,50,0.42)';
    ctx.lineWidth = 1.4;
    for (let r = 0; r <= rows; r++) {
      const y = r * rh;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 16; x <= 512; x += 16) {
        ctx.lineTo(x, y + (rnd() - 0.5) * 1.1);
      }
      ctx.stroke();
    }
    // Subtle weathering & rain streaks at bottom
    const weatherGrad = ctx.createLinearGradient(0, 320, 0, 512);
    weatherGrad.addColorStop(0, 'rgba(78,72,56,0)');
    weatherGrad.addColorStop(1, 'rgba(78,72,56,0.22)');
    ctx.fillStyle = weatherGrad;
    ctx.fillRect(0, 320, 512, 192);
    paintPaperGrain(ctx, 512, 512, 203, 0.11);
    return finishTex(T, c, repX, repY);
  }

  // 3. Palace courtyard warm flagstone paving (官署广场青石板)
  function createFlagstoneTexture(T, repX = 6, repY = 6) {
    const [c, ctx] = makeCanvas(512, 512);
    const rnd = mulberry32(303);
    ctx.fillStyle = '#d3cab9';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 8, rows = 8, cw = 512 / cols, ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw + (r % 2 ? cw * 0.5 : 0);
        const y = r * ch;
        const d = (rnd() - 0.5) * 18;
        ctx.fillStyle = `rgb(${(211 + d) | 0},${(202 + d) | 0},${(186 + d) | 0})`;
        ctx.fillRect((x % 512) + 1.5, y + 1.5, cw - 3, ch - 3);
        ctx.strokeStyle = 'rgba(84,74,60,0.44)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect((x % 512) + 1.2, y + 1.2, cw - 2.4, ch - 2.4);
        // Subtle bevel highlight on top-left slab edge
        ctx.strokeStyle = 'rgba(252,246,232,0.42)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo((x % 512) + 3, y + ch - 4);
        ctx.lineTo((x % 512) + 3, y + 3);
        ctx.lineTo((x % 512) + cw - 4, y + 3);
        ctx.stroke();
      }
    }
    paintPaperGrain(ctx, 512, 512, 304, 0.12);
    return finishTex(T, c, repX, repY);
  }

  // 4. Warm earth market road with Gongbi watercolor washes (市井夯土街面)
  function createEarthRoadTexture(T, repX = 5, repY = 5) {
    const [c, ctx] = makeCanvas(512, 512);
    const rnd = mulberry32(404);
    ctx.fillStyle = '#d4c19c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 512, y = rnd() * 512;
      const rx = 14 + rnd() * 44, ry = 8 + rnd() * 24;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(176,144,98,0.12)' : 'rgba(238,225,194,0.14)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate pebble specks
    for (let i = 0; i < 280; i++) {
      ctx.fillStyle = 'rgba(104,84,58,0.22)';
      ctx.fillRect(rnd() * 512, rnd() * 512, 2.2, 1.8);
    }
    paintPaperGrain(ctx, 512, 512, 405, 0.13);
    return finishTex(T, c, repX, repY);
  }

  // 5. Traditional thatched straw roof (工笔手绘茅草棚顶)
  function createThatchTexture(T, repX = 2, repY = 2) {
    const [c, ctx] = makeCanvas(512, 512);
    const rnd = mulberry32(505);
    ctx.fillStyle = '#c59d60';
    ctx.fillRect(0, 0, 512, 512);
    // Layered horizontal tiers of bundled reeds
    for (let tier = 0; tier < 8; tier++) {
      const ty = tier * 64;
      const grad = ctx.createLinearGradient(0, ty, 0, ty + 64);
      grad.addColorStop(0, '#a67d42');
      grad.addColorStop(0.35, '#cfa86c');
      grad.addColorStop(0.85, '#b88d4e');
      grad.addColorStop(1, '#7a592d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, ty, 512, 64);
    }
    // Hand-inked vertical reed strokes
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * 512, y = rnd() * 512;
      const len = 18 + rnd() * 44;
      ctx.strokeStyle = rnd() > 0.38
        ? `rgba(82,58,28,${(0.28 + rnd() * 0.35).toFixed(2)})`
        : `rgba(242,216,158,${(0.35 + rnd() * 0.35).toFixed(2)})`;
      ctx.lineWidth = 1.0 + rnd() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 4, y + len);
      ctx.stroke();
    }
    paintPaperGrain(ctx, 512, 512, 506, 0.10);
    return finishTex(T, c, repX, repY);
  }

  // 6. Vermilion palace wooden lattice doors with brass studs & ink linework
  function createLatticeDoorTexture(T, repX = 2, repY = 1) {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#8b2f24';
    ctx.fillRect(0, 0, 512, 512);
    // Upper cream rice-paper lattice window panels (格扇窗)
    ctx.fillStyle = '#e7dcc5';
    ctx.fillRect(22, 22, 468, 250);
    ctx.strokeStyle = '#7e261c';
    ctx.lineWidth = 9;
    ctx.strokeRect(22, 22, 468, 250);
    // Fine ink-outlined lattice muntins
    ctx.strokeStyle = '#8d2e22';
    ctx.lineWidth = 5;
    for (let x = 58; x < 480; x += 38) {
      ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, 272); ctx.stroke();
    }
    for (let y = 58; y < 270; y += 36) {
      ctx.beginPath(); ctx.moveTo(22, y); ctx.lineTo(490, y); ctx.stroke();
    }
    // Lower vermilion carved panel (裙板) with golden brass door studs (门钉) & knockers (铺首)
    ctx.fillStyle = '#7a251c';
    ctx.fillRect(24, 290, 464, 200);
    ctx.strokeStyle = '#3c1510';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 290, 464, 200);
    ctx.strokeStyle = '#c89e48';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(40, 304, 206, 172);
    ctx.strokeRect(266, 304, 206, 172);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const sx = 66 + col * 54;
        const sy = 326 + row * 38;
        ctx.fillStyle = '#d8ae52';
        ctx.beginPath();
        ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4a2c12';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    paintPaperGrain(ctx, 512, 512, 606, 0.09);
    return finishTex(T, c, repX, repY);
  }

  // 7. Calligraphy Plaque ("宣平门" / "茶")
  function createPlaqueTexture(T, text, opts = {}) {
    const vertical = !!opts.vertical;
    const [c, ctx] = makeCanvas(vertical ? 128 : 256, vertical ? 256 : 128);
    ctx.fillStyle = opts.bg || '#e8e0cf';
    ctx.fillRect(0, 0, c.width, c.height);
    paintPaperGrain(ctx, c.width, c.height, 707, 0.14);
    ctx.strokeStyle = opts.border || '#4a4339';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
    ctx.strokeStyle = 'rgba(74,67,57,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
    ctx.fillStyle = opts.ink || '#1f1c18';
    ctx.font = `700 ${opts.fontSize || 52}px "Songti SC","SimSun","Noto Serif CJK SC",Georgia,serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (vertical) {
      const chars = text.split('');
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, c.width / 2, (c.height / (chars.length + 1)) * (idx + 1));
      });
    } else {
      ctx.fillText(text, c.width / 2, c.height / 2 + 2);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // 8. Carved Stone Guardian Lion (Uses HD AI Gongbi transparent PNG if bundled!)
  function createStoneLionSprite(T, flip = false) {
    const bundle = global.SONG_CITY_ASSETS;
    if (bundle && bundle.stoneLion) {
      return loadDataUriTexture(T, bundle.stoneLion, 1, 1, flip);
    }
    const [c, ctx] = makeCanvas(256, 256);
    if (flip) { ctx.translate(256, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = '#ddd6c7';
    ctx.strokeStyle = '#52493f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(40, 232); ctx.lineTo(216, 232); ctx.lineTo(196, 178); ctx.lineTo(60, 178); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e7e0d2';
    ctx.beginPath(); ctx.ellipse(128, 134, 46, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(118, 86, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // 9. Hand-painted Gongbi Autumn Maple & Osmanthus Courtyard Trees (工笔夹叶古树 512x512)
  function createTreeSprite(T, variant = 'autumn') {
    const [c, ctx] = makeCanvas(512, 512);
    const rnd = mulberry32(variant === 'autumn' ? 808 : 909);

    // Gnarled ink-outlined trunk & main boughs
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#5a4332';
    ctx.strokeStyle = '#2c2018';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(234, 496);
    ctx.quadraticCurveTo(242, 410, 246, 326);
    ctx.lineTo(272, 326);
    ctx.quadraticCurveTo(274, 412, 286, 496);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spreading upper branches
    const branches = [
      [256, 336, 172, 252, 12],
      [258, 336, 344, 244, 11],
      [256, 324, 254, 198, 10],
      [196, 278, 134, 214, 7],
      [318, 272, 386, 218, 7]
    ];
    branches.forEach(([x0, y0, x1, y1, lw]) => {
      ctx.strokeStyle = '#4e3929';
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = '#2a1e16';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x0 - lw * 0.4, y0); ctx.lineTo(x1 - lw * 0.3, y1); ctx.stroke();
    });

    const palette = variant === 'autumn'
      ? ['#98361c', '#b94c22', '#d26b2a', '#df8c34', '#e8aa46', '#7b2a17']
      : ['#4b5e3c', '#5e7348', '#738856', '#8a9c64', '#3f5033', '#c87236'];

    // Soft under-foliage canopy volume
    const canopyCenters = [
      [256, 176, 108], [164, 216, 84], [348, 212, 86],
      [212, 128, 76], [304, 134, 74], [258, 238, 78],
      [130, 260, 56], [382, 258, 56]
    ];
    canopyCenters.forEach(([cx, cy, rad]) => {
      // Cluster of 45 individual Gongbi ink-rimmed leaf strokes per cloud
      for (let i = 0; i < 48; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = Math.sqrt(rnd()) * rad;
        const lx = cx + Math.cos(ang) * dist;
        const ly = cy + Math.sin(ang) * dist * 0.78;
        const size = 9 + rnd() * 14;
        const colIdx = variant === 'autumn'
          ? Math.floor(rnd() * palette.length)
          : (rnd() > 0.90 ? 5 : Math.floor(rnd() * 5));
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = palette[colIdx];
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(42,30,22,0.52)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    });

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // 10. Soft Dappled Tree-Leaf Shadow Decal (树冠斑驳投影)
  function createDappledShadowTexture(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const rnd = mulberry32(1010);
    for (let i = 0; i < 85; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * 96;
      const x = 128 + Math.cos(ang) * dist;
      const y = 128 + Math.sin(ang) * dist * 0.85;
      const r = 10 + rnd() * 20;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(46,40,32,0.22)');
      g.addColorStop(1, 'rgba(46,40,32,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // 11. Hi-Res Gongbi Miniature Song-Dynasty Characters (256x384, 4-frame 8fps animation)
  function createCharacterSprite(T, kind, frame = 0) {
    const [c, ctx] = makeCanvas(256, 384);
    const step = (frame % 2 === 0 ? 1 : -1) * 5;
    const bob = frame % 2 === 0 ? 0 : -4;
    const ink = '#282019';

    // Soft ink-wash ground contact shadow
    ctx.fillStyle = 'rgba(42,34,26,0.24)';
    ctx.beginPath();
    ctx.ellipse(128, 362, 46, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (kind === 'official-bow') {
      // Bowing Indigo-Blue Official (宋制青蓝公服拱手作揖)
      const bowExtra = Math.sin(frame * Math.PI * 0.5) * 6;
      // Boots & lower hem
      ctx.fillStyle = '#2d2925';
      ctx.fillRect(88, 344, 24, 18);
      ctx.fillRect(118, 344, 24, 18);
      ctx.fillStyle = '#ece3d0';
      ctx.fillRect(88, 356, 24, 6);
      ctx.fillRect(118, 356, 24, 6);
      // Flowing indigo-blue silk Gongfu robe (bent forward gracefully)
      const g = ctx.createLinearGradient(76, 170, 184, 346);
      g.addColorStop(0, '#4f7396');
      g.addColorStop(0.5, '#3b5a78');
      g.addColorStop(1, '#2a4158');
      ctx.fillStyle = g;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(82, 346);
      ctx.quadraticCurveTo(74, 248, 94, 174 + bowExtra);
      ctx.quadraticCurveTo(132, 148 + bowExtra, 176, 176 + bowExtra);
      ctx.quadraticCurveTo(186, 224 + bowExtra, 152, 248 + bowExtra);
      ctx.lineTo(148, 346);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gongbi robe drapery ink folds
      ctx.strokeStyle = 'rgba(24,36,48,0.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(104, 212 + bowExtra); ctx.quadraticCurveTo(100, 278, 98, 340);
      ctx.moveTo(126, 224 + bowExtra); ctx.quadraticCurveTo(124, 282, 122, 340);
      ctx.stroke();
      // Clasped wide sleeves (拱手宽袖)
      ctx.fillStyle = '#476b8c';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(174, 206 + bowExtra, 26, 20, 0.35, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Belt jade clasp
      ctx.strokeStyle = '#c8a458';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(86, 250 + bowExtra); ctx.lineTo(148, 254 + bowExtra); ctx.stroke();
      // Bowed head & black winged Futou hat (展脚幞头)
      ctx.fillStyle = '#e6c5a3';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(174, 158 + bowExtra, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#201e1c';
      ctx.beginPath(); ctx.ellipse(166, 144 + bowExtra, 22, 14, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#181614';
      ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(132, 150 + bowExtra); ctx.lineTo(194, 126 + bowExtra); ctx.stroke();
    } else if (kind === 'official-green') {
      // Greeting Jade-Green Official (宋制绿袍公服)
      ctx.fillStyle = '#2b2724';
      ctx.fillRect(102, 344, 22, 18);
      ctx.fillRect(132, 344, 22, 18);
      const g = ctx.createLinearGradient(88, 156, 168, 348);
      g.addColorStop(0, '#5a9a76');
      g.addColorStop(0.55, '#427e5c');
      g.addColorStop(1, '#2f5e44');
      ctx.fillStyle = g;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(92, 348);
      ctx.lineTo(96, 164 + bob);
      ctx.quadraticCurveTo(128, 144 + bob, 160, 164 + bob);
      ctx.lineTo(164, 348);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Wide folded sleeves in front
      ctx.fillStyle = '#4e8e6a';
      ctx.beginPath();
      ctx.roundRect(86, 198 + bob, 84, 46, 16);
      ctx.fill(); ctx.stroke();
      // Gongbi vertical robe folds & belt
      ctx.strokeStyle = 'rgba(26,52,36,0.52)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(114, 246 + bob); ctx.lineTo(110, 344);
      ctx.moveTo(142, 246 + bob); ctx.lineTo(146, 344);
      ctx.stroke();
      ctx.fillStyle = '#3c2b1e';
      ctx.fillRect(94, 232 + bob, 68, 10);
      ctx.fillStyle = '#d4af58';
      ctx.fillRect(120, 232 + bob, 16, 10);
      // Head & Futou hat
      ctx.fillStyle = '#e6c5a3';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(128, 128 + bob, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#201e1c';
      ctx.beginPath(); ctx.roundRect(108, 96 + bob, 40, 26, 8); ctx.fill();
      ctx.strokeStyle = '#181614';
      ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(70, 108 + bob); ctx.lineTo(186, 108 + bob); ctx.stroke();
    } else if (kind === 'guard-red') {
      // Imperial Palace Guard in Vermilion Lamellar Armor + Halberd (红甲持戟甲士)
      // Boots & dark leggings
      ctx.fillStyle = '#252322';
      ctx.fillRect(102, 304, 20, 58);
      ctx.fillRect(132, 304, 20, 58);
      // Dark under-tunic skirt
      ctx.fillStyle = '#4a4642';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.5;
      ctx.fillRect(94, 262, 68, 52);
      ctx.strokeRect(94, 262, 68, 52);
      // Vermilion lamellar armor cuirass (朱红扎甲)
      const g = ctx.createLinearGradient(92, 160, 164, 270);
      g.addColorStop(0, '#b54534');
      g.addColorStop(0.5, '#963426');
      g.addColorStop(1, '#6f2218');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(92, 162, 72, 108, 12);
      ctx.fill(); ctx.stroke();
      // Lamellar horizontal plate lines & brass rivets
      ctx.strokeStyle = '#3c1812';
      ctx.lineWidth = 2;
      for (let y = 184; y <= 252; y += 16) {
        ctx.beginPath(); ctx.moveTo(94, y); ctx.lineTo(162, y); ctx.stroke();
      }
      ctx.fillStyle = '#d4af58';
      ctx.fillRect(92, 232, 72, 10);
      // Head & iron helmet (兜鍪)
      ctx.fillStyle = '#e2be99';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(128, 130, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#383635';
      ctx.beginPath(); ctx.arc(128, 120, 24, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Tall iron halberd (长戟) with crimson tassel
      ctx.strokeStyle = '#5c422c';
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(182, 358); ctx.lineTo(182, 42); ctx.stroke();
      ctx.fillStyle = '#b4bcc2';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(182, 20); ctx.lineTo(192, 62); ctx.lineTo(172, 62); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a82a20';
      ctx.beginPath(); ctx.ellipse(182, 74, 8, 14, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // Walking Song Citizens (cream / ochre / rose / indigo)
      const robeColors = {
        'citizen-cream': ['#e9e0ca', '#cfc2a6'],
        'citizen-ochre': ['#d49746', '#a8712c'],
        'citizen-rose': ['#d29190', '#a96b6a'],
        'citizen-indigo': ['#4d6e8f', '#354f6b']
      };
      const [cTop, cBot] = robeColors[kind] || ['#d49746', '#a8712c'];
      // Animated walking boots
      ctx.fillStyle = '#322d28';
      ctx.fillRect(102 + step, 338, 18, 22);
      ctx.fillRect(134 - step, 338, 18, 22);
      // Song citizen robe
      const g = ctx.createLinearGradient(96, 166, 160, 342);
      g.addColorStop(0, cTop);
      g.addColorStop(1, cBot);
      ctx.fillStyle = g;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(96, 342);
      ctx.lineTo(100, 174 + bob);
      ctx.quadraticCurveTo(128, 156 + bob, 156, 174 + bob);
      ctx.lineTo(160, 342);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Waist sash & ink robe folds
      ctx.fillStyle = 'rgba(42,32,24,0.65)';
      ctx.fillRect(98, 234 + bob, 60, 8);
      ctx.strokeStyle = 'rgba(38,28,20,0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(118, 244 + bob); ctx.lineTo(114, 336);
      ctx.moveTo(138, 244 + bob); ctx.lineTo(142, 336);
      ctx.stroke();
      // Head & Song hair bun / scarf
      ctx.fillStyle = '#e7c5a4';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(128, 138 + bob, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#282420';
      ctx.beginPath(); ctx.arc(128, 122 + bob, 16, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(128, 112 + bob, 9, 0, Math.PI * 2); ctx.fill();
    }

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // 12. Ornate Gold-Petal Crimson Palace Lantern Texture (图 1 大红金纹宫灯)
  function createLanternTexture(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#a6261a');
    g.addColorStop(0.5, '#d83a26');
    g.addColorStop(1, '#9a2218');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Vertical lantern ribs
    ctx.strokeStyle = 'rgba(72,18,12,0.55)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    // Top & bottom golden lotus-petal collar trim (金纹花瓣饰边)
    ctx.fillStyle = '#e6bd5c';
    ctx.strokeStyle = '#6c3e12';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 16, 46); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, 256); ctx.lineTo(x + 32, 256); ctx.lineTo(x + 16, 214); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    return tex;
  }

  // 13. Blue-and-White Song Market Stall Fabric Awning (图 2 宣平门左蓝白布篷)
  function createAwningStripeTexture(T) {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#4c6d8a';
    ctx.fillRect(0, 198, 256, 58);
    ctx.strokeStyle = 'rgba(60,50,40,0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    paintPaperGrain(ctx, 256, 256, 1212, 0.12);
    return finishTex(T, c, 1, 1);
  }

  // 14. Hand-Inked Autumn White-Plume Reeds & Withered Lotus (图 2 河岸秋芦苇与枯荷)
  function createAutumnReedSprite(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const rnd = mulberry32(1313);
    for (let i = 0; i < 24; i++) {
      const bx = 36 + rnd() * 184;
      const topX = bx + (rnd() - 0.5) * 68;
      const topY = 34 + rnd() * 90;
      ctx.strokeStyle = rnd() > 0.4 ? '#8a7a56' : '#6c6244';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx, 250);
      ctx.quadraticCurveTo((bx + topX) * 0.5, 160, topX, topY);
      ctx.stroke();
      // Fluffy off-white autumn reed plume (芦花)
      ctx.fillStyle = '#ece5d3';
      ctx.strokeStyle = 'rgba(92,78,58,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(topX, topY, 9, 20, (topX - bx) * 0.008, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function createWitheredLotusTexture(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const rnd = mulberry32(1414);
    for (let i = 0; i < 9; i++) {
      const x = 40 + rnd() * 176;
      const y = 40 + rnd() * 176;
      const r = 18 + rnd() * 24;
      ctx.fillStyle = rnd() > 0.35 ? '#a88a5a' : '#7c825a';
      ctx.strokeStyle = '#4e3e28';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, rnd() * Math.PI, 0.25, Math.PI * 1.95);
      ctx.fill(); ctx.stroke();
      // Radiating lotus leaf veins
      ctx.strokeStyle = 'rgba(68,52,32,0.45)';
      ctx.lineWidth = 1;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * r * 0.75, y + Math.sin(ang) * r * 0.55); ctx.stroke();
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // 15. HD-2D Original Artwork Cutout + 3D Volume/Cloth Normal Map Loader (works on HTTP & file://)
  function createHD2DCharacterTextures(T, kind) {
    const bundle = global.SONG_CITY_ASSETS;
    if (!bundle) return null;
    const keyMap = {
      'official-bow': ['hd2dOfficialBow', 'hd2dOfficialBowNormal'],
      'official-green': ['hd2dOfficialGreen', 'hd2dOfficialGreenNormal'],
      'guard-red': ['hd2dGuardRed', 'hd2dGuardRedNormal']
    };
    const keys = keyMap[kind];
    if (!keys || !bundle[keys[0]] || !bundle[keys[1]]) return null;

    const map = loadDataUriTexture(T, bundle[keys[0]], 1, 1, false);
    const normalMap = loadDataUriTexture(T, bundle[keys[1]], 1, 1, false);
    normalMap.colorSpace = T.NoColorSpace || T.LinearSRGBColorSpace;
    return { map, normalMap };
  }

  global.GONGBI_ASSETS = global.GONGBI_ART = {
    createRoofTileTexture,
    createBrickTexture,
    createBrickWallTexture: createBrickTexture,
    createFlagstoneTexture,
    createEarthRoadTexture,
    createThatchTexture,
    createLatticeDoorTexture,
    createPlaqueTexture,
    createSignTexture: createPlaqueTexture,
    createStoneLionSprite,
    createTreeSprite,
    createDappledShadowTexture,
    createLanternTexture,
    createAwningStripeTexture,
    createAutumnReedSprite,
    createWitheredLotusTexture,
    createHD2DCharacterTextures,
    createCharacterSprite
  };
})(window);
