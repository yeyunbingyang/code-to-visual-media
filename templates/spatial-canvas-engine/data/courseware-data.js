/* Spatial Canvas Engine · Courseware Data | Schema v1 */
(function(global){
'use strict';
const STORY_CHAPTERS=[
  {part:'PART 01 / EXPLORE',title:'模型资料展示',body:'进入资料展示区域，展开图片卡片。',focus:'galleryPanel',target:[11.15,.25,.35],view:'ground',distance:19,fov:38},
  {part:'PART 02 / MOTION',title:'卡片与面板动画',body:'查看卡片与面板的九种动画演示。',focus:'motionPanel',target:[22,.25,.35],distance:16},
  {part:'PART 03 / MULTIMEDIA',title:'多媒体技术演示',body:'对照代码、实录视频和演示数据，观察三路信号如何汇聚。',focus:'multimediaPanel',target:[35.4,.25,.35],distance:29}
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
const CONTENT_OBJECTS=[
    {
      id:'model-gallery',icon:'01',label:'模型资料展示',meta:'SPECIAL COURSEWARE PAGE',kind:'page',focus:'galleryPanel',chapter:0,
      desc:'由资料展示面板、Claude 图片卡片和 Gemini 图片卡片组成的并列展示课件页，用于说明多个内容对象如何共享一个父级展示区域。',
      points:['父级对象：模型资料展示。','子对象：资料展示区、Claude 卡片和 Gemini 卡片。','分支：卡片容器、图片内容、模型标识和展开状态。','多个同级对象可以独立选择和展开。'],
      children:[
        {id:'galleryPanel',sceneId:'galleryPanel',icon:'▤',label:'资料展示区域',meta:'GROUND PANEL',desc:'水平面板为多个模型资料对象提供共同的空间容器和展示范围。',points:['统一的展示区域。','容纳多个同级资料卡片。','为并列对象提供共同父级。'],branches:[
          {id:'gallery-layout',label:'展示区域',desc:'面板定义资料对象的共同展示范围。',points:['多个对象位于同一个展示区域。','父级区域不等于某一个具体资料卡片。'],sceneId:'galleryPanel'},
          {id:'gallery-group',label:'对象分组',desc:'通过共同的父级内容对象，将多个资料卡片组织为一组。',points:['同一父级下可包含多个子对象。','子对象仍然可以独立定位和讲解。'],sceneId:'galleryPanel'}
        ]},
        {id:'claudePedestal',sceneId:'claudePedestal',icon:'▧',label:'Claude 图片卡片',meta:'REVEAL COMPONENT',desc:'Claude 图片卡片由底座和竖直图片平面组成，点击底座可触发展开动画。',points:['底座：提供空间锚点。','图片平面：显示资料图像。','展开动画：从底座位置向上出现。'],branches:[
          {id:'claude-base',label:'卡片底座',desc:'底座作为卡片组件的空间锚点和点击区域。',points:['底座固定在展示面板上。','点击底座可触发展开。'],sceneId:'claudePedestal'},
          {id:'claude-image',label:'图片内容',desc:'竖直图片平面承载模型资料图像。',points:['图片内容属于卡片组件的一部分。','卡片可单独选择和聚焦。'],sceneId:'claudePedestal'},
          {id:'claude-reveal',label:'展开动画',desc:'图片卡片通过缩放与透明度变化，从底座插槽位置向上展开。',points:['由用户点击触发。','再次点击可以收回。'],sceneId:'claudePedestal'}
        ]},
        {id:'geminiPedestal',sceneId:'geminiPedestal',icon:'▧',label:'Gemini 图片卡片',meta:'REVEAL COMPONENT',desc:'Gemini 图片卡片与 Claude 卡片共享相同组件结构，但内容对象和交互状态相互独立。',points:['独立的底座与图片内容。','与 Claude 卡片处于同级关系。','可以单独展开、收回和聚焦。'],branches:[
          {id:'gemini-base',label:'卡片底座',desc:'底座提供卡片的空间锚点和点击区域。',points:['与 Claude 卡片结构一致。','拥有独立的对象 ID。'],sceneId:'geminiPedestal'},
          {id:'gemini-image',label:'图片内容',desc:'竖直图片平面承载 Gemini 模型资料图像。',points:['内容与 Claude 卡片不同。','在导航中作为同级子对象展示。'],sceneId:'geminiPedestal'},
          {id:'gemini-reveal',label:'展开动画',desc:'卡片从底座插槽位置向上展开，支持独立控制显示状态。',points:['展开状态独立保存。','再次点击底座可收回。'],sceneId:'geminiPedestal'}
        ]}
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

const COURSEWARE_LAYOUT = {
  panels:{
    galleryPanel:{id:'galleryPanel',x:11.15,z:.35,width:8.9,depth:8.2,title:'空间卡片 · 点击底座展开',center:[11.15,.2,.35]},
    motionPanel:{id:'motionPanel',x:22,z:.35,width:9,depth:6,title:'卡片与面板动画',center:[22,.2,.35]},
    multimediaPanel:{id:'multimediaPanel',x:35.4,z:.35,width:14,depth:8.7,title:'多媒体技术演示',center:[35.4,.2,.35]}
  },
  chapterAxis:{id:'chapterAxis',startX:6.3,endX:42.8,z:-5,lineY:.23,nodeY:.27,labelY:.78,labelZOffset:-.1,arrowY:.35,center:[24.55,.25,-5]},
  modules:{},
  cards:{
    claude:{id:'claudePedestal',x:9.25,z:.55,label:'CLAUDE',tag:'T0',accent:'#268e7d',center:[9.25,2,.55]},
    gemini:{id:'geminiPedestal',x:13,z:.55,label:'GEMINI 4',tag:'T1',accent:'#7469a4',center:[13,2,.55]}
  }
};
const COURSEWARE_CAMERA={initial:{target:[21,.25,.35],azimuth:0,elevation:88,distance:50,fov:42,mode:'bird'}};
global.SPATIAL_COURSEWARE_CONFIG={
 schemaVersion:1,configVersion:'1.0.0',
 meta:{id:'audio-input-and-model-capabilities',title:'模型资料与空间演示',description:'包含模型资料展示、卡片与面板动画和多媒体技术演示。',language:'zh-CN'},
 initialState:{activeChapter:0,storyMode:'browse',activeContentParent:'model-gallery',activeContentChild:null,activeContentBranch:null,activeRelationExample:null,expandedContentParents:['model-gallery'],expandedContentChildren:[]},
 camera:COURSEWARE_CAMERA,layout:COURSEWARE_LAYOUT,chapters:STORY_CHAPTERS,relationExamples:{},contentObjects:CONTENT_OBJECTS,relationGraph:{},relationLayouts:{}
};
})(window);
