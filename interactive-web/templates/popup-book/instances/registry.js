/* Popup Book Template · Multi-Instance Registry */
(function (global) {
  'use strict';

  const INSTANCES = [
    {
      id: 'mechanics',
      seal: '力',
      title: '物理力学立体书 · 7 折实验',
      subtitle: '苹果下落 · 推小车 · 弹簧 · 杠杆 · 单摆 · 电梯体重秤 · 环绕地球',
      factory: 'createPopupBookPanel'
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

  global.POPUP_BOOK_INSTANCES = {
    list: INSTANCES,
    getActive: getActiveInstance
  };
})(window);
