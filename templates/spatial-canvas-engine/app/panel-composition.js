const compositionComponentTypes=new Set(['steps','flow','bars','code','video']);
const compositionMotionTargets={expand:'panel',stagger:'steps',transmit:'flow',fill:'bars',highlight:null};

function validatePanelComposition(parent,layout){
  const label=parent.id;
  const errors=[];
  const validText=value=>typeof value==='string'&&value.trim().length>0;
  const validTime=value=>Number.isFinite(value)&&value>=0;
  if(!layout||layout.id!==parent.focus||![layout.x,layout.z,layout.width,layout.depth].every(Number.isFinite)||
    layout.width<=0||layout.depth<=0||!Array.isArray(layout.center)||layout.center.length!==3||!layout.center.every(Number.isFinite)){
    errors.push(label+' 的组合面板位置或尺寸无效');
  }
  const {title,summary,signal}=parent.composition||{};
  if(!validText(title)||!validText(summary))errors.push(label+' 缺少标题卡标题或摘要');
  if(!signal||![signal.source,signal.result,signal.conclusion].every(validText)||
    !validTime(signal.mergeAt)||!validTime(signal.completeAt)||signal.completeAt<=signal.mergeAt||
    !Array.isArray(signal.routes)||signal.routes.length<1||signal.routes.length>6||
    signal.routes.some(route=>!route||!validText(route.label)||!validTime(route.sendAt)||
      !validTime(route.arriveAt)||route.arriveAt<=route.sendAt||route.arriveAt>signal.mergeAt)){
    errors.push(label+' 的信号配置无效，请检查分支与汇聚时点');
  }
  function validateComponents(item){
    const components=new Map();
    if(!Array.isArray(item.components)||!item.components.length){
      errors.push(item.id+' 缺少组件');
      return components;
    }
    for(const block of item.components){
      if(!validText(block?.id)||block.id==='panel'||components.has(block.id)||!compositionComponentTypes.has(block.type)){
        errors.push(item.id+' 有无效或重复的组件 ID 或类型');
        continue;
      }
      components.set(block.id,block.type);
      if(block.type==='steps'&&(!Array.isArray(block.items)||!block.items.length||!block.items.every(validText))||
        block.type==='code'&&(!validText(block.title)||!validText(block.code))||
        block.type==='video'&&(!validText(block.title)||!validText(block.src))){
        errors.push(item.id+' 的组件 '+block.id+' 缺少内容');
      }
    }
    return components;
  }
  if(!Array.isArray(parent.children)||!parent.children.length)return [...errors,label+' 需要至少一个讲解步骤'];
  for(const step of parent.children){
    if(!step||typeof step!=='object'){
      errors.push(label+' 有无效的讲解步骤');
      continue;
    }
    const components=validateComponents(step);
    if(step.motions!==undefined&&(!Array.isArray(step.motions)||step.motions.some(action=>{
      if(!Object.hasOwn(compositionMotionTargets,action?.type))return true;
      const required=compositionMotionTargets[action.type];
      return required==='panel'?action.target!=='panel':!components.has(action.target)||
        (required!==null&&components.get(action.target)!==required);
    })))errors.push(step.id+' 的动效类型或组件目标无效');
    if(!Array.isArray(step.branches??[]))errors.push(step.id+' 的分支必须是数组');
    else for(const branch of step.branches||[]){
      if(!branch||typeof branch!=='object')errors.push(step.id+' 有无效的分支');
      else validateComponents(branch);
    }
  }
  return errors;
}

function compositionElement(tag,classes='',content){
  const element=document.createElement(tag);
  if(classes)element.className=classes;
  if(content!==undefined)element.textContent=content;
  return element;
}

function compositionSvg(tag,attributes={}){
  const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(attributes))element.setAttribute(name,value);
  return element;
}

function createCompositionFlow(signal){
  const section=compositionElement('section','composition-flow');
  section.setAttribute('aria-label','信号线路');
  const map=compositionElement('div','composition-flow-map');
  map.style.setProperty('--route-count',signal.routes.length);
  const svg=compositionSvg('svg',{viewBox:'0 0 1000 360',preserveAspectRatio:'none','aria-hidden':'true'});
  const source=compositionElement('div','composition-node composition-source',signal.source);
  const result=compositionElement('div','composition-node composition-destination',signal.result);
  const routes=compositionElement('ol','composition-routes');
  const status=compositionElement('p','composition-status');
  const summary=compositionElement('strong');
  const progress=compositionElement('span');
  status.setAttribute('role','status');
  status.append(summary,progress);
  map.append(svg,source,routes,result);
  section.append(map,status);

  function line(path){
    const edge=compositionSvg('path',{d:path,pathLength:1,'vector-effect':'non-scaling-stroke'});
    const dot=compositionSvg('circle',{r:6,visibility:'hidden'});
    svg.append(edge,dot);
    return {edge,dot};
  }
  const entries=signal.routes.map((route,index)=>{
    const y=(index+.5)*360/signal.routes.length;
    const node=compositionElement('li','composition-node');
    const state=compositionElement('span');
    node.append(compositionElement('strong','',route.label),state);
    routes.append(node);
    return {route,node,state,
      out:line(`M 205 180 C 270 180 285 ${y} 350 ${y}`),
      incoming:line(`M 650 ${y} C 715 ${y} 730 180 795 180`)};
  });

  function paintLine(line,draw,travel){
    line.edge.style.strokeDashoffset=String(1-draw);
    line.edge.classList.toggle('is-active',travel>=0);
    const moving=travel>=0&&travel<1;
    line.dot.setAttribute('visibility',moving?'visible':'hidden');
    if(moving){
      line.length??=line.edge.getTotalLength();
      const point=line.edge.getPointAtLength(line.length*travel);
      line.dot.setAttribute('cx',point.x);
      line.dot.setAttribute('cy',point.y);
    }
  }
  function put(element,value){if(element.textContent!==value)element.textContent=value;}
  function update(elapsed,draw=1,revealProgress=1){
    let sent=0,arrived=0;
    const merging=elapsed>=signal.mergeAt;
    const complete=elapsed>=signal.completeAt;
    for(const [index,entry] of entries.entries()){
      const {route,node,state,out,incoming}=entry;
      const didSend=elapsed>=route.sendAt;
      const didArrive=elapsed>=route.arriveAt;
      sent+=Number(didSend);
      arrived+=Number(didArrive);
      const reveal=compositionClamp(revealProgress*1.5-index*.5/entries.length);
      node.style.opacity=String(reveal);
      node.classList.toggle('is-arrived',didArrive);
      put(state,didArrive?'已到达':didSend?'传输中':'待发出');
      paintLine(out,draw,(elapsed-route.sendAt)/(route.arriveAt-route.sendAt));
      paintLine(incoming,draw,(elapsed-signal.mergeAt)/(signal.completeAt-signal.mergeAt));
    }
    const total=entries.length;
    section.dataset.phase=complete?'complete':merging?'merge':arrived===total?'waiting':sent?'send':'ready';
    result.classList.toggle('is-arrived',complete);
    put(summary,complete?'汇聚完成':merging?'正在汇聚':arrived===total?'全部到达，等待汇聚':sent?'信号传输中':'等待发出');
    put(progress,`已发出 ${sent} / ${total} · 已到达 ${arrived} / ${total}`);
  }
  update(signal.completeAt);
  return {element:section,update};
}

function createCompositionBars(signal){
  const section=compositionElement('section','composition-bars');
  const total=signal.routes.length;
  const fulfilled=[signal.routes.filter(route=>route.sendAt<=signal.completeAt).length,
    signal.routes.filter(route=>route.arriveAt<=signal.completeAt).length];
  const bars=['已发出','已到达'].map((label,index)=>{
    const row=compositionElement('div','composition-bar');
    const value=compositionElement('strong','',`${fulfilled[index]} / ${total}`);
    const track=compositionElement('div','composition-bar-track');
    track.setAttribute('aria-hidden','true');
    const fill=compositionElement('div','composition-bar-fill');
    track.append(fill);
    row.append(compositionElement('span','',label),value,track);
    section.append(row);
    return fill;
  });
  const result=compositionElement('div','composition-conclusion');
  result.append(compositionElement('strong','','汇聚完成'),compositionElement('p','',signal.conclusion));
  section.append(result);
  return {element:section,bars,result};
}

function createCompositionVideo(block,media){
  const figure=compositionElement('figure','composition-video');
  const video=compositionElement('video');
  video.controls=true;
  video.playsInline=true;
  video.preload='metadata';
  video.setAttribute('aria-label',block.title);
  if(block.poster)video.poster=block.poster;
  const error=compositionElement('p','composition-video-error','视频暂时无法播放。可以继续查看代码和信号流程。');
  error.hidden=true;
  error.setAttribute('role','status');
  figure.append(compositionElement('figcaption','',block.title),video,error);
  function showError(){
    if(media.signal.aborted)return;
    video.hidden=true;
    error.hidden=false;
  }
  video.addEventListener('error',showError);
  let localUrl;
  media.signal.addEventListener('abort',()=>{
    video.pause();
    if(localUrl)URL.revokeObjectURL(localUrl);
  },{once:true});
  if(location.protocol==='file:')video.src=block.src;
  else{
    // 本地静态服务器的完整文件响应也能用于视频定位。
    fetch(block.src,{signal:media.signal}).then(response=>{
      if(!response.ok)throw new Error('视频加载失败');
      return response.blob();
    }).then(blob=>{
      if(media.signal.aborted)return;
      localUrl=URL.createObjectURL(blob);
      video.src=localUrl;
    }).catch(showError);
  }
  return figure;
}

function renderCompositionBlock(block,signal,media){
  switch(block.type){
    case 'flow':return createCompositionFlow(signal);
    case 'bars':return createCompositionBars(signal);
    case 'steps':{
      const element=compositionElement('ol','composition-steps');
      const items=block.items.map(item=>compositionElement('li','',item));
      element.setAttribute('aria-label','讲解顺序');
      element.append(...items);
      return {element,items};
    }
    case 'code':{
      const element=compositionElement('section','composition-code');
      const pre=compositionElement('pre');
      pre.append(compositionElement('code','',block.code));
      element.append(compositionElement('h4','',block.title),pre);
      return {element};
    }
    case 'video':return {element:createCompositionVideo(block,media)};
  }
}

function compositionClamp(progress){return Math.max(0,Math.min(1,progress));}
function compositionEase(progress){return 1-Math.pow(1-compositionClamp(progress),3);}

function createCompositionTrack(type,block,backdrop,body,signal,setBoardExpansion){
  switch(type){
    case 'expand':return {duration:580,frame(time){
      const remaining=1-compositionEase(time/580);
      setBoardExpansion(1-remaining);
      backdrop.style.clipPath=remaining?`inset(0 ${22*remaining}% ${59*remaining}% round 18px)`:'';
      body.style.opacity=remaining?String(1-remaining):'';
    }};
    case 'stagger':return {duration:400+(block.items.length-1)*145,frame(time){
      block.items.forEach((item,index)=>{
        const remaining=1-compositionEase((time-index*145)/400);
        item.style.opacity=remaining?String(1-remaining):'';
        item.style.transform=remaining?`translateY(${12*remaining}px)`:'';
      });
    }};
    case 'transmit':return {duration:840+signal.completeAt,frame(time){
      block.update(time-840,compositionEase((time-320)/520),compositionEase(time/320));
    }};
    case 'fill':return {duration:820,frame(time){
      block.bars.forEach((bar,index)=>{
        bar.style.transform=`scaleX(${compositionEase((time-index*140)/680)})`;
      });
      block.result.style.visibility=time<820?'hidden':'';
    }};
    case 'highlight':return {duration:340,frame(time){
      const intensity=Math.sin(Math.PI*compositionClamp(time/340));
      block.element.style.setProperty('--composition-highlight',String(intensity*.25));
      block.element.classList.add('composition-highlight');
    }};
  }
}

function createPanelComposition(parent,layout,{selectChild,selectBranch,selectParent,reducedMotion,setBoardExpansion}){
  const {title,summary,signal}=parent.composition;
  const root=compositionElement('section','spatial-panel-surface composition-surface');
  const titleId=parent.id+'-board-title';
  root.setAttribute('aria-labelledby',titleId);
  document.body.append(root);
  const project=createPanelProjection(root,layout);
  const compact=matchMedia('(max-width: 1100px)');
  let active=false,step=null,branch=null,frameId=null,tracks=[],media;

  function stop(settle=false){
    if(frameId!==null)cancelAnimationFrame(frameId);
    frameId=null;
    if(settle)for(const track of tracks)track.frame(track.duration);
  }

  function play(){
    stop();
    if(reducedMotion.matches||document.hidden){stop(true);return;}
    let start;
    for(const track of tracks)track.time=-1;
    function paint(now){
      start??=now;
      let elapsed=now-start;
      for(const track of tracks){
        const time=Math.max(0,Math.min(track.duration,elapsed));
        if(time!==track.time){track.frame(time);track.time=time;}
        elapsed-=track.duration;
      }
      frameId=elapsed<0?requestAnimationFrame(paint):null;
    }
    paint(performance.now());
  }

  function button(label,action,classes=''){
    const control=compositionElement('button','composition-button '+classes,label);
    control.type='button';
    control.addEventListener('click',action);
    return control;
  }

  function render(nextActive,nextStep,nextBranch){
    if(active===nextActive&&step===nextStep&&branch===nextBranch&&root.hasChildNodes())return;
    const navigatingInside=root.contains(document.activeElement);
    const returning=nextActive&&step===nextStep&&!nextBranch?branch:null;
    const wasActive=active;
    stop();
    media?.abort();
    media=new AbortController();
    active=nextActive;
    step=nextStep;
    branch=nextBranch;
    tracks=[];
    root.inert=!active;
    root.classList.toggle('is-active',active);
    root.classList.toggle('is-cover',!step);
    root.classList.toggle('has-branch',!!branch);
    setBoardExpansion(Number(!!step));

    const sheet=compositionElement('div','composition-sheet');
    const backdrop=compositionElement('div','composition-backdrop');
    const heading=compositionElement('h2','',step?.label||title);
    heading.id=titleId;
    heading.tabIndex=-1;
    const header=compositionElement('header','composition-header');
    header.append(heading,compositionElement('p','',step?.desc||summary));
    sheet.append(backdrop,header);
    root.replaceChildren(sheet);
    if(!step){
      if(active)sheet.append(button('开始讲解',()=>selectChild(parent.children[0].id),'is-primary'));
      if(navigatingInside&&active)heading.focus({preventScroll:true});
      return;
    }

    const body=compositionElement('div','composition-body');
    const main=compositionElement('div','composition-main');
    const blocks=new Map(step.components.map(block=>[block.id,renderCompositionBlock(block,signal,media)]));
    main.append(...[...blocks.values()].map(block=>block.element));
    const entryButtons=new Map();
    if(step.branches?.length){
      const links=compositionElement('div','composition-branch-links');
      for(const item of step.branches){
        const link=button(item.label,()=>selectBranch(item.id));
        link.setAttribute('aria-expanded',String(branch===item));
        if(branch===item)link.setAttribute('aria-controls',parent.id+'-branch');
        entryButtons.set(item.id,link);
        links.append(link);
      }
      main.append(links);
    }
    body.append(main);
    let details,returnButton;
    if(branch){
      details=compositionElement('aside','composition-details');
      details.id=parent.id+'-branch';
      details.setAttribute('aria-label',branch.label);
      const detailsHeader=compositionElement('header','composition-details-header');
      returnButton=button('返回'+step.label,()=>selectChild(step.id));
      detailsHeader.append(compositionElement('h3','',branch.label),returnButton);
      details.append(detailsHeader,...branch.components.map(block=>renderCompositionBlock(block,signal,media).element));
      body.append(details);
    }
    const footer=compositionElement('footer','composition-controls');
    const index=parent.children.indexOf(step);
    const previous=button('上一步',()=>index?selectChild(parent.children[index-1].id):selectParent(parent.id));
    const replay=button('重播本步',play);
    const next=button('下一步',()=>selectChild(parent.children[index+1].id),'is-primary');
    replay.disabled=!!branch||!step.motions?.length;
    next.disabled=index===parent.children.length-1;
    footer.append(previous,compositionElement('span','composition-step-count',`${index+2} / ${parent.children.length+1}`),replay,next);
    sheet.append(body,footer);
    tracks=(step.motions||[]).map(({type,target})=>createCompositionTrack(type,blocks.get(target),backdrop,body,signal,setBoardExpansion));
    if(branch||returning)stop(true);
    else play();
    if(details&&compact.matches)body.scrollTop=details.offsetTop-main.offsetTop;
    if(returning)entryButtons.get(returning.id)?.focus({preventScroll:true});
    else if((navigatingInside||wasActive)&&branch)returnButton.focus({preventScroll:true});
    else if(navigatingInside)heading.focus({preventScroll:true});
  }

  reducedMotion.addEventListener('change',()=>stop(true));
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return;
    stop(true);
    root.querySelector('video')?.pause();
  });
  render(false,null,null);
  return {
    render,
    closeBranch(){
      if(!branch)return false;
      selectChild(step.id);
      return true;
    },
    project(camera,canvas,mode){
      const reading=active&&(compact.matches||mode==='front');
      root.classList.toggle('is-reading',reading);
      if(reading){
        root.style.transform='';
        root.style.visibility='visible';
      }else project(camera,canvas);
    }
  };
}
