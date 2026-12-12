/* Map Sandbox Template · Multi-Instance Registry */
(function (global) {
  'use strict';

  const INSTANCES = [
    {
      id: 'liberation-war',
      mode: '3d-terrain',
      seal: '战',
      title: '解放战争 · 1945—1951',
      subtitle: '完整中国 3D 拼图沙盘 · 8 阶段 36 节点全史推演 · 战斗动画与 10 套微缩战场',
      assetBase: './instances/liberation-war/assets',
      offlineBundle: './instances/liberation-war/assets/offline-bundle.js',
      getData: () => global.LIBERATION_WAR_DATA
    },
    {
      id: 'zhang-qian-westward',
      mode: '2d-map',
      seal: '使',
      title: '张骞出使西域 · 2D 地图',
      subtitle: '张骞第一次出使（前138—前126）· 2D 示意地图沙盘 · 鸟瞰/地面/平视三视角立牌',
      assetBase: './instances/zhang-qian-westward/assets',
      offlineBundle: './instances/zhang-qian-westward/assets/traveler-offline-bundle.js',
      getData: () => global.ZHANG_QIAN_MAP_DATA
    }
  ];

  function getActiveInstance() {
    try {
      const id = new URLSearchParams(global.location.search).get('instance');
      const found = INSTANCES.find(x => x.id === id);
      if (found) return found;
    } catch {}
    return INSTANCES[0];
  }

  global.MAP_SANDBOX_INSTANCES = {
    list: INSTANCES,
    getActive: getActiveInstance
  };
})(window);
