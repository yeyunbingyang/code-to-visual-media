/* 4-Direction (Front / Right / Back / Left) High-Detail Gongbi Hand-Painted Character Sprites (512x768) */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  function drawDiamondPattern(ctx, x0, y0, w, h, step, color, r = 7) {
    ctx.save();
    ctx.fillStyle = color;
    for (let y = y0; y < y0 + h; y += step) {
      for (let x = x0; x < x0 + w; x += step) {
        const ox = x + ((Math.floor((y - y0) / step) % 2) * (step * 0.5));
        ctx.beginPath();
        ctx.moveTo(ox, y - r); ctx.lineTo(ox + r, y); ctx.lineTo(ox, y + r); ctx.lineTo(ox - r, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawFace(ctx, cx, cy, dir, withBeard = true) {
    const ink = '#281f19';
    ctx.fillStyle = '#e0b990';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (dir === 'back') return;

    const shift = dir === 'right' ? 14 : (dir === 'left' ? -14 : 0);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;

    if (dir === 'front') {
      // Brows & eyes
      ctx.beginPath(); ctx.moveTo(cx - 18, cy - 6); ctx.quadraticCurveTo(cx - 11, cy - 10, cx - 5, cy - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 5, cy - 6); ctx.quadraticCurveTo(cx + 11, cy - 10, cx + 18, cy - 6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx - 11, cy + 2, 3.8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 11, cy + 2, 3.8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      // Nose
      ctx.strokeStyle = 'rgba(72,48,32,0.6)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 2, cy + 14); ctx.lineTo(cx + 3, cy + 15); ctx.stroke();
      if (withBeard) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 14, cy + 22); ctx.quadraticCurveTo(cx, cy + 17, cx + 14, cy + 22); ctx.stroke();
        ctx.fillStyle = 'rgba(38,30,24,0.85)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 33, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = '#7c4534';
        ctx.beginPath(); ctx.moveTo(cx - 7, cy + 23); ctx.quadraticCurveTo(cx, cy + 25, cx + 7, cy + 23); ctx.stroke();
      }
    } else {
      // Side profile eye, brow & beard
      ctx.beginPath(); ctx.moveTo(cx + shift - 6, cy - 6); ctx.lineTo(cx + shift + 6, cy - 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + shift + 2, cy + 2, 3.6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      if (withBeard) {
        ctx.fillStyle = 'rgba(38,30,24,0.85)';
        ctx.beginPath(); ctx.ellipse(cx + shift + 4, cy + 30, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // =========================================================================
  // 1. JADE-GREEN OFFICIAL (绿袍官员 · 前/右/后/左 四方向工笔手绘)
  // =========================================================================
  function paintJadeOfficial(ctx, dir) {
    const ink = '#281f19';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const cx = 256;
    const isSide = dir === 'left' || dir === 'right';
    const wHalf = isSide ? 66 : 94;

    // Boots
    ctx.fillStyle = '#25211e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    if (isSide) {
      const f = dir === 'right' ? 1 : -1;
      ctx.beginPath(); ctx.roundRect(cx - 26 + f * 8, 692, 56, 28, 8); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.roundRect(cx - 64, 692, 46, 28, 8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(cx + 18, 692, 46, 28, 8); ctx.fill(); ctx.stroke();
    }

    // Full-length A-line jade robe body
    const g = ctx.createLinearGradient(cx - wHalf, 190, cx + wHalf, 700);
    g.addColorStop(0, '#629870');
    g.addColorStop(0.55, '#528760');
    g.addColorStop(1, '#3d6b4a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - wHalf * 0.68, 200);
    ctx.quadraticCurveTo(cx, 178, cx + wHalf * 0.68, 200);
    ctx.lineTo(cx + wHalf * 1.12, 696);
    ctx.quadraticCurveTo(cx, 712, cx - wHalf * 1.12, 696);
    ctx.closePath();
    ctx.fill();

    // Clip diamond damask pattern inside robe
    ctx.save();
    ctx.clip();
    drawDiamondPattern(ctx, cx - 120, 200, 240, 500, 42, 'rgba(176, 224, 186, 0.45)', 9);
    // Soft vertical Gongbi drapery fold ink lines
    ctx.strokeStyle = 'rgba(28, 56, 36, 0.35)';
    ctx.lineWidth = 3;
    for (let dx = -wHalf * 0.65; dx <= wHalf * 0.65; dx += 36) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.6, 355);
      ctx.quadraticCurveTo(cx + dx * 0.85, 520, cx + dx, 695);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp outer Gongbi ink contour
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - wHalf * 0.68, 200);
    ctx.quadraticCurveTo(cx, 178, cx + wHalf * 0.68, 200);
    ctx.lineTo(cx + wHalf * 1.12, 696);
    ctx.quadraticCurveTo(cx, 712, cx - wHalf * 1.12, 696);
    ctx.closePath();
    ctx.stroke();

    // Cross-collar (front only)
    if (dir === 'front') {
      ctx.strokeStyle = '#efe7d6';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 24, 198); ctx.lineTo(cx, 232); ctx.lineTo(cx + 24, 198);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - 26, 198); ctx.lineTo(cx + 12, 246);
      ctx.moveTo(cx + 26, 198); ctx.lineTo(cx - 4, 232);
      ctx.stroke();
    }

    // Dark-green cloth waist sash + twin hanging sash tails (front) or back bow
    ctx.fillStyle = '#2b3d31';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(cx - wHalf * 0.72, 336, wHalf * 1.44, 22, 6);
    ctx.fill(); ctx.stroke();
    if (dir === 'front') {
      ctx.beginPath(); ctx.arc(cx, 347, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 8, 358); ctx.lineTo(cx - 20, 488); ctx.lineTo(cx - 4, 488); ctx.lineTo(cx + 2, 358); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 6, 358); ctx.lineTo(cx + 24, 466); ctx.lineTo(cx + 10, 466); ctx.lineTo(cx - 2, 358); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Wide hanging jade sleeves & hands
    const drawSleeve = (sx, w) => {
      ctx.fillStyle = '#568d65';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - w * 0.5, 208);
      ctx.lineTo(sx + w * 0.5, 208);
      ctx.lineTo(sx + w * 0.65, 424);
      ctx.lineTo(sx - w * 0.65, 424);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Hand peeking out
      ctx.fillStyle = '#e0b990';
      ctx.beginPath(); ctx.ellipse(sx, 438, 16, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    if (isSide) {
      drawSleeve(cx + (dir === 'right' ? 6 : -6), 46);
    } else {
      drawSleeve(cx - 86, 42);
      drawSleeve(cx + 86, 42);
    }

    // Head + Tall Wingless Black Song Cap (高顶无翅乌帽)
    drawFace(ctx, cx, 146, dir, true);
    ctx.fillStyle = '#23201e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    if (dir === 'back') {
      ctx.beginPath(); ctx.ellipse(cx, 146, 36, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 34, 122);
    ctx.lineTo(cx - 28, 72);
    ctx.quadraticCurveTo(cx, 54, cx + 28, 72);
    ctx.lineTo(cx + 34, 122);
    ctx.quadraticCurveTo(cx, 130, cx - 34, 122);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // =========================================================================
  // 2. BOWING INDIGO OFFICIAL (蓝袍拱手行礼官 · 前/右/后/左 四方向)
  // =========================================================================
  function paintIndigoOfficial(ctx, dir) {
    const ink = '#281f19';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const isSide = dir === 'left' || dir === 'right';
    const f = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    const cx = 256 - f * 18;

    // Black shoes with thick white soles
    const drawShoe = (x) => {
      ctx.fillStyle = '#f2ebdc';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.5;
      ctx.fillRect(x - 24, 704, 48, 14);
      ctx.strokeRect(x - 24, 704, 48, 14);
      ctx.fillStyle = '#23201d';
      ctx.beginPath(); ctx.roundRect(x - 22, 682, 44, 24, 6); ctx.fill(); ctx.stroke();
    };
    if (isSide) { drawShoe(cx + f * 12); } else { drawShoe(cx - 32); drawShoe(cx + 32); }

    // Wide cream trousers visible below knee-length indigo robe
    ctx.fillStyle = '#e8d9bc';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    if (isSide) {
      ctx.fillRect(cx - 34, 570, 68, 118);
      ctx.strokeRect(cx - 34, 570, 68, 118);
    } else {
      ctx.fillRect(cx - 56, 570, 50, 118); ctx.strokeRect(cx - 56, 570, 50, 118);
      ctx.fillRect(cx + 6, 570, 50, 118); ctx.strokeRect(cx + 6, 570, 50, 118);
    }

    // Indigo knee-length robe (arched forward in side views!)
    const traceIndigoRobe = () => {
      ctx.beginPath();
      if (isSide) {
        ctx.moveTo(cx - 54 * f, 588);
        ctx.quadraticCurveTo(cx - 64 * f, 360, cx - 20 * f, 232);
        ctx.quadraticCurveTo(cx + 42 * f, 212, cx + 82 * f, 268);
        ctx.lineTo(cx + 52 * f, 385);
        ctx.lineTo(cx + 58 * f, 588);
        ctx.closePath();
      } else {
        ctx.moveTo(cx - 72, 230);
        ctx.quadraticCurveTo(cx, 206, cx + 72, 230);
        ctx.lineTo(cx + 80, 588);
        ctx.lineTo(cx - 80, 588);
        ctx.closePath();
      }
    };
    ctx.fillStyle = '#44617c';
    traceIndigoRobe();
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawDiamondPattern(ctx, 110, 210, 290, 380, 30, 'rgba(150, 184, 212, 0.36)', 6);
    // Brick-red bottom hem border
    ctx.fillStyle = '#9b4a38';
    ctx.fillRect(100, 552, 312, 40);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(100, 552); ctx.lineTo(412, 552); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    traceIndigoRobe();
    ctx.stroke();

    // Sage-green thin waist sash
    ctx.fillStyle = '#91a68a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - 64, 370, 128, 16, 5);
    ctx.fill(); ctx.stroke();

    // Raised high-salute bowing sleeves + brick-red inner cuffs
    if (isSide) {
      ctx.fillStyle = '#4c6a86';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + 20 * f, 250);
      ctx.lineTo(cx + 124 * f, 240);
      ctx.lineTo(cx + 128 * f, 292);
      ctx.lineTo(cx + 32 * f, 308);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9b4a38';
      ctx.fillRect(cx + 116 * f - 8, 242, 16, 46);
      ctx.fillStyle = '#e0b990';
      ctx.beginPath(); ctx.arc(cx + 132 * f, 260, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (dir === 'front') {
      ctx.fillStyle = '#4c6a86';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(cx - 78, 232, 156, 62, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0b990';
      ctx.beginPath(); ctx.arc(cx, 258, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Head with black hair & white silk topknot cap (白巾束发)
    const hx = cx + (isSide ? 66 * f : 0);
    const hy = isSide ? 202 : 186;
    drawFace(ctx, hx, hy, dir, false);
    ctx.fillStyle = '#23201e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    if (dir === 'back') {
      ctx.beginPath(); ctx.ellipse(hx, hy, 35, 39, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(hx - f * 6, hy - 8, 34, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#f0eadb';
    ctx.beginPath(); ctx.roundRect(hx - 14 - f * 12, hy - 54, 28, 22, 6); ctx.fill(); ctx.stroke();
  }

  // =========================================================================
  // 3. IMPERIAL GUARD (红边银灰铁甲卫兵 · 前/右/后/左 四方向)
  // =========================================================================
  function paintGuard(ctx, dir) {
    const ink = '#281f19';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const cx = 256;
    const isSide = dir === 'left' || dir === 'right';
    const wHalf = isSide ? 54 : 82;

    // Tall black boots & slate-grey trousers
    ctx.lineWidth = 4;
    ctx.strokeStyle = ink;
    const drawLeg = (lx) => {
      ctx.fillStyle = '#62676d';
      ctx.fillRect(lx - 22, 515, 44, 100); ctx.strokeRect(lx - 22, 515, 44, 100);
      ctx.fillStyle = '#24211e';
      ctx.beginPath(); ctx.roundRect(lx - 22, 608, 44, 112, 8); ctx.fill(); ctx.stroke();
    };
    if (isSide) { drawLeg(cx); } else { drawLeg(cx - 34); drawLeg(cx + 34); }

    // Lamellar armor cuirass + split war skirt
    ctx.fillStyle = '#4e4a47';
    ctx.beginPath();
    ctx.moveTo(cx - wHalf * 0.85, 200);
    ctx.lineTo(cx + wHalf * 0.85, 200);
    ctx.lineTo(cx + wHalf * 1.02, 548);
    ctx.lineTo(cx - wHalf * 1.02, 548);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Dense silver-grey lamellar scales
    for (let y = 224; y < 524; y += 26) {
      for (let x = cx - 100; x < cx + 100; x += 14) {
        ctx.fillStyle = '#b4b0a8';
        ctx.fillRect(x + 2, y + 2, 9, 19);
        ctx.strokeStyle = '#2b241f';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x + 1.5, y + 1.5, 10, 20);
      }
      ctx.fillStyle = '#8d4436';
      ctx.fillRect(cx - 110, y + 21, 220, 3.5);
    }
    // Bold brick-red shoulder yoke & bottom border
    ctx.fillStyle = '#8f4436';
    ctx.fillRect(cx - 110, 196, 220, 30);
    ctx.fillRect(cx - 110, 524, 220, 26);
    if (dir === 'front') {
      ctx.strokeStyle = '#9c4c3c';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(cx - 80, 222); ctx.quadraticCurveTo(cx, 268, cx + 80, 222); ctx.stroke();
      // Front center skirt slit
      ctx.fillStyle = '#25201c';
      ctx.fillRect(cx - 4, 412, 8, 138);
    }
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Leather waist belt + hip pouch
    ctx.fillStyle = '#543526';
    ctx.fillRect(cx - wHalf * 0.88, 376, wHalf * 1.76, 22);
    ctx.strokeRect(cx - wHalf * 0.88, 376, wHalf * 1.76, 22);
    if (dir === 'front') {
      ctx.beginPath(); ctx.roundRect(cx + 12, 396, 44, 42, 6); ctx.fill(); ctx.stroke();
    }

    // Hanging armored sleeves & hands
    const drawArm = (ax, w) => {
      ctx.fillStyle = '#8f4436';
      ctx.beginPath(); ctx.roundRect(ax - w * 0.5, 208, w, 198, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9a968e';
      ctx.fillRect(ax - w * 0.44, 248, w * 0.88, 108);
      ctx.strokeRect(ax - w * 0.44, 248, w * 0.88, 108);
      ctx.fillStyle = '#e0b990';
      ctx.beginPath(); ctx.ellipse(ax, 422, 16, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    if (isSide) { drawArm(cx, 44); } else { drawArm(cx - 82, 38); drawArm(cx + 82, 38); }

    // Bearded head + domed charcoal military cap
    drawFace(ctx, cx, 148, dir, true);
    ctx.fillStyle = '#363638';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    if (dir === 'back') {
      ctx.beginPath(); ctx.ellipse(cx, 148, 36, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 38, 126);
    ctx.quadraticCurveTo(cx - 34, 72, cx, 68);
    ctx.quadraticCurveTo(cx + 34, 72, cx + 38, 126);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  function createFourDirSprites(T, kind) {
    const dirs = ['front', 'right', 'back', 'left'];
    const map = {};
    dirs.forEach(dir => {
      const [c, ctx] = makeCanvas(512, 768);
      if (kind === 'official-green') paintJadeOfficial(ctx, dir);
      else if (kind === 'official-bow') paintIndigoOfficial(ctx, dir);
      else paintGuard(ctx, dir);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      map[dir] = tex;
    });
    return map;
  }

  global.createFourDirSprites = createFourDirSprites;
})(window);
