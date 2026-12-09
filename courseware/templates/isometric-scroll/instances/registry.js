/* Isometric Scroll Template · Multi-Instance Registry */
(function (global) {
  'use strict';

  const INSTANCES = [
    {
      id: 'song-city',
      seal: '卷',
      title: '大宋长卷 · 宣平门与官署',
      subtitle: '图一官署大殿廊下揖礼 + 图二宣平门水岸市井连通长卷',
      getData: () => global.SONG_CITY_SCROLL_DATA
    },
    {
      id: 'jiangnan-garden',
      seal: '园',
      title: '青绿庭院 · 江南水韵沙盘',
      subtitle: '三级台地白墙黛瓦、重檐观景楼、叠石飞瀑、三折曲桥与翡翠莲池',
      getData: () => global.JIANGNAN_GARDEN_SCROLL_DATA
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

  global.ISOMETRIC_SCROLL_INSTANCES = {
    list: INSTANCES,
    getActive: getActiveInstance
  };
})(window);
