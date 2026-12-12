/**
 * 24x32 精细像素人物精灵生成器（支持 4 职业 × 多帧定格待机/行走动画 × 左右朝向）
 * 采用 16-bit HD-2D RPG 比例与 3 色阶明暗、带色相深轮廓线、围巾/披风飘动与提灯道具。
 */
(function (global) {
  'use strict';

  const ROLES = {
    scholar: {
      name: '提灯学者',
      outline: '#1a1520',
      hatMain: '#3e2d28', hatLight: '#5c4338', hatBand: '#d99e46',
      hair: '#4a3228', hairLight: '#6e4c3b',
      skin: '#f2cba9', skinShade: '#d49d7a', eye: '#1d1c28',
      cloakMain: '#2b5878', cloakLight: '#427ba3', cloakDark: '#1b3850',
      shirt: '#ece2cf', shirtShade: '#c8bca6',
      scarf: '#c74d3e', scarfLight: '#e36b58',
      pants: '#2c2c38', boots: '#231917',
      prop: 'lantern', propColor: '#ffcf6b', propCore: '#fff6cc'
    },
    guide: {
      name: '山谷向导',
      outline: '#1e1616',
      hatMain: '#8f6c42', hatLight: '#b58d5a', hatBand: '#a83c32',
      hair: '#3a2924', hairLight: '#594037',
      skin: '#efc29e', skinShade: '#cf936e', eye: '#211c1e',
      cloakMain: '#7d3936', cloakLight: '#a34d48', cloakDark: '#522220',
      shirt: '#e8dcc8', shirtShade: '#c2b29b',
      scarf: '#df9d41', scarfLight: '#f5be66',
      pants: '#35312d', boots: '#261b16',
      prop: 'staff', propColor: '#7a5436', propCore: '#d9a45b'
    },
    geologist: {
      name: '地质勘探员',
      outline: '#181c22',
      hatMain: '#d49a35', hatLight: '#f0bd59', hatBand: '#3f4b57',
      hair: '#3b302a', hairLight: '#57463d',
      skin: '#f0c4a0', skinShade: '#cf9772', eye: '#1a2029',
      cloakMain: '#5a6e54', cloakLight: '#768f6f', cloakDark: '#3b4a37',
      shirt: '#e6dfd1', shirtShade: '#bfb6a6',
      scarf: '#337a8c', scarfLight: '#4fa1b5',
      pants: '#383e47', boots: '#221d1a',
      prop: 'headlamp', propColor: '#ffda78', propCore: '#ffffff'
    },
    engineer: {
      name: '光网巡检员',
      outline: '#0f1824',
      hatMain: '#1e344a', hatLight: '#315270', hatBand: '#38e2f5',
      hair: '#222b38', hairLight: '#3c4a5e',
      skin: '#edd0b6', skinShade: '#c7a084', eye: '#14202e',
      cloakMain: '#1e5e73', cloakLight: '#31849e', cloakDark: '#123b4a',
      shirt: '#dcecf2', shirtShade: '#a7c4cf',
      scarf: '#f0a63a', scarfLight: '#ffc668',
      pants: '#1c2633', boots: '#121821',
      prop: 'tablet', propColor: '#3ef0ff', propCore: '#d4fcff'
    }
  };

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * 在 24x32 Canvas 上绘制单帧精细像素人物
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} roleKey
   * @param {'idle'|'walk'} anim
   * @param {number} frameIndex  0..5
   * @param {1|-1} facing  1=朝右, -1=朝左
   */
  function drawCharacterFrame(ctx, roleKey, anim, frameIndex, facing) {
    const r = ROLES[roleKey] || ROLES.scholar;
    ctx.clearRect(0, 0, 24, 32);
    ctx.save();
    if (facing < 0) {
      ctx.translate(24, 0);
      ctx.scale(-1, 1);
    }

    const isWalk = anim === 'walk';
    const f = frameIndex % (isWalk ? 6 : 4);
    // 定格整像素起伏：待机 4 帧呼吸；行走 6 帧迈步弹跳
    const bob = isWalk ? ([0, -1, 0, 0, -1, 0][f]) : ([0, 0, 1, 0][f]);
    const scarfSway = isWalk ? ([0, -1, -2, -1, 0, -1][f]) : ([0, 0, -1, 0][f]);
    const legL = isWalk ? ([0, -1, -2, 0, 1, 2][f]) : 0;
    const legR = isWalk ? ([0, 1, 2, 0, -1, -2][f]) : 0;
    const armSwing = isWalk ? ([0, 1, 1, 0, -1, -1][f]) : ([0, 0, 0, 1][f]);

    // 1. 脚底柔和接触阴影（不随身体跳动偏移）
    px(ctx, 6, 29, 12, 2, 'rgba(0,0,0,0.38)');
    px(ctx, 8, 28, 8, 1, 'rgba(0,0,0,0.22)');

    // 2. 背后披风/背包层次
    px(ctx, 5 + scarfSway, 16 + bob, 4, 9, r.outline);
    px(ctx, 6 + scarfSway, 17 + bob, 3, 7, r.cloakDark);

    // 3. 双腿与靴子（左右腿交错）
    const lx = 8 + Math.round(legL * 0.8);
    const rx = 13 + Math.round(legR * 0.8);
    const lyLift = legL < 0 ? -1 : 0;
    const ryLift = legR < 0 ? -1 : 0;
    // 左腿
    px(ctx, lx, 24, 3, 4 + lyLift, r.pants);
    px(ctx, lx, 27 + lyLift, 4, 2, r.boots);
    // 右腿
    px(ctx, rx, 24, 3, 4 + ryLift, r.pants);
    px(ctx, rx, 27 + ryLift, 4, 2, r.boots);

    // 4. 躯干外轮廓与披风/内衫明暗 3 色阶
    px(ctx, 7, 14 + bob, 10, 11, r.outline);
    px(ctx, 8, 15 + bob, 8, 9, r.cloakMain);
    px(ctx, 9, 15 + bob, 4, 8, r.cloakLight);
    px(ctx, 11, 16 + bob, 4, 7, r.shirt);
    px(ctx, 13, 17 + bob, 2, 6, r.shirtShade);
    // 腰带与金属扣
    px(ctx, 8, 21 + bob, 8, 2, r.outline);
    px(ctx, 12, 21 + bob, 2, 2, r.hatBand);

    // 5. 飘动围巾
    px(ctx, 7, 14 + bob, 9, 2, r.scarf);
    px(ctx, 9, 14 + bob, 5, 1, r.scarfLight);
    px(ctx, 5 + scarfSway, 15 + bob, 3, 3, r.scarf);
    px(ctx, 4 + scarfSway, 17 + bob, 2, 2, r.scarfLight);

    // 6. 头部、发型、清晰眼睛与阴影
    px(ctx, 7, 6 + bob, 10, 8, r.outline);
    px(ctx, 8, 7 + bob, 8, 7, r.skin);
    px(ctx, 8, 12 + bob, 8, 2, r.skinShade);
    // 鬓角/头发
    px(ctx, 7, 7 + bob, 2, 5, r.hair);
    px(ctx, 8, 7 + bob, 2, 2, r.hairLight);
    // 眼睛（朝向右侧微偏，带高光点）
    px(ctx, 11, 9 + bob, 1, 2, r.eye);
    px(ctx, 14, 9 + bob, 1, 2, r.eye);
    px(ctx, 10, 11 + bob, 1, 1, 'rgba(218,110,96,0.55)');

    // 7. 职业帽子 / 头饰
    if (r.prop === 'headlamp') {
      // 安全帽 + 头灯
      px(ctx, 6, 4 + bob, 12, 4, r.outline);
      px(ctx, 7, 4 + bob, 10, 3, r.hatMain);
      px(ctx, 8, 4 + bob, 6, 1, r.hatLight);
      px(ctx, 6, 7 + bob, 13, 1, r.hatBand);
      px(ctx, 16, 5 + bob, 2, 2, r.propColor);
      px(ctx, 17, 5 + bob, 1, 1, r.propCore);
    } else {
      // 宽檐帽/风帽 + 帽带
      px(ctx, 4, 6 + bob, 16, 2, r.outline);
      px(ctx, 5, 6 + bob, 14, 1, r.hatMain);
      px(ctx, 7, 2 + bob, 10, 4, r.outline);
      px(ctx, 8, 3 + bob, 8, 3, r.hatMain);
      px(ctx, 9, 3 + bob, 5, 1, r.hatLight);
      px(ctx, 8, 5 + bob, 8, 1, r.hatBand);
    }

    // 8. 前手臂与专属发光道具
    const ax = 15 + armSwing;
    const ay = 16 + bob;
    px(ctx, ax - 1, ay, 3, 5, r.outline);
    px(ctx, ax, ay + 1, 2, 3, r.cloakLight);
    px(ctx, ax, ay + 4, 2, 1, r.skin);

    if (r.prop === 'lantern') {
      // 提灯杆 + 暖光玻璃罩（呼吸脉动）
      const glowPulse = (f % 2 === 0);
      px(ctx, ax + 1, ay + 3, 3, 1, r.outline);
      px(ctx, ax + 2, ay + 4, 4, 5, r.outline);
      px(ctx, ax + 3, ay + 5, 2, 3, glowPulse ? r.propCore : r.propColor);
      px(ctx, ax + 3, ay + 6, 2, 1, r.propColor);
    } else if (r.prop === 'staff') {
      px(ctx, ax + 2, ay - 3, 2, 14, r.propColor);
      px(ctx, ax + 2, ay - 4, 2, 2, r.propCore);
    } else if (r.prop === 'tablet') {
      px(ctx, ax + 1, ay + 2, 4, 4, r.outline);
      px(ctx, ax + 2, ay + 3, 2, 2, r.propColor);
      px(ctx, ax + 2, ay + 3, 1, 1, r.propCore);
    }

    ctx.restore();
  }

  /**
   * 预生成某角色的 idle(4帧) 与 walk(6帧) Canvas 帧组（含左右朝向）
   */
  function buildCharacterAtlas(roleKey) {
    const atlas = { idle: { 1: [], '-1': [] }, walk: { 1: [], '-1': [] } };
    for (const anim of ['idle', 'walk']) {
      const count = anim === 'walk' ? 6 : 4;
      for (const dir of [1, -1]) {
        for (let i = 0; i < count; i++) {
          const c = document.createElement('canvas');
          c.width = 24;
          c.height = 32;
          const ctx = c.getContext('2d');
          drawCharacterFrame(ctx, roleKey, anim, i, dir);
          atlas[anim][dir].push(c);
        }
      }
    }
    return atlas;
  }

  /**
   * 创建 Three.js HD-2D 像素人物立牌（带定格动画更新方法）
   */
  function createThreePixelActor(THREE, roleKey, scale = 1.65) {
    const atlas = buildCharacterAtlas(roleKey);
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = 24;
    displayCanvas.height = 32;
    const dctx = displayCanvas.getContext('2d');
    dctx.drawImage(atlas.idle[1][0], 0, 0);

    const tex = new THREE.CanvasTexture(displayCanvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;

    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.05 });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale * (24 / 32), scale, 1);

    let lastKey = '';
    return {
      sprite,
      roleKey,
      setFrame(anim, frameIdx, facing) {
        const dir = facing < 0 ? -1 : 1;
        const frames = atlas[anim] ? atlas[anim][dir] : atlas.idle[dir];
        const idx = Math.abs(Math.floor(frameIdx)) % frames.length;
        const key = `${anim}_${dir}_${idx}`;
        if (key === lastKey) return;
        lastKey = key;
        dctx.clearRect(0, 0, 24, 32);
        dctx.drawImage(frames[idx], 0, 0);
        tex.needsUpdate = true;
      }
    };
  }

  global.PixelCharacters = {
    ROLES,
    drawCharacterFrame,
    buildCharacterAtlas,
    createThreePixelActor
  };
})(window);
