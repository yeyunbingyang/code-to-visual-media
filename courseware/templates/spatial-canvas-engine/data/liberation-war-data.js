/* Spatial Canvas Engine · Liberation War (1945-1948) Courseware Data | Schema v1 */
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

// 16 precise chronological nodes parsed from 《把中国拼好给你-解放战争-00.mp4》
const WAR_NODES = [
  // ---------- STAGE 1: 战后争锋与挺进东北 (1945.08 - 1946.05) ----------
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
    distance: 39,
    microFocus: null,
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
    distance: 21,
    microFocus: null,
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
    distance: 23,
    microFocus: null,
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
    distance: 18,
    microFocus: null,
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
    ]
  },

  // ---------- STAGE 2: 全面内战与运动防御 (1946.06 - 1947.02) ----------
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
    distance: 32,
    microFocus: null,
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
    distance: 20,
    microFocus: null,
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
    distance: 15,
    microFocus: null,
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
    focusLonLat: [116.8, 37.2],
    distance: 22,
    microFocus: null,
    standees: [
      { sprite: 'cmd_chenyi', lon: 117.7, lat: 36.2, scale: 2.0, label: '陈毅 · 华东野战军', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 118.2, lat: 36.5, scale: 1.5, label: '莱芜围歼', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 114.9, lat: 40.8, scale: 1.5, label: '傅作义占张家口(10.11)', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 117.1, lat: 36.6, scale: 1.45, label: '李仙洲兵团被俘', faction: 'blue' }
    ],
    arrows: [
      { from: [118.4, 35.4], to: [117.67, 36.21], faction: 'red', arch: 0.9 },
      { from: [117.0, 36.65], to: [117.67, 36.21], faction: 'blue', arch: 0.55 }
    ]
  },

  // ---------- STAGE 3: 重点进攻与双线破局 (1947.03 - 1947.05) ----------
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
    distance: 16.5,
    microFocus: 'shaanbei',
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
    label: '10 陕北三战三捷',
    meta: '1947.04—05 · 青化砭 · 羊马河 · 蟠龙',
    ribbon: { text: '陕北三战三捷 · 蘑菇战术', faction: 'red' },
    subtitleCn: '4月1日指示坚壁清野埋藏粮食；青化砭、羊马河（歼4700余）、蟠龙（歼6700余）三战三捷',
    subtitleEn: 'Directive of 1 April: empty the fields, bury the grain — three victories at Qinghuabian, Yangmahe & Panlong',
    quote: null,
    statBadge: '羊马河歼4700余人 · 蟠龙歼6700余人 · 牵着胡宗南主力绕黄土高原兜圈',
    territoryIndex: 4,
    focusLonLat: [109.9, 36.9],
    distance: 13.5,
    microFocus: 'shaanbei',
    standees: [
      { sprite: 'cmd_pengdehuai', lon: 110.15, lat: 36.95, scale: 1.85, label: '彭德怀 · 伏击歼敌', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 109.85, lat: 37.25, scale: 1.45, label: '瓦窑堡 · 羊马河', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 109.78, lat: 36.82, scale: 1.45, label: '蟠龙补给基地大捷', faction: 'red' },
      { sprite: 'cmd_huzongnan', lon: 109.35, lat: 36.45, scale: 1.8, label: '胡宗南主力疲于奔命', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 109.25, lat: 37.05, scale: 1.4, label: '北进扑空纵队', faction: 'blue' }
    ],
    arrows: [
      { from: [109.49, 36.59], to: [109.15, 37.15], faction: 'blue', arch: 0.55, dashed: true },
      { from: [109.15, 37.15], to: [109.95, 37.3], faction: 'blue', arch: 0.55, dashed: true },
      { from: [110.1, 36.95], to: [109.78, 36.82], faction: 'red', arch: 0.7 }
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
    subtitleCn: '整编第74师孤军北进突出于两翼之前，华野切断垛庄退路，将74师合围于孟良崮山区',
    subtitleEn: 'The 74th Reorganised Division pushes north ahead of its flanks and is encircled on Menglianggu',
    quote: null,
    statBadge: '主峰 · 600高地 · 雕窝 · 芦山 · 垛庄退路切断',
    territoryIndex: 4,
    focusLonLat: [118.14, 35.57],
    distance: 11.5,
    microFocus: 'menglianggu',
    standees: [
      { sprite: 'cmd_zhanglingfu', lon: 118.245, lat: 35.555, yOffset: 0.72, scale: 1.15, label: '整编第74师 · 孟良崮主峰', faction: 'blue' },
      { sprite: 'cmd_chenyi', lon: 117.42, lat: 36.14, yOffset: 0.16, scale: 1.25, label: '陈毅 · 粟裕 华野指挥', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 118.16, lat: 35.14, yOffset: 0.14, scale: 1.05, label: '垛庄 · 退路切断', faction: 'red' },
      { sprite: 'unit_red_artillery', lon: 118.62, lat: 35.95, yOffset: 0.16, scale: 1.05, label: '600高地炮群', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.32, lat: 35.42, yOffset: 0.12, scale: 1.05, label: '援军 · 整编第25师', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 118.96, lat: 35.42, yOffset: 0.12, scale: 1.05, label: '援军 · 整编第83师', faction: 'blue' }
    ],
    arrows: [
      { from: [118.04, 35.69], to: [118.14, 35.58], faction: 'red', arch: 0.65 },
      { from: [118.28, 35.64], to: [118.16, 35.57], faction: 'red', arch: 0.65 },
      { from: [118.12, 35.43], to: [118.14, 35.54], faction: 'red', arch: 0.55 }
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
    focusLonLat: [118.14, 35.58],
    distance: 11.2,
    microFocus: 'menglianggu',
    standees: [
      { sprite: 'unit_red_infantry', lon: 118.14, lat: 35.57, yOffset: 0.62, scale: 1.1, label: '红旗插上孟良崮主峰', faction: 'red' },
      { sprite: 'unit_militia_cart', lon: 118.68, lat: 35.92, yOffset: 0.15, scale: 1.2, label: '沂南支前民工小车队', faction: 'red' },
      { sprite: 'cmd_chenyi', lon: 117.74, lat: 35.95, yOffset: 0.16, scale: 1.22, label: '华东野战军大捷', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 117.32, lat: 35.38, yOffset: 0.12, scale: 1.05, label: '援军相距10余公里被阻', faction: 'blue' }
    ],
    arrows: [
      { from: [118.30, 35.75], to: [118.16, 35.62], faction: 'red', arch: 0.5 },
      { from: [118.02, 35.46], to: [118.13, 35.56], faction: 'red', arch: 0.55 }
    ]
  },

  // ---------- STAGE 4: 千里跃进与攻势转折 (1947.06 - 1948.04) ----------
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
    distance: 16.5,
    microFocus: null,
    standees: [
      { sprite: 'cmd_liubocheng', lon: 115.4, lat: 36.2, scale: 1.9, label: '刘伯承 · 邓小平大军', faction: 'red' },
      { sprite: 'unit_red_boats', lon: 115.65, lat: 35.65, scale: 1.75, label: '张秋—临濮集渡船队列', faction: 'red' },
      { sprite: 'unit_red_boats', lon: 116.25, lat: 36.05, scale: 1.65, label: '400余只木帆船夜渡', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 116.1, lat: 35.2, scale: 1.45, label: '国民党南岸守军', faction: 'blue' }
    ],
    arrows: [
      { from: [115.5, 36.1], to: [115.9, 35.1], faction: 'red', arch: 1.0 },
      { from: [116.1, 36.4], to: [116.5, 35.4], faction: 'red', arch: 1.0 }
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
    distance: 23,
    microFocus: null,
    standees: [
      { sprite: 'cmd_liubocheng', lon: 115.5, lat: 31.4, scale: 2.0, label: '刘伯承 · 邓小平 跃进大别山', faction: 'red' },
      { sprite: 'cmd_chengeng', lon: 112.1, lat: 34.4, scale: 1.9, label: '陈赓 · 谢富治 8万渡黄河', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 115.0, lat: 32.1, scale: 1.5, label: '淮河 · 27日拂晓', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 114.6, lat: 33.4, scale: 1.45, label: '追击之国民党军', faction: 'blue' }
    ],
    arrows: [
      { from: [115.6, 35.5], to: [115.5, 31.3], faction: 'red', arch: 2.0 },
      { from: [111.4, 35.3], to: [112.6, 33.9], faction: 'red', arch: 1.25 }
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
    distance: 11.5,
    microFocus: 'shijiazhuang',
    standees: [
      { sprite: 'cmd_nierongzhen', lon: 113.85, lat: 38.68, yOffset: 0.14, scale: 1.22, label: '聂荣臻 · 杨得志', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 113.78, lat: 38.04, yOffset: 0.12, scale: 1.02, label: '西路突破外市沟', faction: 'red' },
      { sprite: 'unit_red_infantry', lon: 114.51, lat: 37.38, yOffset: 0.12, scale: 1.02, label: '南路强攻内市沟', faction: 'red' },
      { sprite: 'unit_red_artillery', lon: 115.22, lat: 38.34, yOffset: 0.12, scale: 1.0, label: '攻城炮火压制', faction: 'red' }
    ],
    arrows: [
      { from: [114.14, 38.04], to: [114.42, 38.04], faction: 'red', arch: 0.45 },
      { from: [114.51, 37.72], to: [114.51, 37.96], faction: 'red', arch: 0.45 },
      { from: [114.84, 38.06], to: [114.59, 38.04], faction: 'red', arch: 0.45 },
      { from: [114.51, 38.34], to: [114.51, 38.12], faction: 'red', arch: 0.45 }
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
    distance: 25,
    microFocus: null,
    standees: [
      { sprite: 'cmd_linbiao', lon: 124.9, lat: 45.1, scale: 2.0, label: '林彪 · 罗荣桓 东北野战军', faction: 'red' },
      { sprite: 'unit_blue_infantry', lon: 125.32, lat: 43.82, scale: 1.35, label: '长春孤城 · 郑洞国', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 123.43, lat: 41.80, scale: 1.45, label: '沈阳孤城 · 卫立煌', faction: 'blue' },
      { sprite: 'unit_blue_infantry', lon: 121.13, lat: 41.11, scale: 1.35, label: '锦州孤城 · 范汉杰', faction: 'blue' },
      { sprite: 'unit_red_infantry', lon: 122.23, lat: 40.66, scale: 1.45, label: '营口起义 · 2月25日', faction: 'red' },
      { sprite: 'cmd_nierongzhen', lon: 114.6, lat: 38.2, scale: 1.7, label: '华北晋察冀连成一片', faction: 'red' }
    ],
    arrows: [
      { from: [125.0, 44.8], to: [123.9, 42.3], faction: 'red', arch: 1.1 },
      { from: [120.5, 42.6], to: [121.1, 41.3], faction: 'red', arch: 0.95 },
      { from: [122.2, 40.7], to: [123.1, 41.5], faction: 'red', arch: 0.85 }
    ]
  }
];

const WAR_STAGES = [
  {
    id: 'war-stage-1',
    icon: '01',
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
    part: 'STAGE 04 / 1947.06 — 1948.04',
    label: '千里跃进与攻势转折',
    meta: '1947.06—1948.04 · 4 节点',
    desc: '刘邓强渡黄河千里跃进大别山直插宁汉之间，晋察冀攻克石家庄双环城防，东北围困三大孤城。',
    focusLonLat: [117.6, 36.6],
    distance: 32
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
  { cn: '印度支那', en: 'Indochina', lon: 105.0, lat: 19.6, tier: 'neighbor' },
  { cn: '菲律宾', en: 'Philippines', lon: 122.4, lat: 17.5, tier: 'neighbor' },
  { cn: '渤海', en: 'Bohai Sea', lon: 119.8, lat: 38.8, tier: 'sea' },
  { cn: '黄海', en: 'Yellow Sea', lon: 123.3, lat: 35.4, tier: 'sea' },
  { cn: '东海', en: 'East China Sea', lon: 125.6, lat: 29.2, tier: 'sea' },

  { cn: '延安', en: "Yan'an", lon: 109.49, lat: 36.59, tier: 'capital' },
  { cn: '重庆', en: 'Chungking', lon: 106.55, lat: 29.56, tier: 'capital' },
  { cn: '南京', en: 'Nanking', lon: 118.80, lat: 32.06, tier: 'capital' },
  { cn: '北平', en: 'Peiping', lon: 116.40, lat: 39.90, tier: 'major' },
  { cn: '上海', en: 'Shanghai', lon: 121.47, lat: 31.23, tier: 'major' },
  { cn: '武汉', en: 'Wuhan', lon: 114.30, lat: 30.59, tier: 'major' },
  { cn: '沈阳', en: 'Shenyang', lon: 123.43, lat: 41.80, tier: 'major' },
  { cn: '长春', en: 'Changchun', lon: 125.32, lat: 43.82, tier: 'major' },
  { cn: '哈尔滨', en: 'Harbin', lon: 126.64, lat: 45.75, tier: 'city' },
  { cn: '四平', en: 'Siping', lon: 124.35, lat: 43.17, tier: 'city' },
  { cn: '锦州', en: 'Jinzhou', lon: 121.13, lat: 41.11, tier: 'city' },
  { cn: '张家口', en: 'Zhangjiakou', lon: 114.88, lat: 40.82, tier: 'city' },
  { cn: '天津', en: 'Tientsin', lon: 117.20, lat: 39.13, tier: 'city' },
  { cn: '石家庄', en: 'Shijiazhuang', lon: 114.51, lat: 38.04, tier: 'major' },
  { cn: '太原', en: 'Taiyuan', lon: 112.55, lat: 37.87, tier: 'city' },
  { cn: '济南', en: 'Jinan', lon: 117.00, lat: 36.65, tier: 'city' },
  { cn: '青岛', en: 'Qingdao', lon: 120.38, lat: 36.07, tier: 'city' },
  { cn: '徐州', en: 'Xuzhou', lon: 117.18, lat: 34.26, tier: 'city' },
  { cn: '郑州', en: 'Zhengzhou', lon: 113.62, lat: 34.75, tier: 'city' },
  { cn: '洛阳', en: 'Luoyang', lon: 112.45, lat: 34.62, tier: 'minor' },
  { cn: '开封', en: 'Kaifeng', lon: 114.30, lat: 34.80, tier: 'minor' },
  { cn: '西安', en: "Xi'an", lon: 108.94, lat: 34.27, tier: 'city' },
  { cn: '兰州', en: 'Lanzhou', lon: 103.83, lat: 36.06, tier: 'city' },
  { cn: '成都', en: 'Chengdu', lon: 104.07, lat: 30.67, tier: 'city' },
  { cn: '大别山', en: 'Dabie Mts', lon: 115.65, lat: 31.15, tier: 'landmark' },
  { cn: '孟良崮', en: 'Menglianggu', lon: 118.14, lat: 35.57, tier: 'landmark' }
];

const COURSEWARE_LAYOUT = {
  panels: {
    liberationWarMap: {
      id: 'liberationWarMap',
      x: 0,
      z: 0,
      width: MAP_BOUNDS.worldW,
      depth: MAP_BOUNDS.worldD,
      title: '解放战争 · 完整中国三维拼图沙盘',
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

// Initial full-China overview showing ALL of China + East Asia neighbors cleanly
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
  schemaVersion: 1,
  configVersion: '1.0.0',
  spaceType: 'liberation-war',
  meta: {
    id: 'liberation-war-1945-1948',
    title: '解放战争 · 1945—1948 三维拼图沙盘',
    description: '基于完整中国地理与真实 SRTM DEM 地形构建的独立三维历史沙盘空间，完整呈现 1945.8 至 1948.4 四大阶段与 16 个关键推演节点。',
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
