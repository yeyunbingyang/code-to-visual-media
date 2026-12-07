'use strict';

function createGalleryLesson({layouts,cards,controls,captionsRoot,focusFront,select}){
  const STEP_MS=3000;
  const DETAIL_HEIGHT=112;
  const actions=Object.fromEntries([...controls.querySelectorAll('[data-gallery-action]')]
    .map(button=>[button.dataset.galleryAction,button]));
  const hint=controls.querySelector('.gallery-lesson-hint');
  const context=controls.querySelector('#galleryLessonContext');
  const progress=controls.querySelector('#galleryLessonProgress');
  const announcement=controls.querySelector('#galleryLessonAnnouncement');
  const captions=[...layouts].sort((a,b)=>a.x-b.x).map(layout=>{
    const caption=document.createElement('div');
    caption.className='gallery-caption';
    caption.hidden=true;
    const name=document.createElement('strong');
    const order=document.createElement('span');
    order.textContent=layout.tag+' ';
    name.append(order,layout.label);
    const observation=document.createElement('p');
    observation.textContent=layout.observation;
    caption.append(name,observation);
    captionsRoot.append(caption);
    return {layout,caption,observation};
  });
  let index=-1,phase='idle',timer,deadline,remaining=STEP_MS;

  function update(){
    const current=layouts[index];
    actions.play.textContent={idle:'播放讲解',playing:'暂停',paused:'继续',complete:'重播'}[phase];
    actions.previous.disabled=index<=0;
    actions.next.disabled=index>=layouts.length-1;
    actions.replay.hidden=phase==='idle'||phase==='complete';
    if(actions.replay.hidden&&document.activeElement===actions.replay)actions.play.focus();
    progress.textContent=(index+1)+' / '+layouts.length;
    context.textContent=current?current.label+' · '+current.observation:'';
    announcement.textContent=phase==='complete'?'讲解结束，全部肖像已展开。':
      current?('第 '+(index+1)+' 张，'+current.label+'。'+current.observation+(phase==='paused'?'讲解已暂停。':'')):'';
    captions.forEach(({layout,caption})=>{
      if(layout===current)caption.setAttribute('aria-current','step');
      else caption.removeAttribute('aria-current');
    });
  }

  function schedule(cameraDelay){
    const delay=remaining+cameraDelay;
    deadline=performance.now()+delay;
    timer=setTimeout(()=>{
      if(index<layouts.length-1)goTo(index+1,'playing');
      else{
        phase='complete';
        update();
      }
    },delay);
  }

  function goTo(step,nextPhase){
    clearTimeout(timer);
    index=step;
    phase=nextPhase;
    remaining=STEP_MS;
    layouts.forEach(({id},i)=>{cards.get(id).revealed=i<=index;});
    select(layouts[index].id);
    update();
    const cameraDelay=focusFront();
    if(phase==='playing')schedule(cameraDelay);
  }

  function pause(){
    if(phase!=='playing')return;
    clearTimeout(timer);
    remaining=Math.min(STEP_MS,Math.max(0,deadline-performance.now()));
    phase='paused';
    update();
  }

  actions.play.addEventListener('click',()=>{
    if(phase==='playing')pause();
    else if(phase==='paused'){
      phase='playing';
      update();
      schedule(focusFront());
    }else goTo(0,'playing');
  });
  actions.previous.addEventListener('click',()=>goTo(index-1,'paused'));
  actions.next.addEventListener('click',()=>goTo(index+1,'paused'));
  actions.replay.addEventListener('click',()=>goTo(0,'playing'));
  update();

  function stop(){
    if(phase==='idle')return;
    clearTimeout(timer);
    index=-1;
    phase='idle';
    update();
  }

  function hide(){
    controls.hidden=true;
    captions.forEach(({caption})=>{caption.hidden=true;});
  }

  function project({active,bird,left,right,top,bottom,board,project}){
    if(!active){hide();return false;}
    const hintText=bird?'点击底座切到平视查看':'点击底座展开图片，再点收回';
    if(hint.textContent!==hintText)hint.textContent=hintText;
    const anchors=bird?captions.map(({layout})=>project(layout.x,.24,layout.z+.92)):[];
    const spacing=Math.min(...anchors.slice(1).map((point,i)=>point.x-anchors[i].x));
    const columnWidth=Math.min(176,Math.floor(spacing-10));
    const nameWidth=Math.min(86,Math.floor(spacing-4));
    const front=project(board.x,.24,board.z+board.depth/2);
    const lastCaptionTop=Math.max(...anchors.map(point=>point.y));
    const details=bird&&spacing>=110&&front.visible&&lastCaptionTop+DETAIL_HEIGHT<=Math.min(bottom-90,front.y+6)&&
      anchors.every(({x,y,visible})=>visible&&y>=top+8&&x-columnWidth/2>=left+8&&x+columnWidth/2<=right-8);

    controls.hidden=false;
    controls.style.maxWidth=Math.min(450,Math.max(150,right-left-16))+'px';
    context.hidden=details||index<0;
    const width=controls.offsetWidth,height=controls.offsetHeight;
    const captionBottom=lastCaptionTop+(details?DETAIL_HEIGHT:32);
    const fitsBoard=front.visible&&front.x-width/2>=left+8&&front.x+width/2<=right-8&&
      front.y+8>=Math.max(top+8,captionBottom)&&front.y+height+16<=bottom;
    const controlsTop=fitsBoard?front.y+8:Math.max(top+8,bottom-height-8);

    captions.forEach(({caption,observation},i)=>{
      const point=anchors[i],width=details?columnWidth:nameWidth;
      const margin=details?8:4;
      caption.hidden=!point?.visible||width<34||point.x-width/2<left+margin||point.x+width/2>right-margin||
        point.y<top+8||point.y+(details?DETAIL_HEIGHT:32)>controlsTop-4;
      observation.hidden=!details;
      caption.classList.toggle('is-detailed',details);
      if(caption.hidden)return;
      caption.style.width=width+'px';
      caption.style.left=Math.round(point.x)+'px';
      caption.style.top=Math.round(point.y)+'px';
    });

    controls.classList.toggle('is-on-board',fitsBoard);
    controls.style.left=Math.round(fitsBoard?front.x:(left+right)/2)+'px';
    controls.style.top=Math.round(controlsTop)+'px';
    return details;
  }

  return {hide,pause,project,stop};
}
