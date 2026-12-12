/* Isometric Scroll Template · Instance: 青绿庭院 · 江南水韵沙盘 (Multi-Tiered Celadon Garden Diorama) */
(function (global) {
  'use strict';

  global.JIANGNAN_GARDEN_SCROLL_DATA = {
    id: 'jiangnan-garden',
    seal: '园',
    title: '青绿庭院 · 江南水韵沙盘',
    buildScene: function (ctx) {
      return global.buildJiangnanGardenScene ? global.buildJiangnanGardenScene(ctx) : null;
    },
    acts: [
      {
        id: 'act-garden-overview',
        title: '第 01 幕 · 三级台地 · 青绿园林全景',
        meta: '正交等轴测 3D 沙盘 · 白墙黛瓦 × 叠石飞瀑 × 翡翠莲池',
        desc: '整座江南庭院以真实三维正交等轴测搭建三级高差台地：左上高台重檐阁楼、中庭祈福古树与石阶、右下曲水莲池与临水画榭，支持拖拽漫游、屋顶透视与三时辰切光。',
        focus: [-0.4, 0.8, 0.4],
        zoom: 0.96
      },
      {
        id: 'act-upper-pavilion',
        title: '第 02 幕 · 重檐观景楼 · 油纸伞瓜席',
        meta: '高台院落 · 飞檐红灯笼 · 翠竹黄伞与切瓜竹桌',
        desc: '高台院落以白墙黛瓦双拱门围合，主峰为二层重檐歇山观景门楼；廊前翠竹摇曳，明黄油纸伞下备好冰镇西瓜与石茶席，左上草坪可见蹦跳的小白兔。',
        focus: [-2.6, 2.4, -5.0],
        zoom: 1.56
      },
      {
        id: 'act-wishing-tree',
        title: '第 03 幕 · 祈福古树 · 青石阶梯与曲桥',
        meta: '中层台地 · 垂挂红绸 · 翡翠莲池与游动锦鲤',
        desc: '经汉白玉石栏与青石阶梯下行至中庭，盘曲古树挂满随风轻摆的朱红祈福绸带；东侧叠石飞瀑汇入翡翠莲池，三折贴水木曲桥横跨池面，大锦鲤穿行荷叶之间。',
        focus: [0.4, 0.8, 1.4],
        zoom: 1.52
      },
      {
        id: 'act-waterside-studio',
        title: '第 04 幕 · 临水画榭 · 垂柳浮鸭小池',
        meta: '前院低台 · 双进书画廊亭 · 金黄垂柳与暖灯',
        desc: '前院临水建双进白墙黛瓦画榭，东翼书画室内置案几、画卷与壁挂立轴（可点击「屋顶透视」俯瞰室内陈设）；西侧金黄垂柳挂灯笼，小白鸭悠然漂游池中。',
        focus: [-0.8, 0.7, 7.6],
        zoom: 1.58
      }
    ],
    hotspots: [
      { id: 'hs-pavilion', pos: [-0.6, 8.2, -6.8], title: '重檐观景门楼', body: '江南园林常见「下实上虚」的门楼阁制：底层白墙拱门配花窗界定内外，上层四面开敞设朱漆木栏，登楼可尽览全园水景。' },
      { id: 'hs-umbrella', pos: [-4.6, 4.9, -3.5], title: '竹影黄伞瓜席', body: '借墙角翠竹遮荫，支起明黄油纸阳伞与竹桌竹椅，佐以红瓤西瓜与暖黄竹灯架，构成盛夏江南纳凉的典型生活画境。' },
      { id: 'hs-wishing-tree', pos: [-4.2, 4.9, 1.3], title: '祈福红绸古树', body: '中庭以青石砌筑方形树池，栽植盘曲造型古树并垂挂朱红祈福绸带，在青绿主调中形成温暖醒目的中景视觉锚点。' },
      { id: 'hs-waterfall', pos: [5.4, 3.2, -4.6], title: '青绿叠石飞瀑', body: '运用青绿山水叠石法堆砌高差，引活水成练落入翡翠莲池，既遮挡院墙边界，又为静态庭院注入流动声色。' },
      { id: 'hs-bridge', pos: [4.8, 1.5, 2.5], title: '三折贴水曲桥', body: '江南池水多设低矮无栏的折桥（九曲桥简式），贴近水面以步移景异，让游人近观浮萍荷叶与游弋锦鲤。' },
      { id: 'hs-studio', pos: [2.8, 4.1, 7.8], title: '临水双进画榭', body: '西翼临水挑廊悬红灯笼，东翼为半敞开书画室，陈列罗汉榻、书案画卷与山水立轴；开启顶部「屋顶透视」即可透视室内布局。' }
    ]
  };
})(window);
