/**
 * 48x48 精细 Q 版像素角色、48x48 柔和半身肖像与生态配角精灵引擎
 * 严格对照 Hearthmeadow / Forest Canyon / Crystal Spire 原图比例与配色打造
 */
(function (global) {
  'use strict';

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // 带圆润轮廓的小辅助：画一个带 1px 深色外框的色块
  function box(ctx, x, y, w, h, fill, outline = '#241814') {
    px(ctx, x, y + 1, w, h - 2, outline);
    px(ctx, x + 1, y, w - 2, h, outline);
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }

  /**
   * 像素级 4 邻域 1px 连续深色外轮廓后处理（还原手绘 Aseprite 紧致黑棕描边）
   */
  function applyPixelOutline(ctx, w, h, outlineRgba = [28, 17, 13, 255]) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const out = new Uint8ClampedArray(d);
    const isSolid = (x, y) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return false;
      return d[(y * w + x) * 4 + 3] > 180;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] > 180) continue;
        if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
          out[i] = outlineRgba[0];
          out[i + 1] = outlineRgba[1];
          out[i + 2] = outlineRgba[2];
          out[i + 3] = outlineRgba[3];
        }
      }
    }
    img.data.set(out);
    ctx.putImageData(img, 0, 0);
  }

  // ====== 1A. Arlen 背面（精准还原特写：棕刺头、红披风金家徽金边、斜背蓝柄金球剑+银鞘、护肩蓝袖棕护腕） ======
  function drawArlenBack(ctx, anim, f) {
    const isWalk = anim === 'walk';
    const bob = isWalk ? [0, -1, 0, 0, -1, 0][f % 6] : [0, 0, 1, 0][f % 4];
    const stepL = isWalk ? [0, -2, -2, 0, 1, 1][f % 6] : 0;
    const stepR = isWalk ? [0, 1, 1, 0, -2, -2][f % 6] : 0;
    const capeSway = isWalk ? [0, -1, -1, 0, 1, 1][f % 6] : [0, 0, -1, 0][f % 4];
    const armL = isWalk ? [0, 1, 1, 0, -1, -1][f % 6] : 0;
    const armR = isWalk ? [0, -1, -1, 0, 1, 1][f % 6] : 0;

    // 1. 斜背长剑（右上蓝柄金球剑首 + 左下银白剑鞘）
    // 右上剑柄（从右肩上方 45° 斜伸）
    for (let k = 0; k < 5; k++) {
      px(ctx, 29 + k, 18 - k + bob, 2, 2, k === 4 ? '#f5cf58' : '#2a4d8f');
    }
    px(ctx, 33, 13 + bob, 3, 2, '#f5cf58'); // 金球剑首
    px(ctx, 34, 13 + bob, 1, 1, '#fff5b8');
    px(ctx, 28, 18 + bob, 3, 2, '#d9a841'); // 金护手
    // 左下斜穿而出的银白剑鞘
    for (let k = 0; k < 8; k++) {
      px(ctx, 21 - k, 28 + k + bob, 2, 2, k % 2 === 0 ? '#dce3eb' : '#9aa6b5');
    }
    px(ctx, 13, 35 + bob, 2, 2, '#ffffff'); // 鞘尖高光

    // 2. 深蓝裤腿与圆润棕靴（左右交替迈步）
    px(ctx, 18, 35 + stepL, 5, 4, '#243a63');
    px(ctx, 17, 38 + stepL, 6, 4, '#4f301e');
    px(ctx, 18, 39 + stepL, 4, 2, '#73482f');
    px(ctx, 17, 41 + stepL, 6, 1, '#2b1910');

    px(ctx, 25, 35 + stepR, 5, 4, '#243a63');
    px(ctx, 25, 38 + stepR, 6, 4, '#4f301e');
    px(ctx, 26, 39 + stepR, 4, 2, '#73482f');
    px(ctx, 25, 41 + stepR, 6, 1, '#2b1910');

    // 3. 左右手臂（银灰护肩 → 深蓝袖 → 棕皮护腕 → 肉色握拳）
    // 左臂
    px(ctx, 14, 21 + bob + armL, 4, 4, '#b8c2cf');
    px(ctx, 15, 22 + bob + armL, 2, 2, '#e6edf5');
    px(ctx, 13, 24 + bob + armL, 4, 4, '#2a4a82');
    px(ctx, 12, 28 + bob + armL, 4, 3, '#7d4d2c');
    px(ctx, 12, 31 + bob + armL, 4, 3, '#e8b994');
    px(ctx, 13, 33 + bob + armL, 2, 1, '#c48d68');
    // 右臂
    px(ctx, 30, 21 + bob + armR, 4, 4, '#b8c2cf');
    px(ctx, 31, 22 + bob + armR, 2, 2, '#e6edf5');
    px(ctx, 31, 24 + bob + armR, 4, 4, '#2a4a82');
    px(ctx, 32, 28 + bob + armR, 4, 3, '#7d4d2c');
    px(ctx, 32, 31 + bob + armR, 4, 3, '#e8b994');
    px(ctx, 33, 33 + bob + armR, 2, 1, '#c48d68');

    // 4. 鲜红披风（梯形下摆微张 + 领口暗红褶皱 + 金色下摆边 + 中央金色展翅家徽！）
    for (let row = 0; row < 17; row++) {
      const halfW = 7 + Math.floor(row * 0.28);
      const cx = 24 + (row > 8 ? capeSway : 0);
      const y = 20 + row + bob;
      let col = '#a6262a';
      if (row < 3) col = '#7d1b20'; // 领口褶皱阴影
      else if (row > 14) col = '#e8b954'; // 金色下摆镶边
      else if (row === 14) col = '#8c1d22'; // 金边上方暗线
      px(ctx, cx - halfW, y, halfW * 2, 1, col);
      // 披风右侧暖红高光面
      if (row >= 3 && row <= 13) {
        px(ctx, cx - halfW + 2, y, Math.max(2, halfW - 3), 1, '#c93838');
      }
    }
    // 披风领口暗红围领弧线
    px(ctx, 17, 19 + bob, 14, 2, '#8c1e24');
    px(ctx, 19, 21 + bob, 10, 1, '#5e1318');

    // 披风正中央金色展翅十字家徽（精准还原截图标志性图案！）
    const ex = 24 + capeSway, ey = 25 + bob;
    px(ctx, ex - 1, ey, 2, 7, '#f7d974');     // 中轴剑身
    px(ctx, ex - 1, ey, 2, 2, '#fff5bd');     // 顶部高光
    px(ctx, ex - 4, ey + 1, 3, 2, '#e8b648'); // 左翼展开
    px(ctx, ex + 1, ey + 1, 3, 2, '#e8b648'); // 右翼展开
    px(ctx, ex - 3, ey + 3, 2, 2, '#f7d974'); // 左下翼羽
    px(ctx, ex + 1, ey + 3, 2, 2, '#f7d974'); // 右下翼羽
    px(ctx, ex, ey + 7, 1, 2, '#d9a136');     // 底部尖尾

    // 5. 后脑勺多簇锯齿棕刺头（露出左右小耳朵 + 3 阶暖棕层次）
    // 左右小耳朵
    px(ctx, 15, 15 + bob, 2, 3, '#e6b794');
    px(ctx, 31, 15 + bob, 2, 3, '#e6b794');
    // 后颈蓝衣领
    px(ctx, 19, 18 + bob, 10, 2, '#2a4a82');
    // 头发主体（深棕底 + 中棕主体 + 顶部暖棕高光簇）
    px(ctx, 15, 9 + bob, 18, 9, '#4f2918');
    px(ctx, 16, 7 + bob, 16, 10, '#6e3b22');
    px(ctx, 17, 6 + bob, 14, 7, '#874c2c');
    // 锯齿刺猬发尖（顶部与两侧放射状发簇）
    px(ctx, 18, 4 + bob, 3, 3, '#874c2c');
    px(ctx, 22, 3 + bob, 4, 4, '#a66238');
    px(ctx, 27, 4 + bob, 3, 3, '#874c2c');
    px(ctx, 14, 8 + bob, 3, 3, '#5e311c');
    px(ctx, 31, 8 + bob, 3, 3, '#5e311c');
    px(ctx, 13, 12 + bob, 3, 3, '#4f2918');
    px(ctx, 32, 12 + bob, 3, 3, '#4f2918');
    // 发丝内部暖光层次
    px(ctx, 19, 7 + bob, 4, 2, '#b87246');
    px(ctx, 25, 8 + bob, 4, 2, '#b87246');
    px(ctx, 21, 11 + bob, 5, 2, '#592e1a');

    // 自动 4 邻域 1px 连续黑棕外轮廓描边
    applyPixelOutline(ctx, 48, 48, [26, 16, 12, 255]);

    // 脚底左偏柔和椭圆投影（不参与描边，保持自然地面接触感）
    ctx.globalCompositeOperation = 'destination-over';
    px(ctx, 12, 41, 20, 4, 'rgba(22, 18, 28, 0.42)');
    px(ctx, 14, 40, 16, 2, 'rgba(22, 18, 28, 0.28)');
    ctx.globalCompositeOperation = 'source-over';
  }

  // ====== 1B. Arlen 正面（朝向镜头，同样采用自动 1px 连续描边） ======
  function drawArlenFront(ctx, anim, f) {
    const isWalk = anim === 'walk';
    const bob = isWalk ? [0, -1, 0, 0, -1, 0][f % 6] : [0, 0, 1, 0][f % 4];
    const stepL = isWalk ? [0, -2, -2, 0, 1, 1][f % 6] : 0;
    const stepR = isWalk ? [0, 1, 1, 0, -2, -2][f % 6] : 0;

    // 剑柄露出右肩
    for (let k = 0; k < 4; k++) px(ctx, 30 + k, 17 - k + bob, 2, 2, k === 3 ? '#f5cf58' : '#2a4d8f');
    // 红色披风两侧露边
    px(ctx, 14, 22 + bob, 20, 13, '#a6262a');
    px(ctx, 14, 34 + bob, 20, 2, '#e8b954');

    // 裤腿与棕靴
    px(ctx, 18, 35 + stepL, 5, 4, '#243a63');
    px(ctx, 17, 38 + stepL, 6, 4, '#4f301e');
    px(ctx, 18, 39 + stepL, 4, 2, '#73482f');
    px(ctx, 25, 35 + stepR, 5, 4, '#243a63');
    px(ctx, 25, 38 + stepR, 6, 4, '#4f301e');
    px(ctx, 26, 39 + stepR, 4, 2, '#73482f');

    // 深蓝骑士衣 + 金扣腰带 + 红披风领
    px(ctx, 17, 21 + bob, 14, 14, '#2a4a82');
    px(ctx, 18, 22 + bob, 7, 11, '#3d69b0');
    px(ctx, 17, 31 + bob, 14, 2, '#4f301e');
    px(ctx, 23, 31 + bob, 2, 2, '#f5cf58');
    px(ctx, 16, 20 + bob, 16, 3, '#c93438');
    px(ctx, 18, 20 + bob, 8, 1, '#f0605b');
    // 手臂
    px(ctx, 13, 22 + bob, 4, 9, '#2a4a82'); px(ctx, 13, 30 + bob, 4, 3, '#e8b994');
    px(ctx, 31, 22 + bob, 4, 9, '#2a4a82'); px(ctx, 31, 30 + bob, 4, 3, '#e8b994');

    // 面部与坚定双眸
    px(ctx, 16, 10 + bob, 16, 11, '#f7cfa8');
    px(ctx, 16, 19 + bob, 16, 2, '#dba079');
    px(ctx, 19, 14 + bob, 3, 4, '#211820'); px(ctx, 26, 14 + bob, 3, 4, '#211820');
    px(ctx, 19, 14 + bob, 1, 2, '#ffffff'); px(ctx, 26, 14 + bob, 1, 2, '#ffffff');
    // 蓬松刺猬刘海
    px(ctx, 15, 7 + bob, 18, 6, '#6e3b22');
    px(ctx, 18, 4 + bob, 3, 3, '#874c2c');
    px(ctx, 22, 3 + bob, 4, 4, '#a66238');
    px(ctx, 27, 4 + bob, 3, 3, '#874c2c');
    px(ctx, 14, 9 + bob, 3, 5, '#5e311c');
    px(ctx, 31, 9 + bob, 3, 5, '#5e311c');
    px(ctx, 19, 7 + bob, 8, 2, '#b87246');

    applyPixelOutline(ctx, 48, 48, [26, 16, 12, 255]);
    ctx.globalCompositeOperation = 'destination-over';
    px(ctx, 14, 41, 20, 4, 'rgba(22, 18, 28, 0.42)');
    ctx.globalCompositeOperation = 'source-over';
  }

  // ====== 1C. Arlen 侧面（默认朝右，朝左自动水平镜像） ======
  function drawArlenSide(ctx, anim, f) {
    const isWalk = anim === 'walk';
    const bob = isWalk ? [0, -1, 0, 0, -1, 0][f % 6] : [0, 0, 1, 0][f % 4];
    const l1 = isWalk ? [0, -3, -4, 0, 3, 4][f % 6] : 0;
    const l2 = isWalk ? [0, 3, 4, 0, -3, -4][f % 6] : 0;
    const sway = isWalk ? [-2, -4, -3, -2, -4, -3][f % 6] : [0, -1, -2, -1][f % 4];

    // 背后斜剑柄与飘扬红披风
    px(ctx, 14, 15 + bob, 3, 3, '#2a4d8f'); px(ctx, 12, 13 + bob, 3, 2, '#f5cf58');
    for (let row = 0; row < 15; row++) {
      const y = 21 + row + bob;
      const xShift = Math.round((row / 14) * sway);
      px(ctx, 12 + xShift, y, 10, 1, row > 12 ? '#e8b954' : '#b8282e');
    }

    // 迈步双腿
    px(ctx, 21 + Math.round(l1 * 0.6), 34, 5, 5, '#243a63');
    px(ctx, 20 + Math.round(l1 * 0.6), 38, 6, 4, '#4f301e');
    px(ctx, 22 + Math.round(l2 * 0.6), 34, 5, 5, '#243a63');
    px(ctx, 22 + Math.round(l2 * 0.6), 38, 6, 4, '#5e3924');

    // 躯干与护肩摆臂
    px(ctx, 18, 21 + bob, 11, 14, '#2a4a82');
    px(ctx, 18, 31 + bob, 11, 2, '#4f301e');
    px(ctx, 26, 31 + bob, 2, 2, '#f5cf58');
    px(ctx, 17, 20 + bob, 12, 3, '#c93438');
    px(ctx, 20 + Math.round(l2 * 0.4), 22 + bob, 5, 4, '#b8c2cf');
    px(ctx, 21 + Math.round(l2 * 0.4), 25 + bob, 4, 5, '#2a4a82');
    px(ctx, 21 + Math.round(l2 * 0.4), 30 + bob, 4, 3, '#e8b994');

    // 侧脸与棕刺头
    px(ctx, 18, 10 + bob, 13, 11, '#f7cfa8');
    px(ctx, 27, 14 + bob, 2, 4, '#211820'); px(ctx, 27, 14 + bob, 1, 2, '#ffffff');
    px(ctx, 15, 7 + bob, 16, 6, '#6e3b22');
    px(ctx, 14, 9 + bob, 6, 8, '#5e311c');
    px(ctx, 19, 4 + bob, 4, 4, '#a66238');
    px(ctx, 25, 5 + bob, 4, 3, '#874c2c');

    applyPixelOutline(ctx, 48, 48, [26, 16, 12, 255]);
    ctx.globalCompositeOperation = 'destination-over';
    px(ctx, 14, 41, 20, 4, 'rgba(22, 18, 28, 0.42)');
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawArlen(ctx, anim, f, dirKey) {
    if (dirKey === 'up') drawArlenBack(ctx, anim, f);
    else if (dirKey === 'left' || dirKey === 'right') drawArlenSide(ctx, anim, f);
    else drawArlenFront(ctx, anim, f);
  }

  // ====== 2. Elda（白头巾、暖棕发、白衬衫+棕紧身马甲+白围裙长裙） ======
  function drawElda(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    px(ctx, 14, 42, 20, 4, 'rgba(20,16,12,0.34)');

    // 棕裙与洁白大围裙
    box(ctx, 15, 30 + bob, 18, 12, '#6e4232', '#2b1914');
    px(ctx, 18, 31 + bob, 12, 10, '#f5f0e6');
    px(ctx, 20, 31 + bob, 6, 9, '#ffffff');
    px(ctx, 17, 41, 5, 2, '#3d241b'); px(ctx, 26, 41, 5, 2, '#3d241b');

    // 白袖衬衫 + 深棕系带马甲
    box(ctx, 14, 23 + bob, 20, 9, '#f5f0e6', '#2b1914');
    px(ctx, 18, 24 + bob, 12, 7, '#5c3426');
    px(ctx, 21, 25 + bob, 6, 5, '#854e3a');
    px(ctx, 23, 25 + bob, 2, 5, '#f2d9b1');

    // 圆润脸庞与温柔笑眼
    box(ctx, 16, 11 + bob, 16, 13, '#f7d1b2', '#2e1b14');
    px(ctx, 18, 21 + bob, 12, 2, '#dba17d');
    px(ctx, 19, 16 + bob, 3, 3, '#2b1e24'); px(ctx, 26, 16 + bob, 3, 3, '#2b1e24');
    px(ctx, 19, 16 + bob, 1, 1, '#ffffff'); px(ctx, 26, 16 + bob, 1, 1, '#ffffff');
    px(ctx, 18, 19 + bob, 2, 1, '#eb968d'); px(ctx, 28, 19 + bob, 2, 1, '#eb968d');

    // 棕发侧绺 + 标志性白色大头巾
    px(ctx, 14, 13 + bob, 4, 9, '#7a4930');
    px(ctx, 30, 13 + bob, 4, 9, '#7a4930');
    box(ctx, 14, 5 + bob, 20, 9, '#f2ede4', '#382e2a');
    px(ctx, 17, 6 + bob, 12, 4, '#ffffff');
    px(ctx, 12, 9 + bob, 4, 5, '#ded6c8');
  }

  // ====== 3. Garrick（魁梧铁匠：灰白浓须短发、粗壮抱臂、深棕皮围裙） ======
  function drawGarrick(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    px(ctx, 11, 42, 26, 4, 'rgba(20,16,12,0.38)');

    // 粗腿与重靴
    box(ctx, 14, 35, 8, 8, '#38241b', '#1c120e');
    box(ctx, 26, 35, 8, 8, '#38241b', '#1c120e');

    // 宽厚胸膛与厚皮围裙
    box(ctx, 11, 21 + bob, 26, 16, '#754429', '#211410');
    px(ctx, 15, 22 + bob, 18, 14, '#5e341e');
    px(ctx, 17, 23 + bob, 8, 11, '#854e30');
    // 粗壮双臂抱胸
    box(ctx, 10, 23 + bob, 6, 8, '#e6b591', '#261812');
    box(ctx, 32, 23 + bob, 6, 8, '#e6b591', '#261812');
    box(ctx, 14, 27 + bob, 20, 5, '#e6b591', '#261812');
    px(ctx, 15, 30 + bob, 18, 1, '#bd8966');

    // 头部、灰白短发与浓密灰白大胡子
    box(ctx, 15, 8 + bob, 18, 14, '#e8b996', '#211917');
    px(ctx, 19, 13 + bob, 2, 3, '#1f1b1e'); px(ctx, 27, 13 + bob, 2, 3, '#1f1b1e');
    box(ctx, 14, 6 + bob, 20, 6, '#c4c0b8', '#2e2b29');
    px(ctx, 17, 7 + bob, 12, 2, '#e6e2da');
    box(ctx, 14, 16 + bob, 20, 8, '#b5b0a8', '#2e2b29');
    px(ctx, 17, 17 + bob, 14, 5, '#dedad2');
  }

  // ====== 4. Vendor（图1左摊位绿衣白须果蔬摊老爷爷） ======
  function drawVendor(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    px(ctx, 14, 42, 20, 4, 'rgba(20,16,12,0.34)');
    box(ctx, 14, 22 + bob, 20, 17, '#3f6e42', '#1d2b1e');
    px(ctx, 16, 24 + bob, 9, 12, '#58915a');
    px(ctx, 18, 25 + bob, 12, 11, '#855838'); // 棕色围裙
    box(ctx, 16, 10 + bob, 16, 13, '#f0c4a0', '#2b1c16');
    px(ctx, 19, 15 + bob, 2, 2, '#1f1a1c'); px(ctx, 27, 15 + bob, 2, 2, '#1f1a1c');
    box(ctx, 15, 17 + bob, 18, 7, '#e6e2da', '#3d3935'); // 白胡子
    box(ctx, 15, 6 + bob, 18, 6, '#6e4e35', '#2b1e14'); // 棕圆帽
  }

  // ====== 5. Boy（图1村道棕发蓝背心小男孩） ======
  function drawBoy(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    px(ctx, 16, 42, 16, 3, 'rgba(20,16,12,0.32)');
    box(ctx, 18, 35, 5, 7, '#4a3529', '#211712');
    box(ctx, 25, 35, 5, 7, '#4a3529', '#211712');
    box(ctx, 17, 25 + bob, 14, 11, '#4b7a8c', '#1a272e');
    px(ctx, 19, 26 + bob, 6, 8, '#6ca0b5');
    box(ctx, 17, 14 + bob, 14, 12, '#f5cca8', '#2b1a14');
    px(ctx, 20, 19 + bob, 2, 3, '#211a1e'); px(ctx, 26, 19 + bob, 2, 3, '#211a1e');
    box(ctx, 15, 10 + bob, 18, 7, '#6b4228', '#2b1a10');
    px(ctx, 18, 11 + bob, 9, 2, '#915c3a');
  }

  // ====== 6. Runner（图2高马尾护目镜红围巾蓝夹克白裙少女） ======
  function drawRunner(ctx, anim, f) {
    const isJump = anim === 'jump';
    const isWalk = anim === 'walk';
    const bob = isJump ? -4 : (isWalk ? [0, -2, -1, 0, -2, -1][f % 6] : [0, 0, 1, 0][f % 4]);
    const wave = isJump ? -5 : (isWalk ? [-2, -4, -3, -2, -4, -3][f % 6] : [0, -1, -2, -1][f % 4]);
    if (!isJump) px(ctx, 14, 42, 20, 4, 'rgba(20,16,12,0.34)');

    // 飘扬棕色高马尾
    box(ctx, 6 + Math.round(wave * 0.5), 11 + bob, 11, 9, '#8a3d28', '#381810');
    px(ctx, 8 + Math.round(wave * 0.5), 12 + bob, 6, 4, '#b85a3d');
    // 飘扬长红围巾
    box(ctx, 4 + wave, 24 + bob, 14, 5, '#e03538', '#5c1216');
    px(ctx, 6 + wave, 25 + bob, 8, 2, '#ff7373');

    if (isJump) {
      box(ctx, 10, 35 + bob, 7, 6, '#6e3f28', '#261610');
      box(ctx, 29, 32 + bob, 7, 6, '#6e3f28', '#261610');
    } else {
      const l1 = isWalk ? [0, -3, -4, 0, 3, 4][f % 6] : 0;
      const l2 = isWalk ? [0, 3, 4, 0, -3, -4][f % 6] : 0;
      box(ctx, 17 + Math.round(l1 * 0.6), 36, 6, 7, '#6e3f28', '#261610');
      box(ctx, 25 + Math.round(l2 * 0.6), 36, 6, 7, '#6e3f28', '#261610');
    }

    box(ctx, 16, 31 + bob, 16, 7, '#f5f1e8', '#26232e'); // 白裙
    box(ctx, 16, 23 + bob, 16, 10, '#2d68b0', '#162438'); // 蓝夹克
    px(ctx, 18, 24 + bob, 7, 7, '#4c94e6');
    px(ctx, 16, 23 + bob, 16, 3, '#e03538'); // 红围巾领
    box(ctx, 15, 10 + bob, 18, 14, '#f7d0b0', '#2b1914');
    px(ctx, 21, 16 + bob, 3, 4, '#241822'); px(ctx, 28, 16 + bob, 3, 4, '#241822');
    px(ctx, 21, 16 + bob, 1, 2, '#ffffff'); px(ctx, 28, 16 + bob, 1, 2, '#ffffff');
    box(ctx, 14, 6 + bob, 20, 7, '#853a24', '#33150e');
    // 额头双镜片金色护目镜
    box(ctx, 17, 9 + bob, 16, 6, '#e0a234', '#4d320e');
    px(ctx, 19, 11 + bob, 5, 3, '#5ce8ff'); px(ctx, 26, 11 + bob, 5, 3, '#5ce8ff');
    px(ctx, 20, 11 + bob, 2, 1, '#ffffff'); px(ctx, 27, 11 + bob, 2, 1, '#ffffff');
  }

  // ====== 7. TravelerBack（图3背影旅者：棕发+皮革行囊睡袋+背剑+金纹酒红披风） ======
  function drawTravelerBack(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    const sway = [0, -1, -2, -1][f % 4];
    px(ctx, 12, 42, 24, 4, 'rgba(20,16,12,0.38)');
    box(ctx, 17, 36, 6, 8, '#4a3126', '#211510');
    box(ctx, 25, 36, 6, 8, '#4a3126', '#211510');
    box(ctx, 9 + sway, 22 + bob, 24, 18, '#962d42', '#3d101b');
    px(ctx, 12 + sway, 23 + bob, 11, 13, '#bd4258');
    px(ctx, 10 + sway, 36 + bob, 22, 3, '#f0be5b'); // 金纹下摆
    px(ctx, 14, 5 + bob, 3, 7, '#3b2c26'); // 剑柄
    px(ctx, 11, 11 + bob, 9, 2, '#cfdbe6');
    box(ctx, 17, 20 + bob, 16, 14, '#7d4a2a', '#2b1a12'); // 皮革行囊
    px(ctx, 19, 22 + bob, 7, 9, '#a3643c');
    px(ctx, 21, 25 + bob, 2, 5, '#e3ad4f'); px(ctx, 27, 25 + bob, 2, 5, '#e3ad4f');
    box(ctx, 15, 17 + bob, 20, 5, '#d1c9bd', '#4a4642'); // 睡袋卷
    box(ctx, 15, 7 + bob, 18, 12, '#633924', '#2b1810'); // 后脑棕发
    px(ctx, 18, 9 + bob, 10, 4, '#8f5538');
  }

  // ====== 生态配角精灵（小猫 / 白母鸡 / 小鸡 / 野猪 / 蘑菇 / 大黄蜂 / 小狐狸） ======
  function drawCritter(ctx, kind, f) {
    const bob = (f % 2 === 0) ? 0 : -1;
    if (kind === 'cat') {
      px(ctx, 15, 39, 18, 3, 'rgba(0,0,0,0.28)');
      box(ctx, 17, 26 + bob, 14, 14, '#faf5ed', '#382418');
      px(ctx, 18, 27 + bob, 7, 7, '#ed8d38');
      box(ctx, 16, 18 + bob, 16, 10, '#ed8d38', '#382418');
      px(ctx, 19, 23 + bob, 10, 4, '#ffffff');
      px(ctx, 17, 15 + bob, 4, 4, '#ed8d38'); px(ctx, 27, 15 + bob, 4, 4, '#ed8d38');
      px(ctx, 20, 21 + bob, 2, 2, '#1e1a20'); px(ctx, 26, 21 + bob, 2, 2, '#1e1a20');
      px(ctx, 31, 30 + bob, 5, 4, '#ed8d38');
    } else if (kind === 'chicken') {
      px(ctx, 16, 39, 16, 3, 'rgba(0,0,0,0.26)');
      box(ctx, 16, 26 + bob, 16, 12, '#ffffff', '#3d342e');
      box(ctx, 14, 20 + bob, 9, 8, '#ffffff', '#3d342e');
      px(ctx, 16, 17 + bob, 5, 3, '#d93832'); // 红鸡冠
      px(ctx, 11, 23 + bob, 4, 2, '#f2aa36'); // 黄喙
      px(ctx, 17, 22 + bob, 2, 2, '#1f1a1c');
      px(ctx, 20, 38, 2, 3, '#e3962b'); px(ctx, 26, 38, 2, 3, '#e3962b');
    } else if (kind === 'chick') {
      box(ctx, 19, 32 + bob, 10, 8, '#ffe052', '#5c4214');
      px(ctx, 17, 35 + bob, 3, 2, '#e88224');
      px(ctx, 21, 34 + bob, 2, 2, '#1f1a1c');
    } else if (kind === 'boar') {
      px(ctx, 10, 39, 28, 3, 'rgba(0,0,0,0.34)');
      box(ctx, 10, 23 + bob, 26, 14, '#7a4230', '#2b1610');
      px(ctx, 15, 19 + bob, 16, 5, '#cf3030');
      px(ctx, 34, 28 + bob, 6, 6, '#eb9f8c');
      px(ctx, 36, 31 + bob, 4, 4, '#ffffff');
      px(ctx, 31, 27 + bob, 2, 2, '#1a1414');
      px(ctx, 13, 36, 4, 5, '#3b1e16'); px(ctx, 28, 36, 4, 5, '#3b1e16');
    } else if (kind === 'shroom') {
      px(ctx, 12, 39, 24, 3, 'rgba(0,0,0,0.32)');
      box(ctx, 16, 29 + bob, 16, 11, '#f2e0c4', '#33221a');
      px(ctx, 19, 33 + bob, 3, 3, '#211818'); px(ctx, 26, 33 + bob, 3, 3, '#211818');
      box(ctx, 10, 18 + bob, 28, 13, '#de342b', '#4d1010');
      px(ctx, 14, 20 + bob, 6, 5, '#ffffff'); px(ctx, 28, 22 + bob, 5, 4, '#ffffff');
    } else if (kind === 'bee') {
      const wing = (f % 2 === 0) ? -4 : 0;
      px(ctx, 17, 13 + wing, 8, 6, 'rgba(230,248,255,0.88)');
      px(ctx, 25, 14 + wing, 7, 5, 'rgba(230,248,255,0.88)');
      box(ctx, 12, 20 + bob, 22, 13, '#f7c631', '#211b14');
      px(ctx, 19, 21 + bob, 4, 11, '#211b14'); px(ctx, 27, 21 + bob, 4, 11, '#211b14');
      px(ctx, 15, 24 + bob, 3, 3, '#ffffff'); px(ctx, 15, 25 + bob, 2, 2, '#141010');
    } else if (kind === 'fox') {
      px(ctx, 10, 38, 28, 3, 'rgba(0,0,0,0.32)');
      box(ctx, 13, 28 + bob, 20, 10, '#de6426', '#4a1d0c');
      box(ctx, 26, 22 + bob, 12, 10, '#f07e35', '#4a1d0c');
      px(ctx, 28, 18 + bob, 4, 5, '#c94c1c'); px(ctx, 34, 18 + bob, 4, 5, '#c94c1c');
      px(ctx, 34, 28 + bob, 5, 4, '#ffffff');
      box(ctx, 6, 29 + bob, 11, 7, '#f07e35', '#4a1d0c');
      px(ctx, 7, 30 + bob, 5, 4, '#ffffff');
    }
  }

  function drawCharacterFrame(ctx, roleKey, anim, frameIdx, facing) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (w !== 48 || h !== 48) ctx.scale(w / 48, h / 48);
    const isLeft = (facing === -1 || facing === 'left');
    if (isLeft) { ctx.translate(48, 0); ctx.scale(-1, 1); }

    const dirKey = typeof facing === 'string' ? facing : (facing < 0 ? 'left' : 'right');
    if (['cat', 'chicken', 'chick', 'boar', 'shroom', 'bee', 'fox'].includes(roleKey)) {
      drawCritter(ctx, roleKey, frameIdx);
    } else if (roleKey === 'elda' || roleKey === 'guide') {
      drawElda(ctx, anim, frameIdx);
    } else if (roleKey === 'garrick' || roleKey === 'geologist') {
      drawGarrick(ctx, anim, frameIdx);
    } else if (roleKey === 'vendor') {
      drawVendor(ctx, anim, frameIdx);
    } else if (roleKey === 'boy') {
      drawBoy(ctx, anim, frameIdx);
    } else if (roleKey === 'runner') {
      drawRunner(ctx, anim, frameIdx);
    } else if (roleKey === 'travelerBack') {
      drawTravelerBack(ctx, anim, frameIdx);
    } else {
      drawArlen(ctx, anim, frameIdx, dirKey);
    }
    ctx.restore();
  }

  /**
   * 48x48 柔和动漫像素半身肖像（贴近原图 Elda 与 Arlen 立绘质感）
   */
  function drawPortrait(ctx, roleKey) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w / 48, h / 48);

    px(ctx, 0, 0, 48, 48, '#261d18');
    px(ctx, 2, 2, 44, 44, '#382a23');

    if (roleKey === 'elda' || roleKey === 'guide') {
      // Elda 柔和半身像
      box(ctx, 10, 33, 28, 15, '#f5f0e6', '#2e1d16');
      px(ctx, 15, 35, 18, 13, '#633829');
      px(ctx, 20, 37, 8, 11, '#f2d9b1');
      // 柔和棕色长发
      box(ctx, 10, 12, 28, 23, '#7a472c', '#2e1a12');
      px(ctx, 12, 14, 24, 19, '#995c3a');
      // 圆润脸型
      box(ctx, 15, 15, 18, 17, '#fae0c8', '#42261c');
      px(ctx, 16, 16, 16, 13, '#f7d2b4');
      px(ctx, 17, 29, 14, 2, '#dfa584');
      // 柔和琥珀大眼 + 白色高光 + 微笑
      px(ctx, 18, 21, 3, 4, '#3b2420'); px(ctx, 27, 21, 3, 4, '#3b2420');
      px(ctx, 19, 23, 2, 2, '#7d4a36'); px(ctx, 28, 23, 2, 2, '#7d4a36');
      px(ctx, 18, 21, 1, 2, '#ffffff'); px(ctx, 27, 21, 1, 2, '#ffffff');
      px(ctx, 17, 26, 2, 1, '#eb968d'); px(ctx, 29, 26, 2, 1, '#eb968d');
      px(ctx, 22, 28, 4, 1, '#bf6c5a');
      // 白色柔软布头巾 + 褶皱
      box(ctx, 9, 5, 30, 12, '#f2ede4', '#3d332d');
      px(ctx, 12, 7, 22, 6, '#ffffff');
      px(ctx, 16, 11, 14, 2, '#dcd4c6');
      px(ctx, 7, 12, 6, 7, '#e3dcd0');
    } else if (roleKey === 'garrick' || roleKey === 'geologist') {
      box(ctx, 7, 33, 34, 15, '#6e3f26', '#211410');
      box(ctx, 13, 12, 22, 22, '#e6b591', '#261812');
      box(ctx, 12, 6, 24, 8, '#c9c5bd', '#36322e');
      px(ctx, 17, 18, 3, 3, '#1f1b1e'); px(ctx, 28, 18, 3, 3, '#1f1b1e');
      box(ctx, 11, 23, 26, 13, '#bdb8b0', '#36322e');
      px(ctx, 15, 25, 18, 8, '#e3dfd7');
    } else {
      // Arlen 少年柔和半身像
      box(ctx, 10, 33, 28, 15, '#2b4a78', '#181e2e');
      px(ctx, 11, 32, 26, 6, '#cc2e34');
      px(ctx, 14, 33, 16, 2, '#f05b56');
      box(ctx, 15, 15, 18, 17, '#f7d0ae', '#361f16');
      px(ctx, 18, 21, 3, 4, '#241a22'); px(ctx, 27, 21, 3, 4, '#241a22');
      px(ctx, 18, 21, 1, 2, '#ffffff'); px(ctx, 27, 21, 1, 2, '#ffffff');
      px(ctx, 22, 28, 4, 1, '#b36b52');
      // 蓬松多层棕色刺头
      box(ctx, 9, 7, 30, 12, '#6e3d24', '#2e1810');
      px(ctx, 13, 4, 6, 6, '#945736');
      px(ctx, 21, 3, 7, 7, '#945736');
      px(ctx, 30, 6, 6, 6, '#7a4529');
      px(ctx, 16, 8, 14, 3, '#ba764a');
    }
    ctx.restore();
  }

  function buildCharacterAtlas(roleKey) {
    const dirs = ['down', 'up', 'left', 'right'];
    const atlas = { idle: {}, walk: {}, jump: {} };
    for (const anim of ['idle', 'walk', 'jump']) {
      const count = anim === 'walk' ? 6 : (anim === 'jump' ? 2 : 4);
      for (const dir of dirs) {
        atlas[anim][dir] = [];
        for (let i = 0; i < count; i++) {
          const c = document.createElement('canvas');
          c.width = 48; c.height = 48;
          drawCharacterFrame(c.getContext('2d'), roleKey, anim, i, dir);
          atlas[anim][dir].push(c);
        }
      }
      // 兼容旧数字朝向 (1 / -1)
      atlas[anim][1] = atlas[anim].right;
      atlas[anim][-1] = atlas[anim].left;
    }
    return atlas;
  }

  function createThreePixelActor(THREE, roleKey, scale = 1.95) {
    const atlas = buildCharacterAtlas(roleKey);
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = 48; displayCanvas.height = 48;
    const dctx = displayCanvas.getContext('2d');
    dctx.drawImage(atlas.idle.down[0], 0, 0);

    const tex = new THREE.CanvasTexture(displayCanvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;

    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.05 });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale, scale, 1);

    let lastKey = '';
    return {
      sprite,
      roleKey,
      setFrame(anim, frameIdx, facing) {
        const dir = typeof facing === 'string' ? facing : (facing < 0 ? 'left' : 'right');
        const set = atlas[anim] || atlas.idle;
        const frames = set[dir] || set.down;
        const idx = Math.abs(Math.floor(frameIdx)) % frames.length;
        const key = `${anim}_${dir}_${idx}`;
        if (key === lastKey) return;
        lastKey = key;
        dctx.clearRect(0, 0, 48, 48);
        dctx.drawImage(frames[idx], 0, 0);
        tex.needsUpdate = true;
      }
    };
  }

  /**
   * 通用标准 PNG 精灵表加载器（支持 Aseprite / PixelLab / Blender 导出的 4 行方向 × N 列帧图）
   * 行序约定：0=下(down), 1=左(left), 2=右(right), 3=上(up)
   */
  function createSpriteSheetActor(THREE, imageUrl, cols = 6, rows = 4, scale = 1.95) {
    const tex = new THREE.TextureLoader().load(imageUrl);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.repeat.set(1 / cols, 1 / rows);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.05 }));
    sprite.scale.set(scale, scale, 1);
    const rowMap = { down: 0, left: 1, right: 2, up: 3 };
    return {
      sprite,
      setFrame(anim, frameIdx, facing) {
        const dir = typeof facing === 'string' ? facing : (facing < 0 ? 'left' : 'right');
        const row = rowMap[dir] ?? 0;
        const col = anim === 'idle' ? (Math.floor(frameIdx) % 2) : (Math.floor(frameIdx) % cols);
        tex.offset.set(col / cols, 1 - (row + 1) / rows);
      }
    };
  }

  global.PixelCharacters = {
    drawCharacterFrame,
    drawPortrait,
    buildCharacterAtlas,
    createThreePixelActor,
    createSpriteSheetActor
  };
})(window);
