/* Map Sandbox Template · Multi-Instance Registry */
(function (global) {
  'use strict';

  const INSTANCES = [
    {
      id: 'liberation-war',
      seal: '战',
      title: '解放战争 · 1945—1948',
      subtitle: '完整中国 3D 拼图沙盘 · 16 节点推演 · SRTM DEM + 手绘立牌',
      assetBase: './instances/liberation-war/assets',
      offlineBundle: './instances/liberation-war/assets/offline-bundle.js',
      getData: () => global.LIBERATION_WAR_DATA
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
