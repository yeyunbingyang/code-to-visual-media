/* Isometric Scroll Engine · High-Craft Gongbi (工笔淡彩) Architectural Textures & 2.5D Sprite Library */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }

  function toTex(THREE, canvas, repeatX = 1, repeatY = 1, isNearest = false) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    if (isNearest) {
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
    }
    return tex;
  }

  // 1. 青灰筒瓦无缝纹理 (Traditional Chinese Cylindrical Grey Roof Tiles)
  function createRoofTileTexture(THREE, rx = 6, ry = 4) {
    const [c, p] = makeCanvas(256, 256);
    p.fillStyle = '#3f4548';
    p.fillRect(0, 0, 256, 256);
    const cols = 8, rows = 8;
    const cw = 256 / cols, rh = 256 / rows;
    for (let cx = 0; cx < cols; cx++) {
      const x = cx * cw;
      const g = p.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0, '#2a2f32');
      g.addColorStop(0.28, '#555d61');
      g.addColorStop(0.62, '#434a4e');
      g.addColorStop(1, '#25292b');
      p.fillStyle = g;
      p.fillRect(x, 0, cw, 256);
      // Horizontal overlapping tile lips
      for (let ryIdx = 0; ryIdx < rows; ryIdx++) {
        const y = ryIdx * rh;
        p.fillStyle = 'rgba(20, 23, 25, 0.42)';
        p.fillRect(x + 1, y + rh - 4, cw - 2, 4);
        p.fillStyle = 'rgba(210, 218, 222, 0.14)';
        p.fillRect(x + 3, y + 2, cw - 6, 2);
      }
    }
    return toTex(THREE, c, rx, ry);
  }

  // 2. 青砖城墙无缝纹理 (Song-Dynasty Staggered Grey Brick Masonry)
  function createBrickWallTexture(THREE, rx = 4, ry = 2) {
    const [c, p] = makeCanvas(256, 256);
    p.fillStyle = '#c4beb2';
    p.fillRect(0, 0, 256, 256);
    const rows = 16, cols = 6;
    const rh = 256 / rows, cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + offset;
        const y = r * rh;
        const shade = 168 + ((r * 17 + col * 31) & 15) - 8;
        p.fillStyle = `rgb(${shade + 4}, ${shade + 1}, ${shade - 5})`;
        p.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
        p.fillStyle = 'rgba(255,250,240,0.16)';
        p.fillRect(x + 2, y + 2, cw - 4, 2);
      }
    }
    return toTex(THREE, c, rx, ry);
  }

  // 3. 官署石板广场无缝纹理 (Courtyard Stone Flagstones)
  function createFlagstoneTexture(THREE, rx = 10, ry = 10) {
    const [c, p] = makeCanvas(256, 256);
    p.fillStyle = '#b4aa9a';
    p.fillRect(0, 0, 256, 256);
    const rows = 8, cols = 4;
    const rh = 256 / rows, cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + offset, y = r * rh;
        const v = 196 + ((r * 23 + col * 13) % 14) - 7;
        p.fillStyle = `rgb(${v + 4}, ${v}, ${v - 9})`;
        p.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      }
    }
    return toTex(THREE, c, rx, ry);
  }

  // 4. 暖土街市路面纹理 (Warm Loess Market Road)
  function createEarthRoadTexture(THREE, rx = 6, ry = 6) {
    const [c, p] = makeCanvas(256, 256);
    p.fillStyle = '#d8c298';
    p.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = (i * 73) % 256, y = (i * 137) % 256;
      p.fillStyle = i % 2 ? 'rgba(154,122,76,0.12)' : 'rgba(248,236,204,0.14)';
      p.fillRect(x, y, 6 + (i % 8), 3 + (i % 4));
    }
    return toTex(THREE, c, rx, ry);
  }

  // 5. 官署雕花朱红木格门窗纹理 (Crimson Lattice Doors & Golden Door Studs)
  function createLatticeDoorTexture(THREE, rx = 3, ry = 1) {
    const [c, p] = makeCanvas(256, 256);
    p.fillStyle = '#8b2f24';
    p.fillRect(0, 0, 256, 256);
    // Upper cream-paper mullion lattice
    p.fillStyle = '#e7dac2';
    p.fillRect(14, 18, 228, 132);
    p.strokeStyle = '#8b2f24';
    p.lineWidth = 6;
    for (let x = 14; x <= 242; x += 38) { p.beginPath(); p.moveTo(x, 18); p.lineTo(x, 150); p.stroke(); }
    for (let y = 18; y <= 150; y += 33) { p.beginPath(); p.moveTo(14, y); p.lineTo(242, y); p.stroke(); }
    // Lower solid lacquered door panels with gold studs
    p.strokeStyle = '#5c1d16'; p.lineWidth = 5;
    p.strokeRect(14, 158, 108, 84);
    p.strokeRect(134, 158, 108, 84);
    p.fillStyle = '#d6a44e';
    for (const bx of [36, 68, 100, 156, 188, 220]) {
      for (const by of [178, 200, 222]) {
        p.beginPath(); p.arc(bx, by, 4.2, 0, Math.PI * 2); p.fill();
      }
    }
    return toTex(THREE, c, rx, ry);
  }

  // 6. 茅草茶棚纹理 (Golden Thatched Roof)
  function createThatchTexture(THREE, rx = 3, ry = 2) {
    const [c, p] = makeCanvas(256, 256);
    p.fillStyle = '#c59d5e';
    p.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const x = (i * 41) % 256, y = (i * 29) % 256;
      p.strokeStyle = i % 3 === 0 ? '#8c6632' : (i % 3 === 1 ? '#dfc084' : '#a87d42');
      p.lineWidth = 2;
      p.beginPath(); p.moveTo(x, y); p.lineTo(x + ((i % 5) - 2), y + 22); p.stroke();
    }
    return toTex(THREE, c, rx, ry);
  }

  // 7. 匾额与茶幡文字贴图 (Stone Plaque "宣平门" / Tea Banner "茶")
  function createSignTexture(THREE, text, opts = {}) {
    const [c, p] = makeCanvas(opts.w || 256, opts.h || 112);
    p.fillStyle = opts.bg || '#ece5d6';
    p.fillRect(0, 0, c.width, c.height);
    p.strokeStyle = opts.border || '#544a3c';
    p.lineWidth = 8;
    p.strokeRect(4, 4, c.width - 8, c.height - 8);
    p.fillStyle = opts.ink || '#221e1a';
    p.font = `700 ${opts.fontSize || 52}px "Songti SC","Noto Serif CJK SC","STSong",Georgia,serif`;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText(text, c.width / 2, c.height / 2 + 2);
    return toTex(THREE, c);
  }

  // 8. 工笔 2.5D 石狮子立牌 (Carved Stone Guardian Lion)
  function createStoneLionSprite(THREE, flip = false) {
    const [c, p] = makeCanvas(220, 260);
    if (flip) { p.translate(220, 0); p.scale(-1, 1); }
    p.lineJoin = 'round'; p.lineCap = 'round';
    // Carved stone pedestal
    p.fillStyle = '#ddd3c0'; p.strokeStyle = '#5c5245'; p.lineWidth = 4;
    p.beginPath();
    p.moveTo(34, 240); p.lineTo(186, 240); p.lineTo(176, 174); p.lineTo(44, 174); p.closePath();
    p.fill(); p.stroke();
    p.strokeStyle = '#9b8e7a'; p.lineWidth = 2.5;
    p.strokeRect(54, 188, 112, 38);
    // Lion haunches & chest
    p.fillStyle = '#e8dfd0'; p.strokeStyle = '#564d40'; p.lineWidth = 4;
    p.beginPath();
    p.ellipse(112, 134, 52, 46, -0.1, 0, Math.PI * 2); p.fill(); p.stroke();
    // Front legs & orb
    p.beginPath(); p.roundRect(68, 126, 26, 52, 10); p.fill(); p.stroke();
    p.beginPath(); p.roundRect(116, 126, 26, 52, 10); p.fill(); p.stroke();
    p.fillStyle = '#d3c6b0'; p.beginPath(); p.arc(72, 166, 14, 0, Math.PI * 2); p.fill(); p.stroke();
    // Lion head & curly mane
    p.fillStyle = '#efe7d9';
    p.beginPath(); p.arc(96, 78, 36, 0, Math.PI * 2); p.fill(); p.stroke();
    for (let a = 0; a < 9; a++) {
      const ang = -2.2 + a * 0.55;
      p.beginPath(); p.arc(96 + Math.cos(ang) * 34, 78 + Math.sin(ang) * 30, 11, 0, Math.PI * 2); p.fill(); p.stroke();
    }
    // Eyes & snout
    p.fillStyle = '#4c4338';
    p.beginPath(); p.arc(82, 74, 4, 0, Math.PI * 2); p.arc(104, 74, 4, 0, Math.PI * 2); p.fill();
    p.beginPath(); p.arc(93, 90, 9, 0, Math.PI); p.stroke();
    return toTex(THREE, c);
  }

  // 9. 工笔秋叶树 / 桂花树立牌 (Autumn Maple / Osmanthus Courtyard Tree)
  function createTreeSprite(THREE, palette = 'autumn') {
    const [c, p] = makeCanvas(300, 340);
    // Gnarled trunk & branches
    p.strokeStyle = '#4d3a2c'; p.lineCap = 'round';
    p.lineWidth = 18;
    p.beginPath(); p.moveTo(150, 326); p.quadraticCurveTo(142, 250, 154, 185); p.stroke();
    p.lineWidth = 10;
    p.beginPath(); p.moveTo(150, 224); p.lineTo(106, 162); p.moveTo(152, 212); p.lineTo(196, 158); p.stroke();

    const cols = palette === 'autumn'
      ? ['#b84b26', '#d46c2f', '#e59a3a', '#9c3a1f', '#efc058']
      : ['#4f6b3e', '#658049', '#7d9456', '#d8a838', '#3e5732'];
    const clusters = [
      [150, 118, 66], [96, 152, 54], [202, 148, 56], [122, 92, 48],
      [182, 96, 46], [148, 162, 52], [76, 178, 36], [224, 176, 38]
    ];
    clusters.forEach(([cx, cy, r], idx) => {
      for (let i = 0; i < 24; i++) {
        const a = (i * 2.39996) + idx;
        const d = ((i % 7) / 7) * r * 0.85;
        const lx = cx + Math.cos(a) * d;
        const ly = cy + Math.sin(a) * d * 0.78;
        p.fillStyle = cols[(i + idx) % cols.length];
        p.beginPath(); p.arc(lx, ly, 10 + (i % 6), 0, Math.PI * 2); p.fill();
        p.strokeStyle = 'rgba(46, 32, 22, 0.22)'; p.lineWidth = 1.2; p.stroke();
      }
    });
    return toTex(THREE, c);
  }

  // 10. 工笔 2.5D 人物立牌（官员作揖 / 绿袍回礼 / 红甲守卫 / 市井行人）
  function createCharacterSprite(THREE, kind, frame = 0) {
    const [c, p] = makeCanvas(128, 192);
    p.lineCap = 'round'; p.lineJoin = 'round';
    const step = Math.sin(frame * Math.PI * 0.5) * 6;
    const ink = '#2d241e';

    // Ground contact shadow
    p.fillStyle = 'rgba(28, 22, 16, 0.24)';
    p.beginPath(); p.ellipse(64, 180, 26, 8, 0, 0, Math.PI * 2); p.fill();

    if (kind === 'official-bow') {
      // Blue-robed Song official bowing forward deeply with clasped hands (图 1 蓝袍作揖)
      p.strokeStyle = ink; p.lineWidth = 3.2;
      // Boots
      p.fillStyle = '#242220';
      p.beginPath(); p.ellipse(54, 174, 10, 5, 0, 0, Math.PI * 2); p.ellipse(70, 176, 10, 5, 0, 0, Math.PI * 2); p.fill();
      // Long blue robe bent forward
      p.fillStyle = '#3b6482';
      p.beginPath();
      p.moveTo(42, 168); p.lineTo(38, 104); p.quadraticCurveTo(44, 70, 82, 78);
      p.lineTo(94, 98); p.lineTo(74, 108); p.lineTo(76, 170); p.closePath();
      p.fill(); p.stroke();
      // White under-hem & belt
      p.fillStyle = '#ede5d2'; p.fillRect(44, 160, 30, 8);
      p.fillStyle = '#c4964c'; p.fillRect(42, 114, 34, 6);
      // Clasped wide sleeves raised in salute
      const bowBob = Math.sin(frame * Math.PI * 0.5) * 3;
      p.fillStyle = '#325672';
      p.beginPath(); p.roundRect(74, 80 + bowBob, 26, 22, 6); p.fill(); p.stroke();
      // Head bowed + black official Futou cap
      p.fillStyle = '#e7ba94';
      p.beginPath(); p.arc(88, 74 + bowBob, 11, 0, Math.PI * 2); p.fill(); p.stroke();
      p.fillStyle = '#222120';
      p.beginPath(); p.arc(82, 68 + bowBob, 10, Math.PI * 0.8, Math.PI * 2.1); p.fill();
      return toTex(THREE, c);
    }

    // Standing / Walking figure base
    const robeCols = {
      'official-green': ['#3e7c59', '#2b5e41', '#222120'],
      'guard-red': ['#9c382c', '#3c3a39', '#23201e'],
      'citizen-cream': ['#e8dfca', '#7a6852', '#342c24'],
      'citizen-ochre': ['#d4974a', '#5f4934', '#342c24'],
      'citizen-rose': ['#c97b6d', '#6e4742', '#2e2624'],
      'citizen-indigo': ['#446078', '#2c3d4d', '#2e2624']
    };
    const [mainCol, trimCol, hatCol] = robeCols[kind] || robeCols['citizen-cream'];
    p.strokeStyle = ink; p.lineWidth = 3;

    // Legs / boots
    p.fillStyle = '#262320';
    p.beginPath();
    p.ellipse(56 - step * 0.5, 175, 8, 5, 0, 0, Math.PI * 2);
    p.ellipse(72 + step * 0.5, 175, 8, 5, 0, 0, Math.PI * 2);
    p.fill();

    // Robe or Armor tunic
    p.fillStyle = mainCol;
    p.beginPath();
    p.moveTo(46, 168); p.lineTo(48, 80); p.quadraticCurveTo(64, 72, 80, 80);
    p.lineTo(84, 168); p.closePath();
    p.fill(); p.stroke();

    if (kind === 'guard-red') {
      // Lamellar armor plates + spear
      p.fillStyle = trimCol;
      p.fillRect(49, 88, 30, 42);
      p.strokeStyle = '#c9a058'; p.lineWidth = 2;
      for (let ay = 94; ay <= 126; ay += 8) { p.beginPath(); p.moveTo(50, ay); p.lineTo(78, ay); p.stroke(); }
      // Tall halberd / spear
      p.strokeStyle = '#5c4128'; p.lineWidth = 4;
      p.beginPath(); p.moveTo(92, 174); p.lineTo(92, 22); p.stroke();
      p.fillStyle = '#c8d0d2'; p.strokeStyle = ink; p.lineWidth = 2;
      p.beginPath(); p.moveTo(92, 12); p.lineTo(98, 34); p.lineTo(86, 34); p.closePath(); p.fill(); p.stroke();
    } else {
      // Waist sash & sleeves
      p.fillStyle = trimCol;
      p.fillRect(48, 112, 32, 7);
      p.fillStyle = mainCol; p.strokeStyle = ink; p.lineWidth = 2.6;
      p.beginPath(); p.roundRect(38, 84, 14, 34 + step * 0.4, 5); p.fill(); p.stroke();
      p.beginPath(); p.roundRect(76, 84, 14, 34 - step * 0.4, 5); p.fill(); p.stroke();
    }

    // Head & Song hat/bun
    p.fillStyle = '#e7ba94'; p.strokeStyle = ink; p.lineWidth = 2.8;
    p.beginPath(); p.arc(64, 62, 12, 0, Math.PI * 2); p.fill(); p.stroke();
    p.fillStyle = hatCol;
    if (kind === 'official-green') {
      // Song official Futou winged cap
      p.fillRect(52, 46, 24, 12);
      p.fillRect(36, 51, 56, 3.5);
    } else if (kind === 'guard-red') {
      p.beginPath(); p.arc(64, 55, 13, Math.PI, 0); p.fill(); p.stroke();
      p.fillStyle = '#b53426'; p.fillRect(62, 38, 4, 8);
    } else {
      p.beginPath(); p.arc(64, 52, 10, Math.PI, 0); p.fill();
      p.beginPath(); p.arc(64, 44, 5, 0, Math.PI * 2); p.fill();
    }
    return toTex(THREE, c);
  }

  global.GONGBI_ASSETS = {
    createRoofTileTexture,
    createBrickWallTexture,
    createFlagstoneTexture,
    createEarthRoadTexture,
    createLatticeDoorTexture,
    createThatchTexture,
    createSignTexture,
    createStoneLionSprite,
    createTreeSprite,
    createCharacterSprite
  };
})(window);
