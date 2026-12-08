/* Popup Book Starter · Sample 3-Spread Curatorial Data */
(function (global) {
  'use strict';

  global.POPUP_BOOK_DATA = {
    title: '三维翻页立体书',
    spreads: [
      {
        id: 'spread-lever',
        index: 0,
        title: '第 01 折 · 杠杆平衡与支点',
        meta: '力学折页机关 · 支点与力矩平衡',
        leftHeading: '一、支点与力臂',
        leftLines: ['动力 × 动力臂 = 阻力 × 阻力臂', '书页展开时，立体支点沿中缝升起', '左右砝码以不同力臂保持平衡'],
        rightHeading: '空间结构说明',
        rightLines: ['底座锚定于右页折痕', '横梁绕支点轴做微幅简谐摆动', '支持鸟瞰 / 地面 / 平视三视角观察'],
        desc: '通过真实三维书页铰链与页内弹出式杠杆机构，直观展示支点位置、力臂长度与两端载荷的空间平衡关系。',
        popupType: 'lever'
      },
      {
        id: 'spread-arch',
        index: 1,
        title: '第 02 折 · 拱券受力与层叠拱门',
        meta: '建筑立体机关 · 拱石压力传递',
        leftHeading: '二、拱券传力路径',
        leftLines: ['顶部拱心石锁紧两侧拱券', '竖向荷载沿弧线转化为侧推力', '前后三层拱门构成真实纵深遮挡'],
        rightHeading: '立体纸艺折法',
        rightLines: ['主拱跨骑书脊中线', '副拱与桥墩分层错落排布', '可切换「卡纸剪纸 / 清漆木雕」材质'],
        desc: '三层错落立起的拱券门廊演示古代石拱桥与建筑穹顶如何将垂直荷载沿曲线分解到两侧桥墩。',
        popupType: 'arch'
      },
      {
        id: 'spread-terrain',
        index: 2,
        title: '第 03 折 · 山河层叠微缩立体页',
        meta: '地理立体机关 · 层次剪影与等高线',
        leftHeading: '三、分层等高折页',
        leftLines: ['远山、中岭、近坡三层阶梯立起', '主峰凉亭建立明确高低空间坐标', '结合移轴视角形成立体书剧场感'],
        rightHeading: '跨形态复用',
        rightLines: ['此结构可直接复用于历史/地理绘本', '支持从连线画布钻入并一键返回', '零构建纯静态文件，双击即可运行'],
        desc: '以三层递进的剪影山峦与顶峰凉亭为例，展示如何将地理等高线与历史场景转化为可翻阅的 3D 立体书页。',
        popupType: 'terrain'
      }
    ]
  };
})(window);
