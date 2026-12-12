/* Map Sandbox · 2D Illustrated Map Instance: Zhang Qian's First Mission (138–126 BCE) */
(function (global) {
  'use strict';

  global.ZHANG_QIAN_MAP_DATA = {
    id: 'zhang-qian-westward',
    title: '张骞第一次出使',
    pageTitle: '张骞第一次出使 · 十三年（2D 地图沙盘）',
    kicker: '西域行程 · 前138年至前126年',
    mapAriaLabel: '出使路线地图',
    atlasAriaLabel: '长安、河西、大宛及大月氏位置示意',
    viewBox: { width: 920, height: 730 },
    board: { width: 18.4, depth: 14.6 },
    mapImage: 'western-regions-map.webp',
    routePath: 'M675 535 Q582 525 533 473 T399 414 Q337 399 280 370 T177 346 L97 385',
    initialAct: 1,
    timeline: {
      label: '行程纪年',
      ariaLabel: '选择行程年份',
      min: 0,
      max: 12,
      initialValue: 2,
      startYearBCE: 138,
      ticks: ['前138', '135', '132', '129', '前126'],
      note: '鸟瞰(3) 纯 2D 地图 · 地面(2) 沙盘立牌 · 平视(1) 史料展牌 · 拖动平移 / 滚轮缩放 / 右键环视'
    },
    cite: '史料节选自《史记·大宛列传》',
    compass: { x: 858, y: 68, label: '北' },
    geoNames: [
      { text: '天 山', x: 160, y: 160 },
      { text: '塔里木盆地', x: 190, y: 290 },
      { text: '祁 连 山', x: 410, y: 532 },
      { text: '匈 奴', x: 640, y: 220 },
      { text: '汉', x: 650, y: 624 }
    ],
    sites: [
      { name: '长安', x: 675, y: 535, icon: 'gate', actIndex: 0 },
      { name: '河西 · 被扣', x: 399, y: 414, icon: 'beacon', actIndex: 1 },
      { name: '大宛', x: 177, y: 346, icon: 'city', actIndex: 2 },
      { name: '大月氏', x: 97, y: 385, icon: 'tent', actIndex: 2 }
    ],
    decorations: [
      { icon: 'tent', x: 460, y: 274, scale: 0.85 },
      { icon: 'tent', x: 513, y: 276, scale: 0.8 },
      { icon: 'tent', x: 485, y: 292, scale: 1.1 },
      { icon: 'beacon', x: 456, y: 447, scale: 1 },
      { icon: 'beacon', x: 529, y: 474, scale: 1 }
    ],
    traveler: {
      ariaLabel: '使者与双峰驼',
      x: -48,
      y: -62,
      width: 96,
      height: 62,
      offsetX: 7,
      offsetY: -13,
      frameIntervalMs: 155,
      frames: [
        'traveler-gait-0.webp',
        'traveler-gait-1.webp',
        'traveler-gait-2.webp',
        'traveler-gait-3.webp'
      ]
    },
    acts: [
      {
        act: '第一幕 · 出发',
        dates: '前 138 年',
        event: '从长安出发',
        desc: '汉武帝希望联络大月氏。张骞应募，与堂邑父等百余人从陇西西行。',
        quote: '骞以郎应募，使月氏。',
        timeValue: 0,
        siteIndex: 0,
        zoom: 1.28
      },
      {
        act: '第二幕 · 被扣',
        dates: '前138—前129年间',
        event: '匈奴扣留十余年',
        desc: '西行途中，张骞一行被匈奴扣留。漫长的羁留中，他在当地成家，仍保存着汉使的符节。',
        quote: '留骞十余岁，与妻，有子，然骞持汉节不失。',
        timeValue: 2,
        siteIndex: 1,
        zoom: 1.12
      },
      {
        act: '第三幕 · 西行',
        dates: '约前129—前128年',
        event: '由大宛抵大月氏',
        desc: '趁看守渐松，张骞率随从逃出，向西抵达大宛。经大宛、康居协助，他终于见到大月氏。',
        quote: '西走数十日至大宛。',
        timeValue: 10,
        siteIndex: 2,
        zoom: 1.28
      },
      {
        act: '第四幕 · 归来',
        dates: '前 126 年',
        event: '重返汉地',
        desc: '大月氏已定居，无意东返。张骞归途中再度被扣，后趁乱逃回。他带回对大宛、大夏等地的见闻。',
        quote: '骞行时百余人，去十三岁，唯二人得还。',
        timeValue: 12,
        siteIndex: 0,
        zoom: 1.28
      }
    ],
    resolveActByTime(t) {
      if (t === 0) return 0;
      if (t < 10) return 1;
      if (t < 12) return 2;
      return 3;
    },
    resolveSiteForShow(actIndex, timeValue, explicitSite) {
      if (explicitSite !== undefined) return explicitSite;
      if (actIndex === 2 && timeValue >= 11) return 3;
      return this.acts[actIndex].siteIndex;
    },
    isSiteSelected(actIndex, siteIdx) {
      return actIndex === 2 ? siteIdx >= 2 : siteIdx === this.acts[actIndex].siteIndex;
    },
    formatYear(t) {
      return '前 ' + (this.timeline.startYearBCE - t) + ' 年';
    },
    svgDefsMarkup: `
      <pattern id="map2d-water" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 5q2-2 4 0t4 0" fill="none" stroke="#888e7b" opacity=".3"/>
      </pattern>
      <g id="map2d-peak" fill="#b8a785" stroke="#827353" stroke-width="1">
        <path d="M0 8 9-3l4 4 4-6 11 14-12-9-4 6-3-6z"/>
      </g>
      <g id="map2d-gate" stroke="#633e25" stroke-linejoin="round">
        <path d="m-56 14 7-29h95l10 29H9V-4H-8v18Z" fill="#ca904d"/>
        <path d="M-41-16v-12h80v12z" fill="#9c4e29"/>
        <path d="M-48-27q16 1 23-12h47q7 12 25 12l-8 4h-79z" fill="#494239"/>
        <path d="M-26-36v-15h48v15z" fill="#b76d37"/>
        <path d="M-35-49q16 0 23-11h16q10 12 29 11l-5 4h-56z" fill="#504638"/>
        <path d="M-34-20h69M-22-33h41M-22-40h40" stroke="#ecc487" stroke-width="3"/>
        <path d="M-20-23v8m13-8v8m14-8v8m14-8v8" stroke="#603823" stroke-width="4"/>
      </g>
      <g id="map2d-tent" stroke="#74422c" stroke-width="1.6">
        <path d="M-26-10q0-10 26-23 24 12 26 23v23q-22 8-52 0z" fill="#d99c51"/>
        <path d="M-26-10q24-14 52 0M-20-15l20-15 20 15" fill="none"/>
        <path d="M-26-6q25 6 52 0v6q-24 7-52 0z" fill="#99482c"/>
        <path d="M-6 14V2q6-7 12 0v12" fill="#67432b"/>
        <path d="M-4-32h9" stroke-width="4"/>
      </g>
      <g id="map2d-beacon" stroke="#775136">
        <path d="m-10 7 4-21h13l5 21z" fill="#c18d50"/>
        <path d="M-7-14v-5h15v5z" fill="#976440"/>
        <path d="M0-20q-12-7-1-13t-1-9q20 6 6 13t-4 9" fill="#61594c" stroke="none"/>
      </g>
      <g id="map2d-camel" stroke="#734b30" fill="#b7834d" stroke-linejoin="round">
        <path d="M-22-4q4-21 10-12 5 13 10-3 7-11 12 7l6 1 5-19 8-3 5 5-8 2-4 23-9 4-4 21h-4l2-22-14 1-8 20h-4l5-24-5-3-4 10-2-2z"/>
        <path d="M-10-8h15l-2 9H-9z" fill="#934733"/>
        <path d="M-7-5h10" stroke="#edcf87" stroke-width="2"/>
      </g>
      <g id="map2d-city"><use href="#map2d-gate" transform="scale(.6)"/></g>
    `
  };
})(window);
