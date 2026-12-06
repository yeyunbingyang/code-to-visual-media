/* Spatial Canvas Engine · Courseware Data | Schema v1 */
(function(global){
'use strict';
const STORY_CHAPTERS=[
  {part:'PART 01 / EXPLORE',title:'幻境肖像档案',body:'在同一块底板上独立展开并对照三张肖像。',focus:'galleryPanel',target:[11.15,.25,.35],view:'ground',distance:19,fov:38},
  {part:'PART 02 / MOTION',title:'卡片与面板动画',body:'查看卡片与面板的九种动画演示。',focus:'motionPanel',target:[22,.25,.35],distance:16},
  {part:'PART 03 / MULTIMEDIA',title:'多媒体技术演示',body:'对照代码、实录视频和演示数据，观察三路信号如何汇聚。',focus:'multimediaPanel',target:[35.4,.25,.35],distance:29},
  {part:'PART 04 / HOLOGRAPHIC',title:'全息空间展示',body:'平视内凹弧形屏，并在平面屏中操作网页。',focus:'holographicPanel',target:[52.8,3.12,.35],view:'front'}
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
  id:'multimedia-demo',icon:'03',label:'多媒体技术演示',meta:'代码 · 视频 · 数据',kind:'multimedia',focus:'multimediaPanel',
  desc:'对照发出、等待与合流的实现代码和实际运行画面。',
  points:['播放或拖动视频时，代码与指标同步。','数据来自当前课件的信号演示。'],children:[]
});

CONTENT_OBJECTS.push({
  id:'holographic-space',icon:'04',label:'全息空间展示',meta:'内凹弧形屏 · 平面网页',kind:'holographic',focus:'holographicPanel',
  desc:'平视读取弧屏内容，切换鸟瞰观察两翼前伸的结构。平面网页可点击和滚动。',children:[]
});

const COURSEWARE_LAYOUT = {
  panels:{
    galleryPanel:{id:'galleryPanel',x:11.15,z:.35,width:8.9,depth:8.2,title:'幻境肖像档案',center:[11.15,.2,.35]},
    motionPanel:{id:'motionPanel',x:22,z:.35,width:9,depth:6,title:'卡片与面板动画',center:[22,.2,.35]},
    multimediaPanel:{id:'multimediaPanel',x:35.4,z:.35,width:14,depth:8.7,title:'多媒体技术演示',center:[35.4,.2,.35]},
    holographicPanel:{id:'holographicPanel',x:52.8,z:.35,width:15.8,depth:7.6,title:'全息空间展示',center:[52.8,3.12,.35],height:5.45,radius:11.8,screenY:3.05,screenZ:-.65}
  },
  chapterAxis:{id:'chapterAxis',startX:6.3,endX:56.4,z:-5,lineY:.23,nodeY:.27,labelY:.78,labelZOffset:-.1,arrowY:.35,center:[31.35,.25,-5]},
  modules:{},
  cards:Object.fromEntries(PORTRAITS.map(portrait=>[portrait.id,{
    ...portrait,z:.55,center:[portrait.x,2,.55]
  }]))
};
const COURSEWARE_CAMERA={initial:{target:[31.35,.25,.35],azimuth:0,elevation:88,distance:65,fov:42,mode:'bird'}};
global.SPATIAL_COURSEWARE_CONFIG={
 schemaVersion:1,configVersion:'1.0.0',
 meta:{id:'audio-input-and-model-capabilities',title:'幻境肖像与空间演示',description:'包含幻境肖像档案、卡片与面板动画、多媒体技术演示和全息空间展示。',language:'zh-CN'},
 initialState:{activeChapter:0,storyMode:'browse',activeContentParent:'model-gallery',activeContentChild:null,activeContentBranch:null,activeRelationExample:null,expandedContentParents:['model-gallery'],expandedContentChildren:[]},
 camera:COURSEWARE_CAMERA,layout:COURSEWARE_LAYOUT,chapters:STORY_CHAPTERS,relationExamples:{},contentObjects:CONTENT_OBJECTS,relationGraph:{},relationLayouts:{}
};
})(window);
