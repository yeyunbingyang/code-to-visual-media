/* Jiangnan Celadon Courtyard Sandbox · Full-Garden R6 Painterly Watercolor 3D Pipeline */
(function (global) {
  'use strict';

  function createCanvasTex(T, w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    tx.repeat.set(rx, ry);
    tx.anisotropy = 8;
    return tx;
  }

  function createFullGardenTextures(T) {
    // 1. Matte Pastel Celadon-Grey Roof Tiles (哑光灰青绿宽瓦面 + 浅青灰瓦当滴水)
    const roof = createCanvasTex(T, 1024, 1024, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#5a6e68');
      g.addColorStop(0.45, '#687d76');
      g.addColorStop(0.84, '#799088');
      g.addColorStop(1, '#687e77');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(202, 224, 214, 0.12)' : 'rgba(66, 86, 80, 0.08)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 80 + Math.random() * 140, 44 + Math.random() * 80, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const cols = 7, cw = w / cols;
      for (let i = 0; i < cols; i++) {
        const x = i * cw;
        ctx.strokeStyle = 'rgba(58, 72, 68, 0.36)';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      ctx.fillStyle = '#5c706a';
      ctx.fillRect(0, h - 56, w, 56);
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = '#cfdcd3';
        ctx.beginPath();
        ctx.arc((i + 0.5) * cw, h - 28, cw * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4c5e58';
        ctx.lineWidth = 3.0;
        ctx.stroke();
      }
    });

    // 2. Clean Warm Ivory Plaster Wall (干净暖奶油白粉墙)
    const plaster = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#fbf7ea');
      g.addColorStop(0.78, '#f5efe0');
      g.addColorStop(0.93, '#ebe6d4');
      g.addColorStop(1, '#d8e0cd');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 206, 178, 0.07)' : 'rgba(164, 194, 172, 0.05)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 18 + Math.random() * 42, 12 + Math.random() * 28, Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 3. Organic Non-Grid Watercolor Stone & Moss Courtyard (非网格散落不规则青石 + 柔和苔藓水彩)
    const courtyard = createCanvasTex(T, 1024, 1024, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#b2d4be');
      bg.addColorStop(0.5, '#bdd8be');
      bg.addColorStop(1, '#a6cdbe');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const blooms = ['#96c6b6', '#cde0be', '#8cbdb4', '#dbe2c8', '#a5cfb8', '#86b8ae'];
      for (let i = 0; i < 150; i++) {
        ctx.fillStyle = blooms[i % blooms.length];
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 42 + Math.random() * 110, 28 + Math.random() * 82, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const stoneTones = ['#dde2d2', '#d3dccb', '#e3e4d4', '#cad6c6', '#d8dfd0'];
      let seed = 42;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      const placed = [];
      for (let i = 0; i < 120; i++) {
        const cx = 44 + rnd() * (w - 88), cy = 44 + rnd() * (h - 88), rad = 28 + rnd() * 34;
        if (placed.some(p => Math.hypot(p.x - cx, p.y - cy) < (p.r + rad) * 0.78)) continue;
        placed.push({ x: cx, y: cy, r: rad });
        const sides = 5 + Math.floor(rnd() * 3), baseAng = rnd() * Math.PI * 2;
        ctx.beginPath();
        for (let s = 0; s < sides; s++) {
          const a = baseAng + (s / sides) * Math.PI * 2 + (rnd() - 0.5) * 0.25;
          const rr = rad * (0.76 + rnd() * 0.34);
          const px = cx + Math.cos(a) * rr * 1.12, py = cy + Math.sin(a) * rr * 0.86;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = stoneTones[i % stoneTones.length];
        ctx.globalAlpha = 0.76;
        ctx.fill();
        ctx.strokeStyle = 'rgba(84, 108, 96, 0.34)';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.globalAlpha = 0.44;
      ctx.strokeStyle = '#5c8c78';
      ctx.lineWidth = 2.0;
      for (let i = 0; i < 150; i++) {
        const gx = rnd() * w, gy = rnd() * h;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }, 1.4, 1.4);

    // 4. Pure Watercolor Celadon Lawn (青绿水彩草坪)
    const lawn = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#b4d6bc';
      ctx.fillRect(0, 0, w, h);
      const blobs = ['#96c6b2', '#cae0b8', '#89beb2', '#d7e4c2', '#9ecfb8'];
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = blobs[i % blobs.length];
        ctx.globalAlpha = 0.32;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 24 + Math.random() * 56, 16 + Math.random() * 40, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.40;
      ctx.strokeStyle = '#568872';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 90; i++) {
        const gx = Math.random() * w, gy = Math.random() * h;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.5, gy - 7); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 6); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }, 2, 2);

    // 5. Pale Cream-Yellow Oil-Paper Umbrella with 3 Fallen Leaves
    const umbrella = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2, R = w * 0.49;
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, R);
      g.addColorStop(0, '#c8b67c');
      g.addColorStop(0.07, '#f4ebc0');
      g.addColorStop(0.65, '#ece0a2');
      g.addColorStop(1, '#dfd28e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.strokeStyle = 'rgba(132, 118, 82, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
      }
      [[332, 184, 0.4], [352, 206, -0.3], [176, 326, 0.8]].forEach(([lx, ly, la]) => {
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(la);
        ctx.fillStyle = '#89b89c';
        ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(66, 86, 74, 0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
      });
    });

    // 6. Stone-Frame Oval Lattice Window
    const lattice = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#ebe6d6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#a4a89c'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#c4cec2'; ctx.fillRect(20, 22, w - 40, h - 44);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#9aa89e';
        ctx.beginPath(); ctx.ellipse(46 + i * 41, h * 0.5, 11, 56, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6c7a72'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    });

    // 7. Pastel Watermelon Top
    const melonTop = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2;
      ctx.fillStyle = '#68aa76'; ctx.beginPath(); ctx.arc(cx, cy, 124, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2f4de'; ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ea8880'; ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#483e38';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, r = 42 + (i % 2) * 18;
        ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    });

    // 8. Woven Straw Cushion
    const cushion = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2;
      ctx.fillStyle = '#efe0a8'; ctx.fillRect(0, 0, w, h);
      for (let r = 14; r < w * 0.48; r += 12) {
        ctx.strokeStyle = 'rgba(148, 122, 72, 0.38)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
    });

    // 9. Hand-Painted Teal Bamboo Cloud Card
    const bambooCloud = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      [[256, 220, 145, '#4cb8aa'], [165, 250, 116, '#62cbb9'], [348, 245, 114, '#40a69b'], [255, 145, 110, '#78d6c4'], [205, 315, 106, '#3a9b90'], [312, 312, 103, '#52bea9']].forEach(([px, py, pr, col]) => {
        const g = ctx.createRadialGradient(px, py, 10, px, py, pr);
        g.addColorStop(0, col); g.addColorStop(0.75, col); g.addColorStop(1, 'rgba(76,184,170,0)');
        ctx.fillStyle = g; ctx.globalAlpha = 0.76; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      const leafCols = ['#3c9e92', '#52baa9', '#6acdb9', '#88decb', '#328b82'];
      for (let i = 0; i < 115; i++) {
        const a = (i / 115) * Math.PI * 2 * 5.0, rad = 24 + Math.sqrt(i / 115) * 165;
        const cx = w * 0.5 + Math.cos(a) * rad * 1.05, cy = h * 0.48 + Math.sin(a) * rad * 0.85;
        const ang = Math.PI * 0.5 + ((i % 7) - 3) * 0.34, len = 46 + (i % 5) * 9, wid = 8.5 + (i % 3) * 2.1;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.fillStyle = leafCols[i % leafCols.length];
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.42, -wid, len, 0); ctx.quadraticCurveTo(len * 0.42, wid, 0, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(32, 62, 58, 0.68)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
      }
    });

    // 10. Hand-Painted Qinglv Shanshui Rockery Card (青绿斧劈皴法叠石卡)
    const rockCard = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      function drawCrag(pts, topCol, botCol) {
        const g = ctx.createLinearGradient(0, 120, 0, 440);
        g.addColorStop(0, topCol); g.addColorStop(0.55, botCol); g.addColorStop(1, '#335a5a');
        ctx.fillStyle = g;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2d4442'; ctx.lineWidth = 4.2; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.strokeStyle = 'rgba(182, 224, 212, 0.45)'; ctx.lineWidth = 3.0;
        for (let i = 1; i < pts.length - 1; i += 2) {
          const [px, py] = pts[i];
          ctx.beginPath(); ctx.moveTo(px + 8, py + 14); ctx.lineTo(px + 22, py + 62); ctx.stroke();
        }
      }
      drawCrag([[64, 420], [92, 240], [168, 172], [238, 224], [256, 420]], '#7bb8a8', '#4e8880');
      drawCrag([[198, 428], [236, 178], [322, 118], [392, 210], [428, 428]], '#68a89c', '#427876');
      drawCrag([[324, 434], [368, 286], [448, 248], [478, 344], [462, 434]], '#84c0ae', '#548e86');
    });

    // 11. Delicate Hand-Painted Ancient Wishing Tree Canopy (无粗黑圆圈：层叠水彩小叶云团!)
    const treeCanopyCard = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const clouds = [
        [256, 224, 134, '#64ad74'], [152, 248, 98, '#78be80'], [360, 242, 102, '#569d6a'],
        [208, 154, 94, '#8ecf8a'], [312, 158, 90, '#78be80'], [256, 294, 106, '#4d9263']
      ];
      clouds.forEach(([px, py, pr, col]) => {
        const g = ctx.createRadialGradient(px, py, 10, px, py, pr);
        g.addColorStop(0, col); g.addColorStop(0.78, col); g.addColorStop(1, 'rgba(100,173,116,0)');
        ctx.fillStyle = g; ctx.globalAlpha = 0.82; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      const lCols = ['#529864', '#6ab075', '#82c584', '#9ad492', '#478b5b'];
      for (let i = 0; i < 110; i++) {
        const a = (i / 110) * Math.PI * 2 * 5.0, r = 18 + Math.sqrt(i / 110) * 160;
        const x = 256 + Math.cos(a) * r * 1.12, y = 224 + Math.sin(a) * r * 0.78;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a * 0.7);
        ctx.fillStyle = lCols[i % lCols.length];
        ctx.beginPath(); ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(44, 72, 50, 0.34)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
      }
    });

    // 12. Delicate Hand-Painted Golden Weeping Willow (无粗黑圈：柔和水彩嫩绿柳冠 + 细长垂枝)
    const willowCard = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      [[256, 165, 118, '#b8d678'], [172, 188, 92, '#c8e08a'], [340, 188, 92, '#a6c76a']].forEach(([px, py, pr, col]) => {
        const g = ctx.createRadialGradient(px, py, 8, px, py, pr);
        g.addColorStop(0, col); g.addColorStop(0.75, col); g.addColorStop(1, 'rgba(184,214,120,0)');
        ctx.fillStyle = g; ctx.globalAlpha = 0.86; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      for (let i = 0; i < 24; i++) {
        const sx = 104 + i * 13.5, sy = 175 + Math.abs(i - 12) * 3.5, len = 175 + (i % 4) * 34;
        ctx.strokeStyle = i % 2 ? '#98ba5c' : '#bad87a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + (i % 2 ? 10 : -10), sy + len * 0.5, sx + 3, sy + len);
        ctx.stroke();
      }
    });

    // 13. Hand-Painted Flower Bush Card (with white & blue-violet clusters)
    const bushCard = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const greens = ['#5ca686', '#72b995', '#8ac9a4', '#9ed6b0'];
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2, r = 18 + (i % 4) * 18;
        ctx.fillStyle = greens[i % greens.length];
        ctx.beginPath(); ctx.ellipse(w * 0.5 + Math.cos(a) * r * 1.18, h * 0.64 + Math.sin(a) * r * 0.68, 24, 15, a * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(54, 78, 66, 0.44)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      [[88, 132, '#adc7e8'], [134, 114, '#fdf9ee'], [170, 136, '#9ebce0'], [114, 156, '#fbf6e4'], [152, 162, '#f4c0c4']].forEach(([fx, fy, col]) => {
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(fx + Math.cos(pa) * 7.5, fy + Math.sin(pa) * 7.5, 6.0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#efd06a'; ctx.beginPath(); ctx.arc(fx, fy, 4.2, 0, Math.PI * 2); ctx.fill();
      });
    });

    // 14. Bright Spring-Green Backdrop Tree Canopy (门楼正后方鲜亮嫩绿大树冠，衬托灰青屋顶!)
    const springTreeCard = createCanvasTex(T, 512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      [[256, 220, 150, '#9bd47c'], [150, 250, 110, '#aee08a'], [360, 245, 115, '#8ac872'], [256, 145, 115, '#bde896']].forEach(([px, py, pr, col]) => {
        const g = ctx.createRadialGradient(px, py, 10, px, py, pr);
        g.addColorStop(0, col); g.addColorStop(0.8, col); g.addColorStop(1, 'rgba(155,212,124,0)');
        ctx.fillStyle = g; ctx.globalAlpha = 0.88; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      for (let i = 0; i < 95; i++) {
        const a = (i / 95) * Math.PI * 2 * 5, r = 16 + Math.sqrt(i / 95) * 170;
        ctx.fillStyle = i % 2 ? '#c6ec9e' : '#96d078';
        ctx.beginPath(); ctx.arc(256 + Math.cos(a) * r * 1.08, 224 + Math.sin(a) * r * 0.82, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(72, 108, 58, 0.30)'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    });

    // 15. Perforated Taihu Scholar Rock Card (多孔浅灰太湖石，还原曲桥右下标志景石!)
    const taihuCard = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 40, 0, 220);
      g.addColorStop(0, '#dde4dc'); g.addColorStop(0.6, '#bfc8c2'); g.addColorStop(1, '#8c9c98');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(58, 218); ctx.quadraticCurveTo(36, 138, 86, 62); ctx.quadraticCurveTo(138, 22, 188, 72);
      ctx.quadraticCurveTo(222, 136, 198, 218); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#52605c'; ctx.lineWidth = 3.2; ctx.stroke();
      // Carved scholar-rock holes (瘦漏透孔洞)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.ellipse(122, 126, 20, 26, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(166, 166, 11, 13, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#52605c'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(122, 126, 20, 26, 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(166, 166, 11, 13, -0.3, 0, Math.PI * 2); ctx.stroke();
    });

    // 16. Soft Cool-Teal Ground Drop Shadow Decal
    const softShadow = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, w * 0.48);
      g.addColorStop(0, 'rgba(54, 102, 106, 0.38)');
      g.addColorStop(0.55, 'rgba(72, 118, 120, 0.20)');
      g.addColorStop(1, 'rgba(84, 130, 128, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });

    return { roof, plaster, courtyard, lawn, umbrella, lattice, melonTop, cushion, bambooCloud, rockCard, treeCanopyCard, willowCard, bushCard, springTreeCard, taihuCard, softShadow };
  }

  function buildJiangnanGardenScene(ctx) {
    const {
      THREE: T,
      scene,
      roofMeshes,
      lanternLights,
      lanternMats,
      billboards,
      waterUniforms,
      hemiLight,
      sunLight
    } = ctx;

    const tex = createFullGardenTextures(T);
    const normalPassExclude = [];
    const swayers = [];
    const animatedCallbacks = [];

    // Shared High-Key Gongbi Watercolor Uniforms (matching R6 calibrated values!)
    const sharedU = {
      uLightDir: { value: new T.Vector3(-0.48, 0.88, 0.52).normalize() },
      uLightColor: { value: new T.Color(0xfffdf6) },
      uShadowTint: { value: new T.Color(0x8bb2b2) },
      uCelStrength: { value: 0.72 },
      uPaperStrength: { value: 0.38 },
      uShadowStrength: { value: 0.58 },
      uDusk: { value: 0.0 }
    };

    function createGongbiMat(baseHex, mapTex = null, options = {}) {
      return new T.ShaderMaterial({
        uniforms: {
          uColor: { value: new T.Color(baseHex) },
          uMap: { value: mapTex },
          uHasMap: { value: mapTex ? 1.0 : 0.0 },
          uEmissive: { value: new T.Color(options.emissive || 0x000000) },
          uEmissiveAmt: { value: options.emissiveAmt || 0.0 },
          uLightDir: sharedU.uLightDir,
          uLightColor: sharedU.uLightColor,
          uShadowTint: sharedU.uShadowTint,
          uCelStrength: sharedU.uCelStrength,
          uPaperStrength: sharedU.uPaperStrength,
          uShadowStrength: sharedU.uShadowStrength,
          uDusk: sharedU.uDusk
        },
        side: options.doubleSide ? T.DoubleSide : T.FrontSide,
        vertexShader: `
          varying vec2 vUv; varying vec3 vNormalW; varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor; uniform sampler2D uMap; uniform float uHasMap;
          uniform vec3 uEmissive; uniform float uEmissiveAmt;
          uniform vec3 uLightDir; uniform vec3 uLightColor; uniform vec3 uShadowTint;
          uniform float uCelStrength; uniform float uPaperStrength; uniform float uShadowStrength; uniform float uDusk;
          varying vec2 vUv; varying vec3 vNormalW; varying vec3 vWorldPos;
          float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          void main() {
            vec3 N = normalize(vNormalW);
            float softRamp = dot(N, normalize(uLightDir)) * 0.5 + 0.5;
            float b1 = smoothstep(0.30, 0.45, softRamp);
            float b2 = smoothstep(0.68, 0.82, softRamp);
            float lit = mix(softRamp * 0.45 + 0.55, 0.68 + b1 * 0.21 + b2 * 0.11, uCelStrength);
            float hemi = mix(0.92, 1.05, N.y * 0.5 + 0.5);
            vec3 baseCol = uHasMap > 0.5 ? uColor * texture2D(uMap, vUv).rgb : uColor;
            vec3 shadowCol = baseCol * mix(vec3(0.84, 0.86, 0.85), uShadowTint * 1.15, uShadowStrength);
            vec3 col = mix(shadowCol, baseCol * uLightColor * 1.04, clamp(lit * hemi, 0.0, 1.0));
            float paper = (hash21(floor(vWorldPos.xz * 26.0 + vWorldPos.y * 18.0)) - 0.5) * 0.042;
            col += paper * uPaperStrength;
            if (uDusk > 0.5) {
              col *= vec3(0.56, 0.66, 0.78);
              col += uEmissive * (0.85 + uEmissiveAmt * 1.45);
            } else {
              col += uEmissive * uEmissiveAmt * 0.25;
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
    }

    // Muted Pastel Gongbi Materials
    const matRoof = createGongbiMat(0xffffff, tex.roof, { doubleSide: true });
    const matRidge = createGongbiMat(0x586d66);
    const matPlaster = createGongbiMat(0xffffff, tex.plaster);
    const matCourtyard = createGongbiMat(0xffffff, tex.courtyard);
    const matLawn = createGongbiMat(0xffffff, tex.lawn);
    const matStone = createGongbiMat(0xf4eedb);
    const matStoneTrim = createGongbiMat(0xe5e3d2);
    const matStep = createGongbiMat(0xdcded0);
    const matWood = createGongbiMat(0xc99278);
    const matDarkWood = createGongbiMat(0x886752);
    const matWarmBamboo = createGongbiMat(0xe2d4a6);
    const matBamboo = createGongbiMat(0x6ebea6);
    const matUmbrella = createGongbiMat(0xffffff, tex.umbrella, { doubleSide: true });
    const matLattice = createGongbiMat(0xffffff, tex.lattice);
    const matCushion = createGongbiMat(0xffffff, tex.cushion);
    const matRedLantern = createGongbiMat(0xe38476, null, { emissive: 0xf4927a, emissiveAmt: 0.65 });
    const matYellowLantern = createGongbiMat(0xf4ebaa, null, { emissive: 0xffe49c, emissiveAmt: 0.75 });
    const matMelonRind = createGongbiMat(0x6ca878);
    const matMelonTop = createGongbiMat(0xffffff, tex.melonTop);
    const matMelonSlice = createGongbiMat(0xea8880);
    const matTreeTrunk = createGongbiMat(0x7c513e);
    const matRibbon = createGongbiMat(0xe27a6c, null, { doubleSide: true });
    const matLotusLeaf = createGongbiMat(0x76b47e, null, { doubleSide: true });
    const matLotusPink = createGongbiMat(0xf6c2c4);
    const matGold = createGongbiMat(0xe6c874);
    const matSoftShadow = new T.MeshBasicMaterial({ map: tex.softShadow, transparent: true, depthWrite: false });
    const matBambooCard = new T.MeshBasicMaterial({ map: tex.bambooCloud, transparent: true, alphaTest: 0.14, side: T.DoubleSide });
    const matRockCard = new T.MeshBasicMaterial({ map: tex.rockCard, transparent: true, alphaTest: 0.16, side: T.DoubleSide });
    const matTreeCard = new T.MeshBasicMaterial({ map: tex.treeCanopyCard, transparent: true, alphaTest: 0.16, side: T.DoubleSide });
    const matWillowCard = new T.MeshBasicMaterial({ map: tex.willowCard, transparent: true, alphaTest: 0.16, side: T.DoubleSide });
    const matBushCard = new T.MeshBasicMaterial({ map: tex.bushCard, transparent: true, alphaTest: 0.16, side: T.DoubleSide });
    const matSpringTreeCard = new T.MeshBasicMaterial({ map: tex.springTreeCard, transparent: true, alphaTest: 0.16, side: T.DoubleSide });
    const matTaihuCard = new T.MeshBasicMaterial({ map: tex.taihuCard, transparent: true, alphaTest: 0.16, side: T.DoubleSide });

    // Load High-Fidelity Hand-Painted Transparent Assets from Offline Bundle (方向 A 核心素材库!)
    const hdMats = [];
    function loadBundleMat(key, fallbackMat, flipX = false) {
      const b = global.JIANGNAN_GARDEN_ASSETS;
      if (!b || !b[key]) return fallbackMat;
      const img = new Image();
      const tx = new T.Texture(img);
      tx.colorSpace = T.SRGBColorSpace;
      tx.anisotropy = 8;
      if (flipX) { tx.wrapS = T.RepeatWrapping; tx.repeat.x = -1; }
      img.onload = () => { tx.needsUpdate = true; };
      img.src = b[key];
      const mat = new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.12, side: T.DoubleSide });
      hdMats.push(mat);
      return mat;
    }
    const matHDWaterfall = loadBundleMat('rockWaterfall', matRockCard, false);
    const matHDRockFlowers = loadBundleMat('rockFlowers', matRockCard, false);
    const matHDRockFlowersFlip = loadBundleMat('rockFlowers', matRockCard, true);
    const matHDWishingTree = loadBundleMat('wishingTree', matTreeCard, false);
    const matJarBrown = createGongbiMat(0x8d4a3a);
    const matClothBlue = createGongbiMat(0x88a8b8);
    const matYellowDuck = createGongbiMat(0xf4da72);
    const matBirdBlue = createGongbiMat(0x5272a8);
    const matBirdRed = createGongbiMat(0xd96858);

    // Round 5 Crisp Fine Warm-Ink Outlines (Inverted-Hull + soft crease lines, zero post-fx blur!)
    const outlineMat = new T.ShaderMaterial({
      uniforms: { uDusk: sharedU.uDusk },
      side: T.BackSide,
      vertexShader: `void main() { vec3 pos = position + normal * 0.016; gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0); }`,
      fragmentShader: `uniform float uDusk; void main() { gl_FragColor = vec4(uDusk > 0.5 ? vec3(0.10, 0.14, 0.17) : vec3(0.29, 0.26, 0.22), 1.0); }`
    });
    const creaseInkMat = new T.LineBasicMaterial({ color: 0x4b4338, transparent: true, opacity: 0.26 });

    function addR5Outline(mesh, withCrease = true) {
      mesh.add(new T.Mesh(mesh.geometry, outlineMat));
      if (withCrease) {
        mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 32), creaseInkMat));
      }
      return mesh;
    }

    function box(mat, x, y, z, w, h, d, parent = scene, withOutline = true) {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (withOutline && w < 20 && d < 20) addR5Outline(m, true);
      parent.add(m);
      return m;
    }

    function addSoftShadow(x, y, z, sx, sz, opacity = 0.8) {
      const m = new T.Mesh(new T.PlaneGeometry(sx, sz), opacity === 1 ? matSoftShadow : Object.assign(matSoftShadow.clone(), { opacity }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y + 0.018, z);
      scene.add(m);
      normalPassExclude.push(m);
      return m;
    }

    function addCard(mat, x, y, z, w, h, sway = false, parent = scene) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      m.position.set(x, y + h * 0.44, z);
      parent.add(m);
      billboards.push(m);
      normalPassExclude.push(m);
      if (sway) swayers.push({ obj: m, amp: 0.025, phase: x + z });
      return m;
    }

    // Parametric Curved Concave Jiangnan Roof (真实反宇举折曲面 + 飞檐翼角)
    function addCurvedRoof(x, y, z, w, d, h, parent = scene, segs = 12) {
      const g = new T.Group();
      g.position.set(x, y, z);
      function makeSlope(widthTop, widthBot, depthSpan, rotY) {
        const geo = new T.BufferGeometry();
        const verts = [], uvs = [], indices = [];
        for (let iy = 0; iy <= segs; iy++) {
          const v = iy / segs;
          const yCurve = h * Math.pow(1.0 - v, 1.46);
          const halfW = (widthTop * 0.5) * (1.0 - v) + (widthBot * 0.5) * v;
          const zPos = v * depthSpan;
          for (let ix = 0; ix <= segs; ix++) {
            const u = ix / segs, xNorm = (u - 0.5) * 2.0;
            const cornerLift = Math.pow(Math.abs(xNorm), 2.35) * Math.pow(v, 2.15) * (h * 0.30);
            verts.push(xNorm * halfW, yCurve + cornerLift, zPos);
            uvs.push(u, v);
          }
        }
        const stride = segs + 1;
        for (let iy = 0; iy < segs; iy++) {
          for (let ix = 0; ix < segs; ix++) {
            const a = iy * stride + ix, b = a + 1, c = a + stride, dIdx = c + 1;
            indices.push(a, c, b, b, c, dIdx);
          }
        }
        geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
        geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new T.Mesh(geo, matRoof);
        mesh.rotation.y = rotY;
        addR5Outline(mesh, false);
        g.add(mesh);

        const ridgePts = [];
        for (let iy = 0; iy <= segs; iy++) {
          const v = iy / segs;
          const yCurve = h * Math.pow(1.0 - v, 1.46) + Math.pow(v, 2.15) * (h * 0.30) + 0.04;
          const halfW = (widthTop * 0.5) * (1.0 - v) + (widthBot * 0.5) * v;
          ridgePts.push(new T.Vector3(halfW, yCurve, v * depthSpan));
        }
        const ridgeMesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ridgePts), 12, 0.045, 6, false), matRidge);
        ridgeMesh.rotation.y = rotY;
        g.add(ridgeMesh);
      }
      const ridgeW = Math.max(0.18, w - d) * 0.45;
      makeSlope(ridgeW, w, d * 0.5, 0);
      makeSlope(ridgeW, w, d * 0.5, Math.PI);
      makeSlope(0.12, d, w * 0.5, Math.PI * 0.5);
      makeSlope(0.12, d, w * 0.5, -Math.PI * 0.5);
      const finial = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), matRidge);
      finial.position.y = h + 0.06;
      g.add(finial);
      if (ridgeW > 0.25) box(matRidge, 0, h + 0.03, 0, ridgeW + 0.30, 0.11, 0.13, g);
      parent.add(g);
      roofMeshes.push(g);
      return g;
    }

    // Extruded Real Arched Garden Wall (真镂空圆弧拱门院墙)
    function addArchedWall(x1, z1, x2, z2, baseY, height = 2.0, archCount = 1) {
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      const g = new T.Group();
      g.position.set((x1 + x2) * 0.5, baseY, (z1 + z2) * 0.5);
      g.rotation.y = ang - Math.PI * 0.5;
      const shape = new T.Shape();
      shape.moveTo(-len * 0.5, 0); shape.lineTo(len * 0.5, 0);
      shape.lineTo(len * 0.5, height); shape.lineTo(-len * 0.5, height); shape.closePath();
      const archW = 0.92, archH = Math.min(height * 0.75, 1.48);
      for (let i = 0; i < archCount; i++) {
        const cx = archCount === 2 ? (i === 0 ? -len * 0.23 : len * 0.23) : 0;
        const hole = new T.Path();
        hole.moveTo(cx - archW * 0.5, 0);
        hole.lineTo(cx - archW * 0.5, archH - archW * 0.45);
        hole.absarc(cx, archH - archW * 0.45, archW * 0.5, Math.PI, 0, true);
        hole.lineTo(cx + archW * 0.5, 0);
        hole.closePath();
        shape.holes.push(hole);
      }
      const geo = new T.ExtrudeGeometry(shape, { depth: 0.30, bevelEnabled: false, curveSegments: 16 });
      geo.translate(0, 0, -0.15);
      const wallM = new T.Mesh(geo, matPlaster);
      addR5Outline(wallM, true);
      g.add(wallM);
      for (const side of [-1, 1]) {
        const cap = new T.Mesh(new T.BoxGeometry(len + 0.28, 0.08, 0.44), matRoof);
        cap.position.set(0, height + 0.08, side * 0.16);
        cap.rotation.x = side * 0.36;
        g.add(cap);
      }
      box(matRidge, 0, height + 0.20, 0, len + 0.34, 0.10, 0.12, g);
      scene.add(g);
      return g;
    }

    function addLantern(x, y, z, mat, scale = 0.9, parent = scene, elongated = false) {
      const g = new T.Group();
      g.position.set(x, y, z);
      g.scale.setScalar(scale);
      const body = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), mat);
      body.scale.set(elongated ? 0.72 : 0.94, elongated ? 1.46 : 1.12, elongated ? 0.72 : 0.94);
      const capT = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 0.05, 10), matDarkWood);
      capT.position.y = elongated ? 0.30 : 0.22;
      const capB = new T.Mesh(new T.CylinderGeometry(0.09, 0.06, 0.05, 10), matDarkWood);
      capB.position.y = elongated ? -0.30 : -0.22;
      g.add(body, capT, capB);
      parent.add(g);
      return g;
    }

    function addStoneRailing(x1, z1, x2, z2, y) {
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      const g = new T.Group();
      g.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
      g.rotation.y = ang;
      box(matStone, 0, 0.08, 0, 0.20, 0.16, len, g);
      box(matStone, 0, 0.54, 0, 0.14, 0.08, len, g);
      box(matStoneTrim, 0, 0.32, 0, 0.08, 0.30, len - 0.10, g);
      const posts = Math.max(2, Math.round(len / 1.32) + 1);
      for (let i = 0; i < posts; i++) {
        const pz = -len * 0.5 + (len / (posts - 1)) * i;
        box(matStone, 0, 0.36, pz, 0.18, 0.72, 0.18, g);
        const knob = new T.Mesh(new T.SphereGeometry(0.075, 8, 6), matStone);
        knob.position.set(0, 0.78, pz);
        g.add(knob);
      }
      scene.add(g);
    }

    function addStoneStairs(x, yBottom, yTop, z, width, depth, steps, rotY = 0) {
      const g = new T.Group();
      g.position.set(x, yBottom, z);
      g.rotation.y = rotY;
      const sh = (yTop - yBottom) / steps, sd = depth / steps;
      for (let i = 0; i < steps; i++) {
        const h = sh * (i + 1);
        box(matStep, 0, h * 0.5, -depth * 0.5 + sd * (i + 0.5), width, h, sd * 1.04, g);
      }
      scene.add(g);
    }

    // =========================================================================
    // 1. MULTI-TIERED SAND-TABLE BASE & EMERALD WATERCOLOR POND
    // =========================================================================
    box(createGongbiMat(0x528884), 0, -0.58, 0, 23.0, 0.35, 23.0);
    box(matDarkWood, 0, -0.82, 0, 23.8, 0.45, 23.8);

    waterUniforms.uShallow.value.setHex(0xb8ebd9);
    waterUniforms.uDeep.value.setHex(0x70c4b8);
    const pondMat = new T.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime; uniform vec3 uShallow; uniform vec3 uDeep; varying vec2 vUv;
        void main() {
          float w1 = sin(vUv.x * 38.0 + uTime * 1.2 + cos(vUv.y * 20.0)) * 0.5 + 0.5;
          float w2 = cos(vUv.y * 34.0 - uTime * 0.95 + vUv.x * 16.0) * 0.5 + 0.5;
          float radial = length(vUv - vec2(0.55, 0.48));
          vec3 col = mix(uDeep, uShallow, smoothstep(0.08, 0.58, radial));
          col += vec3(0.14, 0.16, 0.13) * smoothstep(0.74, 0.95, w1 * w2);
          float rip = sin(length(vUv - vec2(0.62, 0.52)) * 68.0 - uTime * 2.2) * 0.5 + 0.5;
          col += vec3(0.06, 0.08, 0.07) * smoothstep(0.86, 0.99, rip) * (1.0 - smoothstep(0.0, 0.25, length(vUv - vec2(0.62, 0.52))));
          gl_FragColor = vec4(col, 0.92);
        }
      `
    });
    const pondMesh = new T.Mesh(new T.PlaneGeometry(22.6, 22.6), pondMat);
    pondMesh.rotation.x = -Math.PI / 2;
    pondMesh.position.set(0, -0.04, 0);
    scene.add(pondMesh);
    normalPassExclude.push(pondMesh);

    // Tier 3: Upper Courtyard Terrace (y = 2.0)
    box(matCourtyard, -3.8, 0.95, -6.4, 13.4, 2.1, 8.6);
    box(matLawn, -7.8, 1.98, -7.8, 5.2, 0.12, 5.4);
    box(matStoneTrim, -3.8, 1.98, -2.06, 13.5, 0.16, 0.24);
    box(matStoneTrim, 2.94, 1.98, -6.4, 0.24, 0.16, 8.7);

    // Tier 2: Mid Ancient-Tree Courtyard (y = 1.0)
    box(matLawn, -5.6, 0.45, 1.6, 10.6, 1.1, 8.0);
    box(matCourtyard, -1.6, 0.97, 1.4, 3.0, 0.10, 7.2);

    // Tier 1: Front Courtyard & Waterside Pavilion Terrace (y = 0.45)
    box(matLawn, -5.2, 0.18, 8.2, 11.4, 0.54, 5.4);
    box(matCourtyard, 3.6, 0.18, 8.3, 9.2, 0.54, 5.2);
    const duckPool = new T.Mesh(new T.CircleGeometry(2.05, 22), pondMat);
    duckPool.rotation.x = -Math.PI / 2; duckPool.position.set(-6.4, 0.47, 8.8);
    scene.add(duckPool); normalPassExclude.push(duckPool);
    const springRim = new T.Mesh(new T.TorusGeometry(0.95, 0.15, 8, 18), matStone);
    springRim.rotation.x = Math.PI / 2; springRim.position.set(-1.2, 0.52, 6.2); scene.add(springRim);
    const springWater = new T.Mesh(new T.CircleGeometry(0.88, 16), pondMat);
    springWater.rotation.x = -Math.PI / 2; springWater.position.set(-1.2, 0.50, 6.2);
    scene.add(springWater); normalPassExclude.push(springWater);

    // East rocky shore islands
    box(matLawn, 8.8, 0.18, -5.8, 4.6, 0.54, 7.6);
    box(matLawn, 9.4, 0.18, 3.8, 3.4, 0.54, 7.2);

    // =========================================================================
    // 2. HERO ARCHITECTURE (R6 定型曲面反宇重檐门楼 + 双拱院墙 + 临水双进画榭 + 曲桥)
    // =========================================================================
    // 2A. Hero Double-Eave Pavilion Gatehouse (旋转对齐原图：左下雕花窗 + 右下大门洞)
    const pav = new T.Group();
    pav.position.set(-0.6, 2.0, -6.8);
    pav.rotation.y = Math.PI * 0.5;
    addSoftShadow(-0.6, 2.0, -6.5, 5.2, 4.6, 0.78);

    box(matPlaster, -1.35, 1.24, 0, 1.05, 2.48, 2.75, pav);
    box(matPlaster, +1.35, 1.24, 0, 1.05, 2.48, 2.75, pav);
    box(matPlaster, 0, 2.08, 0, 1.68, 0.80, 2.75, pav);
    box(matStoneTrim, -1.86, 1.24, 1.36, 0.16, 2.48, 0.16, pav);
    box(matStoneTrim, +1.86, 1.24, 1.36, 0.16, 2.48, 0.16, pav);
    box(matDarkWood, 0, 0.84, -0.55, 1.55, 1.68, 1.1, pav);
    box(matStoneTrim, 0, 0.05, 0.25, 1.68, 0.10, 2.55, pav);
    box(matStoneTrim, -0.82, 0.84, 1.38, 0.16, 1.68, 0.16, pav);
    box(matStoneTrim, +0.82, 0.84, 1.38, 0.16, 1.68, 0.16, pav);
    box(matWood, 0, 1.72, 1.40, 1.84, 0.22, 0.18, pav);
    box(matLattice, -1.90, 1.38, 0.08, 0.10, 0.84, 1.36, pav);
    box(matWood, 0, 2.40, 0, 3.74, 0.18, 2.82, pav);
    addCurvedRoof(0, 2.48, 0, 4.56, 3.58, 0.56, pav, 12);

    // Upper open pavilion
    box(matWarmBamboo, 0, 3.12, 0, 2.95, 0.14, 2.45, pav);
    box(matCushion, 0, 3.22, -0.1, 1.48, 0.08, 1.20, pav);
    for (const sx of [-1.26, 1.26]) {
      for (const sz of [-1.02, 1.02]) {
        const col = new T.Mesh(new T.CylinderGeometry(0.072, 0.080, 1.86, 10), matWood);
        col.position.set(sx, 4.05, sz); pav.add(col);
      }
    }
    box(matWood, 0, 3.60, 1.02, 2.54, 0.06, 0.06, pav);
    box(matWood, 0, 3.32, 1.02, 2.54, 0.06, 0.06, pav);
    box(matWood, 0, 3.60, -1.02, 2.54, 0.06, 0.06, pav);
    box(matWood, -1.26, 3.60, 0, 0.06, 0.06, 2.06, pav);
    box(matWood, +1.26, 3.60, 0, 0.06, 0.06, 2.06, pav);
    box(matWood, 0, 4.86, 0, 2.62, 0.10, 2.12, pav);
    addCurvedRoof(0, 4.90, 0, 4.25, 3.55, 1.14, pav, 14);
    addLantern(-1.54, 4.62, 1.26, matRedLantern, 0.88, pav);
    addLantern(+1.54, 4.62, 1.26, matRedLantern, 0.88, pav);
    addLantern(-1.54, 4.62, -1.26, matRedLantern, 0.88, pav);
    addLantern(+1.54, 4.62, -1.26, matRedLantern, 0.88, pav);
    scene.add(pav);

    // 2B. Twin-Arch White-Wall Courtyard Walls (真镂空双拱门)
    addArchedWall(-9.6, -4.6, -5.0, -4.6, 2.0, 2.04, 2);
    addArchedWall(-5.0, -4.6, -2.8, -6.2, 2.0, 2.34, 0);
    addArchedWall(-9.6, -4.6, -9.6, -1.8, 2.0, 1.98, 0);
    addArchedWall(-9.6, 5.2, -5.2, 5.2, 1.0, 1.88, 1);
    addArchedWall(7.0, -7.8, 10.6, -5.2, 0.45, 2.0, 1);

    // 2C. Stone Balustrades & Three Flights of Stone Steps
    addStoneRailing(-9.2, -2.05, -1.4, -2.05, 2.0);
    addStoneRailing(1.4, -2.05, 2.9, -2.05, 2.0);
    addStoneRailing(-4.8, 5.45, -1.2, 5.45, 1.0);
    addStoneRailing(-4.1, 10.4, -0.6, 10.4, 0.45);
    addStoneStairs(0.0, 1.0, 2.0, -1.25, 2.1, 1.65, 5, Math.PI);
    addStoneStairs(0.4, 0.0, 1.0, 1.8, 1.9, 1.6, 5, -Math.PI * 0.5);
    addStoneStairs(-6.4, 0.45, 1.0, 6.1, 1.7, 1.25, 4, Math.PI);

    // 2D. Zigzag Wooden Bridge across Emerald Pond
    const bridgeGroup = new T.Group();
    function addBridgeSeg(x1, z1, x2, z2) {
      const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
      const seg = new T.Mesh(new T.BoxGeometry(1.18, 0.14, len + 0.12), matWarmBamboo);
      seg.position.set((x1 + x2) * 0.5, 0.22, (z1 + z2) * 0.5);
      seg.rotation.y = ang;
      bridgeGroup.add(seg);
      for (const t of [0.2, 0.8]) {
        const pile = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 0.55, 6), matDarkWood);
        pile.position.set(x1 + (x2 - x1) * t, -0.05, z1 + (z2 - z1) * t);
        bridgeGroup.add(pile);
      }
    }
    addBridgeSeg(1.3, 1.6, 4.2, 2.6);
    addBridgeSeg(4.2, 2.6, 6.6, 2.1);
    addBridgeSeg(6.6, 2.1, 8.8, 3.2);
    scene.add(bridgeGroup);

    // 2E. Waterside Twin-Hall Gallery & Studio (曲面反宇屋顶 + 室内书案立轴，支持屋顶透视!)
    const gal = new T.Group();
    gal.position.set(2.6, 0.45, 7.8);
    addSoftShadow(2.6, 0.45, 8.0, 8.2, 4.6, 0.72);
    // West wing veranda
    box(matPlaster, -3.4, 1.15, 0, 0.28, 2.3, 3.2, gal);
    box(matPlaster, -1.6, 1.15, -1.5, 3.4, 2.3, 0.28, gal);
    box(matWood, -1.6, 0.52, 1.45, 3.4, 0.62, 0.10, gal);
    box(matWarmBamboo, -1.6, 0.18, 0, 3.4, 0.16, 3.0, gal);
    addCurvedRoof(-1.6, 2.32, 0, 3.85, 3.65, 1.05, gal, 10);
    addLantern(-3.0, 1.85, 1.52, matRedLantern, 0.80, gal);
    addLantern(-0.2, 1.85, 1.52, matRedLantern, 0.80, gal);
    // East wing calligraphy studio
    box(matPlaster, 0.35, 1.25, 0.3, 0.28, 2.5, 3.4, gal);
    box(matPlaster, 4.25, 1.25, 0.3, 0.28, 2.5, 3.4, gal);
    box(matPlaster, 2.3, 1.25, -1.3, 4.0, 2.5, 0.28, gal);
    box(matWood, 1.6, 0.42, -0.35, 1.5, 0.38, 0.95, gal);
    box(matCushion, 1.6, 0.64, -0.35, 1.35, 0.08, 0.82, gal);
    box(matDarkWood, 2.6, 0.50, 0.95, 1.45, 0.56, 0.65, gal);
    box(matPlaster, 2.5, 0.80, 0.95, 0.85, 0.03, 0.44, gal);
    box(matWarmBamboo, 4.05, 1.45, 0.4, 0.06, 1.25, 0.72, gal);
    box(matPlaster, 4.02, 1.45, 0.4, 0.04, 0.96, 0.56, gal);
    addLantern(2.2, 1.92, 0.45, matYellowLantern, 0.74, gal, true);
    addCurvedRoof(2.3, 2.52, 0.3, 4.45, 3.85, 1.16, gal, 10);
    scene.add(gal);

    // =========================================================================
    // 3. PROPS, HAND-PAINTED VEGETATION & WATERFALL
    // =========================================================================
    // 3A. Scalloped Pale-Yellow Oil-Paper Umbrella + Slender Bamboo Chairs & Watermelon Table
    const umbArea = new T.Group();
    umbArea.position.set(-4.6, 2.0, -3.5);
    addSoftShadow(-4.4, 2.0, -3.3, 3.4, 3.2, 0.75);
    const uPole = new T.Mesh(new T.CylinderGeometry(0.036, 0.044, 2.24, 8), matWarmBamboo);
    uPole.position.set(-0.32, 1.10, -0.22); uPole.rotation.z = -0.07; umbArea.add(uPole);
    const uGeo = new T.ConeGeometry(1.26, 0.38, 32, 4, true);
    const up = uGeo.attributes.position, uu = uGeo.attributes.uv;
    for (let i = 0; i < up.count; i++) {
      const vx = up.getX(i), vy = up.getY(i), vz = up.getZ(i), rr = Math.hypot(vx, vz) / 1.26;
      const sc = Math.pow(rr, 2.5) * Math.abs(Math.sin(Math.atan2(vz, vx) * 8.0)) * 0.036;
      up.setY(i, vy + Math.sin(rr * Math.PI) * 0.12 - sc);
      uu.setXY(i, 0.5 + vx / 2.52, 0.5 + vz / 2.52);
    }
    uGeo.computeVertexNormals();
    const uDome = new T.Mesh(uGeo, matUmbrella);
    uDome.position.set(-0.22, 2.16, -0.22); uDome.rotation.set(0.06, 0, -0.10); umbArea.add(uDome);
    box(matWarmBamboo, 0.35, 0.62, 0.30, 1.10, 0.065, 0.82, umbArea);
    for (const lx of [-0.46, 0.46]) for (const lz of [-0.32, 0.32]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.028, 0.030, 0.62, 6), matWarmBamboo);
      leg.position.set(0.35 + lx, 0.31, 0.30 + lz); umbArea.add(leg);
    }
    for (const [cx, cz, ry] of [[-0.56, 0.36, 0.32], [1.18, 0.22, -0.45]]) {
      const ch = new T.Group(); ch.position.set(cx, 0, cz); ch.rotation.y = ry;
      box(matWarmBamboo, 0, 0.34, 0, 0.44, 0.045, 0.42, ch);
      for (const lx of [-0.18, 0.18]) for (const lz of [-0.17, 0.17]) {
        const h = lx < 0 ? 0.84 : 0.34;
        const leg = new T.Mesh(new T.CylinderGeometry(0.022, 0.024, h, 6), matWarmBamboo);
        leg.position.set(lx, h * 0.5, lz); ch.add(leg);
      }
      box(matWarmBamboo, -0.18, 0.78, 0, 0.032, 0.045, 0.38, ch);
      box(matWarmBamboo, -0.18, 0.58, 0, 0.028, 0.038, 0.36, ch);
      umbArea.add(ch);
    }
    const mRind = new T.Mesh(new T.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54), matMelonRind);
    mRind.position.set(0.28, 0.84, 0.28);
    const mTop = new T.Mesh(new T.CircleGeometry(0.22, 14), matMelonTop);
    mTop.rotation.x = -Math.PI / 2; mTop.position.set(0.28, 0.85, 0.28);
    umbArea.add(mRind, mTop);
    for (let s = 0; s < 2; s++) {
      const sl = new T.Mesh(new T.ConeGeometry(0.11, 0.20, 3), matMelonSlice);
      sl.rotation.set(0, s * 0.8 + 0.3, Math.PI * 0.5); sl.position.set(0.62 + s * 0.10, 0.71, 0.38 - s * 0.14);
      umbArea.add(sl);
    }
    const lp = new T.Mesh(new T.CylinderGeometry(0.032, 0.038, 1.84, 6), matWarmBamboo);
    lp.position.set(1.38, 0.92, -0.35); umbArea.add(lp);
    box(matWarmBamboo, 1.62, 1.78, -0.35, 0.52, 0.04, 0.04, umbArea);
    addLantern(1.84, 1.42, -0.35, matYellowLantern, 0.72, umbArea, true);
    scene.add(umbArea);

    // High-terrace stone tea table + woven cushions
    const teaG = new T.Group();
    teaG.position.set(-1.3, 2.0, -3.1);
    addSoftShadow(-1.3, 2.0, -3.1, 2.5, 2.0, 0.62);
    const sTop = new T.Mesh(new T.CylinderGeometry(0.66, 0.62, 0.13, 16), matStoneTrim);
    sTop.scale.set(1.24, 1, 0.90); sTop.position.y = 0.33;
    const sBase = new T.Mesh(new T.CylinderGeometry(0.32, 0.42, 0.29, 10), matStone); sBase.position.y = 0.145;
    const pot = new T.Mesh(new T.SphereGeometry(0.125, 12, 10), matDarkWood); pot.position.set(-0.08, 0.48, 0.02);
    const c1 = new T.Mesh(new T.CylinderGeometry(0.38, 0.40, 0.09, 16), matCushion); c1.position.set(0.96, 0.05, -0.25);
    const c2 = new T.Mesh(new T.CylinderGeometry(0.34, 0.36, 0.09, 16), matCushion); c2.position.set(-0.84, 0.05, 0.42);
    teaG.add(sTop, sBase, pot, c1, c2);
    scene.add(teaG);

    // 3B. High-Fidelity Hand-Painted Ancient Wishing Tree (高精手绘盘曲红绸祈福古树!)
    const treeG = new T.Group();
    treeG.position.set(-4.2, 1.0, 1.3);
    addSoftShadow(-4.2, 1.0, 1.3, 4.6, 4.2, 0.72);
    box(matStone, 0, 0.24, 0, 2.5, 0.48, 2.5, treeG);
    box(matLawn, 0, 0.46, 0, 2.1, 0.10, 2.1, treeG);
    addCard(matHDWishingTree, -4.2, 1.35, 1.3, 5.4, 4.85, true);
    scene.add(treeG);

    // Mid-courtyard tea tables & bamboo water jars
    for (const tz of [0.8, 3.2]) {
      box(matDarkWood, -8.2, 1.48, tz, 1.25, 0.09, 0.88);
      box(matDarkWood, -8.2, 1.22, tz, 0.92, 0.48, 0.64);
      box(matWarmBamboo, -8.2, 1.24, tz + 0.72, 0.95, 0.34, 0.28);
    }
    for (const jz of [1.75, 2.35]) {
      const jar = new T.Mesh(new T.CylinderGeometry(0.32, 0.24, 0.62, 10), matWarmBamboo);
      jar.position.set(-9.4, 1.32, jz); scene.add(jar);
    }

    // 3C. High-Fidelity Rounded Rockery & Three-Jar Waterfall + Soft Edge Coverage (高精圆润叠石花丛全面包覆高台硬边!)
    addCard(matHDWaterfall, 5.4, -0.05, -4.8, 5.4, 4.55, false);
    // Soft rounded rockery + blue hydrangea + white flower clusters hugging terrace corners & pond banks!
    [
      [matHDRockFlowers,     2.35, -0.05, -0.85, 3.6, 2.75], // Softens upper-terrace southeast corner!
      [matHDRockFlowersFlip, 3.45, -0.05, -2.85, 3.2, 2.45], // Softens upper-terrace east wall!
      [matHDRockFlowers,     8.45,  0.00,  4.85, 3.6, 2.75], // East shore lush rockery
      [matHDRockFlowersFlip,-8.65,  0.40,  6.85, 2.9, 2.25], // Mid-left corner
      [matHDRockFlowers,     8.15,  0.40,  8.65, 3.2, 2.45], // Waterside studio east rockery
      [matHDRockFlowersFlip, 0.95,  0.00, -1.65, 2.4, 1.85]  // Next to mid stairs
    ].forEach(([mat, rx, ry, rz, rw, rh]) => addCard(mat, rx, ry, rz, rw, rh, false));

    // Refined Slatted Bamboo Reclining Lounger (精细竹条编织躺椅，告别实心方块砖!)
    const lounger = new T.Group();
    lounger.position.set(5.4, 0.28, -1.65); lounger.rotation.y = -0.42;
    // Frame rails & slender bamboo legs
    for (const lz of [-0.36, 0.36]) {
      box(matWarmBamboo, 0, 0.22, lz, 1.72, 0.06, 0.06, lounger);
      const bRail = box(matWarmBamboo, -0.82, 0.44, lz, 0.62, 0.055, 0.055, lounger); bRail.rotation.z = -0.62;
      for (const lx of [-0.68, 0.68]) {
        const leg = new T.Mesh(new T.CylinderGeometry(0.028, 0.032, 0.26, 6), matWarmBamboo);
        leg.position.set(lx, 0.11, lz); lounger.add(leg);
      }
    }
    // 7 delicate woven bamboo slats across seat & backrest
    for (let i = 0; i < 6; i++) {
      box(matWarmBamboo, -0.45 + i * 0.22, 0.24, 0, 0.14, 0.03, 0.68, lounger, false);
    }
    const bPanel = box(matWarmBamboo, -0.82, 0.45, 0, 0.56, 0.03, 0.66, lounger, false); bPanel.rotation.z = -0.62;
    scene.add(lounger);

    // 3D. Lush Hand-Painted Bamboo Clouds (紧密包裹阳伞背后与门楼转角，还原 R6 茂密感!)
    [
      [-5.6, 2.0, -4.6, 3.4, 3.2], [-4.5, 2.0, -5.0, 3.6, 3.4], [-3.4, 2.0, -5.2, 3.2, 3.0],
      [-7.8, 1.0, -0.6, 3.2, 3.0], [-2.4, 0.45, 5.2, 3.4, 3.2]
    ].forEach(([bx, by, bz, bw, bh]) => addCard(matBambooCard, bx, by, bz, bw, bh, true));

    // Golden Weeping Willow beside Duck Pond
    const wTrunk = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 1.65, 8), matTreeTrunk);
    wTrunk.position.set(-7.6, 1.25, 7.6); wTrunk.rotation.z = -0.22; scene.add(wTrunk);
    addCard(matWillowCard, -7.3, 0.95, 7.6, 3.6, 3.6, true);
    addLantern(-6.8, 1.78, 8.0, matYellowLantern, 0.65, scene, true);
    addLantern(-7.8, 1.82, 8.3, matYellowLantern, 0.62, scene, true);

    // Flower Bushes scattered cleanly around paths & waterside
    [
      [1.6, 2.0, -3.0, 1.6], [7.2, 0.45, -1.6, 1.8], [8.2, 0.45, 2.2, 1.7],
      [-4.6, 0.45, 9.5, 1.6], [-3.2, 0.45, 9.6, 1.6], [-7.8, 0.45, 9.8, 1.5]
    ].forEach(([fx, fy, fz, sz]) => addCard(matBushCard, fx, fy, fz, sz, sz, false));

    // Floating Lotus Pads & Blooming Pink Water Lilies
    [[3.2, 0.2], [5.8, 0.6], [6.9, 1.4], [4.5, 4.2], [6.4, 5.2], [7.8, 4.4], [2.4, 4.6], [3.6, -1.6], [7.2, -1.2], [8.2, 0.4]].forEach(([lx, lz], i) => {
      const pad = new T.Mesh(new T.CircleGeometry(0.36 + (i % 3) * 0.14, 14, 0, Math.PI * 1.84), matLotusLeaf);
      pad.rotation.set(-Math.PI / 2, 0, i * 1.2); pad.position.set(lx, 0.02, lz);
      scene.add(pad); normalPassExclude.push(pad);
      if (i % 2 === 0) {
        const fl = new T.Group(); fl.position.set(lx, 0.05, lz);
        for (let p = 0; p < 6; p++) {
          const pet = new T.Mesh(new T.ConeGeometry(0.09, 0.24, 5), matLotusPink);
          const pa = (p / 6) * Math.PI * 2;
          pet.position.set(Math.cos(pa) * 0.09, 0.08, Math.sin(pa) * 0.09);
          pet.rotation.set(Math.sin(pa) * 0.55, 0, -Math.cos(pa) * 0.55);
          fl.add(pet);
        }
        const core = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), matGold); core.position.y = 0.09; fl.add(core);
        scene.add(fl);
      }
    });

    // =========================================================================
    // 4. LIVING GARDEN CREATURES (小白兔 / 游动大锦鲤 / 池中小白鸭 / 青石蛙)
    // =========================================================================
    const matWhite = createGongbiMat(0xfbfaf5);
    const matEye = new T.MeshBasicMaterial({ color: 0x2a241e });
    const bunny = new T.Group(); bunny.position.set(-7.2, 2.08, -7.2);
    const bBody = new T.Mesh(new T.CapsuleGeometry(0.22, 0.34, 6, 10), matWhite); bBody.position.y = 0.34;
    const earL = new T.Mesh(new T.CapsuleGeometry(0.055, 0.26, 4, 8), matWhite); earL.position.set(-0.09, 0.74, 0); earL.rotation.z = 0.12;
    const earR = new T.Mesh(new T.CapsuleGeometry(0.055, 0.26, 4, 8), matWhite); earR.position.set(0.09, 0.74, 0); earR.rotation.z = -0.12;
    const eyeL = new T.Mesh(new T.SphereGeometry(0.025, 6, 6), matEye); eyeL.position.set(-0.07, 0.44, 0.20);
    const eyeR = new T.Mesh(new T.SphereGeometry(0.025, 6, 6), matEye); eyeR.position.set(0.07, 0.44, 0.20);
    bunny.add(bBody, earL, earR, eyeL, eyeR); scene.add(bunny);

    const koi = new T.Group();
    const koiBody = new T.Mesh(new T.SphereGeometry(0.32, 12, 10), createGongbiMat(0x4c7488)); koiBody.scale.set(0.72, 0.65, 1.55);
    const koiPatch = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), createGongbiMat(0xe57a6c)); koiPatch.position.set(0, 0.08, 0.16); koiPatch.scale.set(0.9, 0.6, 1.1);
    const koiTail = new T.Mesh(new T.ConeGeometry(0.24, 0.48, 4), createGongbiMat(0xe27d6e)); koiTail.rotation.x = Math.PI / 2; koiTail.position.set(0, 0, -0.58);
    koi.add(koiBody, koiPatch, koiTail); koi.position.set(3.2, 0.02, 3.6); scene.add(koi);

    const duck = new T.Group();
    const dBody = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), matWhite); dBody.scale.set(0.85, 0.72, 1.2);
    const dHead = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), matWhite); dHead.position.set(0, 0.20, 0.18);
    const dBeak = new T.Mesh(new T.ConeGeometry(0.05, 0.14, 6), createGongbiMat(0xe8a856)); dBeak.rotation.x = Math.PI / 2; dBeak.position.set(0, 0.18, 0.34);
    duck.add(dBody, dHead, dBeak); duck.position.set(-6.4, 0.56, 8.8); scene.add(duck);

    // 4D. Stone Pond Frog + Incense Burner with Rising Smoke (池石青蛙 + 香炉袅袅青烟)
    const frog = new T.Mesh(new T.DodecahedronGeometry(0.28, 1), createGongbiMat(0x76968c));
    frog.scale.set(1.1, 0.8, 1.2); frog.position.set(6.5, 0.58, -0.6); scene.add(frog);

    const censer = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 0.26, 10), matJarBrown);
    censer.position.set(7.6, 0.62, -1.8); scene.add(censer);
    const smokePuffs = [];
    const matSmoke = new T.MeshBasicMaterial({ color: 0xf6faf6, transparent: true, opacity: 0.52, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const sp = new T.Mesh(new T.SphereGeometry(0.10 + i * 0.03, 8, 6), matSmoke);
      sp.position.set(7.6, 0.88 + i * 0.30, -1.8);
      scene.add(sp); normalPassExclude.push(sp);
      smokePuffs.push({ mesh: sp, phase: i * 1.5 });
    }

    // =========================================================================
    // 5. EXTRA REFERENCE DETAILS (12 组原图高辨识度生活与景物细节!)
    // =========================================================================
    // 5A. Upper-Left Wooden Birdcage with Blue-Red Songbird & Woven Picnic Basket (左上鸟笼蓝雀与竹篮)
    const cageG = new T.Group(); cageG.position.set(-9.1, 2.0, -8.5);
    const cPole = new T.Mesh(new T.CylinderGeometry(0.045, 0.055, 2.1, 6), matDarkWood); cPole.position.y = 1.05; cageG.add(cPole);
    box(matDarkWood, 0.34, 2.05, 0, 0.72, 0.06, 0.06, cageG);
    const cageBody = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.52, 8, 1, true), new T.MeshBasicMaterial({ color: 0x9c7e54, wireframe: true }));
    cageBody.position.set(0.62, 1.66, 0); cageG.add(cageBody);
    const birdBody = new T.Mesh(new T.SphereGeometry(0.11, 8, 8), matBirdBlue); birdBody.position.set(0.62, 1.64, 0);
    const birdChest = new T.Mesh(new T.SphereGeometry(0.08, 8, 6), matBirdRed); birdChest.position.set(0.66, 1.60, 0.05);
    cageG.add(birdBody, birdChest);
    // Woven picnic basket on upper-left lawn
    const basket = new T.Mesh(new T.CylinderGeometry(0.28, 0.20, 0.28, 10), matWarmBamboo); basket.position.set(-8.6, 2.16, -6.9); scene.add(basket);
    scene.add(cageG);

    // 5B. Bright Spring-Green Backdrop Trees behind Gatehouse Pavilion (门楼后方鲜亮嫩绿大树冠 + 树干落地!)
    const sTrunk = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 2.2, 7), matTreeTrunk);
    sTrunk.position.set(1.3, 3.1, -8.9); scene.add(sTrunk);
    addCard(matSpringTreeCard, 1.3, 2.4, -8.9, 4.8, 4.4, true);
    addCard(matSpringTreeCard, -3.2, 2.1, -9.2, 4.0, 3.6, true);
    // Wooden rustic garden fence behind upper lawn
    for (let i = 0; i < 4; i++) {
      box(matDarkWood, -6.2 + i * 0.82, 2.45, -10.2, 0.08, 0.85, 0.08);
    }
    box(matDarkWood, -5.0, 2.68, -10.2, 2.8, 0.07, 0.07);

    // 5C. Stone Lotus Basin + Wooden Bucket with Dipper + Folded Linen Bench (内收至高台内侧，100% 避开石栏杆零穿模!)
    box(matStone, 1.55, 2.24, -2.75, 1.32, 0.46, 0.74);
    const basinW = new T.Mesh(new T.PlaneGeometry(1.10, 0.52), pondMat);
    basinW.rotation.x = -Math.PI / 2; basinW.position.set(1.55, 2.49, -2.75); scene.add(basinW); normalPassExclude.push(basinW);
    // Tiny floating lotus leaf & pink blossom inside stone basin
    const bLeaf = new T.Mesh(new T.CircleGeometry(0.16, 10), matLotusLeaf); bLeaf.rotation.x = -Math.PI / 2; bLeaf.position.set(1.38, 2.51, -2.72); scene.add(bLeaf);
    const bBud = new T.Mesh(new T.ConeGeometry(0.07, 0.14, 6), matLotusPink); bBud.position.set(1.72, 2.56, -2.76); scene.add(bBud);
    // Wooden bucket + long-handled dipper safely clear of balustrade
    const bucket = new T.Mesh(new T.CylinderGeometry(0.23, 0.19, 0.38, 10), matDarkWood);
    bucket.position.set(0.55, 2.20, -2.65); addR5Outline(bucket, false); scene.add(bucket);
    const dipper = new T.Mesh(new T.CylinderGeometry(0.02, 0.025, 0.52, 6), matWarmBamboo);
    dipper.position.set(0.58, 2.48, -2.65); dipper.rotation.z = -0.35; scene.add(dipper);
    // Wooden bench with folded blue & ivory cloth tucked cleanly inside east terrace
    box(matWarmBamboo, 2.25, 2.18, -3.75, 1.08, 0.30, 0.58);
    box(matClothBlue, 2.25, 2.40, -3.75, 0.56, 0.14, 0.42);
    box(matPlaster, 2.25, 2.52, -3.75, 0.50, 0.11, 0.38);

    // 5E. Twin Stone Bunnies at Wishing Tree Planter + Bamboo Water Spout + Log Stools (古树石兔/竹筒活水/木桩凳)
    [[-5.25, 1.32, 1.85], [-3.25, 1.32, 2.15]].forEach(([rx, ry, rz]) => {
      const sb = new T.Mesh(new T.CapsuleGeometry(0.14, 0.22, 4, 8), createGongbiMat(0x9fb0a8));
      sb.position.set(rx, ry, rz); addR5Outline(sb, false); scene.add(sb);
    });
    // Bamboo spout flowing between the two mid-courtyard water jars
    const spoutPipe = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.72, 6), matBamboo);
    spoutPipe.position.set(-9.35, 1.62, 2.02); spoutPipe.rotation.x = 0.85; scene.add(spoutPipe);
    // Log stools around mid-courtyard tea table
    [[-7.4, 1.18, 0.75], [-8.9, 1.18, 0.95], [-8.1, 1.18, 1.45]].forEach(([sx, sy, sz]) => {
      const st = new T.Mesh(new T.CylinderGeometry(0.22, 0.24, 0.36, 10), matWarmBamboo);
      st.position.set(sx, sy, sz); addR5Outline(st, false); scene.add(st);
    });

    // 5F. Perforated Taihu Scholar Rock + Tall Stemmed Lotus + Bamboo Fence around Spring Basin (多孔太湖石/高茎大荷叶/竹篱圆泉)
    addCard(matTaihuCard, 7.6, 0.0, 5.8, 2.1, 2.1, false);
    addCard(matTaihuCard, -4.6, 0.45, 10.2, 1.6, 1.6, false);
    // Tall umbrella-like stemmed lotus leaves
    [[2.9, 0.65, -1.6, 0.62], [3.5, 0.82, -1.3, 0.55], [7.2, 0.68, 4.6, 0.58]].forEach(([lx, ly, lz, lr]) => {
      const stem = new T.Mesh(new T.CylinderGeometry(0.025, 0.03, ly, 5), matBamboo);
      stem.position.set(lx, ly * 0.5, lz); scene.add(stem);
      const leaf = new T.Mesh(new T.CircleGeometry(lr, 14, 0, Math.PI * 1.85), matLotusLeaf);
      leaf.rotation.x = -Math.PI / 2 + 0.15; leaf.position.set(lx, ly, lz); scene.add(leaf); normalPassExclude.push(leaf);
    });
    // Mini bamboo fence hugging the round spring basin
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.65 + (i / 6) * Math.PI * 0.85;
      const fx = -1.2 + Math.cos(a) * 1.18, fz = 6.2 + Math.sin(a) * 1.18;
      const fp = new T.Mesh(new T.CylinderGeometry(0.028, 0.032, 0.48, 5), matWarmBamboo);
      fp.position.set(fx, 0.68, fz); scene.add(fp);
    }

    // 5G. Two Baby Yellow Ducklings trailing White Duck + Waterside Chair (两只小黄鸭雏 + 池边小木椅)
    const ducklings = [];
    for (let i = 0; i < 2; i++) {
      const dl = new T.Mesh(new T.SphereGeometry(0.10, 8, 6), matYellowDuck);
      dl.scale.set(0.9, 0.8, 1.15); dl.position.set(-6.0 + i * 0.25, 0.53, 9.0);
      scene.add(dl); ducklings.push(dl);
    }
    // Tiny rustic wooden chair next to duck pond
    const pChair = new T.Group(); pChair.position.set(-4.5, 0.45, 8.6); pChair.rotation.y = -0.6;
    box(matDarkWood, 0, 0.30, 0, 0.42, 0.06, 0.42, pChair);
    box(matDarkWood, -0.18, 0.62, 0, 0.06, 0.62, 0.40, pChair);
    scene.add(pChair);

    // 5H. Studio Red Screen & Porcelain Vase with Flowers (画榭朱红屏风与青花插瓶)
    box(matWood, 6.2, 1.25, 9.1, 0.14, 1.35, 0.88);
    const vase = new T.Mesh(new T.CylinderGeometry(0.11, 0.15, 0.42, 10), matClothBlue);
    vase.position.set(2.85, 0.68, 9.35); addR5Outline(vase, false); scene.add(vase);

    animatedCallbacks.push((t, _dt, reduce) => {
      if (reduce) return;
      swayers.forEach(s => { s.obj.rotation.z = Math.sin(t * 1.55 + s.phase) * s.amp; });
      const hop = Math.max(0, Math.sin(t * 2.4));
      bunny.position.y = 2.08 + hop * hop * 0.24;
      bunny.rotation.y = 0.55 + Math.sin(t * 0.7) * 0.25;
      birdBody.position.y = 1.64 + Math.sin(t * 5.2) * 0.025;
      birdChest.position.y = 1.60 + Math.sin(t * 5.2) * 0.025;
      smokePuffs.forEach(sp => {
        const cyc = (t * 0.45 + sp.phase) % 2.4;
        sp.mesh.position.y = 0.82 + cyc * 0.55;
        sp.mesh.position.x = 7.6 + Math.sin(cyc * 3.0) * 0.12;
        sp.mesh.scale.setScalar(0.75 + cyc * 0.35);
      });
      const ka = t * 0.42;
      koi.position.set(4.6 + Math.cos(ka) * 1.9, 0.02 + Math.sin(t * 2.2) * 0.03, 3.9 + Math.sin(ka) * 1.3);
      koi.rotation.y = Math.atan2(-Math.sin(ka) * 1.9, Math.cos(ka) * 1.3);
      koiTail.rotation.y = Math.sin(t * 7.5) * 0.35;
      const da = t * 0.55;
      duck.position.set(-6.4 + Math.cos(da) * 0.65, 0.55 + Math.sin(t * 3.0) * 0.025, 8.8 + Math.sin(da) * 0.42);
      duck.rotation.y = Math.atan2(-Math.sin(da) * 0.65, Math.cos(da) * 0.42);
      ducklings.forEach((dl, i) => {
        const dla = da - (i + 1) * 0.42;
        dl.position.set(-6.4 + Math.cos(dla) * 0.65, 0.52 + Math.sin(t * 3.8 + i) * 0.02, 8.8 + Math.sin(dla) * 0.42);
      });
    });

    function onTimeOfDay(tod) {
      if (tod === 'dusk') {
        sharedU.uDusk.value = 1.0;
        scene.background.setHex(0x213038);
        if (scene.fog) scene.fog.color.setHex(0x213038);
        hdMats.forEach(m => m.color.setHex(0x7d98a6));
        lanternLights.forEach(l => { l.intensity = 2.6; });
        lanternMats.forEach(m => { m.emissiveIntensity = 1.65; });
      } else if (tod === 'morning') {
        sharedU.uDusk.value = 0.0;
        sharedU.uLightColor.value.setHex(0xf4fffc);
        scene.background.setHex(0xd6eae3);
        if (scene.fog) scene.fog.color.setHex(0xd6eae3);
        hdMats.forEach(m => m.color.setHex(0xf4fffc));
      } else {
        sharedU.uDusk.value = 0.0;
        sharedU.uLightColor.value.setHex(0xfffdf6);
        scene.background.setHex(0xe4ede0);
        if (scene.fog) scene.fog.color.setHex(0xe4ede0);
        hdMats.forEach(m => m.color.setHex(0xffffff));
      }
    }

    scene.fog = null; // Keep crisp airy Gongbi watercolor clarity matching R6!

    return {
      postFX: { enabled: false, inkStrength: 0.72, watercolor: 0.48, wobble: 0.62, paper: 0.42 },
      normalPassExclude,
      onTimeOfDay,
      onUpdate(t, dt, reduce) { animatedCallbacks.forEach(fn => fn(t, dt, reduce)); }
    };
  }

  global.buildJiangnanGardenScene = buildJiangnanGardenScene;
})(window);
