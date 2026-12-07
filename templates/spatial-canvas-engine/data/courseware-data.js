/* Spatial Canvas Engine · Courseware Data | Schema v1 */
(function(global){
'use strict';
const STORY_CHAPTERS=[
  {part:'PART 01 / EXPLORE',title:'幻境肖像档案',body:'在同一块底板上独立展开并对照三张肖像。',focus:'galleryPanel',target:[11.15,.25,.35],view:'ground',distance:19,fov:38},
  {part:'PART 02 / MOTION',title:'卡片与面板动画',body:'查看卡片与面板的九种动画演示。',focus:'motionPanel',target:[22,.25,.35],distance:16},
  {part:'PART 03 / HOLOGRAPHIC',title:'全息空间展示',body:'平视内凹弧形屏，并在平面屏中操作网页。',focus:'holographicPanel',target:[37,3.12,.35],view:'front'},
  {part:'PART 04 / MECHANICS',title:'力学立体书',body:'翻阅七章三维纸艺物理模型，在第六章预测并验证电梯体重秤示数。',focus:'mechanicsBookPanel',target:[53.5,1.25,.35],view:'ground',distance:14.2,fov:36}
];
const PANEL_MOTIONS=[
  ['stack','叠卡展开','Stack Reveal','三张叠放的卡片依次展开，露出各自的标题。'],
  ['flip','卡片翻转','Card Flip','点击卡片，在摘要和背面详情之间切换。'],
  ['expand','卡片放大','Card Expand','点击摘要卡片展开详情，再次点击收回。'],
  ['assemble','组件组装','Card Assemble','摘要、图表和操作区从不同方向汇入完整面板。'],
  ['split','面板拆分','Card Split','总览面板展开为三张详情卡。'],
  ['float','轻微悬浮','Floating','观察卡片与阴影的轻微变化。'],
  ['slide','方向滑入','Slide In','选择方向，观察卡片进入演示区。'],
  ['unfold','多层展开','Layer Unfold','封面、摘要和详情依次揭开。'],
  ['morph','形态渐变','Morphing','卡片保持同一个标题，依次变为横向信息条和详情布局。']
];
const PORTRAITS=[
  {id:'crystalPortrait',label:'晶纱',tag:'01',x:8.65,accent:'#66558e',image:'./assets/gallery/crystal-veil.webp',
    description:'淡紫柔光中的水晶纱与花饰。',
    observation:'观察晶饰边缘的反光，以及薄纱如何柔化亮部。'},
  {id:'floralPortrait',label:'花信',tag:'02',x:11.15,accent:'#6f624e',image:'./assets/gallery/flower-letter.webp',
    description:'手捧白花的暖色肖像。',
    observation:'观察白花边缘的逆光，以及它与深色头发的对照。'},
  {id:'blueSilkPortrait',label:'蓝绫',tag:'03',x:13.65,accent:'#376284',image:'./assets/gallery/blue-silk.webp',
    description:'带有蓝色花饰与绫罗纹样的长幅肖像。',
    observation:'观察领口的蓝色花纹，以及发饰与衣领如何呼应。'}
];
const CONTENT_OBJECTS=[
  {id:'model-gallery',icon:'01',label:'幻境肖像档案',kind:'page',focus:'galleryPanel',chapter:0,
    desc:'三幅原图分别装入三张竖直卡片，可独立展开或同时对照。',
    children:[
      {id:'galleryPanel',sceneId:'galleryPanel',label:'展示底板',desc:'三座独立底座共用一块有厚度的展示底板。'},
      ...PORTRAITS.map(portrait=>({
        id:portrait.id,sceneId:portrait.id,label:portrait.label,desc:portrait.description,
        branches:[
          {id:portrait.id+'-base',label:'卡片底座',sceneId:portrait.id,desc:'插槽固定卡片的升起位置。'},
          {id:portrait.id+'-image',label:'图片内容',sceneId:portrait.id,desc:portrait.description},
          {id:portrait.id+'-reveal',label:'展开动画',sceneId:portrait.id,desc:'卡片沿 Y 轴升起，两层衬卡逐步错开。'}
        ]
      }))
    ]
  }
];

CONTENT_OBJECTS.push({
  id:'panel-motions',icon:'02',label:'卡片与面板动画',meta:'九种动画演示',kind:'motion',focus:'motionPanel',
  desc:'选择一项动画，观察卡片或面板如何改变布局、形态和内容。',
  children:PANEL_MOTIONS.map(([motion,label,meta,desc])=>({id:'motion-'+motion,motion,label,meta,desc}))
});

CONTENT_OBJECTS.push({
  id:'holographic-space',icon:'03',label:'全息空间展示',meta:'内凹弧形屏 · 平面网页',kind:'holographic',focus:'holographicPanel',
  desc:'鸟瞰选择内容，地面视角观察内容抬升与粒子汇聚，平视阅读弧屏或操作平面网页。',children:[]
});

const BOOK_CHAPTER_ITEMS=[
  ['book-apple','01 苹果的落下','h = ½gt²','调节释放高度，观察自由落体在后半程经过的距离。',0],
  ['book-cart','02 推一辆小车','F = ma','改变推力大小，比较相同时间内小车前进的距离。',1],
  ['book-spring','03 弹簧的伸长','F = kx','增减悬挂载荷，观察弹簧在弹性限度内的伸长变化。',2],
  ['book-lever','04 杠杆的平衡','τ = Fr','移动右侧砝码力臂，观察等重砝码下的杠杆倾角。',3],
  ['book-pendulum','05 摆锤的节拍','T ≈ 2π√(L/g)','调节摆线长度，比较摆锤往返摆动的节拍快慢。',4],
  ['book-elevator','06 电梯里的体重秤','N = m (g + a)','选择六种电梯运动并预测示数，播放轿厢升降验证超重与失重。',5],
  ['book-satellite','07 环绕地球','T = 2πr / v','切换演示倍速，观察卫星沿倾斜轨道环绕地球运行。',6]
];

CONTENT_OBJECTS.push({
  id:'mechanics-book',icon:'04',label:'力学立体书',meta:'七章三维纸景 · 电梯实验',kind:'mechanics-book',focus:'mechanicsBookPanel',
  desc:'翻阅七章三维立体书纸艺模型，默认呈现第六章《电梯里的体重秤》，支持预测、播放验证与多角度环视。',
  children:BOOK_CHAPTER_ITEMS.map(([id,label,meta,desc,bookPage])=>({id,label,meta,desc,bookPage}))
});

const COURSEWARE_LAYOUT = {
  panels:{
    galleryPanel:{id:'galleryPanel',x:11.15,z:.35,width:8.9,depth:8.2,title:'幻境肖像档案',center:[11.15,.2,.35]},
    motionPanel:{id:'motionPanel',x:22,z:.35,width:9,depth:6,title:'卡片与面板动画',center:[22,.2,.35]},
    holographicPanel:{id:'holographicPanel',x:37,z:.35,width:15.8,depth:7.6,title:'全息空间展示',center:[37,3.12,.35],height:5.45,radius:11.8,screenY:3.05,screenZ:-.65},
    mechanicsBookPanel:{id:'mechanicsBookPanel',x:53.5,z:.35,width:11.4,depth:7.4,title:'力学立体书',center:[53.5,1.25,.35]}
  },
  chapterAxis:{id:'chapterAxis',startX:6.3,endX:59.5,z:-5,lineY:.23,nodeY:.27,labelY:.78,labelZOffset:-.1,arrowY:.35,center:[32.9,.25,-5]},
  modules:{},
  cards:Object.fromEntries(PORTRAITS.map(portrait=>[portrait.id,{
    ...portrait,z:.55,center:[portrait.x,2,.55]
  }]))
};
const COURSEWARE_CAMERA={initial:{target:[32.3,.25,.35],azimuth:0,elevation:88,distance:68,fov:42,mode:'bird'}};
global.SPATIAL_COURSEWARE_CONFIG={
 schemaVersion:1,configVersion:'1.1.0',
 meta:{id:'audio-input-and-model-capabilities',title:'空间可视化交互式课件',description:'包含幻境肖像档案、卡片与面板动画、全息空间展示与力学立体书。',language:'zh-CN'},
 initialState:{activeChapter:0,storyMode:'browse',activeContentParent:'model-gallery',activeContentChild:null,activeContentBranch:null,activeRelationExample:null,expandedContentParents:['model-gallery'],expandedContentChildren:[]},
 camera:COURSEWARE_CAMERA,layout:COURSEWARE_LAYOUT,chapters:STORY_CHAPTERS,relationExamples:{},contentObjects:CONTENT_OBJECTS,relationGraph:{},relationLayouts:{}
};
})(window);
