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

  // ====== 1. Arlen（棕刺头、红披风金边、深蓝外衣、斜背长剑，Q版 48x48 比例） ======
  function drawArlen(ctx, anim, f) {
    const isWalk = anim === 'walk';
    const bob = isWalk ? [0, -1, 0, 0, -1, 0][f % 6] : [0, 0, 1, 0][f % 4];
    const legL = isWalk ? [0, -2, -3, 0, 2, 3][f % 6] : 0;
    const legR = isWalk ? [0, 2, 3, 0, -2, -3][f % 6] : 0;
    const sway = isWalk ? [0, -1, -2, -1, 0, -1][f % 6] : [0, 0, -1, 0][f % 4];

    // 接触阴影
    px(ctx, 14, 42, 20, 4, 'rgba(20,16,12,0.38)');
    px(ctx, 16, 41, 16, 2, 'rgba(20,16,12,0.22)');

    // 斜背长剑（右上剑柄 + 左下剑鞘）
    px(ctx, 30, 15 + bob, 4, 2, '#5e3b24');
    px(ctx, 29, 17 + bob, 6, 2, '#e6bd5c');
    px(ctx, 28, 19 + bob, 3, 3, '#b8c4d4');
    px(ctx, 12, 33 + bob, 6, 3, '#4d3020');
    px(ctx, 11, 35 + bob, 3, 2, '#e6bd5c');

    // 鲜红短披风（圆润厚实 + 金色下摆）
    box(ctx, 13 + sway, 24 + bob, 20, 14, '#b8252c', '#3d1014');
    px(ctx, 15 + sway, 25 + bob, 10, 10, '#de3c3e');
    px(ctx, 15 + sway, 25 + bob, 5, 5, '#f25c57');
    px(ctx, 14 + sway, 35 + bob, 18, 2, '#ebb952');

    // 双腿与棕靴
    box(ctx, 17 + Math.round(legL * 0.6), 36, 6, 7, '#593624', '#241610');
    px(ctx, 18 + Math.round(legL * 0.6), 37, 3, 3, '#825238');
    box(ctx, 25 + Math.round(legR * 0.6), 36, 6, 7, '#593624', '#241610');
    px(ctx, 26 + Math.round(legR * 0.6), 37, 3, 3, '#825238');

    // 深蓝骑士上衣 + 金扣腰带 + 红色披风领
    box(ctx, 16, 24 + bob, 16, 13, '#294875', '#181c29');
    px(ctx, 18, 25 + bob, 7, 10, '#3e69a3');
    px(ctx, 17, 32 + bob, 14, 2, '#4a2e1e');
    px(ctx, 23, 32 + bob, 3, 2, '#f5c85b');
    px(ctx, 16, 24 + bob, 16, 3, '#c92e34');
    px(ctx, 18, 24 + bob, 8, 1, '#f2615c');

    // 圆润头部与可爱大眼
    box(ctx, 15, 11 + bob, 18, 14, '#f7cfa8', '#2e1b14');
    px(ctx, 17, 22 + bob, 14, 2, '#dba079');
    px(ctx, 19, 17 + bob, 3, 4, '#241820');
    px(ctx, 27, 17 + bob, 3, 4, '#241820');
    px(ctx, 19, 17 + bob, 1, 2, '#ffffff');
    px(ctx, 27, 17 + bob, 1, 2, '#ffffff');
    px(ctx, 18, 21 + bob, 2, 1, '#eb998f');
    px(ctx, 29, 21 + bob, 2, 1, '#eb998f');

    // 蓬松棕色刺猬短发（多簇锯齿 + 暖棕高光）
    box(ctx, 13, 6 + bob, 22, 9, '#6e3d24', '#2e1810');
    px(ctx, 16, 4 + bob, 5, 4, '#8f5434');
    px(ctx, 22, 3 + bob, 6, 5, '#8f5434');
    px(ctx, 29, 5 + bob, 5, 4, '#6e3d24');
    px(ctx, 11, 10 + bob, 4, 6, '#572f1c');
    px(ctx, 33, 10 + bob, 4, 6, '#572f1c');
    px(ctx, 16, 12 + bob, 16, 3, '#6e3d24');
    px(ctx, 18, 7 + bob, 10, 2, '#b57348');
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
    if (facing < 0) { ctx.translate(48, 0); ctx.scale(-1, 1); }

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
      drawArlen(ctx, anim, frameIdx);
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
    const atlas = { idle: { 1: [], '-1': [] }, walk: { 1: [], '-1': [] }, jump: { 1: [], '-1': [] } };
    for (const anim of ['idle', 'walk', 'jump']) {
      const count = anim === 'walk' ? 6 : (anim === 'jump' ? 2 : 4);
      for (const dir of [1, -1]) {
        for (let i = 0; i < count; i++) {
          const c = document.createElement('canvas');
          c.width = 48; c.height = 48;
          drawCharacterFrame(c.getContext('2d'), roleKey, anim, i, dir);
          atlas[anim][dir].push(c);
        }
      }
    }
    return atlas;
  }

  function createThreePixelActor(THREE, roleKey, scale = 1.95) {
    const atlas = buildCharacterAtlas(roleKey);
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = 48; displayCanvas.height = 48;
    const dctx = displayCanvas.getContext('2d');
    dctx.drawImage(atlas.idle[1][0], 0, 0);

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
        const dir = facing < 0 ? -1 : 1;
        const set = atlas[anim] || atlas.idle;
        const frames = set[dir];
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

  global.PixelCharacters = {
    drawCharacterFrame,
    drawPortrait,
    buildCharacterAtlas,
    createThreePixelActor
  };
})(window);
