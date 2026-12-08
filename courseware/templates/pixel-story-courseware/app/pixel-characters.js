/**
 * 32x44 高精细原图还原像素角色、40x40 半身立绘与生态配角精灵引擎
 * 专为三大故事课件打造：
 * - 图1 村庄 RPG：arlen（棕刺头红披风背剑少年）、elda（白头巾围裙掌柜）、garrick（灰须皮围裙铁匠）、boy、cat、chicken
 * - 图2 横版峡谷：runner（高马尾护目镜红围巾少女，含专属 jump 腾空帧）、boar（红鬃野猪）、shroom（红白蘑菇怪）、bee（大黄蜂）
 * - 图3 史诗世界：travelerBack（行囊睡袋+背剑+金纹酒红长披风背影旅者）、fox（伏卧橘狐）
 */
(function (global) {
  'use strict';

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // ====== 1. Arlen（图1主角：蓬松棕刺头、红短披风、深蓝衣、斜背长剑） ======
  function drawArlen(ctx, anim, f, facing) {
    const isWalk = anim === 'walk';
    const bob = isWalk ? [0, -1, 0, 0, -1, 0][f % 6] : [0, 0, 1, 0][f % 4];
    const legL = isWalk ? [0, -2, -3, 0, 2, 3][f % 6] : 0;
    const legR = isWalk ? [0, 2, 3, 0, -2, -3][f % 6] : 0;
    const capeSway = isWalk ? [0, -1, -2, -1, 0, -1][f % 6] : [0, 0, -1, 0][f % 4];

    // 接触阴影
    px(ctx, 8, 40, 16, 3, 'rgba(0,0,0,0.36)');

    // 斜背长剑剑柄与剑鞘（伸出右肩上方）
    px(ctx, 20, 8 + bob, 3, 2, '#d8b058');
    px(ctx, 18, 10 + bob, 4, 2, '#8b99a8');
    px(ctx, 19, 6 + bob, 2, 4, '#5a3c28');
    px(ctx, 8, 28 + bob, 5, 2, '#5a3c28');

    // 鲜红披风后摆
    px(ctx, 7 + capeSway, 19 + bob, 14, 13, '#5c1418');
    px(ctx, 8 + capeSway, 20 + bob, 12, 11, '#b8282e');
    px(ctx, 9 + capeSway, 20 + bob, 6, 9, '#d94242');
    px(ctx, 8 + capeSway, 29 + bob, 12, 2, '#e3b24c'); // 金色披风边

    // 双腿与棕色长靴
    px(ctx, 11 + Math.round(legL * 0.7), 32, 4, 5, '#3b3745');
    px(ctx, 10 + Math.round(legL * 0.7), 36, 5, 4, '#4d3022');
    px(ctx, 11 + Math.round(legL * 0.7), 36, 3, 2, '#734935');
    px(ctx, 17 + Math.round(legR * 0.7), 32, 4, 5, '#3b3745');
    px(ctx, 17 + Math.round(legR * 0.7), 36, 5, 4, '#4d3022');
    px(ctx, 18 + Math.round(legR * 0.7), 36, 3, 2, '#734935');

    // 深蓝骑士外衣与金扣腰带
    px(ctx, 10, 19 + bob, 12, 14, '#1a1b26');
    px(ctx, 11, 20 + bob, 10, 12, '#28456e');
    px(ctx, 12, 20 + bob, 5, 10, '#3a6296');
    px(ctx, 11, 28 + bob, 10, 2, '#4a2e1e');
    px(ctx, 15, 28 + bob, 2, 2, '#f0c259');
    // 红色围领
    px(ctx, 10, 19 + bob, 12, 3, '#c42e34');
    px(ctx, 12, 19 + bob, 6, 1, '#eb5b5b');

    // 头部与面部
    px(ctx, 10, 9 + bob, 12, 10, '#241816');
    px(ctx, 11, 10 + bob, 10, 9, '#f5cca8');
    px(ctx, 11, 17 + bob, 10, 2, '#d69d78');
    // 清晰双眸
    px(ctx, 14, 13 + bob, 2, 3, '#1f1a24');
    px(ctx, 18, 13 + bob, 2, 3, '#1f1a24');
    px(ctx, 14, 13 + bob, 1, 1, '#ffffff');
    px(ctx, 18, 13 + bob, 1, 1, '#ffffff');

    // 标志性蓬松棕色刺猬头（多层锯齿发簇 + 暖棕高光）
    px(ctx, 8, 5 + bob, 16, 6, '#3b2218');
    px(ctx, 9, 4 + bob, 14, 5, '#6b3e26');
    px(ctx, 11, 3 + bob, 3, 3, '#8f5738');
    px(ctx, 15, 2 + bob, 4, 4, '#8f5738');
    px(ctx, 20, 4 + bob, 3, 3, '#6b3e26');
    px(ctx, 7, 8 + bob, 3, 5, '#54301e');
    px(ctx, 10, 8 + bob, 12, 3, '#6b3e26');
    px(ctx, 12, 6 + bob, 6, 2, '#a86b45');
  }

  // ====== 2. Elda（图1酒馆老板娘：白头巾、棕卷发、白衬衫+棕马甲+白围裙长裙） ======
  function drawElda(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    px(ctx, 8, 40, 16, 3, 'rgba(0,0,0,0.34)');

    // 深棕长裙与白色大围裙
    px(ctx, 9, 25 + bob, 14, 14, '#291b18');
    px(ctx, 10, 26 + bob, 12, 12, '#694032');
    px(ctx, 12, 26 + bob, 8, 12, '#f2ede4');
    px(ctx, 13, 27 + bob, 4, 10, '#ffffff');
    px(ctx, 18, 28 + bob, 2, 9, '#d6cfc2');
    px(ctx, 11, 38, 4, 2, '#3a241c');
    px(ctx, 17, 38, 4, 2, '#3a241c');

    // 上身白袖衬衫与深棕紧身马甲
    px(ctx, 9, 18 + bob, 14, 8, '#291b18');
    px(ctx, 10, 19 + bob, 12, 6, '#f2ede4');
    px(ctx, 12, 19 + bob, 8, 7, '#593326');
    px(ctx, 14, 20 + bob, 4, 5, '#7a4938');
    px(ctx, 15, 21 + bob, 2, 4, '#f0d8b0');

    // 头部、脸颊微红与温和笑眼
    px(ctx, 10, 8 + bob, 12, 10, '#2b1b18');
    px(ctx, 11, 9 + bob, 10, 9, '#f7d1b2');
    px(ctx, 11, 16 + bob, 10, 2, '#dba280');
    px(ctx, 13, 13 + bob, 2, 2, '#291f24');
    px(ctx, 17, 13 + bob, 2, 2, '#291f24');
    px(ctx, 12, 15 + bob, 2, 1, '#e8958a');
    px(ctx, 18, 15 + bob, 2, 1, '#e8958a');

    // 棕发鬓角与标志性白色布头巾
    px(ctx, 9, 9 + bob, 3, 8, '#7a4930');
    px(ctx, 20, 9 + bob, 3, 8, '#7a4930');
    px(ctx, 9, 4 + bob, 14, 6, '#423b38');
    px(ctx, 10, 5 + bob, 12, 4, '#f5f1e8');
    px(ctx, 11, 5 + bob, 7, 2, '#ffffff');
    px(ctx, 8, 7 + bob, 3, 3, '#e0d9cc');
  }

  // ====== 3. Garrick（图1铁匠：魁梧身形、灰白浓须、粗臂抱胸、皮围裙） ======
  function drawGarrick(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    px(ctx, 6, 40, 20, 3, 'rgba(0,0,0,0.38)');

    // 粗壮双腿与皮靴
    px(ctx, 9, 32, 5, 5, '#2b2830');
    px(ctx, 18, 32, 5, 5, '#2b2830');
    px(ctx, 8, 36, 6, 4, '#36231a');
    px(ctx, 18, 36, 6, 4, '#36231a');

    // 宽肩躯干与厚重皮围裙
    px(ctx, 6, 17 + bob, 20, 16, '#1f1816');
    px(ctx, 7, 18 + bob, 18, 14, '#8a5232');
    px(ctx, 9, 19 + bob, 14, 13, '#6b3e26');
    px(ctx, 10, 20 + bob, 7, 10, '#824e31');
    // 裸露粗壮双臂抱胸
    px(ctx, 6, 19 + bob, 4, 7, '#e3b28e');
    px(ctx, 22, 19 + bob, 4, 7, '#e3b28e');
    px(ctx, 9, 23 + bob, 14, 4, '#e3b28e');
    px(ctx, 9, 26 + bob, 14, 1, '#bd8966');

    // 头部、灰白短发与浓密大胡子
    px(ctx, 9, 6 + bob, 14, 12, '#211c1c');
    px(ctx, 10, 8 + bob, 12, 8, '#e8b996');
    px(ctx, 12, 10 + bob, 2, 2, '#1f1b1e');
    px(ctx, 18, 10 + bob, 2, 2, '#1f1b1e');
    // 灰白头发
    px(ctx, 9, 5 + bob, 14, 4, '#b8b4ad');
    px(ctx, 11, 5 + bob, 8, 2, '#dedad2');
    // 灰白大胡须（遮住下半脸至胸口）
    px(ctx, 9, 13 + bob, 14, 6, '#a6a19a');
    px(ctx, 11, 14 + bob, 10, 4, '#d1cdc5');
    px(ctx, 13, 18 + bob, 6, 2, '#a6a19a');
  }

  // ====== 4. Runner（图2女主：棕高马尾、金色护目镜、飘扬长红围巾、蓝夹克白裙） ======
  function drawRunner(ctx, anim, f) {
    const isJump = anim === 'jump';
    const isWalk = anim === 'walk';
    const bob = isJump ? -3 : (isWalk ? [0, -2, -1, 0, -2, -1][f % 6] : [0, 0, 1, 0][f % 4]);
    const scarfWave = isJump ? -4 : (isWalk ? [-2, -4, -3, -2, -4, -3][f % 6] : [0, -1, -2, -1][f % 4]);

    if (!isJump) px(ctx, 8, 40, 16, 3, 'rgba(0,0,0,0.34)');

    // 飘扬棕色大马尾（脑后向左飞起）
    px(ctx, 3 + Math.round(scarfWave * 0.5), 9 + bob, 8, 7, '#472118');
    px(ctx, 4 + Math.round(scarfWave * 0.5), 10 + bob, 6, 5, '#8a3d28');
    px(ctx, 5 + Math.round(scarfWave * 0.5), 10 + bob, 4, 2, '#b85a3d');

    // 长条飘扬鲜红围巾尾巴
    px(ctx, 2 + scarfWave, 19 + bob, 10, 4, '#7a161b');
    px(ctx, 3 + scarfWave, 20 + bob, 9, 3, '#e03538');
    px(ctx, 4 + scarfWave, 20 + bob, 5, 1, '#ff6e6e');

    // 双腿（跳跃时一前一后大幅屈伸，还原图2腾空瞬间！）
    if (isJump) {
      // 后腿向后蹬
      px(ctx, 9, 31 + bob, 5, 4, '#f0c4a0');
      px(ctx, 6, 33 + bob, 5, 4, '#6e3f28');
      // 前腿向前抬
      px(ctx, 18, 29 + bob, 5, 4, '#f0c4a0');
      px(ctx, 21, 30 + bob, 5, 4, '#6e3f28');
    } else {
      const l1 = isWalk ? [0, -3, -4, 0, 3, 4][f % 6] : 0;
      const l2 = isWalk ? [0, 3, 4, 0, -3, -4][f % 6] : 0;
      px(ctx, 11 + Math.round(l1 * 0.6), 32, 4, 4, '#f0c4a0');
      px(ctx, 10 + Math.round(l1 * 0.6), 36, 5, 4, '#6e3f28');
      px(ctx, 17 + Math.round(l2 * 0.6), 32, 4, 4, '#f0c4a0');
      px(ctx, 17 + Math.round(l2 * 0.6), 36, 5, 4, '#6e3f28');
    }

    // 白色短裙 + 蓝色冒险短夹克 + 金纽扣
    px(ctx, 10, 26 + bob, 13, 6, '#26232e');
    px(ctx, 11, 27 + bob, 11, 5, '#f2eee4');
    px(ctx, 12, 27 + bob, 5, 4, '#ffffff');
    px(ctx, 10, 18 + bob, 12, 9, '#182438');
    px(ctx, 11, 19 + bob, 10, 8, '#2d68b0');
    px(ctx, 12, 19 + bob, 5, 6, '#488ee0');
    px(ctx, 16, 21 + bob, 2, 2, '#ffd454');
    // 围巾领口
    px(ctx, 10, 18 + bob, 12, 3, '#e03538');
    px(ctx, 12, 18 + bob, 6, 1, '#ff7878');

    // 前伸手臂
    px(ctx, 21, 19 + bob, 5, 3, '#2d68b0');
    px(ctx, 24, 19 + bob, 3, 3, '#f5cca8');

    // 头部、大眼睛与标志性金色护目镜
    px(ctx, 10, 7 + bob, 13, 11, '#2b1916');
    px(ctx, 11, 9 + bob, 11, 9, '#f7d0b0');
    px(ctx, 15, 13 + bob, 2, 3, '#241822');
    px(ctx, 19, 13 + bob, 2, 3, '#241822');
    px(ctx, 15, 13 + bob, 1, 1, '#ffffff');
    px(ctx, 19, 13 + bob, 1, 1, '#ffffff');
    // 棕色刘海
    px(ctx, 10, 6 + bob, 13, 4, '#7d3622');
    px(ctx, 11, 5 + bob, 10, 3, '#a84f34');
    // 额头双镜片护目镜（金框+青蓝反光镜片）
    px(ctx, 12, 7 + bob, 11, 4, '#d99e32');
    px(ctx, 13, 8 + bob, 4, 2, '#5ce6ff');
    px(ctx, 18, 8 + bob, 4, 2, '#5ce6ff');
    px(ctx, 14, 8 + bob, 1, 1, '#ffffff');
    px(ctx, 19, 8 + bob, 1, 1, '#ffffff');
  }

  // ====== 5. TravelerBack（图3背影旅者：棕发+皮革行囊睡袋卷+背剑+金纹酒红长披风） ======
  function drawTravelerBack(ctx, anim, f) {
    const bob = [0, 0, 1, 0][f % 4];
    const sway = [0, -1, -2, -1][f % 4];
    px(ctx, 7, 40, 18, 3, 'rgba(0,0,0,0.38)');

    // 长靴与深棕裤腿
    px(ctx, 11, 33, 4, 7, '#3d281f');
    px(ctx, 17, 33, 4, 7, '#3d281f');
    px(ctx, 11, 34, 2, 5, '#5e3f30');
    px(ctx, 17, 34, 2, 5, '#5e3f30');

    // 酒红色长披风（向左下方飘扬，带金色几何纹饰下摆）
    px(ctx, 5 + sway, 17 + bob, 17, 18, '#4a1522');
    px(ctx, 6 + sway, 18 + bob, 15, 16, '#962d42');
    px(ctx, 8 + sway, 18 + bob, 8, 13, '#bd4258');
    // 金色下摆纹饰
    px(ctx, 6 + sway, 31 + bob, 14, 2, '#ebb95b');
    px(ctx, 8 + sway, 32 + bob, 2, 1, '#962d42');
    px(ctx, 12 + sway, 32 + bob, 2, 1, '#962d42');
    px(ctx, 16 + sway, 32 + bob, 2, 1, '#962d42');

    // 斜插背剑（剑柄露在左肩上方）
    px(ctx, 9, 4 + bob, 2, 5, '#3b2c26');
    px(ctx, 7, 9 + bob, 6, 2, '#c8d4e0');
    px(ctx, 10, 11 + bob, 2, 4, '#8c9aa8');

    // 背后大号棕色皮革行囊 + 顶部灰色睡袋卷
    px(ctx, 11, 15 + bob, 12, 13, '#2b1a12');
    px(ctx, 12, 18 + bob, 10, 9, '#7a4829');
    px(ctx, 13, 19 + bob, 5, 7, '#9e623b');
    px(ctx, 14, 21 + bob, 2, 4, '#d9a44c'); // 皮带扣
    px(ctx, 18, 21 + bob, 2, 4, '#d9a44c');
    // 顶部横放灰白睡袋卷
    px(ctx, 10, 14 + bob, 14, 4, '#595550');
    px(ctx, 11, 15 + bob, 12, 2, '#d1c9bd');

    // 后脑勺蓬松棕色短发
    px(ctx, 10, 6 + bob, 12, 9, '#2e1a12');
    px(ctx, 11, 7 + bob, 10, 7, '#633924');
    px(ctx, 12, 7 + bob, 6, 3, '#8a5236');
    px(ctx, 9, 9 + bob, 2, 3, '#4a291a');
    px(ctx, 21, 9 + bob, 2, 3, '#4a291a');
  }

  // ====== 生态配角精灵（小猫 / 野猪 / 蘑菇怪 / 大黄蜂 / 小狐狸） ======
  function drawCritter(ctx, kind, f) {
    ctx.clearRect(0, 0, 32, 44);
    const bob = (f % 2 === 0) ? 0 : -1;
    if (kind === 'cat') {
      px(ctx, 9, 36, 14, 3, 'rgba(0,0,0,0.3)');
      px(ctx, 11, 24 + bob, 10, 12, '#f5efe6');
      px(ctx, 11, 24 + bob, 5, 6, '#e88b38');
      px(ctx, 11, 18 + bob, 10, 7, '#e88b38');
      px(ctx, 13, 21 + bob, 6, 4, '#ffffff');
      px(ctx, 11, 15 + bob, 3, 3, '#e88b38');
      px(ctx, 18, 15 + bob, 3, 3, '#e88b38');
      px(ctx, 13, 20 + bob, 2, 2, '#1e1a20');
      px(ctx, 17, 20 + bob, 2, 2, '#1e1a20');
      px(ctx, 21, 28 + bob, 4, 3, '#e88b38'); // 尾巴
    } else if (kind === 'boar') {
      px(ctx, 5, 36, 22, 3, 'rgba(0,0,0,0.35)');
      px(ctx, 6, 22 + bob, 20, 12, '#4a261c');
      px(ctx, 7, 23 + bob, 18, 10, '#784130');
      px(ctx, 10, 19 + bob, 12, 4, '#c42e2e'); // 红鬃毛
      px(ctx, 23, 26 + bob, 5, 5, '#e8a290'); // 猪鼻
      px(ctx, 25, 29 + bob, 3, 3, '#ffffff'); // 白獠牙
      px(ctx, 21, 25 + bob, 2, 2, '#1a1414');
      px(ctx, 8, 33, 3, 4, '#361c14'); px(ctx, 20, 33, 3, 4, '#361c14');
    } else if (kind === 'shroom') {
      px(ctx, 7, 36, 18, 3, 'rgba(0,0,0,0.34)');
      px(ctx, 10, 27 + bob, 12, 9, '#f0dec2');
      px(ctx, 12, 30 + bob, 2, 2, '#211818'); px(ctx, 18, 30 + bob, 2, 2, '#211818');
      px(ctx, 6, 18 + bob, 20, 10, '#961e1e');
      px(ctx, 7, 19 + bob, 18, 8, '#d9342b');
      px(ctx, 9, 20 + bob, 4, 4, '#ffffff'); px(ctx, 19, 21 + bob, 4, 3, '#ffffff');
    } else if (kind === 'bee') {
      const wing = (f % 2 === 0) ? -3 : 0;
      px(ctx, 12, 12 + wing, 6, 5, 'rgba(230,248,255,0.85)');
      px(ctx, 18, 13 + wing, 5, 4, 'rgba(230,248,255,0.85)');
      px(ctx, 8, 18 + bob, 16, 11, '#211b14');
      px(ctx, 9, 19 + bob, 14, 9, '#f5c431');
      px(ctx, 13, 19 + bob, 3, 9, '#211b14'); px(ctx, 19, 19 + bob, 3, 9, '#211b14');
      px(ctx, 10, 21 + bob, 2, 2, '#ffffff'); px(ctx, 10, 22 + bob, 1, 1, '#141010');
    } else if (kind === 'fox') {
      px(ctx, 5, 34, 22, 3, 'rgba(0,0,0,0.32)');
      px(ctx, 7, 26 + bob, 16, 8, '#d96226');
      px(ctx, 18, 22 + bob, 9, 8, '#eb7b34');
      px(ctx, 20, 19 + bob, 3, 4, '#c44b1d'); px(ctx, 24, 19 + bob, 3, 4, '#c44b1d');
      px(ctx, 24, 26 + bob, 4, 3, '#ffffff'); // 白颊
      px(ctx, 4, 27 + bob, 8, 5, '#eb7b34');
      px(ctx, 3, 28 + bob, 4, 3, '#ffffff'); // 白尾尖
    }
  }

  function drawCharacterFrame(ctx, roleKey, anim, frameIdx, facing) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    // 兼容旧调用（如果画布是 24x32 自动缩放到 32x44 坐标系）
    if (w !== 32 || h !== 44) ctx.scale(w / 32, h / 44);
    if (facing < 0) { ctx.translate(32, 0); ctx.scale(-1, 1); }

    if (['cat', 'boar', 'shroom', 'bee', 'fox'].includes(roleKey)) {
      drawCritter(ctx, roleKey, frameIdx);
    } else if (roleKey === 'elda' || roleKey === 'guide') {
      drawElda(ctx, anim, frameIdx);
    } else if (roleKey === 'garrick' || roleKey === 'geologist') {
      drawGarrick(ctx, anim, frameIdx);
    } else if (roleKey === 'runner') {
      drawRunner(ctx, anim, frameIdx);
    } else if (roleKey === 'travelerBack') {
      drawTravelerBack(ctx, anim, frameIdx);
    } else {
      drawArlen(ctx, anim, frameIdx, facing);
    }
    ctx.restore();
  }

  /**
   * 40x40 高精细半身像素立绘（用于左上角头像与左下角对话框肖像）
   */
  function drawPortrait(ctx, roleKey) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w / 40, h / 40);

    // 暖暗背景
    px(ctx, 0, 0, 40, 40, '#2a201b');
    px(ctx, 2, 2, 36, 36, '#3b2d26');

    if (roleKey === 'elda' || roleKey === 'guide') {
      // Elda 精细半身像（白头巾 + 暖棕长发 + 微笑大眼 + 白衬衫棕马甲）
      px(ctx, 8, 28, 24, 12, '#f2ede4');
      px(ctx, 12, 29, 16, 11, '#5e3628');
      px(ctx, 16, 31, 8, 9, '#f0d8b0');
      // 头发与肩部发绺
      px(ctx, 9, 12, 22, 18, '#6e3f28');
      px(ctx, 11, 13, 18, 15, '#8c5234');
      // 脸庞
      px(ctx, 13, 13, 14, 14, '#f7d1b2');
      px(ctx, 13, 24, 14, 3, '#dba280');
      // 大眼睛 + 高光 + 腮红 + 微笑
      px(ctx, 15, 18, 3, 4, '#291c22'); px(ctx, 22, 18, 3, 4, '#291c22');
      px(ctx, 15, 18, 1, 2, '#ffffff'); px(ctx, 22, 18, 1, 2, '#ffffff');
      px(ctx, 14, 22, 2, 1, '#e89088'); px(ctx, 24, 22, 2, 1, '#e89088');
      px(ctx, 18, 24, 4, 1, '#b86a58');
      // 白色布头巾
      px(ctx, 8, 5, 24, 9, '#e0d9cc');
      px(ctx, 10, 6, 20, 7, '#ffffff');
      px(ctx, 7, 10, 5, 5, '#d6cfc2');
    } else if (roleKey === 'garrick' || roleKey === 'geologist') {
      // Garrick 铁匠半身像
      px(ctx, 6, 28, 28, 12, '#6b3e26');
      px(ctx, 11, 10, 18, 18, '#e3b28e');
      px(ctx, 10, 6, 20, 6, '#c4c0b8');
      px(ctx, 14, 15, 3, 3, '#1f1b1e'); px(ctx, 23, 15, 3, 3, '#1f1b1e');
      px(ctx, 10, 20, 20, 11, '#b8b4ad');
      px(ctx, 13, 21, 14, 8, '#dedad2');
    } else {
      // Arlen 少年半身像（棕刺头 + 红围领 + 坚定双眸）
      px(ctx, 8, 28, 24, 12, '#28456e');
      px(ctx, 9, 27, 22, 5, '#c92e34');
      px(ctx, 13, 13, 14, 14, '#f5cca8');
      px(ctx, 15, 18, 3, 4, '#1f1a24'); px(ctx, 22, 18, 3, 4, '#1f1a24');
      px(ctx, 15, 18, 1, 2, '#ffffff'); px(ctx, 22, 18, 1, 2, '#ffffff');
      px(ctx, 18, 24, 4, 1, '#a8654c');
      // 蓬松棕刺头
      px(ctx, 8, 6, 24, 10, '#59321e');
      px(ctx, 10, 4, 20, 9, '#7a462b');
      px(ctx, 12, 3, 5, 5, '#9e5e3b');
      px(ctx, 19, 2, 6, 6, '#9e5e3b');
      px(ctx, 25, 5, 5, 5, '#7a462b');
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
          c.width = 32; c.height = 44;
          drawCharacterFrame(c.getContext('2d'), roleKey, anim, i, dir);
          atlas[anim][dir].push(c);
        }
      }
    }
    return atlas;
  }

  function createThreePixelActor(THREE, roleKey, scale = 1.85) {
    const atlas = buildCharacterAtlas(roleKey);
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = 32; displayCanvas.height = 44;
    const dctx = displayCanvas.getContext('2d');
    dctx.drawImage(atlas.idle[1][0], 0, 0);

    const tex = new THREE.CanvasTexture(displayCanvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;

    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.05 });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale * (32 / 44), scale, 1);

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
        dctx.clearRect(0, 0, 32, 44);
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
