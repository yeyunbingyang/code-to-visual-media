/* Spatial Canvas Engine · Courseware Data | Schema v1 */
(function(global){
'use strict';
const SIGNAL_COMPOSITION_BOARD={id:'signalCompositionPanel',x:70,z:.35,width:15.6,depth:10,
  title:'空间面板组合模板',center:[70,.2,.35]};
const STORY_CHAPTERS=[
    {part:'PART 01 / INPUT',title:'声音输入与问题',body:'声音很重要，但当前文本模型无法直接读取声音。先从输入端观察问题。',focus:'audioPanel',target:[-1.55,.25,.35],view:'ground',distance:24,fov:38},
    {part:'PART 02 / BLOCK',title:'音频信号被阻断',body:'信号链路在进入模型之前中断，声音无法沿当前路径传递。',focus:'barrier',target:[.05,1.0,.25],view:'front',distance:9.5,fov:34},
    {part:'PART 03 / MODEL',title:'LLM 的能力边界',body:'观察模型模块，理解文本输入与音频输入之间的能力边界。',focus:'llm',target:[4.1,.9,.25],view:'front',distance:10.5,fov:34},
    {part:'PART 04 / EXPLORE',title:'空间资料与模型展示',body:'进入资料展示区域，展开图片卡片，补充外部知识与视觉材料。',focus:'galleryPanel',target:[11.15,.25,.35],view:'ground',distance:19,fov:38},
    {part:'PART 05 / NAVIGATION',title:'彩色空间导航',body:'沿实线依次查看产品概览、功能路径和数据结果。虚线通往方案对比分支。',focus:'colorNavPanel',target:[35.6,.25,.35],distance:27},
    {part:'PART 06 / MULTIMEDIA',title:'多媒体技术演示',body:'对照代码、实录视频和演示数据，观察三路信号如何汇聚。',focus:'multimediaPanel',target:[51.8,.25,.35],distance:29},
    {part:'PART 07 / COMPOSITION',title:SIGNAL_COMPOSITION_BOARD.title,body:'从标题卡进入信号流程，查看演示证据，再核对汇聚结果。',
      focus:SIGNAL_COMPOSITION_BOARD.id,target:SIGNAL_COMPOSITION_BOARD.center,distance:30}
  ];
const RELATION_EXAMPLES={
    serial:{id:'serial',label:'串联组合',meta:'SEQUENTIAL / A → B → C',sourceLabel:'声音输入组件',targetLabel:'信号阻断组件 → LLM 模型组件',direction:'→ 单向顺序传递',kind:'SERIAL · 顺序流程',lineStyle:'实线 + 方向箭头',desc:'多个内容对象按照先后顺序连接，前一个对象的输出进入下一个对象。适合解释流程、步骤和因果链。',focus:'speaker',target:[-.3,1.2,.25],distance:18,points:['声音输入 → 信号阻断 → LLM 模型，形成单一路径。','实线与箭头共同表达方向和先后顺序。','适合流程讲解、处理管线和阶段递进。']},
    branch:{id:'branch',label:'分支组合',meta:'ONE-TO-MANY / PARENT → CHILDREN',sourceLabel:'音频输入链路（父级）',targetLabel:'声音输入 / 信号阻断 / LLM 模型',direction:'↗ 一对多分支',kind:'BRANCH · 父子组成',lineStyle:'分叉实线 + 箭头',desc:'一个父级内容对象向多个子对象分支展开。父级负责总览，子对象分别承担不同知识点或组件说明。',focus:'audioPanel',target:[-.8,1.15,.1],distance:20,points:['一个父对象作为分支起点。','每条分支指向一个独立子对象或组件。','适合概念拆解、模块组成和多分支知识讲解。']},
    parallel:{id:'parallel',label:'并联组合',meta:'PARALLEL / MULTIPLE OBJECTS',sourceLabel:'模型资料展示（父级）',targetLabel:'Claude 图片卡片 / Gemini 图片卡片',direction:'⇉ 多条独立并行路径',kind:'PARALLEL · 同级并列',lineStyle:'独立实线 + 箭头',desc:'多个同级内容对象并列展示，各自拥有独立内容与讲解入口。它们不必按顺序依次经过。',focus:'galleryPanel',target:[11.1,1.2,.4],distance:18,points:['Claude 与 Gemini 作为同级子对象并列展示。','每条路径独立指向自己的内容卡片。','适合方案对比、多模型展示和并行模块说明。']},
    dependency:{id:'dependency',label:'依赖关联',meta:'DEPENDENCY / DASHED LINK',sourceLabel:'问题知识面板',targetLabel:'LLM 模型能力说明',direction:'┄ 非流程型关联',kind:'DEPENDENCY · 说明依赖',lineStyle:'虚线 + 关系标签',desc:'使用虚线表达说明、引用或依赖关系。它与顺序流程不同，不代表对象之间一定发生数据传递。',focus:'llm',target:[1.1,1.0,.2],distance:20,points:['知识面板与模型对象之间建立说明关联。','虚线用于区别主流程的实线连接。','适合补充说明、引用、约束和依赖关系。']},
    cross:{id:'cross',label:'交叉关联',meta:'CROSS-LINK / MANY-TO-MANY',sourceLabel:'音频输入链路',targetLabel:'模型资料展示及其子对象',direction:'⤢ 跨父级引用',kind:'CROSS-LINK · 交叉引用',lineStyle:'跨区域虚线 + 标签',desc:'不同内容对象之间建立跨层级的交叉引用。它可以连接非相邻对象，但需要通过颜色、线型和标签避免关系混淆。',focus:'llm',target:[3.4,1.1,.2],distance:22,points:['连接跨区域、跨父对象的内容节点。','使用虚线或不同颜色区分交叉引用。','适合知识关联、概念映射和多对象引用。']}
  };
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
      id:'audio-flow',icon:'01',label:'音频输入链路',meta:'SPECIAL COURSEWARE PAGE',kind:'page',focus:'audioPanel',chapter:0,
      desc:'以“声音输入为什么无法进入 LLM”为主题的特殊课件讲解页。页面由知识面板、声音组件、信号阻断组件和模型组件共同组成。',
      points:['父级对象：音频输入链路，负责呈现完整问题与讲解路径。','子对象：声音输入、信号阻断、LLM 模型和问题知识面板。','分支对象：声源、波形、信号接口、模型输入与能力边界。','讲解顺序：先看整体，再进入组件，最后查看组件内部的子对象分支。'],
      children:[
        {id:'speaker',sceneId:'speaker',icon:'◉',label:'声音输入组件',meta:'3D COMPONENT',desc:'由声源实体、顶部声波指示器和多层声波弧线组成，用于解释声音如何产生并向外传播。',points:['声源实体：表达声音从哪里产生。','声波环：用可视化结构标记声源。','声波弧线：持续脉冲，表现传播过程。'],branches:[
          {id:'speaker-source',label:'声源实体',desc:'白色实体模块是声音输入的起点，顶部结构作为声源标识。',points:['实体负责承载声源位置。','顶部圆环与中心点构成声源标记。'],sceneId:'speaker'},
          {id:'speaker-wave',label:'声波传播',desc:'多条弧形管线围绕声源展开，通过持续缩放形成声波传播的视觉提示。',points:['多层弧线表达波形层次。','周期缩放表现声波脉冲。'],sceneId:'speaker'},
          {id:'speaker-signal',label:'输入信号',desc:'从声源出发的输入信号是后续链路的起点，连线方向表示信号准备进入下一处理节点。',points:['输入信号从声源发出。','后续连接到信号处理或阻断节点。'],sceneId:'speaker'}
        ]},
        {id:'barrier',sceneId:'barrier',icon:'▰',label:'信号阻断组件',meta:'3D COMPONENT',desc:'红色竖向模块与叉号标识构成阻断组件，说明当前示例中的音频信号无法进入文本模型。',points:['红色几何体：表达阻断节点。','叉号标识：明确表示当前路径被阻断。','底部文字：说明音频无法输入。'],branches:[
          {id:'barrier-body',label:'阻断实体',desc:'红色竖向几何体作为信号链路中的阻断实体。',points:['使用独立颜色从其他组件中区分。','在空间上放置于声音输入与模型之间。'],sceneId:'barrier'},
          {id:'barrier-state',label:'阻断状态',desc:'叉号标识表示信号不能继续沿当前路径进入模型。',points:['状态标记用于表达限制。','阻断状态不是一个可继续传输的处理节点。'],sceneId:'barrier'},
          {id:'barrier-impact',label:'影响范围',desc:'阻断发生在模型入口之前，因此会影响后续模型是否能够接收音频。',points:['影响下游模型输入。','可通过串联关系查看其前后节点。'],sceneId:'barrier'}
        ]},
        {id:'llm',sceneId:'llm',icon:'▣',label:'LLM 模型组件',meta:'3D COMPONENT',desc:'黑色立体模块代表文本模型，顶部标识和能力说明用于讲解模型的输入边界。',points:['模型主体：黑色立体几何体。','顶部标签：显示 LLM 标识。','能力说明：展示当前示例中的音频输入限制。'],branches:[
          {id:'llm-body',label:'模型主体',desc:'黑色立体方块是模型的空间主体，作为输入链路的下游对象。',points:['模型主体承载输入与处理概念。','空间位置用于表达它处于阻断节点之后。'],sceneId:'llm'},
          {id:'llm-input',label:'输入接口',desc:'输入接口说明模型接收内容的入口类型，当前示例强调文本输入与音频输入之间的差异。',points:['区分文本输入与音频输入。','与前置阻断节点建立流程关系。'],sceneId:'llm'},
          {id:'llm-limit',label:'能力边界',desc:'能力边界分支解释模型当前无法直接读取声音的限制。',points:['说明模型能力的适用范围。','将输入限制与上游信号阻断联系起来。'],sceneId:'llm'}
        ]},
        {id:'audioPanel',sceneId:'audioPanel',icon:'▤',label:'问题知识面板',meta:'GROUND PANEL',desc:'水平知识面板承载主题标题和问题说明，是整个音频输入链路内容对象的总览入口。',points:['主题标题：快速说明课件讲解的问题。','空间面板：为相关 3D 组件提供共同的展示区域。','章节主轴：辅助表达讲解顺序。'],branches:[
          {id:'audio-problem',label:'问题定义',desc:'明确当前课件要回答的问题：声音输入与文本模型之间存在什么限制。',points:['先定义要解释的问题。','避免在总览页直接堆叠过多细节。'],sceneId:'audioPanel'},
          {id:'audio-summary',label:'讲解摘要',desc:'将声音输入、信号阻断和模型能力边界汇总为一条可观察的讲解路径。',points:['汇总父对象包含的子对象。','为后续组件分支提供入口。'],sceneId:'audioPanel'}
        ]}
      ]
    },
    {
      id:'model-gallery',icon:'02',label:'模型资料展示',meta:'SPECIAL COURSEWARE PAGE',kind:'page',focus:'galleryPanel',chapter:3,
      desc:'由资料展示面板、Claude 图片卡片和 Gemini 图片卡片组成的并列展示课件页，用于说明多个内容对象如何共享一个父级展示区域。',
      points:['父级对象：模型资料展示。','子对象：资料展示区、Claude 卡片和 Gemini 卡片。','分支：卡片容器、图片内容、模型标识和展开状态。','多个同级对象可以独立选择，也可以作为并联组合示例。'],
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
    },
    {
      id:'composition-examples',icon:'03',label:'对象组合与连线',meta:'RELATION PATTERN LIBRARY',kind:'relations',focus:'audioPanel',defaultRelation:'serial',
      desc:'通过三维连线展示不同内容对象之间的组织方式。选择不同关系示例，可切换实际的空间连接线、箭头、标签和对应讲解。',
      points:['串联组合：A → B → C，表达先后顺序。','分支组合：一个父对象连接多个子对象。','并联组合：多个同级对象并列展示。','依赖关联：虚线表达说明、引用或依赖。','交叉关联：跨区域内容对象之间的引用关系。'],
      children:[
        {id:'relation-serial',relation:'serial',icon:'→',label:'串联组合',meta:'A → B → C',desc:RELATION_EXAMPLES.serial.desc,points:RELATION_EXAMPLES.serial.points},
        {id:'relation-branch',relation:'branch',icon:'⑂',label:'分支组合',meta:'PARENT → CHILDREN',desc:RELATION_EXAMPLES.branch.desc,points:RELATION_EXAMPLES.branch.points},
        {id:'relation-parallel',relation:'parallel',icon:'Ⅱ',label:'并联组合',meta:'PARALLEL OBJECTS',desc:RELATION_EXAMPLES.parallel.desc,points:RELATION_EXAMPLES.parallel.points},
        {id:'relation-dependency',relation:'dependency',icon:'┄',label:'依赖关联',meta:'DASHED DEPENDENCY',desc:RELATION_EXAMPLES.dependency.desc,points:RELATION_EXAMPLES.dependency.points},
        {id:'relation-cross',relation:'cross',icon:'⌘',label:'交叉关联',meta:'CROSS-LINK',desc:RELATION_EXAMPLES.cross.desc,points:RELATION_EXAMPLES.cross.points}
      ]
    }
  ];
const RELATION_GRAPH={
    serial:[
      {id:'serial-speaker-barrier',relationId:'serial',source:'speaker',target:'barrier',label:'声音输入 → 信号阻断',explanation:'先定位声音输入组件，再沿主流程到达信号阻断组件。箭头表示这条链路具有明确的先后方向。'},
      {id:'serial-barrier-llm',relationId:'serial',source:'barrier',target:'llm',label:'信号阻断 → LLM 模型',explanation:'第二段连接从阻断节点指向模型入口，说明上游阻断会影响下游模型是否能够接收音频。'}
    ],
    branch:[
      {id:'branch-audio-speaker',relationId:'branch',source:'audioPanel',target:'speaker',label:'父级 → 声音输入',explanation:'父级音频输入链路向声音输入组件展开第一个子对象分支。'},
      {id:'branch-audio-barrier',relationId:'branch',source:'audioPanel',target:'barrier',label:'父级 → 信号阻断',explanation:'同一个父级对象继续展开信号阻断组件，展示第二个组成部分。'},
      {id:'branch-audio-llm',relationId:'branch',source:'audioPanel',target:'llm',label:'父级 → LLM 模型',explanation:'第三条分支指向 LLM 模型组件。多个子对象共同组成一个完整的特殊课件讲解页。'}
    ],
    parallel:[
      {id:'parallel-gallery-claude',relationId:'parallel',source:'galleryPanel',target:'claudePedestal',label:'展示区域 → Claude 卡片',explanation:'资料展示区域包含 Claude 卡片。它拥有独立的底座、图片内容和展开状态。'},
      {id:'parallel-gallery-gemini',relationId:'parallel',source:'galleryPanel',target:'geminiPedestal',label:'展示区域 → Gemini 卡片',explanation:'同一个展示区域还包含 Gemini 卡片。两个卡片是同级对象，可以分别展开和讲解。'}
    ],
    dependency:[
      {id:'dependency-audio-llm',relationId:'dependency',source:'audioPanel',target:'llm',label:'问题面板 ┄ LLM 能力边界',explanation:'问题知识面板与 LLM 能力说明之间存在解释和依赖关系。虚线不表示实际的数据传输。'}
    ],
    cross:[
      {id:'cross-speaker-claude',relationId:'cross',source:'speaker',target:'claudePedestal',label:'声音输入 ↗ Claude 资料',explanation:'声音输入组件跨越父级内容对象，关联到 Claude 资料卡片，形成跨区域知识引用。'},
      {id:'cross-barrier-gemini',relationId:'cross',source:'barrier',target:'geminiPedestal',label:'信号阻断 ↗ Gemini 资料',explanation:'信号阻断组件关联到 Gemini 资料卡片，展示另一条跨对象引用路径。'}
    ]
  };
// 末尾追加动画面板，保留现有内容对象的顺序。
CONTENT_OBJECTS.push({
  id:'panel-motions',icon:'04',label:'卡片与面板动画',meta:'九种动画演示',kind:'motion',focus:'motionPanel',
  desc:'选择一项动画，观察卡片或面板如何改变布局、形态和内容。',
  children:PANEL_MOTIONS.map(([motion,label,meta,desc])=>({id:'motion-'+motion,motion,label,meta,desc}))
});

const COLOR_NAVIGATION={
  start:'color-overview',
  tiles:[
    {id:'color-overview',label:'产品概览',desc:'访客登记台用一个入口收集到访信息，并让前台及时收到通知。',points:['访客扫码开始登记。','确认后向接待人发送到访通知。'],kind:'cards',x:-4.85,z:1.25,color:'#f3a491'},
    {id:'color-path',label:'功能路径',desc:'从提交登记到发出到访通知，共有三个步骤。',points:['扫码填写。','核对并提交。','通知接待人。'],kind:'steps',x:0,z:1.25,color:'#80cdbd'},
    {id:'color-compare',label:'方案对比',desc:'对照人工登记与自助登记。两种方案都保留前台接管入口。',points:['人工登记适合临时或复杂来访。','自助登记适合有预约的常规来访。'],kind:'compare',x:0,z:-1.65,color:'#c5b6ef'},
    {id:'color-results',label:'数据结果',desc:'示例柱图表示三个时段的登记量。数值为演示数据。',points:['上午 18 次。','午间 27 次。','下午 40 次。'],kind:'bars',x:4.85,z:1.25,color:'#9ac9ee'}
  ],
  links:[
    {from:'color-overview',to:'color-path',kind:'main'},
    {from:'color-path',to:'color-results',kind:'main'},
    {from:'color-path',to:'color-compare',kind:'branch'}
  ]
};
CONTENT_OBJECTS.push({
  id:'color-navigation',icon:'05',label:'彩色空间导航',meta:'三步主线 · 一个分支',kind:'color-navigation',focus:'colorNavPanel',
  desc:'点击彩色面板查看访客登记示例。实线表示讲解顺序，虚线表示可选分支。',
  children:COLOR_NAVIGATION.tiles.map(tile=>({
    id:tile.id,sceneId:tile.id,label:tile.label,desc:tile.desc,points:tile.points,
    meta:tile.kind==='compare'?'可选分支':'讲解主线',icon:'●'
  }))
});

CONTENT_OBJECTS.push({
  id:'multimedia-demo',icon:'06',label:'多媒体技术演示',meta:'代码 · 视频 · 数据',kind:'multimedia',focus:'multimediaPanel',
  desc:'对照发出、等待与合流的实现代码和实际运行画面。',
  points:['播放或拖动视频时，代码与指标同步。','数据来自当前课件的信号演示。'],children:[]
});

CONTENT_OBJECTS.push({
  id:'signal-composition',icon:'07',label:SIGNAL_COMPOSITION_BOARD.title,meta:'标题 · 流程 · 结果',
  kind:'composition',focus:SIGNAL_COMPOSITION_BOARD.id,
  desc:'从一张标题卡展开完整讲解，在信号流程中查看代码和实录，再核对数据结果。',
  composition:{
    title:'三路信号汇聚',
    summary:'一路信号发往三个分支。等最后一路到达，再一起汇聚到结果节点。',
    signal:{
      source:'输入信号',result:'汇聚结果',
      routes:[
        {label:'功能路径',sendAt:0,arriveAt:580},
        {label:'方案对比',sendAt:390,arriveAt:970},
        {label:'核验',sendAt:780,arriveAt:1360}
      ],
      mergeAt:1660,completeAt:2600,
      conclusion:'全部分支到达后才开始汇聚。结果节点收到所有分支的信号，本次演示完成。'
    }
  },
  children:[{
    id:'signal-composition-flow',label:'信号流程',meta:'分发 → 等待 → 汇聚',
    desc:'观察各路信号怎样先后到达，以及什么时候可以开始汇聚。',
    components:[
      {id:'flow',type:'flow'},
      {id:'steps',type:'steps',items:['依次发出','等待全部到达','向结果汇聚']}
    ],
    motions:[
      {type:'expand',target:'panel'},
      {type:'stagger',target:'steps'},
      {type:'transmit',target:'flow'}
    ],
    branches:[{
      id:'signal-composition-evidence',label:'代码与实录',desc:'对照课件录屏，查看分发与汇聚的时间条件。',
      components:[
        {id:'implementation',type:'code',title:'关键代码',code:`signal.outgoing.forEach((r, i) =>
  updateRoute(r, i * 390, 580));
signal.incoming.forEach(r =>
  updateRoute(r, 1660, 940));`},
        {id:'recording',type:'video',title:'课件实录',src:'./assets/multimedia/signal-demo.mp4',
          poster:'./assets/multimedia/signal-poster.webp'}
      ]
    }]
  },{
    id:'signal-composition-results',label:'数据结果',meta:'计数 · 汇聚状态',
    desc:'核对已发出、已到达和最终汇聚状态。',
    components:[{id:'results',type:'bars'}],
    motions:[{type:'fill',target:'results'},{type:'highlight',target:'results'}]
  }]
});

const COURSEWARE_LAYOUT = {
  panels:{
    audioPanel:{id:'audioPanel',x:-1.55,z:.35,width:15.4,depth:8.2,title:'好音效很重要 · 但 LLM 无法读取声音',center:[-1.55,.2,.35]},
    galleryPanel:{id:'galleryPanel',x:11.15,z:.35,width:8.9,depth:8.2,title:'空间卡片 · 点击底座展开',center:[11.15,.2,.35]},
    motionPanel:{id:'motionPanel',x:22,z:.35,width:9,depth:6,title:'卡片与面板动画',center:[22,.2,.35]},
    colorNavPanel:{id:'colorNavPanel',x:35.6,z:.35,width:15,depth:8,title:'彩色空间导航',center:[35.6,.2,.35]},
    multimediaPanel:{id:'multimediaPanel',x:51.8,z:.35,width:14,depth:8.7,title:'多媒体技术演示',center:[51.8,.2,.35]},
    [SIGNAL_COMPOSITION_BOARD.id]:SIGNAL_COMPOSITION_BOARD
  },
  colorNavigation:COLOR_NAVIGATION,
  chapterAxis:{id:'chapterAxis',startX:-10.8,endX:16.2,z:-5,lineY:.23,nodeY:.27,tickLength:.95,labelY:.78,labelZOffset:-.1,arrowY:.35,chapterXs:[-8.5,-1.2,7,14.4],center:[2,.25,-5]},
  modules:{
    speaker:{id:'speaker',position:[-5.5,.19,.25],center:[-5.5,.95,.25],labelOffset:[0,1.48,0]},
    barrier:{id:'barrier',position:[.05,.19,.25],center:[.05,1.1,.25]},
    llm:{id:'llm',position:[4.1,.19,.25],center:[4.1,.9,.25]}
  },
  signalPath:{startOffsetX:.5,endOffsetX:-1.25,y:.235,labelY:.58,labelZOffset:0,groundLabelZOffset:2.6,labelOffsetX:.02},
  cards:{
    claude:{id:'claudePedestal',x:9.25,z:.55,label:'CLAUDE',tag:'T0',accent:'#268e7d',center:[9.25,2,.55]},
    gemini:{id:'geminiPedestal',x:13,z:.55,label:'GEMINI 4',tag:'T1',accent:'#7469a4',center:[13,2,.55]}
  }
};
const RELATION_LAYOUTS={
  serial:{motion:{mode:'sequential'},paths:[
    {edgeId:'serial-speaker-barrier',points:[[-5.5,.95,.25],[-4.2,2.05,.25],[-2,2.05,.25],[-.5,1.2,.25],[.05,1.1,.25]],color:0x218f80,label:'01 输入 → 阻断',labelPosition:[-2.55,2.82,.25],directed:true},
    {edgeId:'serial-barrier-llm',points:[[.05,1.1,.25],[1.2,2.2,.25],[2.7,2.2,.25],[3.6,1.25,.25],[4.1,.9,.25]],color:0x218f80,label:'02 阻断 → 模型',labelPosition:[1.55,2.98,.25],directed:true}
  ]},
  branch:{
    motion:{mode:'simultaneous'},
    hub:{position:[-1.55,2.82,-1.45],color:0x7469a4},
    paths:[
      {edgeId:'branch-audio-speaker',points:[[-1.55,2.82,-1.45],[-3.1,2.55,-1.1],[-4.4,2,-.45],[-5.5,.95,.25]],color:0x7469a4,label:'声音输入组件',labelPosition:[-4,2.95,-1],directed:true},
      {edgeId:'branch-audio-barrier',points:[[-1.55,2.82,-1.45],[-.7,2.7,-.65],[-.2,2.45,-.1],[.05,1.1,.25]],color:0x7469a4,label:'信号阻断组件',labelPosition:[-.1,3,-.7],directed:true},
      {edgeId:'branch-audio-llm',points:[[-1.55,2.82,-1.45],[.3,2.8,-1.1],[2.5,2.5,-.5],[4.1,.9,.25]],color:0x7469a4,label:'LLM 模型组件',labelPosition:[2.4,3.05,-.9],directed:true}
    ],
    annotations:[{text:'父对象 → 多个子对象',position:[-1.55,3.48,-1.45],options:{w:3.5,h:.44,fontSize:46,color:'#5d568a'}}]
  },
  parallel:{
    paths:[
      {edgeId:'parallel-gallery-claude',points:[[8.2,1.25,-.8],[8.55,1.65,-.1],[9.25,2,.55]],color:0x3b82a1,label:'并行路径 A · Claude',labelPosition:[9,2.85,-.35],directed:true},
      {edgeId:'parallel-gallery-gemini',points:[[11.95,1.25,-.8],[12.35,1.65,-.1],[13,2,.55]],color:0x3b82a1,label:'并行路径 B · Gemini',labelPosition:[13,2.85,-.35],directed:true}
    ],
    annotations:[{text:'并联 · 同级对象独立展示',position:[11.1,3.65,-1.35],options:{w:4,h:.44,fontSize:44,color:'#346d86'}}]
  },
  dependency:{paths:[
    {edgeId:'dependency-audio-llm',points:[[-1.55,.45,1.6],[-.1,1.75,1.6],[2,1.9,1.6],[4.1,1,.25]],color:0x9b7b45,label:'虚线 · 说明 / 依赖',labelPosition:[1.25,2.9,1.6],dashed:true,directed:false}
  ]},
  cross:{paths:[
    {edgeId:'cross-speaker-claude',points:[[-5.5,.95,.25],[-2.1,2.65,1.6],[4,2.75,1.5],[9.25,2,.55]],color:0x8a6da8,label:'跨父对象引用',labelPosition:[2,3.2,1.65],dashed:true,directed:false},
    {edgeId:'cross-barrier-gemini',points:[[.05,1.1,.25],[2.8,2.95,-.6],[8,2.95,-.6],[13,2,.55]],color:0xd16b55,label:'交叉关联',labelPosition:[8,3.45,-.55],dashed:true,directed:false}
  ]}
};
const COURSEWARE_CAMERA={initial:{target:[9.5,.25,.1],azimuth:0,elevation:88,distance:48,fov:42,mode:'bird'}};
global.SPATIAL_COURSEWARE_CONFIG={
 schemaVersion:1,configVersion:'1.0.0',
 meta:{id:'audio-input-and-model-capabilities',title:'音频输入与模型能力边界',description:'以音频输入、信号阻断、LLM 能力边界和模型资料展示为例的空间课件。',language:'zh-CN'},
 initialState:{activeChapter:0,storyMode:'browse',activeContentParent:'audio-flow',activeContentChild:null,activeContentBranch:null,activeRelationExample:null,expandedContentParents:['audio-flow'],expandedContentChildren:['speaker']},
 camera:COURSEWARE_CAMERA,layout:COURSEWARE_LAYOUT,chapters:STORY_CHAPTERS,relationExamples:RELATION_EXAMPLES,contentObjects:CONTENT_OBJECTS,relationGraph:RELATION_GRAPH,relationLayouts:RELATION_LAYOUTS
};
})(window);
