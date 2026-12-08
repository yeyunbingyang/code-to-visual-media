/* Map Sandbox Starter · Sample 3-Stage 3D Terrain & Tactical Timeline Data */
(function (global) {
  'use strict';

  const bounds = { lonMin: 112, lonMax: 122, latMin: 32, latMax: 39, worldW: 18, worldD: 12.6 };

  function lonLatToWorld(lon, lat, y = 0) {
    const u = (lon - bounds.lonMin) / (bounds.lonMax - bounds.lonMin);
    const v = (bounds.latMax - lat) / (bounds.latMax - bounds.latMin);
    return [(u - 0.5) * bounds.worldW, y, (v - 0.5) * bounds.worldD];
  }

  global.MAP_SANDBOX_DATA = {
    bounds,
    lonLatToWorld,
    landmarks: [
      { name: '北关主峰', en: 'North Ridge', lon: 115.2, lat: 37.3 },
      { name: '东渡渡口', en: 'East Ferry', lon: 119.4, lat: 35.6 },
      { name: '中心盆地', en: 'Central Basin', lon: 116.8, lat: 35.2 },
      { name: '南岸要塞', en: 'South Bastion', lon: 115.6, lat: 33.4 }
    ],
    nodes: [
      {
        id: 'stage-1',
        title: '节点 01 · 河谷设防与地形态势',
        meta: '真实 3D 地形网格 · 坐标映射与态势标注',
        desc: '展示经纬度投影到三维地形高程曲面的基础结构，南北阵营沿河谷与山脊建立初始防线。',
        focus: [116.8, 35.3],
        markers: [
          { label: '红方前指', lon: 115.0, lat: 37.1, faction: 'red' },
          { label: '蓝方要塞', lon: 115.8, lat: 33.6, faction: 'blue' }
        ],
        arrows: [
          { from: [115.0, 37.1], to: [116.6, 35.6], faction: 'red', arch: 1.2 },
          { from: [115.8, 33.6], to: [116.9, 34.9], faction: 'blue', arch: 1.0 }
        ]
      },
      {
        id: 'stage-2',
        title: '节点 02 · 两翼迂回与高地合围',
        meta: '动态 3D 弧形锋矢 · 双翼钳形穿插',
        desc: '红方主力沿北麓与东渡方向实施两翼大迂回，立体弧形锋矢随节点切换动态生长并完成高地合围。',
        focus: [117.6, 35.6],
        markers: [
          { label: '北翼突击群', lon: 116.2, lat: 37.0, faction: 'red' },
          { label: '东翼迂回群', lon: 119.2, lat: 35.8, faction: 'red' },
          { label: '受困孤军', lon: 117.1, lat: 35.1, faction: 'blue' }
        ],
        arrows: [
          { from: [116.2, 37.0], to: [117.0, 35.3], faction: 'red', arch: 1.4 },
          { from: [119.2, 35.8], to: [117.3, 35.2], faction: 'red', arch: 1.3 }
        ]
      },
      {
        id: 'stage-3',
        title: '节点 03 · 跨河总攻与全域贯通',
        meta: '多节点时序联动 · 可扩展接入真实 SRTM DEM',
        desc: '主攻方向直插南岸枢纽，可在此起步模板基础上直接替换真实 GIS GeoJSON 与 SRTM DEM 贴图（完整高阶案例见 spatial-canvas-engine 解放战争沙盘）。',
        focus: [116.5, 34.4],
        markers: [
          { label: '主攻纵队', lon: 116.9, lat: 35.1, faction: 'red' },
          { label: '南岸解放', lon: 115.6, lat: 33.4, faction: 'red' }
        ],
        arrows: [
          { from: [116.9, 35.1], to: [115.6, 33.4], faction: 'red', arch: 1.5 },
          { from: [119.1, 35.6], to: [116.1, 33.7], faction: 'red', arch: 1.6 }
        ]
      }
    ]
  };
})(window);
