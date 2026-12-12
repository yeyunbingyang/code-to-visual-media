/* Spatial Canvas Engine · Liberation War (1945-1951) Full Courseware Data | Schema v2 */
(function(global){
'use strict';

// Exact Web Mercator projection matching scripts/bake-liberation-war-assets.py
const MAP_BOUNDS = {
  lonMin: 72.0,
  lonMax: 148.0,
  latMin: 15.0,
  latMax: 55.5,
  worldW: 80.0,
  worldD: 55.0
};

function mercY(latDeg) {
  const rad = Math.max(-85, Math.min(85, latDeg)) * Math.PI / 180;
  return (1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2;
}

const MERC_X0 = (MAP_BOUNDS.lonMin + 180) / 360;
const MERC_X1 = (MAP_BOUNDS.lonMax + 180) / 360;
const MERC_Y0 = mercY(MAP_BOUNDS.latMax);
const MERC_Y1 = mercY(MAP_BOUNDS.latMin);

function lonLatToWorld(lon, lat, y = 0) {
  const u = ((lon + 180) / 360 - MERC_X0) / (MERC_X1 - MERC_X0);
  const v = (mercY(lat) - MERC_Y0) / (MERC_Y1 - MERC_Y0);
  const x = (u - 0.5) * MAP_BOUNDS.worldW;
  const z = (v - 0.5) * MAP_BOUNDS.worldD;
  return [Number(x.toFixed(3)), y, Number(z.toFixed(3))];
}

// 36 chronological nodes parsed from 《把中国拼好给你-解放战争》全四段 (00–03.mp4)
const WAR_NODES = [
  // ==================== STAGE 1: 战后争锋与挺进东北 (1945.08 - 1946.05) ====================
  {
    id: 'war-1945-0815',
    stageId: 'war-stage-1',
    stageIndex: 0,
    index: 0,
    year: '1945',
    dateCn: '8月15日',
    dateEn: 'August 15',
    label: '01 日本投降 · 战后争锋',
    meta: '1945.08.15 · 延安与重庆',
    ribbon: null,
    subtitleCn: '日本宣布投降，两军争夺日军占领的城市',
    subtitleEn: 'Japan announces its surrender; both armies race for the cities Japan held',
    quote: null,
    statBadge: '8月23日张家口 · 8月30日山海关 · 苏军自8月起驻守东北',
    territoryIndex: 0,
    focusLonLat: [113.5, 34.5],
    distance: 38,
    microFocus: null,
    durationMs: 4800,
    standees: [
      { sprite: 'landmark_yanan_pagoda', lon: 109.1, lat: 36.8, scale: 2.3, label: '中共中央 · 延安', faction: 'red' },
      { sprite: 'cmd_mao', lon: 111.0, lat: 36.7, scale: 2.1, label: '延安总部', faction: 'red' },
      { sprite: 'cmd_chiang', lon: 106.6, lat: 29.8, scale: 2.1, label: '蒋介石 · 重庆国民政府', faction: 'blue' },
      { sprite: 'unit_red_infantry', lon: 114.9, lat: 40.9, scale: 1.55, label: '张家口 · 8月23日', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 119.8, lat: 40.2, scale: 1.55, label: '山海关 · 冀热辽部队', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 115.2, lat: 30.8, scale: 1.5, label: '美机空运国军受降', faction: 'blue' }
    ],
    arrows: [
      { from: [111.5, 37.5], to: [114.88, 40.82], faction: 'red', arch: 1.1 },
      { from: [116.5, 39.2], to: [119.76, 40.0], faction: 'red', arch: 1.0 },
      { from: [106.55, 29.56], to: [118.8, 32.06], faction: 'blue', arch: 2.1, dashed: true }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[111.6, 37.5], [113.5, 39.2], [114.88, 40.82]], count: 8, scale: 0.72 },
      { type: 'march', faction: 'blue', sprite: 'unit_blue_infantry', path: [[106.6, 29.6], [112.5, 30.8], [118.8, 32.06]], count: 8, scale: 0.72 }
    ]
  },
  {
    id: 'war-1945-0910',
    stageId: 'war-stage-1',
    stageIndex: 0,
    index: 1,
    year: '1945',
    dateCn: '9月10日—10月12日',
    dateEn: 'Sep 10 – Oct 12',
    label: '02 上党与邯郸战役',
    meta: '1945.09—10 · 双十协定',
    ribbon: { text: '双十协定签订，战火未停', faction: 'red' },
    subtitleCn: '阎锡山部进占长治，刘伯承反击；双十协定签订后邯郸战役高树勋起义',
    subtitleEn: 'Liu Bocheng strikes back at Changzhi; after Double Tenth, Gao Shuxun defects',
    quote: null,
    statBadge: '晋冀鲁豫军区（刘伯承、政委邓小平）· 高树勋新编第8军起义',
    territoryIndex: 1,
    focusLonLat: [114.2, 36.8],
    distance: 20,
    microFocus: null,
    durationMs: 5000,
    standees: [
      { sprite: 'landmark_yanan_pagoda', lon: 109.4, lat: 36.6, scale: 1.9, label: '延安', faction: 'red' },
      { sprite: 'cmd_liubocheng', lon: 113.5, lat: 36.4, scale: 2.0, label: '刘伯承 · 晋冀鲁豫军区', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 114.7, lat: 36.7, scale: 1.5, label: '邯郸反击', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 112.7, lat: 37.5, scale: 1.5, label: '阎锡山 / 彭毓斌援军', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 115.6, lat: 36.2, scale: 1.45, label: '马法五部 · 高树勋起义', faction: 'blue' }
    ],
    arrows: [
      { from: [112.55, 37.87], to: [113.12, 36.19], faction: 'blue', arch: 0.7 },
      { from: [113.8, 36.6], to: [113.12, 36.19], faction: 'red', arch: 0.8 },
      { from: [113.6, 36.5], to: [114.8, 36.4], faction: 'red', arch: 0.9 }
    ],
    swarms: [
      { type: 'clash', redFrom: [113.8, 36.6], blueFrom: [112.6, 37.6], center: [113.12, 36.19], count: 10, scale: 0.65 },
      { type: 'defect', from: [115.4, 36.2], to: [114.7, 36.5], count: 6, switchAt: 0.48, scale: 0.65 }
    ],
    battleFx: [
      { type: 'gunfire', lon: 113.12, lat: 36.19, radius: 0.6 }
    ],
    stamps: [
      { text: '高树勋起义 · 10月30日', lon: 114.9, lat: 36.35, faction: 'red', delayMs: 900 }
    ]
  },
  {
    id: 'war-1945-1030',
    stageId: 'war-stage-1',
    stageIndex: 0,
    index: 2,
    year: '1945',
    dateCn: '10月30日',
    dateEn: 'October 30',
    label: '03 陆海挺进东北',
    meta: '1945.10.30 · 11万部队2万干部',
    ribbon: { text: '向北发展 · 挺进东北', faction: 'red' },
    subtitleCn: '11万部队、2万干部从陆海进入东北；美军舰运第13军登陆秦皇岛',
    subtitleEn: '110,000 troops and 20,000 cadres move into the Northeast by land and sea',
    quote: null,
    statBadge: '山东部队（罗荣桓）渡渤海 · 美军舰运第13军登陆秦皇岛',
    territoryIndex: 1,
    focusLonLat: [120.8, 40.4],
    distance: 22,
    microFocus: null,
    durationMs: 5000,
    standees: [
      { sprite: 'unit_red_boats', lon: 120.7, lat: 38.6, scale: 1.9, label: '罗荣桓 · 山东部队渡渤海', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 120.2, lat: 41.3, scale: 1.6, label: '陆路经山海关入东北', faction: 'red' },
      { sprite: 'unit_us_ships', lon: 119.5, lat: 39.4, scale: 1.9, label: '美军舰运第13军登陆秦皇岛', faction: 'blue' },
      { sprite: 'cmd_linbiao', lon: 123.5, lat: 42.1, scale: 1.9, label: '东北民主联军', faction: 'red' }
    ],
    arrows: [
      { from: [120.4, 37.5], to: [122.2, 40.2], faction: 'red', arch: 1.35 },
      { from: [117.5, 39.8], to: [121.6, 41.8], faction: 'red', arch: 1.2 },
      { from: [119.3, 38.9], to: [121.13, 41.11], faction: 'blue', arch: 1.1 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_boats', path: [[120.4, 37.6], [121.2, 38.9], [122.2, 40.3]], count: 10, scale: 0.72 },
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[117.6, 39.9], [119.8, 40.5], [122.4, 41.9]], count: 12, scale: 0.65 },
      { type: 'march', faction: 'blue', sprite: 'unit_us_ships', path: [[120.2, 38.1], [119.6, 39.8], [120.8, 40.7]], count: 5, scale: 0.76 }
    ]
  },
  {
    id: 'war-1946-0418',
    stageId: 'war-stage-1',
    stageIndex: 0,
    index: 3,
    year: '1946',
    dateCn: '4月18日—5月23日',
    dateEn: 'Apr 18 – May 23',
    label: '04 四平保卫战与松花江',
    meta: '1946.04—05 · 林彪 vs 杜聿明',
    ribbon: { text: '四平保卫战 · 坚守一月', faction: 'red' },
    subtitleCn: '林彪部坚守四平一个月；5月23日国民党军占长春，止于松花江',
    subtitleEn: 'Lin Biao holds Siping for a month; Nationalists take Changchun and stop at the Songhua',
    quote: null,
    statBadge: '林彪（东北民主联军总司令）vs 杜聿明（东北保安司令长官 · 新6军）',
    territoryIndex: 2,
    focusLonLat: [124.2, 43.0],
    distance: 17,
    microFocus: null,
    durationMs: 5400,
    cameraPhases: [
      { lonLat: [124.2, 42.8], distance: 23, phi: 0.56, theta: 0, holdMs: 900 },
      { lonLat: [124.35, 43.17], distance: 14.5, phi: 0.76, theta: 0.1, holdMs: 4200 }
    ],
    standees: [
      { sprite: 'cmd_linbiao', lon: 124.3, lat: 43.8, scale: 2.0, label: '林彪 · 东北民主联军', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 123.6, lat: 43.25, scale: 1.55, label: '四平西防线', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 125.1, lat: 43.35, scale: 1.55, label: '四平东防线', faction: 'red' },
      { sprite: 'cmd_duyuming', lon: 122.9, lat: 42.1, scale: 2.0, label: '杜聿明 · 东北保安司令', faction: 'blue' },
      { sprite: 'unit_blue_artillery', lon: 124.3, lat: 42.35, scale: 1.5, label: '国民党重炮阵地', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 125.7, lat: 42.7, scale: 1.5, label: '新6军右翼迂回', faction: 'blue' }
    ],
    arrows: [
      { from: [123.43, 41.80], to: [124.35, 43.17], faction: 'blue', arch: 0.9 },
      { from: [125.7, 42.5], to: [125.32, 43.82], faction: 'blue', arch: 1.0 }
    ],
    swarms: [
      { type: 'clash', redFrom: [124.35, 43.55], blueFrom: [124.15, 42.55], center: [124.35, 43.15], count: 14, scale: 0.62 }
    ],
    battleFx: [
      { type: 'artillery', from: [124.3, 42.35], to: [124.35, 43.17], faction: 'blue', arch: 1.3, count: 4 },
      { type: 'fire', lon: 124.35, lat: 43.17, scale: 0.9 }
    ]
  },

  // ==================== STAGE 2: 全面内战与运动防御 (1946.06 - 1947.02) ====================
  {
    id: 'war-1946-0626',
    stageId: 'war-stage-2',
    stageIndex: 1,
    index: 4,
    year: '1946',
    dateCn: '6月26日',
    dateEn: 'June 26',
    label: '05 全面进攻 · 内战爆发',
    meta: '1946.06.26 · 430万 vs 127万',
    ribbon: { text: '全面进攻 · General Offensive', faction: 'blue' },
    subtitleCn: '全国兵力 430 万对 127 万，围攻中原解放区，全面内战爆发',
    subtitleEn: '4.3M vs 1.27M; the attack on the Central Plains begins full-scale civil war',
    quote: null,
    statBadge: '1946年7月全国兵力对比：国民党军 430万 vs 人民解放军 127万',
    territoryIndex: 2,
    focusLonLat: [115.5, 34.2],
    distance: 31,
    microFocus: null,
    durationMs: 5000,
    bars: [
      { lon: 118.8, lat: 32.2, height: 4.3, label: '国民党军 430万', faction: 'blue' },
      { lon: 109.6, lat: 36.6, height: 1.27, label: '解放军 127万', faction: 'red' }
    ],
    standees: [
      { sprite: 'cmd_chiang', lon: 118.9, lat: 32.0, scale: 2.0, label: '蒋介石 · 南京国民政府', faction: 'blue' },
      { sprite: 'cmd_mao', lon: 109.6, lat: 36.7, scale: 2.0, label: '中共中央 · 延安', faction: 'red' },
      { sprite: 'cmd_lixiannian', lon: 114.4, lat: 31.8, scale: 1.85, label: '李先念 · 中原军区', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 113.8, lat: 34.5, scale: 1.5, label: '国民党南下兵团', faction: 'blue' }
    ],
    arrows: [
      { from: [113.62, 34.75], to: [114.35, 31.6], faction: 'blue', arch: 1.4 },
      { from: [117.18, 34.26], to: [118.2, 36.2], faction: 'blue', arch: 1.2 },
      { from: [118.8, 32.06], to: [120.2, 33.1], faction: 'blue', arch: 1.1 }
    ],
    swarms: [
      { type: 'encircle', faction: 'blue', sprite: 'unit_blue_infantry', center: [114.4, 31.8], radiusFrom: 2.2, radiusTo: 0.9, count: 14, scale: 0.62 }
    ]
  },
  {
    id: 'war-1946-0629',
    stageId: 'war-stage-2',
    stageIndex: 1,
    index: 5,
    year: '1946',
    dateCn: '6月29日',
    dateEn: 'June 29',
    label: '06 中原突围',
    meta: '1946.06.29 · 主力西进陕南',
    ribbon: { text: '中原突围 · Central Plains Breakout', faction: 'red' },
    subtitleCn: '中原部队果断突围，主力越过平汉铁路西进陕南、鄂西北',
    subtitleEn: 'The Central Plains troops break out west into southern Shaanxi and north-west Hubei',
    quote: null,
    statBadge: '突破国民党重兵围堵 · 主力西进陕南、鄂西北',
    territoryIndex: 2,
    focusLonLat: [113.2, 32.2],
    distance: 19,
    microFocus: null,
    durationMs: 5000,
    standees: [
      { sprite: 'cmd_lixiannian', lon: 111.1, lat: 33.1, scale: 2.0, label: '李先念 · 主力西进', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 113.2, lat: 31.8, scale: 1.5, label: '中原南路突围', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 114.5, lat: 32.4, scale: 1.5, label: '围攻北翼', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 114.7, lat: 31.1, scale: 1.5, label: '围攻南翼', faction: 'blue' }
    ],
    arrows: [
      { from: [114.4, 31.7], to: [110.2, 33.4], faction: 'red', arch: 1.25 },
      { from: [114.4, 31.6], to: [111.5, 31.7], faction: 'red', arch: 1.0 },
      { from: [114.5, 31.6], to: [116.2, 31.8], faction: 'red', arch: 0.75, dashed: true }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[114.4, 31.7], [112.5, 32.5], [110.3, 33.4]], count: 12, scale: 0.65 },
      { type: 'march', faction: 'blue', sprite: 'unit_blue_infantry', path: [[114.6, 32.4], [113.5, 32.1], [112.2, 32.6]], count: 8, scale: 0.6 }
    ]
  },
  {
    id: 'war-1946-0708',
    stageId: 'war-stage-2',
    stageIndex: 1,
    index: 6,
    year: '1946',
    dateCn: '7—8月',
    dateEn: 'July – August',
    label: '07 苏中战役 · 七战七捷',
    meta: '1946.07—08 · 歼敌5.3万余人',
    ribbon: { text: '七战七捷 · Seven Victories', faction: 'red' },
    subtitleCn: '苏中战役：宣家堡、皋南、海安、李堡、林梓、邵伯、如黄路，七战七捷歼5.3万余人',
    subtitleEn: 'Central Jiangsu: seven battles, seven victories, over 53,000 destroyed',
    quote: null,
    statBadge: '①宣家堡 ②皋南 ③海安 ④李堡 ⑤林梓 ⑥邵伯 ⑦如黄路 · 歼5.3万余',
    territoryIndex: 2,
    focusLonLat: [120.2, 32.5],
    distance: 14.5,
    microFocus: null,
    durationMs: 5400,
    cameraPhases: [
      { lonLat: [120.2, 32.6], distance: 20, phi: 0.56, theta: 0, holdMs: 850 },
      { lonLat: [120.25, 32.45], distance: 12.8, phi: 0.78, theta: -0.08, holdMs: 4200 }
    ],
    battleTokens: [
      { n: '1', name: '宣家堡', lon: 119.92, lat: 32.28 },
      { n: '2', name: '皋南', lon: 120.52, lat: 32.34 },
      { n: '3', name: '海安', lon: 120.42, lat: 32.52 },
      { n: '4', name: '李堡', lon: 120.68, lat: 32.58 },
      { n: '5', name: '林梓', lon: 120.75, lat: 32.26 },
      { n: '6', name: '邵伯', lon: 119.50, lat: 32.56 },
      { n: '7', name: '如黄路', lon: 120.24, lat: 32.38 }
    ],
    standees: [
      { sprite: 'cmd_chenyi', lon: 120.25, lat: 32.68, scale: 1.9, label: '华中野战军 · 粟裕', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 120.55, lat: 32.85, scale: 1.45, label: '内线机动歼敌', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 120.95, lat: 32.02, scale: 1.45, label: '国民党进攻纵队', faction: 'blue' }
    ],
    arrows: [
      { from: [120.2, 32.6], to: [119.92, 32.28], faction: 'red', arch: 0.55 },
      { from: [120.2, 32.6], to: [120.68, 32.58], faction: 'red', arch: 0.55 },
      { from: [120.2, 32.6], to: [119.50, 32.56], faction: 'red', arch: 0.65 }
    ],
    battleFx: [
      { type: 'gunfire', lon: 120.42, lat: 32.52, radius: 0.7 },
      { type: 'gunfire', lon: 119.92, lat: 32.28, radius: 0.5 }
    ]
  },
  {
    id: 'war-1947-0220',
    stageId: 'war-stage-2',
    stageIndex: 1,
    index: 7,
    year: '1947',
    dateCn: '2月20—23日',
    dateEn: 'Feb 20 – 23',
    label: '08 进攻顶点与莱芜大捷',
    meta: '1946.10—1947.02 · 歼5.6万余',
    ribbon: { text: '莱芜大捷 · 歼5.6万余人', faction: 'red' },
    subtitleCn: '傅作义占张家口（国民党共占105城），全面进攻达顶点；陈毅莱芜战役歼5.6万余、俘李仙洲',
    subtitleEn: 'Zhangjiakou falls at offensive peak; Chen Yi destroys 56,000 at Laiwu, capturing Li Xianzhou',
    quote: null,
    statBadge: '1946.7—1947.2 国民党占105城 · 莱芜歼5.6万余，李仙洲被俘',
    territoryIndex: 3,
    focusLonLat: [117.5, 36.4],
    distance: 19,
    microFocus: null,
    durationMs: 5200,
    standees: [
      { sprite: 'cmd_chenyi', lon: 117.7, lat: 36.2, scale: 2.0, label: '陈毅 · 华东野战军', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 118.2, lat: 36.5, scale: 1.5, label: '莱芜围歼', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 114.9, lat: 40.8, scale: 1.5, label: '傅作义占张家口(10.11)', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 117.1, lat: 36.6, scale: 1.45, label: '李仙洲兵团被俘', faction: 'blue' }
    ],
    arrows: [
      { from: [118.4, 35.4], to: [117.67, 36.21], faction: 'red', arch: 0.9 },
      { from: [117.0, 36.65], to: [117.67, 36.21], faction: 'blue', arch: 0.55 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [117.67, 36.21], radiusFrom: 1.5, radiusTo: 0.45, count: 16, scale: 0.62 }
    ],
    battleFx: [
      { type: 'artillery', from: [118.2, 36.5], to: [117.67, 36.21], faction: 'red', arch: 0.9, count: 3 }
    ]
  },

  // ==================== STAGE 3: 重点进攻与双线破局 (1947.03 - 1947.05) ====================
  {
    id: 'war-1947-0319',
    stageId: 'war-stage-3',
    stageIndex: 2,
    index: 8,
    year: '1947',
    dateCn: '3月19日',
    dateEn: 'March 19',
    label: '09 重点进攻与撤离延安',
    meta: '1947.03.19 · 存人失地，人地皆存',
    ribbon: { text: '重点进攻 · Offensive Against Key Areas', faction: 'blue' },
    subtitleCn: '国民党转为陕北、山东重点进攻；胡宗南23万进犯，中共中央主动撤离延安',
    subtitleEn: 'Key-area offensive: Hu Zongnan’s 230,000 advance on Yan’an; CPC evacuates strategically',
    quote: {
      cn: '存人失地，人地皆存；存地失人，人地皆失',
      en: 'Keep the people and lose the land, and both are kept; keep the land and lose the people, and both are lost',
      author: '毛泽东，撤离延安前 · Mao Zedong, before leaving Yan’an'
    },
    statBadge: '胡宗南 23万余人 vs 彭德怀（西北野战兵团）不足3万人',
    territoryIndex: 4,
    focusLonLat: [109.7, 36.7],
    distance: 15.5,
    microFocus: 'shaanbei',
    durationMs: 6200,
    cameraPhases: [
      { lonLat: [109.6, 36.5], distance: 22, phi: 0.56, theta: 0, holdMs: 1000 },
      { lonLat: [109.75, 36.75], distance: 13.5, phi: 0.86, theta: 0.08, holdMs: 4800 }
    ],
    bars: [
      { lon: 108.3, lat: 35.5, height: 2.3, label: '胡宗南 23万余', faction: 'blue' },
      { lon: 111.0, lat: 37.3, height: 0.45, label: '西野 不足3万', faction: 'red' }
    ],
    standees: [
      { sprite: 'landmark_yanan_pagoda', lon: 109.49, lat: 36.59, scale: 1.55, label: '延安 · 宝塔山', faction: 'red' },
      { sprite: 'cmd_mao', lon: 109.95, lat: 37.35, scale: 1.45, label: '中共中央转战陕北', faction: 'red' },
      { sprite: 'cmd_pengdehuai', lon: 110.55, lat: 36.65, scale: 1.45, label: '彭德怀 · 西北野战兵团', faction: 'red' },
      { sprite: 'cmd_huzongnan', lon: 109.15, lat: 35.85, scale: 1.55, label: '胡宗南进犯延安', faction: 'blue' }
    ],
    arrows: [
      { from: [108.94, 34.4], to: [109.49, 36.59], faction: 'blue', arch: 0.85 },
      { from: [109.49, 36.59], to: [110.1, 37.25], faction: 'red', arch: 0.7, dashed: true }
    ],
    swarms: [
      { type: 'march', faction: 'blue', sprite: 'unit_blue_infantry', path: [[109.0, 35.5], [109.3, 36.1], [109.49, 36.59]], count: 16, scale: 0.56 },
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[109.5, 36.65], [109.85, 37.05], [110.15, 37.32]], count: 8, scale: 0.54 }
    ]
  },
  {
    id: 'war-1947-0414',
    stageId: 'war-stage-3',
    stageIndex: 2,
    index: 9,
    year: '1947',
    dateCn: '3月25日—5月4日',
    dateEn: 'Mar 25 – May 4',
    label: '10 陕北三战三捷 · 蘑菇战术',
    meta: '1947.03—05 · 青化砭 · 羊马河 · 蟠龙',
    ribbon: { text: '陕北三战三捷 · 蘑菇战术', faction: 'red' },
    subtitleCn: '青化砭俘2900余、坚壁清野埋藏粮食；羊马河歼4700余、蟠龙歼6700余，牵着胡宗南兜圈',
    subtitleEn: 'Qinghuabian (2,900 taken), Yangmahe (4,700) & Panlong (6,700): wearing down Hu Zongnan',
    quote: null,
    statBadge: '青化砭俘2900余 · 羊马河歼4700余 · 蟠龙歼6700余 · 瓦窑堡/清涧/延川机动',
    territoryIndex: 4,
    focusLonLat: [109.85, 36.9],
    distance: 11.8,
    microFocus: 'shaanbei',
    durationMs: 6800,
    cameraPhases: [
      { lonLat: [109.7, 36.85], distance: 16.5, phi: 0.72, theta: -0.05, holdMs: 950 },
      { lonLat: [109.88, 36.92], distance: 10.8, phi: 0.92, theta: 0.08, holdMs: 5200 }
    ],
    standees: [
      { sprite: 'cmd_pengdehuai', lon: 110.22, lat: 36.92, scale: 1.75, label: '彭德怀 · 不足3万人', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 109.88, lat: 37.24, scale: 1.32, label: '瓦窑堡 · 羊马河伏击', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 109.78, lat: 36.76, scale: 1.32, label: '青化砭 · 蟠龙大捷', faction: 'red' },
      { sprite: 'cmd_huzongnan', lon: 109.28, lat: 36.45, scale: 1.7, label: '胡宗南 · 23万余人', faction: 'blue' }
    ],
    arrows: [
      { from: [109.49, 36.59], to: [109.12, 37.12], faction: 'blue', arch: 0.45, dashed: true },
      { from: [109.12, 37.12], to: [109.75, 37.28], faction: 'blue', arch: 0.45, dashed: true },
      { from: [110.15, 36.95], to: [109.78, 36.78], faction: 'red', arch: 0.65 }
    ],
    swarms: [
      // Matching User Screenshot 1: Hu Zongnan's massive winding blue column looping through Shaanbei!
      { type: 'march', faction: 'blue', sprite: 'unit_blue_infantry', path: [[109.45, 36.58], [109.12, 36.92], [109.18, 37.26], [109.58, 37.16], [109.42, 36.78]], count: 28, spread: 0.14, scale: 0.46 },
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[110.18, 36.95], [109.95, 37.14], [109.78, 36.78]], count: 14, spread: 0.12, scale: 0.48 }
    ],
    battleFx: [
      { type: 'gunfire', lon: 109.78, lat: 36.78, radius: 0.45 },
      { type: 'artillery', from: [110.1, 36.98], to: [109.78, 36.78], faction: 'red', arch: 0.7, count: 3 }
    ],
    stamps: [
      { text: '青化砭 · 俘2900余人', lon: 109.85, lat: 36.62, faction: 'red', delayMs: 800 }
    ]
  },
  {
    id: 'war-1947-0515',
    stageId: 'war-stage-3',
    stageIndex: 2,
    index: 10,
    year: '1947',
    dateCn: '5月11—15日',
    dateEn: 'May 11 – 15',
    label: '11 孟良崮合围',
    meta: '1947.05.15 · 真实 3D 山体合围',
    ribbon: { text: '孟良崮战役 · 百万军中取上将首级', faction: 'red' },
    subtitleCn: '整编第74师孤军北进，华野切断垛庄退路，将74师合围于孟良崮主峰、雕窝、540与芦山高地',
    subtitleEn: 'The 74th Reorganised Division is encircled on Menglianggu peaks while relief is blocked',
    quote: null,
    statBadge: '主峰 · 西/东540 · 570 · 雕窝 · 芦山 · 外围阻击整编第25师、第83师',
    territoryIndex: 4,
    focusLonLat: [118.245, 35.555],
    distance: 9.8,
    microFocus: 'menglianggu',
    durationMs: 7000,
    cameraPhases: [
      { lonLat: [118.2, 35.58], distance: 17.5, phi: 0.62, theta: 0, holdMs: 950 },
      { lonLat: [118.245, 35.555], distance: 9.2, phi: 0.94, theta: 0.14, holdMs: 5600 }
    ],
    standees: [
      { sprite: 'cmd_zhanglingfu', lon: 118.245, lat: 35.555, yOffset: 0.78, scale: 1.15, label: '整编第74师 · 孟良崮主峰', faction: 'blue' },
      { sprite: 'cmd_chenyi', lon: 117.62, lat: 36.02, yOffset: 0.18, scale: 1.25, label: '陈毅 · 粟裕 华野指挥', faction: 'red' },
      { sprite: 'unit_red_artillery', lon: 118.42, lat: 35.92, yOffset: 0.18, scale: 1.05, label: '华野攻山重炮群', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.32, lat: 35.42, yOffset: 0.12, scale: 1.05, label: '援军 · 整编第25师', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 118.96, lat: 35.42, yOffset: 0.12, scale: 1.05, label: '援军 · 整编第83师', faction: 'blue' }
    ],
    arrows: [
      { from: [118.04, 35.69], to: [118.22, 35.56], faction: 'red', arch: 0.65 },
      { from: [118.42, 35.68], to: [118.26, 35.56], faction: 'red', arch: 0.65 },
      { from: [118.22, 35.34], to: [118.24, 35.52], faction: 'red', arch: 0.55 }
    ],
    swarms: [
      // Matching User Screenshot 2: Dense red troops tightening around Menglianggu granite massif + blue defenders on ridge
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [118.245, 35.555], radiusFrom: 1.9, radiusTo: 0.82, count: 32, scale: 0.42 },
      { type: 'encircle', faction: 'blue', sprite: 'unit_blue_infantry', center: [118.245, 35.555], radiusFrom: 0.62, radiusTo: 0.28, count: 16, scale: 0.38 },
      { type: 'clash', redFrom: [117.55, 35.46], blueFrom: [117.28, 35.40], center: [117.42, 35.43], count: 8, scale: 0.40 }
    ],
    battleFx: [
      { type: 'artillery', from: [118.42, 35.92], to: [118.245, 35.555], faction: 'red', arch: 1.15, count: 5 },
      { type: 'artillery', from: [117.85, 35.84], to: [118.245, 35.555], faction: 'red', arch: 1.05, count: 4 },
      { type: 'fire', lon: 118.245, lat: 35.555, scale: 0.85 },
      { type: 'gunfire', lon: 118.245, lat: 35.555, radius: 0.9 }
    ]
  },
  {
    id: 'war-1947-0516',
    stageId: 'war-stage-3',
    stageIndex: 2,
    index: 11,
    year: '1947',
    dateCn: '5月16日',
    dateEn: 'May 16',
    label: '12 孟良崮全歼与沂南支前',
    meta: '1947.05.16 · 歼3.2万余',
    ribbon: { text: '全歼整编第74师 · 歼3.2万余', faction: 'red' },
    subtitleCn: '援军被阻于10余公里外；沂南一县出民工10750人、担架900副、小车700辆，全歼74师',
    subtitleEn: 'Relief blocked 10 km away; Yinan County sent 10,750 labourers and 700 barrows; over 32,000 destroyed',
    quote: null,
    statBadge: '歼3.2万余人，华野伤亡1.1万余人 · 沂南出民工10750人、小车700辆',
    territoryIndex: 4,
    focusLonLat: [118.245, 35.555],
    distance: 9.8,
    microFocus: 'menglianggu',
    durationMs: 6000,
    standees: [
      { sprite: 'unit_red_infantry', lon: 118.245, lat: 35.555, yOffset: 0.72, scale: 1.1, label: '红旗插上孟良崮主峰', faction: 'red' },
      { sprite: 'unit_militia_cart', lon: 118.68, lat: 35.92, yOffset: 0.15, scale: 1.2, label: '沂南支前民工小车队', faction: 'red' },
      { sprite: 'cmd_chenyi', lon: 117.74, lat: 35.95, yOffset: 0.16, scale: 1.22, label: '华东野战军大捷', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.32, lat: 35.38, yOffset: 0.12, scale: 1.05, label: '援军相距10余公里被阻', faction: 'blue' }
    ],
    arrows: [
      { from: [118.42, 35.75], to: [118.26, 35.58], faction: 'red', arch: 0.5 },
      { from: [118.08, 35.42], to: [118.23, 35.54], faction: 'red', arch: 0.55 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_militia_cart', path: [[118.85, 36.05], [118.62, 35.88], [118.38, 35.68]], count: 14, scale: 0.46 }
    ],
    battleFx: [
      { type: 'fire', lon: 118.245, lat: 35.555, scale: 0.75 }
    ]
  },

  // ==================== STAGE 4: 千里跃进与攻势转折 (1947.06 - 1948.04) ====================
  {
    id: 'war-1947-0630',
    stageId: 'war-stage-4',
    stageIndex: 3,
    index: 12,
    year: '1947',
    dateCn: '6月30日',
    dateEn: 'June 30',
    label: '13 强渡黄河 · 战略进攻序幕',
    meta: '1947.06.30 · 备船400余只',
    ribbon: { text: '强渡黄河 · 战略反攻序幕', faction: 'red' },
    subtitleCn: '刘邓大军夜渡黄河，北岸备船400余只、船工1000余名，突破国民党黄河防线',
    subtitleEn: 'On the north bank of the Yellow River: over 400 boats and 1,000 boatmen launch the strategic offensive',
    quote: null,
    statBadge: '北岸备船400余只 · 船工1000余名 · 突破“黄河防线”',
    territoryIndex: 5,
    focusLonLat: [115.8, 35.7],
    distance: 15.5,
    microFocus: null,
    durationMs: 5200,
    standees: [
      { sprite: 'cmd_liubocheng', lon: 115.4, lat: 36.2, scale: 1.9, label: '刘伯承 · 邓小平大军', faction: 'red' },
      { sprite: 'unit_red_boats', lon: 115.65, lat: 35.65, scale: 1.75, label: '张秋—临濮集渡船队列', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 116.1, lat: 35.2, scale: 1.45, label: '国民党南岸守军', faction: 'blue' }
    ],
    arrows: [
      { from: [115.5, 36.1], to: [115.9, 35.1], faction: 'red', arch: 1.0 },
      { from: [116.1, 36.4], to: [116.5, 35.4], faction: 'red', arch: 1.0 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_boats', path: [[115.55, 36.02], [115.72, 35.65], [115.95, 35.25]], count: 14, spread: 0.35, scale: 0.56 }
    ],
    battleFx: [
      { type: 'artillery', from: [115.45, 36.15], to: [115.95, 35.25], faction: 'red', arch: 0.9, count: 3 }
    ]
  },
  {
    id: 'war-1947-0827',
    stageId: 'war-stage-4',
    stageIndex: 3,
    index: 13,
    year: '1947',
    dateCn: '8月22—27日',
    dateEn: 'August 22 – 27',
    label: '14 千里跃进大别山',
    meta: '1947.08 · 直插南京、武汉之间',
    ribbon: { text: '千里跃进大别山 · 直插宁汉之间', faction: 'red' },
    subtitleCn: '24日夜强渡汝河、27日拂晓两次洪峰间涉渡淮河进入大别山；陈赓谢富治8万余渡黄河入豫西',
    subtitleEn: 'Between two flood crests the Huai falls; Liu-Deng enter the Dabie Mountains between Nanjing and Wuhan',
    quote: null,
    statBadge: '刘邓大军直插南京·武汉之间 · 陈赓谢富治8月22日8万余渡黄河',
    territoryIndex: 5,
    focusLonLat: [115.1, 32.8],
    distance: 22,
    microFocus: null,
    durationMs: 5400,
    standees: [
      { sprite: 'cmd_liubocheng', lon: 115.5, lat: 31.4, scale: 2.0, label: '刘伯承 · 邓小平 跃进大别山', faction: 'red' },
      { sprite: 'cmd_chengeng', lon: 112.1, lat: 34.4, scale: 1.9, label: '陈赓 · 谢富治 8万渡黄河', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 115.0, lat: 32.1, scale: 1.5, label: '淮河 · 27日拂晓', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 114.6, lat: 33.4, scale: 1.45, label: '追击之国民党军', faction: 'blue' }
    ],
    arrows: [
      { from: [115.6, 35.5], to: [115.5, 31.3], faction: 'red', arch: 2.0 },
      { from: [111.4, 35.3], to: [112.6, 33.9], faction: 'red', arch: 1.25 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[115.6, 35.4], [115.3, 33.6], [115.1, 32.1], [115.5, 31.3]], count: 16, scale: 0.58 },
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[111.4, 35.3], [112.1, 34.5], [112.8, 33.8]], count: 10, scale: 0.56 }
    ]
  },
  {
    id: 'war-1947-1112',
    stageId: 'war-stage-4',
    stageIndex: 3,
    index: 14,
    year: '1947',
    dateCn: '11月8—12日',
    dateEn: 'November 8 – 12',
    label: '15 石家庄解放 · 双环破城',
    meta: '1947.11.12 · 歼守军2.4万余',
    ribbon: { text: '石家庄解放 · 夺取大城市先例', faction: 'red' },
    subtitleCn: '晋察冀野战军攻克“两道市沟环城、核心火车站与大石桥”重防坚城，歼守军2.4万余、俘刘英',
    subtitleEn: 'Two ditches ring Shijiazhuang; 24,000 defenders destroyed and Liu Ying captured',
    quote: null,
    statBadge: '晋察冀第3、4纵队（聂荣臻、杨得志）· 歼第3军第32师2.4万余，俘刘英',
    territoryIndex: 6,
    focusLonLat: [114.51, 38.04],
    distance: 9.8,
    microFocus: 'shijiazhuang',
    durationMs: 7000,
    cameraPhases: [
      { lonLat: [114.51, 38.04], distance: 18, phi: 0.58, theta: 0, holdMs: 900 },
      { lonLat: [114.51, 38.04], distance: 9.4, phi: 0.92, theta: -0.06, holdMs: 5600 }
    ],
    standees: [
      { sprite: 'cmd_nierongzhen', lon: 113.85, lat: 38.68, yOffset: 0.14, scale: 1.22, label: '聂荣臻 · 杨得志', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 114.51, lat: 38.06, yOffset: 0.14, scale: 1.0, label: '第3军第32师 · 刘英', faction: 'blue' },
      { sprite: 'unit_red_artillery', lon: 115.22, lat: 38.34, yOffset: 0.12, scale: 1.0, label: '攻城炮火压制', faction: 'red' }
    ],
    arrows: [
      { from: [114.08, 38.04], to: [114.42, 38.04], faction: 'red', arch: 0.45 },
      { from: [114.51, 37.68], to: [114.51, 37.96], faction: 'red', arch: 0.45 },
      { from: [114.92, 38.06], to: [114.59, 38.04], faction: 'red', arch: 0.45 },
      { from: [114.51, 38.40], to: [114.51, 38.12], faction: 'red', arch: 0.45 }
    ],
    swarms: [
      // Matching User Screenshot 3: Concentric red assault waves breaching outer & inner trenches
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [114.51, 38.04], radiusFrom: 2.0, radiusTo: 0.65, count: 36, scale: 0.42 }
    ],
    battleFx: [
      { type: 'artillery', from: [115.22, 38.34], to: [114.51, 38.04], faction: 'red', arch: 0.9, count: 5 },
      { type: 'artillery', from: [113.85, 37.92], to: [114.51, 38.04], faction: 'red', arch: 0.85, count: 4 },
      { type: 'fire', lon: 114.32, lat: 38.02, scale: 0.8 },
      { type: 'gunfire', lon: 114.51, lat: 38.04, radius: 1.1 }
    ],
    stamps: [
      { text: '石家庄解放 · 11月12日', lon: 115.05, lat: 38.08, faction: 'red', delayMs: 1400 }
    ]
  },
  {
    id: 'war-1948-0421',
    stageId: 'war-stage-4',
    stageIndex: 3,
    index: 15,
    year: '1948',
    dateCn: '2月25日—4月21日',
    dateEn: 'Feb 25 – Apr 21',
    label: '16 东北冬攻与三孤城收口',
    meta: '1948.04.21 · 只剩长春沈阳锦州',
    ribbon: { text: '只剩长春 · 沈阳 · 锦州', faction: 'red' },
    subtitleCn: '东北冬季攻势歼敌15.6万余，2月25日营口起义；截至4月21日东北国民党军只剩长春、沈阳、锦州三孤城',
    subtitleEn: 'Winter offensive destroys 156,000; only Changchun, Shenyang and Jinzhou remain to the Nationalists',
    quote: null,
    statBadge: '冬季攻势歼15.6万余 · 2月25日营口王家善起义 · 决战前夜已至',
    territoryIndex: 7,
    focusLonLat: [122.4, 41.8],
    distance: 23,
    microFocus: null,
    durationMs: 5200,
    standees: [
      { sprite: 'cmd_linbiao', lon: 124.9, lat: 45.1, scale: 2.0, label: '林彪 · 罗荣桓 东北野战军', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 125.32, lat: 43.82, scale: 1.35, label: '长春孤城 · 郑洞国', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 123.43, lat: 41.80, scale: 1.45, label: '沈阳孤城 · 卫立煌', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 121.13, lat: 41.11, scale: 1.35, label: '锦州孤城 · 范汉杰', faction: 'blue' },
      { sprite: 'unit_red_infantry', lon: 122.23, lat: 40.66, scale: 1.45, label: '营口起义 · 2月25日', faction: 'red' }
    ],
    arrows: [
      { from: [125.0, 44.8], to: [123.9, 42.3], faction: 'red', arch: 1.1 },
      { from: [120.5, 42.6], to: [121.1, 41.3], faction: 'red', arch: 0.95 },
      { from: [122.2, 40.7], to: [123.1, 41.5], faction: 'red', arch: 0.85 }
    ],
    stamps: [
      { text: '营口起义 · 2月25日', lon: 122.23, lat: 40.66, faction: 'red', delayMs: 800 }
    ]
  },

  // ==================== STAGE 5: 济南攻坚与辽沈决战 (1948.06 - 1948.11 | 视频01) ====================
  {
    id: 'war-1948-0607',
    stageId: 'war-stage-5',
    stageIndex: 4,
    index: 16,
    year: '1948',
    dateCn: '6—7月',
    dateEn: 'June – July',
    label: '17 决战前夜 · 全国战局部署',
    meta: '1948.06—07 · 开封襄阳大捷',
    ribbon: { text: '战略决战前夜 · 五大战场展开', faction: 'red' },
    subtitleCn: '豫东开封、襄阳连捷后，东北、华北、华东、中原、西北五大野战军形成对国民党重兵集团的战略包围',
    subtitleEn: 'After Kaifeng and Xiangyang fall, five PLA field armies poise for decisive strategic campaigns',
    quote: null,
    statBadge: '东野林罗刘 · 华北聂杨 · 华野陈粟 · 中野刘陈邓 · 西野彭德怀',
    territoryIndex: 7,
    focusLonLat: [117.2, 37.5],
    distance: 32,
    microFocus: null,
    durationMs: 4800,
    standees: [
      { sprite: 'cmd_linbiao', lon: 124.2, lat: 42.9, scale: 1.9, label: '东北野战军 · 林彪 罗荣桓', faction: 'red' },
      { sprite: 'cmd_nierongzhen', lon: 114.6, lat: 39.2, scale: 1.8, label: '华北军区 · 聂荣臻', faction: 'red' },
      { sprite: 'cmd_chenyi', lon: 118.2, lat: 35.8, scale: 1.85, label: '华东野战军 · 陈毅 粟裕', faction: 'red' },
      { sprite: 'cmd_liubocheng', lon: 113.8, lat: 33.4, scale: 1.85, label: '中原野战军 · 刘伯承 陈赓', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.0, lat: 36.65, scale: 1.5, label: '第2绥靖区 · 王耀武', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 117.18, lat: 34.26, scale: 1.5, label: '徐州剿总 · 刘峙', faction: 'blue' }
    ],
    arrows: [
      { from: [118.4, 35.8], to: [117.0, 36.65], faction: 'red', arch: 0.9 },
      { from: [124.5, 43.2], to: [121.13, 41.11], faction: 'red', arch: 1.2 }
    ]
  },
  {
    id: 'war-1948-0916',
    stageId: 'war-stage-5',
    stageIndex: 4,
    index: 17,
    year: '1948',
    dateCn: '9月16—24日',
    dateEn: 'Sep 16 – 24',
    label: '18 济南战役 · 攻克省城',
    meta: '1948.09.24 · 吴化文起义 · 活捉王耀武',
    ribbon: { text: '打进济南府，活捉王耀武！', faction: 'red' },
    subtitleCn: '华野许世友、谭震林率14万攻城、18万阻援；19日吴化文率2万人起义，23日夜总攻内城，8天解放济南',
    subtitleEn: 'Xu Shiyou storms Jinan with 140,000 while 180,000 block relief; Wu Huawen defects with 20,000; Wang Yaowu captured',
    quote: {
      cn: '打进济南府，活捉王耀武！',
      en: 'Into Jinan, take Wang Yaowu alive!',
      author: '华东野战军动员口号 · 1948年9月'
    },
    statBadge: '攻城兵团14万 vs 守军约11万 · 攻城伤亡2.6万余 · 王耀武寿光被俘',
    territoryIndex: 8,
    focusLonLat: [117.0, 36.65],
    distance: 9.6,
    microFocus: 'jinan',
    durationMs: 7200,
    cameraPhases: [
      { lonLat: [117.1, 36.4], distance: 18, phi: 0.58, theta: 0, holdMs: 950 },
      { lonLat: [117.0, 36.65], distance: 9.2, phi: 0.94, theta: 0.08, holdMs: 5800 }
    ],
    standees: [
      { sprite: 'cmd_chenyi', lon: 117.7, lat: 36.2, yOffset: 0.14, scale: 1.25, label: '攻城兵团 · 许世友 谭震林 14万', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.0, lat: 36.65, yOffset: 0.24, scale: 1.15, label: '第2绥靖区 · 王耀武 约11万', faction: 'blue' },
      { sprite: 'unit_red_infantry', lon: 116.3, lat: 36.68, yOffset: 0.14, scale: 1.05, label: '西郊机场 · 吴化文部起义', faction: 'red' }
    ],
    arrows: [
      { from: [117.65, 36.35], to: [117.08, 36.63], faction: 'red', arch: 0.6 },
      { from: [116.45, 36.68], to: [116.92, 36.65], faction: 'red', arch: 0.55 },
      { from: [117.0, 37.2], to: [117.0, 36.74], faction: 'red', arch: 0.55 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [117.0, 36.65], radiusFrom: 2.0, radiusTo: 0.62, count: 34, scale: 0.40 },
      { type: 'defect', from: [116.38, 36.68], to: [116.82, 36.66], count: 10, switchAt: 0.42, scale: 0.42 }
    ],
    battleFx: [
      { type: 'artillery', from: [117.6, 36.35], to: [117.0, 36.65], faction: 'red', arch: 0.95, count: 5 },
      { type: 'fire', lon: 117.08, lat: 36.62, scale: 0.85 },
      { type: 'fire', lon: 116.88, lat: 36.68, scale: 0.75 },
      { type: 'gunfire', lon: 117.0, lat: 36.65, radius: 1.0 }
    ],
    stamps: [
      { text: '吴化文起义 · 9月19日', lon: 116.35, lat: 36.48, faction: 'red', delayMs: 900 },
      { text: '济南解放 · 9月24日', lon: 117.45, lat: 36.88, faction: 'red', delayMs: 2200 }
    ]
  },
  {
    id: 'war-1948-0912',
    stageId: 'war-stage-5',
    stageIndex: 4,
    index: 18,
    year: '1948',
    dateCn: '9月12日',
    dateEn: 'September 12',
    label: '19 辽沈战役 · 关上东北大门',
    meta: '1948.09.12 · 东野70万 vs 东北剿总55万',
    ribbon: { text: '辽沈战役 · Liaoshen Campaign', faction: 'red' },
    subtitleCn: '东北野战军主力沿铁路秘密南下北宁线，直取咽喉锦州；“打下锦州，就关上东北的大门”',
    subtitleEn: 'The Northeast Field Army moves south by rail on Jinzhou: "Take Jinzhou and the door of the Northeast is shut"',
    quote: null,
    statBadge: '东野（林彪、罗荣桓、刘亚楼）70万人 vs 东北剿总（卫立煌）55万人',
    territoryIndex: 8,
    focusLonLat: [122.6, 41.9],
    distance: 20,
    microFocus: null,
    durationMs: 5600,
    cameraPhases: [
      { lonLat: [123.4, 42.5], distance: 26, phi: 0.56, theta: 0, holdMs: 900 },
      { lonLat: [121.6, 41.3], distance: 16, phi: 0.76, theta: 0.06, holdMs: 4200 }
    ],
    bars: [
      { lon: 120.2, lat: 42.8, height: 2.8, label: '东野 70万人', faction: 'red' },
      { lon: 124.5, lat: 41.3, height: 2.2, label: '东北剿总 55万', faction: 'blue' }
    ],
    standees: [
      { sprite: 'cmd_linbiao', lon: 121.4, lat: 42.5, scale: 1.95, label: '林彪 · 罗荣桓 刘亚楼', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 121.13, lat: 41.11, scale: 1.5, label: '范汉杰 · 锦州第6兵团', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 123.43, lat: 41.80, scale: 1.55, label: '卫立煌 · 沈阳西进兵团', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 125.32, lat: 43.82, scale: 1.35, label: '郑洞国 · 长春守军', faction: 'blue' }
    ],
    arrows: [
      { from: [124.2, 44.0], to: [121.13, 41.11], faction: 'red', arch: 1.35 },
      { from: [119.5, 41.5], to: [121.13, 41.11], faction: 'red', arch: 1.0 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[124.0, 43.6], [122.4, 42.2], [121.2, 41.3]], count: 18, scale: 0.58 }
    ]
  },
  {
    id: 'war-1948-1010',
    stageId: 'war-stage-5',
    stageIndex: 4,
    index: 19,
    year: '1948',
    dateCn: '10月6—13日',
    dateEn: 'Oct 6 – 13',
    label: '20 塔山阻击战 · 六昼夜血战',
    meta: '1948.10.10—13 · 8个师硬抗11个师',
    ribbon: { text: '塔山阻击战 · “我只要塔山”', faction: 'red' },
    subtitleCn: '蒋介石乘重庆号军舰赴葫芦岛督战；塔山一线约8公里、身后30公里即锦州，东野第4、11纵队死守六昼夜',
    subtitleEn: 'Chiang sails to Huludao aboard the Chongqing; 8 PLA divisions hold the 8 km Tashan line against 11 relief divisions',
    quote: {
      cn: '我不要伤亡数字，我只要塔山！',
      en: 'All I want is Tashan!',
      author: '林彪 · 塔山阻击战'
    },
    statBadge: '守军8个师 vs 东进兵团（侯镜如）11个师 · 铁路桥、塔山堡、白台山反复争夺',
    territoryIndex: 8,
    focusLonLat: [120.92, 40.92],
    distance: 11.5,
    microFocus: null,
    durationMs: 6400,
    cameraPhases: [
      { lonLat: [121.2, 41.1], distance: 18, phi: 0.62, theta: 0, holdMs: 900 },
      { lonLat: [120.92, 40.92], distance: 10.5, phi: 0.88, theta: -0.1, holdMs: 5000 }
    ],
    standees: [
      { sprite: 'cmd_linbiao', lon: 120.72, lat: 41.38, scale: 1.65, label: '东野第4、11纵队 · 程子华', faction: 'red' },
      { sprite: 'cmd_chiang', lon: 121.15, lat: 40.42, scale: 1.6, label: '蒋介石 · 重庆号督战', faction: 'blue' },
      { sprite: 'unit_kmt_ship', lon: 121.38, lat: 40.62, scale: 1.55, label: '重庆号军舰炮击支援', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 120.68, lat: 40.72, scale: 1.45, label: '东进兵团 · 侯镜如 11个师', faction: 'blue' }
    ],
    arrows: [
      { from: [120.62, 40.70], to: [120.95, 40.94], faction: 'blue', arch: 0.6 },
      { from: [121.35, 40.62], to: [120.95, 40.94], faction: 'blue', arch: 0.8, dashed: true }
    ],
    swarms: [
      { type: 'clash', redFrom: [121.02, 41.05], blueFrom: [120.78, 40.78], center: [120.92, 40.92], count: 24, scale: 0.45 }
    ],
    battleFx: [
      { type: 'artillery', from: [121.38, 40.62], to: [120.92, 40.92], faction: 'blue', arch: 0.9, count: 4 },
      { type: 'artillery', from: [121.05, 41.12], to: [120.82, 40.82], faction: 'red', arch: 0.75, count: 4 },
      { type: 'fire', lon: 120.92, lat: 40.92, scale: 0.85 },
      { type: 'gunfire', lon: 120.92, lat: 40.92, radius: 0.85 }
    ]
  },
  {
    id: 'war-1948-1014',
    stageId: 'war-stage-5',
    stageIndex: 4,
    index: 20,
    year: '1948',
    dateCn: '10月14—15日',
    dateEn: 'Oct 14 – 15',
    label: '21 锦州攻坚 · 102号功臣号突入',
    meta: '1948.10.14 10:00 · 900门火炮 · 31小时破城',
    ribbon: { text: '攻克锦州 · 东北华北扁担断了', faction: 'red' },
    subtitleCn: '14日10时900余门火炮齐射，工兵炸开铁路桥洞，董来扶驾驶102号“功臣号”坦克率步兵突入10米老城墙',
    subtitleEn: '900+ guns fire at 10:00; sappers open the railway underpass and Tank No. 102 ("Hero") leads the breach of the 10 m wall',
    quote: {
      cn: '锦州好比是一根扁担，一头挑东北，一头挑华北。现在扁担断了。',
      en: 'Jinzhou was a carrying pole, one end bearing the Northeast, the other North China. Now the pole is broken.',
      author: '范汉杰，被俘后对林彪、罗荣桓说'
    },
    statBadge: '火炮900余门 · 102号坦克（董来扶）· 31小时全歼守军10万余、俘范汉杰',
    territoryIndex: 8,
    focusLonLat: [121.13, 41.11],
    distance: 9.2,
    microFocus: 'jinzhou',
    durationMs: 7400,
    cameraPhases: [
      { lonLat: [121.13, 41.11], distance: 16.5, phi: 0.60, theta: 0, holdMs: 900 },
      { lonLat: [121.13, 41.11], distance: 8.8, phi: 0.96, theta: 0.16, holdMs: 6000 }
    ],
    standees: [
      { sprite: 'unit_red_tank', lon: 121.25, lat: 41.18, yOffset: 0.18, scale: 1.25, label: '102号“功臣号”坦克 · 董来扶', faction: 'red' },
      { sprite: 'unit_red_artillery', lon: 121.13, lat: 41.68, yOffset: 0.14, scale: 1.15, label: '900余门攻城炮群', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 121.02, lat: 41.08, yOffset: 0.22, scale: 1.1, label: '范汉杰 · 锦州老城守军', faction: 'blue' }
    ],
    arrows: [
      { from: [121.15, 41.58], to: [121.13, 41.14], faction: 'red', arch: 0.55 },
      { from: [121.55, 41.16], to: [121.18, 41.12], faction: 'red', arch: 0.5 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [121.13, 41.11], radiusFrom: 1.85, radiusTo: 0.55, count: 36, scale: 0.38 },
      { type: 'march', faction: 'red', sprite: 'unit_red_tank', path: [[121.48, 41.24], [121.28, 41.16], [121.12, 41.11]], count: 4, spread: 0.14, scale: 0.52 }
    ],
    battleFx: [
      { type: 'artillery', from: [121.13, 41.68], to: [121.13, 41.11], faction: 'red', arch: 1.0, count: 6 },
      { type: 'artillery', from: [120.72, 41.32], to: [121.13, 41.11], faction: 'red', arch: 0.9, count: 4 },
      { type: 'fire', lon: 121.18, lat: 41.12, scale: 0.95 },
      { type: 'fire', lon: 121.04, lat: 41.08, scale: 0.85 },
      { type: 'gunfire', lon: 121.13, lat: 41.11, radius: 1.0 }
    ]
  },
  {
    id: 'war-1948-1102',
    stageId: 'war-stage-5',
    stageIndex: 4,
    index: 21,
    year: '1948',
    dateCn: '10月17日—11月2日',
    dateEn: 'Oct 17 – Nov 2',
    label: '22 长春和平解放 · 辽西围歼与东北全红',
    meta: '1948.11.02 · 全国兵力310万反超290万',
    ribbon: { text: '辽沈战役全胜 · 东北全境解放', faction: 'red' },
    subtitleCn: '长春第60军起义、新7军投诚；辽西全歼廖耀湘兵团10万余；11月2日沈阳解放，解放军总兵力首超国民党军',
    subtitleEn: 'Changchun rises & surrenders; Liao Yaoxiang’s 100,000 destroyed; Shenyang falls Nov 2; PLA total strength surpasses KMT',
    quote: {
      cn: '现在看来，只需从现时起，再有一年左右的时间，就可能将国民党反动政府从根本上打倒了。',
      en: 'It now appears that, counting from now, only about one more year may be needed to overthrow the Kuomintang government.',
      author: '毛泽东为新华社撰写的评论 · 1948年11月14日'
    },
    statBadge: '1948年11月全国兵力对比：解放军 310万 vs 国民党军 290万（首次反超）',
    territoryIndex: 9,
    focusLonLat: [123.4, 42.1],
    distance: 22,
    microFocus: null,
    durationMs: 6400,
    campaignCard: {
      title: '辽沈战役战果',
      period: '1948.09.12 — 11.02',
      plaStrength: '70万',
      plaLoss: '伤亡 6.9万余',
      kmtStrength: '55万',
      kmtLoss: '被歼 47.2万（含起义、投诚）'
    },
    bars: [
      { lon: 120.0, lat: 43.4, height: 3.1, label: '全国解放军 310万', faction: 'red' },
      { lon: 118.4, lat: 39.2, height: 2.9, label: '全国国军 290万', faction: 'blue' }
    ],
    standees: [
      { sprite: 'cmd_linbiao', lon: 123.1, lat: 42.6, scale: 1.9, label: '林彪 · 罗荣桓 解放东北', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 125.32, lat: 43.82, scale: 1.45, label: '长春 · 曾泽生起义 / 郑洞国投诚', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 122.4, lat: 41.6, scale: 1.45, label: '辽西 · 廖耀湘被俘 歼10万余', faction: 'blue' },
      { sprite: 'unit_red_infantry', lon: 123.43, lat: 41.80, scale: 1.5, label: '11月2日沈阳解放', faction: 'red' }
    ],
    arrows: [
      { from: [121.3, 41.2], to: [122.4, 41.6], faction: 'red', arch: 0.85 },
      { from: [123.6, 42.4], to: [122.4, 41.6], faction: 'red', arch: 0.85 },
      { from: [122.6, 41.6], to: [123.43, 41.80], faction: 'red', arch: 0.7 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [122.4, 41.6], radiusFrom: 1.6, radiusTo: 0.45, count: 20, scale: 0.54 }
    ],
    stamps: [
      { text: '长春起义投诚 · 10.17–21', lon: 125.32, lat: 44.1, faction: 'red', delayMs: 600 },
      { text: '沈阳解放 · 11月2日', lon: 123.85, lat: 41.65, faction: 'red', delayMs: 1600 }
    ]
  },

  // ==================== STAGE 6: 土地改革与淮海决战 (1948.11 - 1949.01 | 视频01–02) ====================
  {
    id: 'war-1948-1102-land',
    stageId: 'war-stage-6',
    stageIndex: 5,
    index: 22,
    year: '1948',
    dateCn: '11月2—6日',
    dateEn: 'Nov 2 – 6',
    label: '23 土地改革与百万支前小车队',
    meta: '1948.11 · 543万民工 · 9.6亿斤军粮',
    ribbon: { text: '耕者有其田 · 543万民工火把支前', faction: 'red' },
    subtitleCn: '《中国土地法大纲》使约1亿农民分得土地；苏鲁皖豫四省出动543万民工，唐和恩小车队竹竿刻下88个地名',
    subtitleEn: '100 million peasants gain land; 5.43 million labourers push carts by torchlight — Tang He’en carves 88 places on his bamboo stick',
    quote: null,
    statBadge: '四省民工 543万人 · 担架 20.6万副 · 筹粮 9.6亿斤 · 唐和恩竹竿88地名',
    territoryIndex: 9,
    focusLonLat: [118.2, 35.1],
    distance: 13.5,
    microFocus: 'huaihai',
    durationMs: 6200,
    cameraPhases: [
      { lonLat: [118.4, 35.4], distance: 20, phi: 0.58, theta: 0, holdMs: 900 },
      { lonLat: [118.0, 34.8], distance: 12.2, phi: 0.90, theta: 0.1, holdMs: 4800 }
    ],
    standees: [
      { sprite: 'unit_militia_cart', lon: 118.5, lat: 35.4, scale: 1.55, label: '沂蒙山 · 唐和恩50辆小车队', faction: 'red' },
      { sprite: 'cmd_chenyi', lon: 117.7, lat: 34.8, scale: 1.6, label: '华东野战军 · 粟裕 许世友', faction: 'red' },
      { sprite: 'cmd_liubocheng', lon: 116.4, lat: 34.1, scale: 1.6, label: '中原野战军 · 刘伯承 陈毅', faction: 'red' }
    ],
    arrows: [
      { from: [119.1, 36.3], to: [117.8, 34.6], faction: 'red', arch: 0.9 },
      { from: [118.4, 35.6], to: [117.3, 34.3], faction: 'red', arch: 0.8 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_militia_cart', path: [[119.2, 36.2], [118.5, 35.5], [118.0, 34.8], [117.5, 34.3]], count: 28, spread: 0.28, scale: 0.46, torches: true },
      { type: 'march', faction: 'red', sprite: 'unit_militia_cart', path: [[117.2, 36.1], [117.4, 35.2], [117.5, 34.5]], count: 16, spread: 0.24, scale: 0.44, torches: true }
    ]
  },
  {
    id: 'war-1948-1108',
    stageId: 'war-stage-6',
    stageIndex: 5,
    index: 23,
    year: '1948',
    dateCn: '11月6—22日',
    dateEn: 'Nov 6 – 22',
    label: '24 淮海第一阶段 · 碾庄围歼黄百韬',
    meta: '1948.11.08—22 · 80万对60万 · 何基沣张克侠起义',
    ribbon: { text: '淮海战役第一阶段 · 碾庄围歼', faction: 'red' },
    subtitleCn: '8日何基沣、张克侠起义打开通路；10日切断徐州至碾庄铁路，阻援邱清泉/李弥十天推进不足20公里，22日全歼黄百韬兵团',
    subtitleEn: 'He Jifeng & Zhang Kexia defect Nov 8; railway cut; Qiu & Li blocked for 10 days; Huang Baitao’s 7th Army Group destroyed',
    quote: {
      cn: '八十万对六十万，优势在我。',
      en: 'Eight hundred thousand against six hundred thousand: the advantage is ours.',
      author: '蒋介石 · 淮海战役前'
    },
    statBadge: '兵力不及对手，就一次围歼一个兵团 · 11月16日中野攻占宿县切断津浦线',
    territoryIndex: 9,
    focusLonLat: [117.65, 34.28],
    distance: 12.8,
    microFocus: null,
    durationMs: 6600,
    cameraPhases: [
      { lonLat: [117.3, 34.25], distance: 19, phi: 0.58, theta: 0, holdMs: 900 },
      { lonLat: [117.75, 34.30], distance: 11.8, phi: 0.84, theta: 0.08, holdMs: 5200 }
    ],
    standees: [
      { sprite: 'cmd_chenyi', lon: 118.1, lat: 34.65, scale: 1.75, label: '华野主力 · 围歼碾庄', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.95, lat: 34.30, scale: 1.45, label: '第7兵团 · 黄百韬（全歼）', faction: 'blue' },
      { sprite: 'cmd_duyuming', lon: 117.18, lat: 34.26, scale: 1.7, label: '徐州剿总 · 杜聿明 邱清泉 李弥', faction: 'blue' },
      { sprite: 'cmd_liubocheng', lon: 116.95, lat: 33.64, scale: 1.65, label: '中野 · 11月16日攻占宿县', faction: 'red' }
    ],
    arrows: [
      { from: [118.2, 34.8], to: [117.95, 34.30], faction: 'red', arch: 0.7 },
      { from: [117.5, 34.65], to: [117.65, 34.26], faction: 'red', arch: 0.65 },
      { from: [117.25, 34.26], to: [117.62, 34.28], faction: 'blue', arch: 0.55 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [117.95, 34.30], radiusFrom: 1.45, radiusTo: 0.45, count: 24, scale: 0.44 },
      { type: 'clash', redFrom: [117.62, 34.32], blueFrom: [117.34, 34.26], center: [117.48, 34.28], count: 16, scale: 0.44 },
      { type: 'defect', from: [117.42, 34.58], to: [117.55, 34.42], count: 8, switchAt: 0.4, scale: 0.46 }
    ],
    battleFx: [
      { type: 'artillery', from: [118.18, 34.58], to: [117.95, 34.30], faction: 'red', arch: 0.85, count: 4 },
      { type: 'fire', lon: 117.95, lat: 34.30, scale: 0.85 },
      { type: 'gunfire', lon: 117.48, lat: 34.28, radius: 0.7 }
    ],
    stamps: [
      { text: '何基沣·张克侠起义 11.8', lon: 117.48, lat: 34.68, faction: 'red', delayMs: 700 }
    ]
  },
  {
    id: 'war-1948-1125',
    stageId: 'war-stage-6',
    stageIndex: 5,
    index: 24,
    year: '1948',
    dateCn: '11月25日—12月15日',
    dateEn: 'Nov 25 – Dec 15',
    label: '25 淮海第二阶段 · 双堆集围歼黄维',
    meta: '1948.11.27 廖运周起义 · 12.15 黄维被俘',
    ribbon: { text: '淮海第二阶段 · 双堆集铁桶合围', faction: 'red' },
    subtitleCn: '黄维第12兵团来援被围双堆集；27日廖运周率第110师5000人起义；中野华野协同“吃一个、挟一个、看一个”，12月15日俘黄维',
    subtitleEn: 'Huang Wei’s 12th Army Group is ringed at Shuangduiji; Liao Yunzhou defects with 5,000; Huang Wei captured Dec 15',
    quote: {
      cn: '吃一个、挟一个、看一个。',
      en: 'Eat one, hold one, watch one.',
      author: '刘伯承（李达回忆）'
    },
    statBadge: '双堆集（安徽濉溪）· 廖运周第110师起义 · 孙元良兵团突围被歼 · 12月15日黄维被俘',
    territoryIndex: 10,
    focusLonLat: [116.72, 33.48],
    distance: 9.8,
    microFocus: 'huaihai',
    durationMs: 7000,
    cameraPhases: [
      { lonLat: [116.9, 33.8], distance: 17.5, phi: 0.60, theta: 0, holdMs: 900 },
      { lonLat: [116.72, 33.48], distance: 9.4, phi: 0.94, theta: 0.12, holdMs: 5600 }
    ],
    standees: [
      { sprite: 'cmd_liubocheng', lon: 116.12, lat: 33.68, yOffset: 0.14, scale: 1.32, label: '中原野战军 · 刘伯承 陈毅', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 116.72, lat: 33.48, yOffset: 0.18, scale: 1.15, label: '第12兵团 · 黄维（被俘）', faction: 'blue' },
      { sprite: 'unit_red_artillery', lon: 117.15, lat: 33.72, yOffset: 0.14, scale: 1.05, label: '华野增援重炮', faction: 'red' }
    ],
    arrows: [
      { from: [116.25, 33.65], to: [116.65, 33.50], faction: 'red', arch: 0.55 },
      { from: [117.15, 33.70], to: [116.78, 33.52], faction: 'red', arch: 0.55 },
      { from: [116.72, 33.08], to: [116.72, 33.42], faction: 'red', arch: 0.5 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [116.72, 33.48], radiusFrom: 1.9, radiusTo: 0.62, count: 36, scale: 0.38 },
      { type: 'encircle', faction: 'blue', sprite: 'unit_blue_infantry', center: [116.72, 33.48], radiusFrom: 0.55, radiusTo: 0.28, count: 16, scale: 0.36 },
      { type: 'defect', from: [116.82, 33.42], to: [117.18, 33.36], count: 10, switchAt: 0.42, scale: 0.42 }
    ],
    battleFx: [
      { type: 'artillery', from: [117.15, 33.72], to: [116.72, 33.48], faction: 'red', arch: 0.9, count: 5 },
      { type: 'fire', lon: 116.72, lat: 33.48, scale: 0.85 },
      { type: 'gunfire', lon: 116.72, lat: 33.48, radius: 0.95 }
    ],
    stamps: [
      { text: '第110师起义 · 11月27日', lon: 117.22, lat: 33.34, faction: 'red', delayMs: 1000 }
    ]
  },
  {
    id: 'war-1949-0110',
    stageId: 'war-stage-6',
    stageIndex: 5,
    index: 25,
    year: '1949',
    dateCn: '1月6—10日',
    dateEn: 'Jan 6 – 10',
    label: '26 淮海第三阶段 · 陈官庄决战与全胜',
    meta: '1949.01.10 · 杜聿明被俘 · 歼55.5万',
    ribbon: { text: '淮海战役全胜 · 小车推出来的胜利', faction: 'red' },
    subtitleCn: '围困陈官庄断粮劝降1.4万余投诚；1月6日华野十纵三路总攻，青龙集失守、邱清泉身亡，10日张老庄俘杜聿明',
    subtitleEn: 'After 14,000 surrender in the winter siege, ten ECFA columns launch the final assault Jan 6; Du Yuming captured Jan 10',
    quote: {
      cn: '淮海战役的胜利，是人民群众用小车推出来的。',
      en: 'The victory of Huaihai was pushed out by the people in their carts.',
      author: '陈毅'
    },
    statBadge: '1948.11.6—1949.1.10 · 歼国民党军55.5万（含起义）· 唐和恩2月5日返乡',
    territoryIndex: 10,
    focusLonLat: [116.32, 34.04],
    distance: 9.6,
    microFocus: 'huaihai',
    durationMs: 7400,
    cameraPhases: [
      { lonLat: [116.4, 34.1], distance: 16.5, phi: 0.62, theta: 0, holdMs: 900 },
      { lonLat: [116.32, 34.04], distance: 9.2, phi: 0.95, theta: -0.1, holdMs: 6000 }
    ],
    campaignCard: {
      title: '淮海战役战果',
      period: '1948.11.06 — 1949.01.10',
      plaStrength: '60万',
      plaLoss: '伤亡 13万',
      kmtStrength: '80万',
      kmtLoss: '被歼 55.5万（含起义）'
    },
    standees: [
      { sprite: 'cmd_duyuming', lon: 116.32, lat: 34.04, yOffset: 0.2, scale: 1.2, label: '陈官庄 · 杜聿明被俘 / 邱清泉身亡', faction: 'blue' },
      { sprite: 'cmd_chenyi', lon: 116.75, lat: 34.35, yOffset: 0.14, scale: 1.25, label: '华野十个纵队 · 三路总攻', faction: 'red' },
      { sprite: 'unit_militia_cart', lon: 115.85, lat: 33.85, yOffset: 0.14, scale: 1.15, label: '支前小车队昼夜不停', faction: 'red' }
    ],
    arrows: [
      { from: [116.32, 34.48], to: [116.32, 34.08], faction: 'red', arch: 0.55 },
      { from: [116.82, 34.04], to: [116.38, 34.04], faction: 'red', arch: 0.55 },
      { from: [116.22, 33.62], to: [116.30, 34.00], faction: 'red', arch: 0.55 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [116.32, 34.04], radiusFrom: 1.95, radiusTo: 0.50, count: 40, scale: 0.38 },
      { type: 'encircle', faction: 'blue', sprite: 'unit_blue_infantry', center: [116.32, 34.04], radiusFrom: 0.52, radiusTo: 0.22, count: 14, scale: 0.36 }
    ],
    battleFx: [
      { type: 'artillery', from: [116.75, 34.35], to: [116.32, 34.04], faction: 'red', arch: 0.95, count: 6 },
      { type: 'fire', lon: 116.36, lat: 34.06, scale: 0.95 },
      { type: 'fire', lon: 116.25, lat: 34.01, scale: 0.85 },
      { type: 'gunfire', lon: 116.32, lat: 34.04, radius: 1.0 }
    ],
    stamps: [
      { text: '杜聿明被俘 · 1月10日', lon: 116.82, lat: 33.92, faction: 'red', delayMs: 1600 }
    ]
  },

  // ==================== STAGE 7: 平津战役与北平新生 (1948.11 - 1949.03 | 视频02后半) ====================
  {
    id: 'war-1948-1129',
    stageId: 'war-stage-7',
    stageIndex: 6,
    index: 26,
    year: '1948',
    dateCn: '11月29日—12月24日',
    dateEn: 'Nov 29 – Dec 24',
    label: '27 平津战役 · 分割五处与先打两头',
    meta: '1948.12 · 100万 vs 55万 · 新保安张家口大捷',
    ribbon: { text: '平津战役 · 围而不打，隔而不围', faction: 'red' },
    subtitleCn: '东野主力经山海关、冷口、喜峰口秘密入关，12月20日平津线被分割为五处；22日新保安歼第35军，24日张家口歼5.4万',
    subtitleEn: 'NEFA enters through the passes; by Dec 20 the line is cut into five; Xinbao’an (35th Army) and Zhangjiakou (54,000) fall',
    quote: null,
    statBadge: '解放军 100万人 vs 华北剿总（傅作义）约55万人 · 新保安/张家口先打两头',
    territoryIndex: 10,
    focusLonLat: [116.2, 40.1],
    distance: 17.5,
    microFocus: null,
    durationMs: 6000,
    cameraPhases: [
      { lonLat: [116.8, 40.2], distance: 23, phi: 0.56, theta: 0, holdMs: 900 },
      { lonLat: [115.8, 40.2], distance: 15.2, phi: 0.78, theta: 0.06, holdMs: 4600 }
    ],
    bars: [
      { lon: 118.4, lat: 40.9, height: 3.0, label: '解放军 100万', faction: 'red' },
      { lon: 116.4, lat: 39.4, height: 1.65, label: '傅作义 约55万', faction: 'blue' }
    ],
    standees: [
      { sprite: 'cmd_linbiao', lon: 118.2, lat: 40.4, scale: 1.8, label: '东野入关 · 林彪 罗荣桓 刘亚楼', faction: 'red' },
      { sprite: 'cmd_nierongzhen', lon: 115.2, lat: 39.6, scale: 1.75, label: '华北军区 · 聂荣臻 杨得志 杨成武', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 116.4, lat: 39.9, scale: 1.55, label: '华北剿总 · 傅作义', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 114.88, lat: 40.82, scale: 1.35, label: '张家口 · 12月24日歼5.4万', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 115.42, lat: 40.42, scale: 1.35, label: '新保安 · 12月22日歼35军', faction: 'blue' }
    ],
    arrows: [
      { from: [119.76, 40.0], to: [117.3, 39.2], faction: 'red', arch: 1.0 },
      { from: [118.3, 40.6], to: [116.7, 40.0], faction: 'red', arch: 0.9 },
      { from: [115.1, 39.8], to: [115.42, 40.42], faction: 'red', arch: 0.7 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[119.76, 40.0], [118.4, 39.7], [117.3, 39.2]], count: 16, scale: 0.54 },
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [115.42, 40.42], radiusFrom: 1.0, radiusTo: 0.35, count: 14, scale: 0.48 }
    ],
    battleFx: [
      { type: 'gunfire', lon: 115.42, lat: 40.42, radius: 0.5 },
      { type: 'gunfire', lon: 114.88, lat: 40.82, radius: 0.6 }
    ]
  },
  {
    id: 'war-1949-0114',
    stageId: 'war-stage-7',
    stageIndex: 6,
    index: 27,
    year: '1949',
    dateCn: '1月14—15日',
    dateEn: 'Jan 14 – 15',
    label: '28 天津总攻 · 29小时会师金汤桥',
    meta: '1949.01.14 10:00 · 歼13万 · 俘陈长捷',
    ribbon: { text: '天津战役 · 29小时闪电破城', faction: 'red' },
    subtitleCn: '陈长捷拒绝放下武器；14日10时刘亚楼指挥总攻，40分钟突破护城河西城墙，102号功臣号再建奇功，15日5时东西两路会师金汤桥',
    subtitleEn: 'General attack at 10:00 Jan 14; western wall breached in 40 minutes; Tank 102 enters; east & west columns meet at Jintang Bridge',
    quote: null,
    statBadge: '历时29小时 · 歼守军约13万人、俘陈长捷 · 塘沽守军1月17日乘船撤走',
    territoryIndex: 11,
    focusLonLat: [117.20, 39.13],
    distance: 9.2,
    microFocus: 'tianjin',
    durationMs: 7400,
    cameraPhases: [
      { lonLat: [117.20, 39.13], distance: 16.5, phi: 0.60, theta: 0, holdMs: 900 },
      { lonLat: [117.20, 39.13], distance: 8.8, phi: 0.96, theta: 0.14, holdMs: 6000 }
    ],
    standees: [
      { sprite: 'cmd_linbiao', lon: 116.58, lat: 39.25, yOffset: 0.14, scale: 1.25, label: '天津前线总指挥 · 刘亚楼', faction: 'red' },
      { sprite: 'unit_red_tank', lon: 117.56, lat: 39.16, yOffset: 0.16, scale: 1.18, label: '东集团 · 102号功臣号', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.18, lat: 39.12, yOffset: 0.22, scale: 1.1, label: '陈长捷 · 第62/86军（被俘）', faction: 'blue' }
    ],
    arrows: [
      { from: [116.72, 39.14], to: [117.18, 39.13], faction: 'red', arch: 0.5 },
      { from: [117.68, 39.14], to: [117.22, 39.13], faction: 'red', arch: 0.5 },
      { from: [117.20, 38.72], to: [117.20, 39.06], faction: 'red', arch: 0.5 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[116.74, 39.14], [116.98, 39.14], [117.20, 39.13]], count: 22, spread: 0.18, scale: 0.38 },
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[117.66, 39.14], [117.42, 39.14], [117.20, 39.13]], count: 22, spread: 0.18, scale: 0.38 },
      { type: 'march', faction: 'red', sprite: 'unit_red_tank', path: [[117.62, 39.18], [117.36, 39.15], [117.22, 39.13]], count: 3, spread: 0.10, scale: 0.46 }
    ],
    battleFx: [
      { type: 'artillery', from: [116.68, 39.26], to: [117.14, 39.13], faction: 'red', arch: 0.85, count: 5 },
      { type: 'artillery', from: [117.65, 39.24], to: [117.26, 39.13], faction: 'red', arch: 0.85, count: 5 },
      { type: 'fire', lon: 117.12, lat: 39.12, scale: 0.9 },
      { type: 'fire', lon: 117.28, lat: 39.14, scale: 0.85 },
      { type: 'gunfire', lon: 117.20, lat: 39.13, radius: 1.0 }
    ],
    stamps: [
      { text: '金汤桥会师 · 1月15日5时', lon: 117.22, lat: 39.32, faction: 'red', delayMs: 1500 }
    ]
  },
  {
    id: 'war-1949-0131',
    stageId: 'war-stage-7',
    stageIndex: 6,
    index: 28,
    year: '1949',
    dateCn: '1月21日—3月23日',
    dateEn: 'Jan 21 – Mar 23',
    label: '29 北平和平解放与进京赶考',
    meta: '1949.01.31 接防 · 02.03 永定门入城式',
    ribbon: { text: '北平和平解放 · 古都完整保全', faction: 'red' },
    subtitleCn: '傅作义签字守军出城改编；1月31日解放军进城接防，2月3日举行盛大入城式；3月23日中共中央离开西柏坡进京',
    subtitleEn: 'Fu Zuoyi signs; garrison marches out for reorganisation; PLA enters Jan 31 & parades Feb 3; Party Centre leaves Xibaipo Mar 23',
    quote: null,
    statBadge: '平津战役歼灭及改编52万余 · 1月21日蒋介石引退 · 3月23日中共中央离开西柏坡',
    territoryIndex: 11,
    focusLonLat: [116.40, 39.90],
    distance: 9.6,
    microFocus: 'beiping',
    durationMs: 7000,
    cameraPhases: [
      { lonLat: [116.40, 39.90], distance: 17.0, phi: 0.58, theta: 0, holdMs: 900 },
      { lonLat: [116.40, 39.90], distance: 9.2, phi: 0.94, theta: -0.06, holdMs: 5600 }
    ],
    campaignCard: {
      title: '平津战役战果',
      period: '1948.11.29 — 1949.01.31',
      plaStrength: '100万',
      plaLoss: '伤亡 3.9万',
      kmtStrength: '约55万',
      kmtLoss: '歼灭及改编 52万余'
    },
    standees: [
      { sprite: 'cmd_nierongzhen', lon: 115.86, lat: 39.92, yOffset: 0.14, scale: 1.22, label: '华北军区 · 聂荣臻', faction: 'red' },
      { sprite: 'cmd_linbiao', lon: 116.92, lat: 40.06, yOffset: 0.14, scale: 1.22, label: '东野 · 罗荣桓 程子华 刘亚楼', faction: 'red' },
      { sprite: 'cmd_mao', lon: 115.35, lat: 39.18, yOffset: 0.14, scale: 1.25, label: '3月23日离开西柏坡进京', faction: 'red' }
    ],
    arrows: [
      { from: [116.40, 39.48], to: [116.40, 39.88], faction: 'red', arch: 0.5 },
      { from: [115.10, 38.45], to: [116.32, 39.82], faction: 'red', arch: 1.1, dashed: true }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_infantry', path: [[116.40, 39.50], [116.40, 39.72], [116.40, 39.90]], count: 24, spread: 0.14, scale: 0.40 }
    ],
    stamps: [
      { text: '和平解放 · 1月31日', lon: 116.40, lat: 40.12, faction: 'red', delayMs: 800 }
    ]
  },

  // ==================== STAGE 8: 渡江战役、开国大典与全国解放 (1949.04 - 1951.05 | 视频03) ====================
  {
    id: 'war-1949-0420',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 29,
    year: '1949',
    dateCn: '4月20—22日',
    dateEn: 'Apr 20 – 22',
    label: '30 渡江战役 · 百万雄师过大江',
    meta: '1949.04.20—22 · 9400木船 · 万余船工',
    ribbon: { text: '打过长江去，解放全中国！', faction: 'red' },
    subtitleCn: '南京政府拒签和平协定；20日晚百万雄师分三路强渡长江，炮击闯入战区的英舰紫石英号；筹集木船9400余只、江阴要塞7000余人起义',
    subtitleEn: 'Nanjing rejects peace; 1M PLA troops cross the Yangtze in 9,400 wooden boats with 10,000 boatmen; HMS Amethyst driven back; Jiangyin forts defect',
    quote: {
      cn: '打过长江去，解放全中国！',
      en: 'Cross the Yangtze, liberate all China!',
      author: '渡江战役动员口号 · 1949年'
    },
    statBadge: '总前委邓小平陈毅 · 百万雄师 vs 70万长江防线 · 木船9400余只 · 江阴要塞起义',
    territoryIndex: 12,
    focusLonLat: [119.82, 32.22],
    distance: 9.4,
    microFocus: 'yangtze',
    durationMs: 7400,
    cameraPhases: [
      { lonLat: [118.6, 32.0], distance: 20, phi: 0.56, theta: 0, holdMs: 1000 },
      { lonLat: [119.82, 32.22], distance: 8.8, phi: 0.96, theta: 0.08, holdMs: 5800 }
    ],
    standees: [
      { sprite: 'cmd_chenyi', lon: 119.35, lat: 32.68, yOffset: 0.14, scale: 1.25, label: '东集团 · 粟裕 张震', faction: 'red' },
      { sprite: 'cmd_liubocheng', lon: 117.2, lat: 31.4, yOffset: 0.14, scale: 1.4, label: '二野 · 刘伯承 强渡中路', faction: 'red' },
      { sprite: 'unit_kmt_ship', lon: 119.35, lat: 32.24, yOffset: 0.12, scale: 1.05, label: '英舰紫石英号 · 中弹搁浅', faction: 'blue' }
    ],
    arrows: [
      { from: [119.82, 32.55], to: [119.82, 31.95], faction: 'red', arch: 0.55 },
      { from: [118.2, 31.9], to: [118.4, 31.2], faction: 'red', arch: 0.7 },
      { from: [116.8, 30.8], to: [117.1, 30.1], faction: 'red', arch: 0.7 }
    ],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_boats', path: [[119.52, 32.42], [119.58, 32.22], [119.65, 32.05]], count: 16, spread: 0.25, scale: 0.42 },
      { type: 'march', faction: 'red', sprite: 'unit_red_boats', path: [[119.95, 32.44], [119.92, 32.22], [119.88, 32.04]], count: 18, spread: 0.28, scale: 0.42 },
      { type: 'defect', from: [120.28, 31.94], to: [120.15, 31.98], count: 8, switchAt: 0.45, scale: 0.40 }
    ],
    battleFx: [
      { type: 'artillery', from: [119.72, 32.52], to: [119.82, 32.02], faction: 'red', arch: 0.85, count: 6 },
      { type: 'fire', lon: 119.68, lat: 32.05, scale: 0.85 },
      { type: 'fire', lon: 119.95, lat: 32.04, scale: 0.85 },
      { type: 'gunfire', lon: 119.82, lat: 32.06, radius: 1.1 }
    ],
    stamps: [
      { text: '江阴要塞起义 · 4月22日', lon: 120.42, lat: 31.96, faction: 'red', delayMs: 1400 }
    ]
  },
  {
    id: 'war-1949-0423',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 30,
    year: '1949',
    dateCn: '4月23日—5月3日',
    dateEn: 'Apr 23 – May 3',
    label: '31 解放南京与杭州',
    meta: '1949.04.24 拂晓占领总统府 · 林遵率25舰艇起义',
    ribbon: { text: '百万雄师过大江 · 解放南京', faction: 'red' },
    subtitleCn: '4月23日林遵率海防第2舰队25艘舰艇起义；24日拂晓解放军占领南京总统府，5月3日解放杭州',
    subtitleEn: 'Lin Zun brings over 25 naval vessels Apr 23; Presidential Palace taken early Apr 24; Hangzhou liberated May 3',
    quote: {
      cn: '钟山风雨起苍黄，百万雄师过大江。',
      en: 'Over Chungshan swept a storm, headlong; our mighty army, a million strong, has crossed the Great River.',
      author: '毛泽东《七律·人民解放军占领南京》· 1949年4月'
    },
    statBadge: '林遵25舰艇起义 · 4月24日拂晓占领总统府 · 5月3日解放杭州',
    territoryIndex: 12,
    focusLonLat: [119.3, 31.5],
    distance: 14.5,
    microFocus: null,
    durationMs: 5600,
    standees: [
      { sprite: 'cmd_chenyi', lon: 118.80, lat: 32.06, scale: 1.85, label: '南京解放 · 总统府红旗升起', faction: 'red' },
      { sprite: 'unit_red_boats', lon: 119.15, lat: 32.22, scale: 1.5, label: '林遵率25舰艇起义', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 120.15, lat: 30.27, scale: 1.5, label: '杭州解放 · 5月3日', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 121.47, lat: 31.23, scale: 1.5, label: '汤恩伯退守上海', faction: 'blue' }
    ],
    arrows: [
      { from: [118.6, 32.3], to: [118.80, 32.06], faction: 'red', arch: 0.7 },
      { from: [118.80, 32.06], to: [120.15, 30.27], faction: 'red', arch: 1.0 },
      { from: [119.4, 31.9], to: [121.2, 31.3], faction: 'red', arch: 1.0 }
    ],
    stamps: [
      { text: '林遵25舰艇起义 4.23', lon: 119.15, lat: 32.42, faction: 'red', delayMs: 600 },
      { text: '南京解放 · 4月24日', lon: 118.80, lat: 31.78, faction: 'red', delayMs: 1300 }
    ]
  },
  {
    id: 'war-1949-0525',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 31,
    year: '1949',
    dateCn: '5月12—27日',
    dateEn: 'May 12 – 27',
    label: '32 上海战役 · 瓷器店里捉老鼠',
    meta: '1949.05.27 上海解放 · 露宿南京路',
    ribbon: { text: '上海解放 · 入城守则：不住民房店铺', faction: 'red' },
    subtitleCn: '外围激战月浦、高桥，市区禁用火炮炸药以保全大上海，全役牺牲7784人；解放军入城后严守纪律露宿南京路街头',
    subtitleEn: 'Artillery avoided inside Shanghai ("catching rats in a china shop"); 7,784 PLA dead; troops sleep on Nanjing Road sidewalks',
    quote: {
      cn: '瓷器店里捉老鼠——市区避免使用火炮炸药，不住民房店铺。',
      en: 'Catching rats in a china shop — no artillery in the city, no quartering in homes or shops.',
      author: '陈毅 · 上海战役与入城守则'
    },
    statBadge: '5月27日上海解放 · 汤恩伯退往舟山 · 渡江全役歼敌43万余',
    territoryIndex: 12,
    focusLonLat: [121.47, 31.23],
    distance: 12.2,
    microFocus: null,
    durationMs: 6400,
    cameraPhases: [
      { lonLat: [121.3, 31.2], distance: 17.5, phi: 0.58, theta: 0, holdMs: 900 },
      { lonLat: [121.47, 31.23], distance: 11.2, phi: 0.86, theta: -0.08, holdMs: 5000 }
    ],
    campaignCard: {
      title: '渡江战役战果',
      period: '1949.04.20 — 06.02',
      plaStrength: '约100万',
      plaLoss: '伤亡 6万余',
      kmtStrength: '约70万',
      kmtLoss: '被歼 43万余'
    },
    standees: [
      { sprite: 'cmd_chenyi', lon: 120.95, lat: 31.42, scale: 1.75, label: '陈毅 · 粟裕 解放上海', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 121.47, lat: 31.23, scale: 1.5, label: '南京路 · 露宿街头秋毫无犯', faction: 'red' },
      { sprite: 'unit_kmt_ship', lon: 122.35, lat: 31.42, scale: 1.4, label: '汤恩伯由吴淞退往舟山', faction: 'blue' }
    ],
    arrows: [
      { from: [120.9, 31.5], to: [121.45, 31.38], faction: 'red', arch: 0.65 },
      { from: [121.1, 30.85], to: [121.55, 31.22], faction: 'red', arch: 0.65 },
      { from: [121.6, 31.35], to: [122.4, 30.2], faction: 'blue', arch: 0.8, dashed: true }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [121.47, 31.23], radiusFrom: 1.4, radiusTo: 0.45, count: 24, scale: 0.44 }
    ],
    battleFx: [
      { type: 'gunfire', lon: 121.55, lat: 31.36, radius: 0.5 }
    ],
    stamps: [
      { text: '上海解放 · 5月27日', lon: 121.52, lat: 30.92, faction: 'red', delayMs: 1200 }
    ]
  },
  {
    id: 'war-1949-0826',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 32,
    year: '1949',
    dateCn: '5月—9月26日',
    dateEn: 'May – Sep 26',
    label: '33 横扫华中大西北 · 兰州大捷与新疆和平解放',
    meta: '1949.05—09 · 武汉长沙 · 兰州 · 绥远新疆',
    ribbon: { text: '大军席卷华中西北 · 兰州与新疆解放', faction: 'red' },
    subtitleCn: '张轸起义解放武汉、程潜陈明仁和平解放长沙；8月26日一野夺兰州黄河铁桥歼马步芳2.7万；9月董其武绥远起义、陶峙岳包尔汉新疆和平解放',
    subtitleEn: 'Wuhan & Changsha liberated; 1st Field Army takes Lanzhou Iron Bridge; Suiyuan (Sep 19) & Xinjiang (Sep 25–26) peacefully liberated',
    quote: null,
    statBadge: '5.15武汉 · 8.4长沙 · 8.26兰州歼2.7万 · 9.5西宁 · 9.19绥远/宁夏 · 9.25新疆和平解放',
    territoryIndex: 14,
    focusLonLat: [103.83, 36.06],
    distance: 28,
    microFocus: null,
    durationMs: 6600,
    cameraPhases: [
      { lonLat: [111.5, 30.5], distance: 26, phi: 0.56, theta: 0, holdMs: 1100 },
      { lonLat: [101.0, 38.2], distance: 28, phi: 0.62, theta: -0.06, holdMs: 5000 }
    ],
    standees: [
      { sprite: 'cmd_pengdehuai', lon: 104.2, lat: 35.8, scale: 1.9, label: '一野 · 彭德怀 兰州大捷', faction: 'red' },
      { sprite: 'cmd_linbiao', lon: 113.2, lat: 28.5, scale: 1.8, label: '四野 · 解放武汉长沙', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 87.6, lat: 43.8, scale: 1.7, label: '迪化 · 陶峙岳/包尔汉起义', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 111.7, lat: 40.8, scale: 1.5, label: '绥远 · 董其武9月19日起义', faction: 'red' }
    ],
    arrows: [
      { from: [108.94, 34.27], to: [103.83, 36.06], faction: 'red', arch: 1.2 },
      { from: [103.83, 36.06], to: [87.6, 43.8], faction: 'red', arch: 1.8 },
      { from: [114.3, 30.59], to: [112.94, 28.23], faction: 'red', arch: 0.9 }
    ],
    swarms: [
      { type: 'encircle', faction: 'red', sprite: 'unit_red_infantry', center: [103.83, 36.06], radiusFrom: 1.5, radiusTo: 0.45, count: 16, scale: 0.52 }
    ],
    battleFx: [
      { type: 'artillery', from: [104.5, 35.9], to: [103.83, 36.06], faction: 'red', arch: 0.9, count: 4 }
    ],
    stamps: [
      { text: '长沙和平解放 · 8月4日', lon: 113.0, lat: 27.9, faction: 'red', delayMs: 600 },
      { text: '新疆和平解放 · 9.25–26', lon: 87.6, lat: 42.6, faction: 'red', delayMs: 1800 }
    ]
  },
  {
    id: 'war-1949-0930',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 33,
    year: '1949',
    dateCn: '9月27—30日',
    dateEn: 'Sep 27 – 30',
    label: '34 定都北京与人民英雄永垂不朽',
    meta: '1949.09.30 · 阵亡26.38万人',
    ribbon: { text: '人民英雄永垂不朽 · 定都北京', faction: 'red' },
    subtitleCn: '政协会议定都北平并改名北京；1946年7月至1950年6月，人民解放军阵亡26.38万人，星火长明照耀山河',
    subtitleEn: 'Peiping renamed Peking as capital; July 1946–June 1950: 263,800 PLA soldiers gave their lives — eternal glory to the heroes',
    quote: {
      cn: '人民英雄永垂不朽。',
      en: 'Eternal glory to the heroes of the people.',
      author: '人民英雄纪念碑碑文 · 1949年9月30日'
    },
    statBadge: '9月27日定都北京 · 1946.7—1950.6 解放军阵亡 26.38万人',
    territoryIndex: 14,
    focusLonLat: [115.2, 36.8],
    distance: 28,
    microFocus: null,
    durationMs: 6200,
    standees: [
      { sprite: 'landmark_tiananmen', lon: 116.40, lat: 39.90, scale: 1.9, label: '首都 · 北京', faction: 'red' }
    ],
    arrows: [],
    battleFx: [
      {
        type: 'memorial',
        points: [
          [124.35, 43.17], [121.13, 41.11], [120.92, 40.92], [123.43, 41.80],
          [116.40, 39.90], [117.20, 39.13], [114.88, 40.82], [114.51, 38.04],
          [117.00, 36.65], [118.24, 35.55], [117.67, 36.21], [117.18, 34.26],
          [116.72, 33.48], [116.32, 34.04], [119.82, 32.22], [121.47, 31.23],
          [109.78, 36.82], [103.83, 36.06], [115.50, 31.40], [113.12, 36.19]
        ]
      }
    ],
    stamps: [
      { text: '定都北京 · 9月27日', lon: 116.40, lat: 40.5, faction: 'red', delayMs: 600 }
    ]
  },
  {
    id: 'war-1949-1001',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 34,
    year: '1949',
    dateCn: '10月1日 15:00',
    dateEn: 'October 1 · 15:00',
    label: '35 开国大典 · 天安门升旗与阅兵',
    meta: '1949.10.01 · 30万军民 · 22.5米旗杆',
    ribbon: { text: '中华人民共和国中央人民政府成立！', faction: 'red' },
    subtitleCn: '天安门广场汇聚30万军民，城楼按下电钮，第一面五星红旗沿22.5米旗杆升起；54门礼炮齐鸣28响，功臣号坦克与17架飞机受阅',
    subtitleEn: '300,000 gather at Tiananmen; the first five-star red flag rises up the 22.5 m pole; 54 guns fire 28 salvoes; Tank Gongchen & 17 aircraft on parade',
    quote: {
      cn: '中华人民共和国中央人民政府今天成立了！',
      en: 'The Central People’s Government of the People’s Republic of China is founded today!',
      author: '毛泽东 · 1949年10月1日 · 天安门城楼'
    },
    statBadge: '约30万军民 · 54门礼炮28响 · 朱德检阅、聂荣臻指挥16400余受阅官兵 · 17架受阅飞机',
    territoryIndex: 14,
    focusLonLat: [116.40, 39.90],
    distance: 8.6,
    microFocus: 'tiananmen',
    durationMs: 8000,
    cameraPhases: [
      { lonLat: [116.40, 39.90], distance: 18.0, phi: 0.56, theta: 0, holdMs: 1000 },
      { lonLat: [116.40, 39.90], distance: 8.2, phi: 1.06, theta: 0.04, holdMs: 6600 }
    ],
    standees: [
      { sprite: 'cmd_mao', lon: 116.40, lat: 40.38, yOffset: 0.55, scale: 1.15, label: '毛泽东 · 天安门城楼宣告成立', faction: 'red' },
      { sprite: 'unit_red_tank', lon: 116.82, lat: 39.88, yOffset: 0.16, scale: 1.05, label: '功臣号坦克受阅方阵', faction: 'red' }
    ],
    arrows: [],
    swarms: [
      { type: 'march', faction: 'red', sprite: 'unit_red_tank', path: [[117.05, 39.88], [116.40, 39.88], [115.75, 39.88]], count: 6, spread: 0.08, scale: 0.42 },
      { type: 'march', faction: 'red', sprite: 'unit_plane_parade', path: [[117.35, 40.15], [116.40, 40.05], [115.45, 39.95]], count: 9, spread: 0.25, scale: 0.46, altitude: 1.45 }
    ]
  },
  {
    id: 'war-1951-0523',
    stageId: 'war-stage-8',
    stageIndex: 7,
    index: 35,
    year: '1949—1951',
    dateCn: '10月—1951年5月',
    dateEn: 'Oct 1949 – May 1951',
    label: '36 进军西南与全中国大陆解放',
    meta: '1949.10—1951.05 · 广州重庆成都海南西藏',
    ribbon: { text: '进军西南 · 解放海南与西藏和平解放', faction: 'red' },
    subtitleCn: '广州、贵阳、桂林、重庆、成都相继解放，云南西康起义；1950年5月解放海南岛，1951年5月23日西藏和平解放，国民党退踞台湾',
    subtitleEn: 'Canton, Guiyang, Guilin, Chungking & Chengdu liberated; Yunnan/Xikang rise; Hainan (May 1950) & Tibet (May 1951) liberated; KMT retreats to Taiwan',
    quote: null,
    statBadge: '10.14广州 · 11.30重庆 · 12.9云南起义 · 12.27成都 · 1950.5.1海南 · 1951.5.23西藏和平解放',
    territoryIndex: 15,
    focusLonLat: [106.5, 29.8],
    distance: 42,
    microFocus: null,
    durationMs: 6400,
    cameraPhases: [
      { lonLat: [108.0, 27.5], distance: 30, phi: 0.56, theta: 0, holdMs: 1400 },
      { lonLat: [108.5, 33.5], distance: 46, phi: 0.50, theta: 0, holdMs: 4600 }
    ],
    standees: [
      { sprite: 'cmd_liubocheng', lon: 106.55, lat: 29.56, scale: 1.8, label: '重庆(11.30) · 成都(12.27)', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 113.26, lat: 23.13, scale: 1.6, label: '广州(10.14) · 桂林(11.22)', faction: 'red' },
      { sprite: 'unit_red_boats', lon: 110.2, lat: 19.8, scale: 1.6, label: '海南岛 · 1950年5月1日', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 91.1, lat: 29.65, scale: 1.65, label: '西藏和平解放 · 1951.5.23', faction: 'red' },
      { sprite: 'cmd_chiang', lon: 121.0, lat: 23.7, scale: 1.6, label: '国民党退踞台湾 · 1949.12', faction: 'blue' }
    ],
    arrows: [
      { from: [113.0, 27.8], to: [113.26, 23.13], faction: 'red', arch: 1.1 },
      { from: [113.0, 27.8], to: [106.55, 29.56], faction: 'red', arch: 1.3 },
      { from: [106.55, 29.56], to: [104.07, 30.67], faction: 'red', arch: 0.8 },
      { from: [104.07, 30.67], to: [91.1, 29.65], faction: 'red', arch: 1.8 },
      { from: [110.3, 21.0], to: [110.2, 19.6], faction: 'red', arch: 0.7 }
    ],
    stamps: [
      { text: '云南西康起义 12.9', lon: 102.7, lat: 25.0, faction: 'red', delayMs: 700 },
      { text: '西藏和平解放 1951.5.23', lon: 91.1, lat: 31.2, faction: 'red', delayMs: 1400 }
    ]
  }
];

const WAR_STAGES = [
  {
    id: 'war-stage-1',
    icon: '01',
    shortLabel: '挺进东北',
    part: 'STAGE 01 / 1945.08 — 1946.05',
    label: '战后争锋与挺进东北',
    meta: '1945.08—1946.05 · 4 节点',
    desc: '日本投降后延安与重庆争夺日占城市，上党与邯郸反击，11万大军陆海挺进东北，四平坚守一月。',
    focusLonLat: [118.5, 38.8],
    distance: 34
  },
  {
    id: 'war-stage-2',
    icon: '02',
    shortLabel: '全面内战',
    part: 'STAGE 02 / 1946.06 — 1947.02',
    label: '全面内战与运动防御',
    meta: '1946.06—1947.02 · 4 节点',
    desc: '国民党430万大军发动全面进攻，中原部队果断突围，苏中七战七捷，莱芜战役大破北线攻势。',
    focusLonLat: [116.5, 34.4],
    distance: 28
  },
  {
    id: 'war-stage-3',
    icon: '03',
    shortLabel: '双线破局',
    part: 'STAGE 03 / 1947.03 — 1947.05',
    label: '重点进攻与双线破局',
    meta: '1947.03—1947.05 · 4 节点',
    desc: '主动撤离延安实施陕北“蘑菇战术”三战三捷；华野在孟良崮真实山岭地形合围全歼整编第74师。',
    focusLonLat: [114.2, 36.2],
    distance: 25
  },
  {
    id: 'war-stage-4',
    icon: '04',
    shortLabel: '千里跃进',
    part: 'STAGE 04 / 1947.06 — 1948.04',
    label: '千里跃进与攻势转折',
    meta: '1947.06—1948.04 · 4 节点',
    desc: '刘邓强渡黄河千里跃进大别山直插宁汉之间，晋察冀攻克石家庄双环城防，东北围困三大孤城。',
    focusLonLat: [117.6, 36.6],
    distance: 32
  },
  {
    id: 'war-stage-5',
    icon: '05',
    shortLabel: '济南辽沈',
    part: 'STAGE 05 / 1948.06 — 1948.11',
    label: '济南攻坚与辽沈决战',
    meta: '1948.06—1948.11 · 6 节点',
    desc: '8天攻克济南拉开决战序幕；东野南下北宁线，血战塔山六昼夜，31小时破锦州，全歼东北敌军47万。',
    focusLonLat: [121.8, 41.2],
    distance: 24
  },
  {
    id: 'war-stage-6',
    icon: '06',
    shortLabel: '淮海决战',
    part: 'STAGE 06 / 1948.11 — 1949.01',
    label: '土地改革与淮海决战',
    meta: '1948.11—1949.01 · 4 节点',
    desc: '543万民工小车支前；60万对80万，逐次围歼碾庄黄百韬、双堆集黄维、陈官庄杜聿明三大兵团。',
    focusLonLat: [117.1, 34.0],
    distance: 18
  },
  {
    id: 'war-stage-7',
    icon: '07',
    shortLabel: '平津新生',
    part: 'STAGE 07 / 1948.11 — 1949.03',
    label: '平津战役与北平新生',
    meta: '1948.11—1949.03 · 3 节点',
    desc: '东野百万入关分割平津线为五处，先打新保安、张家口，29小时破天津，促成北平和平解放。',
    focusLonLat: [116.5, 39.8],
    distance: 18
  },
  {
    id: 'war-stage-8',
    icon: '08',
    shortLabel: '渡江开国',
    part: 'STAGE 08 / 1949.04 — 1951.05',
    label: '渡江战役、开国大典与全国解放',
    meta: '1949.04—1951.05 · 7 节点',
    desc: '百万雄师强渡长江解放宁杭沪，席卷华中西北，1949年10月1日天安门开国大典，进军西南与和平解放西藏。',
    focusLonLat: [112.0, 32.5],
    distance: 36
  }
];

const CONTENT_OBJECTS = WAR_STAGES.map((stage, idx) => ({
  id: stage.id,
  icon: stage.icon,
  label: stage.label,
  meta: stage.meta,
  kind: 'war-chronicle',
  focus: 'liberationWarMap',
  chapter: idx,
  desc: stage.desc,
  children: WAR_NODES.filter(n => n.stageId === stage.id).map(n => ({
    id: n.id,
    label: n.label,
    meta: n.meta,
    desc: n.subtitleCn,
    warNodeIndex: n.index
  }))
}));

const STORY_CHAPTERS = WAR_STAGES.map(stage => ({
  part: stage.part,
  title: stage.label,
  body: stage.desc,
  focus: 'liberationWarMap',
  target: lonLatToWorld(stage.focusLonLat[0], stage.focusLonLat[1], 0.25),
  view: 'ground',
  distance: stage.distance,
  fov: 38
}));

// Key historical bilingual cities & regions plotted directly on the 3D China puzzle map
const MAP_LABELS = [
  { cn: '中国', en: 'China', lon: 101.2, lat: 36.0, tier: 'country' },
  { cn: '苏联', en: 'USSR', lon: 132.5, lat: 50.8, tier: 'neighbor' },
  { cn: '蒙古', en: 'Mongolia', lon: 103.5, lat: 46.8, tier: 'neighbor' },
  { cn: '朝鲜', en: 'Korea', lon: 127.4, lat: 38.8, tier: 'neighbor' },
  { cn: '日本', en: 'Japan', lon: 138.6, lat: 36.6, tier: 'neighbor' },
  { cn: '台湾', en: 'Taiwan', lon: 121.0, lat: 23.7, tier: 'island' },
  { cn: '澎湖', en: 'Penghu', lon: 119.5, lat: 23.4, tier: 'minor' },
  { cn: '海南岛', en: 'Hainan', lon: 109.8, lat: 19.2, tier: 'island' },
  { cn: '印度支那', en: 'Indochina', lon: 105.0, lat: 19.6, tier: 'neighbor' },
  { cn: '菲律宾', en: 'Philippines', lon: 122.4, lat: 17.5, tier: 'neighbor' },
  { cn: '渤海', en: 'Bohai Sea', lon: 119.8, lat: 38.8, tier: 'sea' },
  { cn: '黄海', en: 'Yellow Sea', lon: 123.3, lat: 35.4, tier: 'sea' },
  { cn: '东海', en: 'East China Sea', lon: 125.6, lat: 29.2, tier: 'sea' },

  { cn: '延安', en: "Yan'an", lon: 109.49, lat: 36.59, tier: 'capital' },
  { cn: '重庆', en: 'Chungking', lon: 106.55, lat: 29.56, tier: 'capital' },
  { cn: '南京', en: 'Nanking', lon: 118.80, lat: 32.06, tier: 'capital' },
  { cn: '北平 / 北京', en: 'Peiping / Peking', lon: 116.40, lat: 39.90, tier: 'capital' },
  { cn: '上海', en: 'Shanghai', lon: 121.47, lat: 31.23, tier: 'major' },
  { cn: '武汉', en: 'Wuhan', lon: 114.30, lat: 30.59, tier: 'major' },
  { cn: '沈阳', en: 'Shenyang', lon: 123.43, lat: 41.80, tier: 'major' },
  { cn: '长春', en: 'Changchun', lon: 125.32, lat: 43.82, tier: 'major' },
  { cn: '哈尔滨', en: 'Harbin', lon: 126.64, lat: 45.75, tier: 'city' },
  { cn: '四平', en: 'Siping', lon: 124.35, lat: 43.17, tier: 'city' },
  { cn: '锦州', en: 'Jinzhou', lon: 121.13, lat: 41.11, tier: 'major' },
  { cn: '塔山', en: 'Tashan', lon: 120.92, lat: 40.92, tier: 'minor' },
  { cn: '张家口', en: 'Zhangjiakou', lon: 114.88, lat: 40.82, tier: 'city' },
  { cn: '天津', en: 'Tientsin', lon: 117.20, lat: 39.13, tier: 'major' },
  { cn: '石家庄', en: 'Shijiazhuang', lon: 114.51, lat: 38.04, tier: 'major' },
  { cn: '太原', en: 'Taiyuan', lon: 112.55, lat: 37.87, tier: 'city' },
  { cn: '济南', en: 'Jinan', lon: 117.00, lat: 36.65, tier: 'major' },
  { cn: '青岛', en: 'Qingdao', lon: 120.38, lat: 36.07, tier: 'city' },
  { cn: '徐州', en: 'Xuzhou', lon: 117.18, lat: 34.26, tier: 'major' },
  { cn: '双堆集', en: 'Shuangduiji', lon: 116.72, lat: 33.48, tier: 'minor' },
  { cn: '陈官庄', en: 'Chenguanzhuang', lon: 116.32, lat: 34.04, tier: 'minor' },
  { cn: '郑州', en: 'Zhengzhou', lon: 113.62, lat: 34.75, tier: 'city' },
  { cn: '洛阳', en: 'Luoyang', lon: 112.45, lat: 34.62, tier: 'minor' },
  { cn: '开封', en: 'Kaifeng', lon: 114.30, lat: 34.80, tier: 'minor' },
  { cn: '西安', en: "Xi'an", lon: 108.94, lat: 34.27, tier: 'city' },
  { cn: '兰州', en: 'Lanzhou', lon: 103.83, lat: 36.06, tier: 'major' },
  { cn: '迪化', en: 'Dihua', lon: 87.62, lat: 43.82, tier: 'city' },
  { cn: '拉萨', en: 'Lhasa', lon: 91.11, lat: 29.65, tier: 'city' },
  { cn: '杭州', en: 'Hangzhou', lon: 120.15, lat: 30.27, tier: 'city' },
  { cn: '长沙', en: 'Changsha', lon: 112.94, lat: 28.23, tier: 'city' },
  { cn: '广州', en: 'Canton', lon: 113.26, lat: 23.13, tier: 'major' },
  { cn: '桂林', en: 'Guilin', lon: 110.29, lat: 25.27, tier: 'minor' },
  { cn: '贵阳', en: 'Guiyang', lon: 106.71, lat: 26.57, tier: 'minor' },
  { cn: '昆明', en: 'Kunming', lon: 102.71, lat: 25.04, tier: 'city' },
  { cn: '成都', en: 'Chengdu', lon: 104.07, lat: 30.67, tier: 'major' },
  { cn: '大别山', en: 'Dabie Mts', lon: 115.65, lat: 31.15, tier: 'landmark' },
  { cn: '孟良崮', en: 'Menglianggu', lon: 118.245, lat: 35.555, tier: 'landmark' },
  { cn: '扬中', en: 'Yangzhong', lon: 119.82, lat: 32.22, tier: 'minor' }
];

const COURSEWARE_LAYOUT = {
  panels: {
    liberationWarMap: {
      id: 'liberationWarMap',
      x: 0,
      z: 0,
      width: MAP_BOUNDS.worldW,
      depth: MAP_BOUNDS.worldD,
      title: '解放战争 · 1945—1951 完整中国三维拼图沙盘',
      center: [0, 0.25, 0]
    }
  },
  chapterAxis: {
    id: 'chapterAxis',
    hidden: true,
    startX: -36,
    endX: 36,
    z: -30,
    lineY: 0.23,
    nodeY: 0.27,
    labelY: 0.78,
    labelZOffset: -0.1,
    arrowY: 0.35,
    center: [0, 0.25, -30]
  },
  modules: {},
  cards: {}
};

const COURSEWARE_CAMERA = {
  initial: {
    target: lonLatToWorld(108.5, 35.5, 0.2),
    azimuth: 0,
    elevation: 62,
    distance: 62,
    fov: 40,
    mode: 'bird'
  }
};

global.LIBERATION_WAR_DATA = {
  bounds: MAP_BOUNDS,
  lonLatToWorld,
  stages: WAR_STAGES,
  nodes: WAR_NODES,
  labels: MAP_LABELS
};

global.LIBERATION_WAR_COURSEWARE_CONFIG = {
  schemaVersion: 2,
  configVersion: '2.0.0',
  spaceType: 'liberation-war',
  meta: {
    id: 'liberation-war-1945-1951',
    title: '解放战争 · 1945—1951 三维拼图沙盘',
    description: '基于完整中国地理与真实 SRTM DEM 地形构建的独立三维历史沙盘空间，完整呈现 1945.8 至 1951.5 八大阶段、36 个关键推演节点与战斗镜头动画。',
    language: 'zh-CN'
  },
  initialState: {
    activeChapter: 0,
    storyMode: 'browse',
    activeContentParent: 'war-stage-1',
    activeContentChild: 'war-1945-0815',
    activeContentBranch: null,
    activeRelationExample: null,
    expandedContentParents: ['war-stage-1'],
    expandedContentChildren: []
  },
  camera: COURSEWARE_CAMERA,
  layout: COURSEWARE_LAYOUT,
  chapters: STORY_CHAPTERS,
  relationExamples: {},
  contentObjects: CONTENT_OBJECTS,
  relationGraph: {},
  relationLayouts: {}
};
})(window);
