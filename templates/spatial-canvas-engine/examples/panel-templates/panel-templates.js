// 替换这里的示例文案和数据即可复用版式。at 对应从 0 开始的讲解步骤。
const panelTemplates=[
  {
    id:'chapter',name:'章节地图',note:'沿主轴浏览章节，每个节点下面保留摘要，点开查看该段的讲解内容。',
    layout:'route',steps:['总览章节路线','定位到案例，保留前后章节','定位到练习'],
    boards:[{title:'把一份调研写成决策建议',columns:3,slots:[
      {title:'提出问题',text:'明确谁要用这份结论、需要决定什么。',detail:'交付物是一句清楚的问题和一条可验证的判断标准。'},
      {title:'对照证据',text:'把现状、基准和差异放在同一页。',at:1,detail:'用同一口径列出两组案例，逐项标注证据和出处。'},
      {title:'练习与回顾',text:'写一条建议，并说明采纳条件。',at:2,detail:'请读者先写出建议，再回到上一个面板复查证据。'}
    ]}]
  },
  {
    id:'comparison',name:'双栏对照',note:'两列使用相同的阅读顺序。遇到小字或复杂图形，可以单独放大一个案例。',
    steps:['先看基准案例','加入改进案例','给出两列共用的结论'],
    boards:[{title:'哪种状态反馈更清楚？',columns:2,slots:[
      {title:'基准',sample:'已完成',text:'只说明任务结束。',detail:'用户需要自行打开记录，才能知道成功了多少条、有没有失败项。'},
      {title:'改进',sample:'成功 18 条 · 待处理 2 条',text:'说明结果并给出下一步。',at:1,detail:'让待处理数量可见，再提供一条通往失败记录的入口。'}
    ],takeaway:{at:2,text:'用相同的指标比较两例。此处的指标是用户能否判断下一步。'}}]
  },
  {
    id:'gallery',name:'并列展示',note:'预先分好栏目，组件依讲解顺序出现，位置始终与自己的说明对应。',
    steps:['第一件作品占据第一列','第二件作品进入相邻预留位','展示第三件并完成比较'],
    boards:[{title:'邀请函版式选型',columns:3,slots:[
      {title:'文字型',sample:'专题分享会',text:'标题、时间、地点按阅读顺序排列。',detail:'适合议程明确、信息需要快速扫读的活动。'},
      {title:'图像型',sample:'以主视觉定调',text:'一幅核心图像配短标题。',at:1,detail:'适合创意活动。日期与报名信息应保留独立位置。'},
      {title:'日程型',sample:'14:00 开场 · 14:30 分享',text:'从上到下展示关键时间点。',at:2,detail:'适合多环节活动，重点是让参加者知道每个时段会发生什么。'}
    ]}]
  },
  {
    id:'metrics',name:'同刻度指标',note:'每列用同一组指标和同一刻度，柱条尺寸用来表达数据，标题始终固定。',
    steps:['显示原方案的两项指标','加入新版供比较','加入目标值作为参照'],
    boards:[{title:'登记流程的可用性',text:'模拟数据，满分 100。',columns:3,slots:[
      {title:'原方案',metrics:[['完成率',62],['信息准确率',81]]},
      {title:'精简版',at:1,metrics:[['完成率',79],['信息准确率',86]]},
      {title:'目标',at:2,metrics:[['完成率',90],['信息准确率',92]]}
    ]}]
  },
  {
    id:'branch',name:'问题到双分支',note:'上板解释限制，下板并列比较两条路径。共同结论放在两列下面。',
    steps:['解释限制','展开自动处理分支','展开人工核验分支','给出取舍原则'],
    boards:[
      {title:'如何处理来源不一致的表格？',columns:2,slots:[
        {title:'输入',text:'两份表格的日期格式与名称规则不同。'},
        {title:'限制',text:'部分记录缺少能唯一匹配的字段。'}
      ]},
      {title:'两条处理路径',link:'从限制进入处理方案',columns:2,slots:[
        {title:'规则清洗',at:1,text:'先统一日期、名称和空值，再对稳定字段做批量匹配。'},
        {title:'人工核验',at:2,text:'集中检查候选重复、缺失字段和规则难以判断的记录。'}
      ],takeaway:{at:3,text:'稳定规则交给批处理，有歧义的记录进入人工复查。'}}
    ]
  },
  {
    id:'sequence',name:'分步填充',note:'进入时先看到完整流程骨架。每一步只填充一个已经分好的区域。',
    steps:['查看版面与流程骨架','补充准备项','补充执行项','补充验收项'],
    boards:[{title:'交付一个可用的原型',columns:3,slots:[
      {title:'准备材料',at:1,sample:'输入 · 需求清单',text:'确定用户路径和输入限制。'},
      {title:'运行演示',at:2,sample:'动作 · 走完主路径',text:'验证正常、空白和失败三种状态。'},
      {title:'确认结果',at:3,sample:'输出 · 可复核样例',text:'记录完成标准，保留用于复查的输入。'}
    ]}]
  }
];

const byId=id=>document.getElementById(id);
const navigation=byId('examples');
const canvas=byId('canvas');
const dialog=byId('detail');
let selected=panelTemplates[0],currentStep=0;

function element(tag,text,className){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(className)node.className=className;
  return node;
}

function openDetail(slot){
  byId('detailTitle').textContent=slot.title;
  const content=byId('detailContent');
  content.replaceChildren();
  if(slot.sample)content.append(element('div',slot.sample,'sample'));
  content.append(element('p',slot.detail));
  dialog.showModal();
}

function renderSlot(slot){
  const root=element('section',null,'slot');
  const at=slot.at??0;
  const pending=at>currentStep;
  root.dataset.state=pending?'pending':at===currentStep?'current':'ready';
  root.append(element('h3',slot.title));
  const content=element('div',null,'slot-content');
  content.inert=pending;
  if(slot.sample)content.append(element('div',slot.sample,'sample'));
  if(slot.text)content.append(element('p',slot.text));
  if(slot.metrics){
    const bars=element('div',null,'bars');
    for(const [label,value] of slot.metrics){
      const row=element('label',label+' '+value);
      const meter=element('meter');
      meter.min=0;
      meter.max=100;
      meter.value=value;
      row.append(meter);
      bars.append(row);
    }
    content.append(bars);
  }
  if(slot.detail){
    const button=element('button','查看详情');
    button.type='button';
    button.setAttribute('aria-label','查看'+slot.title+'详情');
    button.onclick=()=>openDetail(slot);
    content.append(button);
  }
  root.append(content);
  return root;
}

function renderBoard(board){
  const panel=element('article',null,'board');
  panel.append(element('h2',board.title));
  if(board.text)panel.append(element('p',board.text));
  const layout=element('div',null,'layout');
  layout.style.setProperty('--columns',board.columns);
  layout.append(...board.slots.map(renderSlot));
  panel.append(layout);
  if(board.takeaway){
    const takeaway=element('p',board.takeaway.text,'takeaway');
    if(board.takeaway.at>currentStep)takeaway.dataset.state='pending';
    panel.append(takeaway);
  }
  return panel;
}

function render(){
  byId('templateTitle').textContent=selected.name;
  byId('templateNote').textContent=selected.note;
  canvas.classList.toggle('route',selected.layout==='route');
  canvas.replaceChildren();
  for(const board of selected.boards){
    if(board.link)canvas.append(element('div',board.link,'branch-link'));
    canvas.append(renderBoard(board));
  }
  byId('step').textContent=(currentStep+1)+' / '+selected.steps.length+' · '+selected.steps[currentStep];
  byId('prev').disabled=currentStep===0;
  byId('next').disabled=currentStep===selected.steps.length-1;
  for(const button of navigation.children){
    if(button.dataset.template===selected.id)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  }
}

function selectTemplate(template){
  selected=template;
  currentStep=0;
  render();
}

for(const template of panelTemplates){
  const button=element('button',template.name);
  button.type='button';
  button.dataset.template=template.id;
  button.onclick=()=>selectTemplate(template);
  navigation.append(button);
}

byId('prev').onclick=()=>{currentStep--;render();};
byId('next').onclick=()=>{currentStep++;render();};
byId('reset').onclick=()=>selectTemplate(selected);
render();
