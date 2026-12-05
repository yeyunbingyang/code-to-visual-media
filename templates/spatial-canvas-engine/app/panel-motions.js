function createPanelProjection(panel,layout){
  const projection=new THREE.Matrix4();
  const corner=new THREE.Vector4();
  const horizontal=new THREE.Vector4();
  const vertical=new THREE.Vector4();

  return function project(camera,canvas){
    if(panel.hidden||!layout)return;
    const width=panel.offsetWidth,height=panel.offsetHeight;
    const worldWidth=layout.width,worldDepth=layout.depth;
    const y=layout.center[1];
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    // 将面板内的水平轴和纵轴映射到裁剪空间，保留透视分母。
    corner.set(layout.x-worldWidth/2,y+.025,layout.z-worldDepth/2,1).applyMatrix4(projection);
    horizontal.set(worldWidth/width,0,0,0).applyMatrix4(projection);
    vertical.set(0,0,worldDepth/height,0).applyMatrix4(projection);
    const minW=corner.w+Math.min(0,horizontal.w*width)+Math.min(0,vertical.w*height);
    panel.style.visibility=minW>camera.near?'visible':'hidden';
    if(minW<=camera.near)return;
    const screenWidth=canvas.clientWidth/2,screenHeight=canvas.clientHeight/2;
    const column=vector=>[
      screenWidth*(vector.x+vector.w)/corner.w,
      screenHeight*(vector.w-vector.y)/corner.w,
      0,
      vector.w/corner.w
    ];
    panel.style.transform='matrix3d('+[...column(horizontal),...column(vertical),0,0,1,0,...column(corner)].join(',')+')';
  };
}

function createPanelMotionShowcase(selectChild,selectParent,layout){
  const panel=document.createElement('section');
  panel.className='spatial-panel-surface motion-showcase';
  panel.hidden=true;
  panel.setAttribute('aria-labelledby','motionTitle');
  document.body.append(panel);
  const project=createPanelProjection(panel,layout);

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let currentParent=null,currentChild=null,animations=[],direction='right';
  const directions={up:['上','0,-180px'],down:['下','0,180px'],left:['左','-180px,0'],right:['右','180px,0']};
  const easing='cubic-bezier(.2,.75,.25,1)';

  function cancel(){
    animations.forEach(animation=>animation.cancel());
    animations=[];
    panel.querySelector('.motion-split-cover')?.remove();
  }

  function animate(element,frames,duration=650,delay=0,options={}){
    if(reduced.matches)return;
    animations.push(element.animate(frames,{duration,delay,easing,fill:'backwards',...options}));
  }

  function card(title,detail){
    return '<div class="motion-card"><strong>'+title+'</strong><span>'+detail+'</span></div>';
  }

  function liftTile(tile,x,y,depth,index){
    const pose=(dx,dy,z,tilt)=>'translate3d('+dx+'px,'+dy+'px,'+z+'px) rotateX('+tilt+'deg)';
    animate(tile,[
      {transform:pose(x,y,depth,0),boxShadow:'0 4px 6px #28504126'},
      {transform:pose(x,y-12,depth+34,-11),boxShadow:'0 15px 19px #28504125',offset:.28},
      {transform:pose(0,-9,17,-4),boxShadow:'0 9px 12px #28504124',offset:.76},
      {transform:pose(0,0,0,0),boxShadow:'0 3px 5px #28504123'}
    ],850,index*165);
  }

  function play(replay=false){
    const stage=panel.querySelector('.motion-stage');
    if(!stage)return;
    cancel();
    const type=currentChild.motion;
    stage.dataset.effect=type;
    const cards=items=>items.map(item=>card(...item)).join('');
    const sample=[['概览','观察内容变化'],['趋势','对照关键数据'],['详情','继续查看解读']];
    if(type==='flip'||type==='expand'){
      const flip=type==='flip';
      stage.innerHTML='<button class="motion-card motion-action" type="button" aria-expanded="false"></button>';
      const button=stage.firstElementChild;
      if(flip){
        button.innerHTML='<span class="motion-flip-slot" aria-hidden="true"></span><span class="motion-flip-inner">'+
          '<span class="motion-card motion-face"><strong>数据摘要</strong><span>点击翻到背面</span></span>'+
          '<span class="motion-card motion-face motion-back" aria-hidden="true"><strong>关键发现</strong>'+
          '<span>上午的访问量持续增长，午后趋于平稳。</span><small>点击翻回正面</small></span></span>';
        button.onclick=()=>{
          const open=button.getAttribute('aria-expanded')==='true';
          const inner=button.querySelector('.motion-flip-inner');
          const start=getComputedStyle(inner).transform;
          cancel();
          button.setAttribute('aria-expanded',String(!open));
          button.querySelector('.motion-face').setAttribute('aria-hidden',String(!open));
          button.querySelector('.motion-back').setAttribute('aria-hidden',String(open));
          animate(inner,[
            {transform:start},
            {transform:'translate3d(0,-10px,36px) rotateY('+(open?155:25)+'deg)',offset:.24},
            {transform:'translate3d(0,-8px,25px) rotateY('+(open?28:152)+'deg)',offset:.76},
            {transform:'rotateY('+(open?0:180)+'deg)'}
          ],820);
        };
        if(replay)button.click();
        return;
      }
      const slot=document.createElement('div');
      slot.className='motion-expand-slot';
      slot.setAttribute('aria-hidden','true');
      stage.prepend(slot);
      button.classList.add('motion-solid');
      function setOpen(open){
        cancel();
        button.setAttribute('aria-expanded',String(open));
        button.innerHTML='<strong>'+(open?'关键发现':'数据摘要')+'</strong><span>'+
          (open?'上午的访问量持续增长，午后趋于平稳。':'点击查看详情')+'</span>';
        if(open)button.innerHTML+='<small>点击收起详情</small>';
      }
      setOpen(false);
      button.onclick=()=>{
        const open=button.getAttribute('aria-expanded')==='true';
        const beforeWidth=button.offsetWidth,beforeHeight=button.offsetHeight;
        setOpen(!open);
        const x=beforeWidth/button.offsetWidth,y=beforeHeight/button.offsetHeight;
        const pose=(dy,depth,sx,sy,tilt)=>'translate3d(0,'+dy+'px,'+depth+'px) rotateX('+tilt+'deg) scale('+sx+','+sy+')';
        animate(button,[
          {transform:pose(0,0,x,y,0)},
          {transform:pose(-13,32,x,y,-8),offset:.30},
          {transform:pose(-8,22,1,1,-3),offset:.72},
          {transform:pose(0,0,1,1,0)}
        ],720);
      };
      if(replay)button.click();
      return;
    }
    if(type==='stack'){
      stage.innerHTML='<div class="motion-depth-grid motion-stack">'+sample.map(([title,detail],index)=>
        '<div class="motion-slot"><span class="motion-slot-label" aria-hidden="true">'+title+'</span>'+
        '<div class="motion-card motion-solid"><strong>'+title+'</strong><span>'+detail+'</span></div></div>').join('')+'</div>';
      const slots=[...stage.querySelectorAll('.motion-slot')];
      const center=slots[1].offsetLeft;
      slots.forEach((slot,index)=>{
        const stagger=index*6-6;
        liftTile(slot.querySelector('.motion-solid'),center-slot.offsetLeft+stagger,stagger,18-index*8,index);
      });
    }
    if(type==='split'){
      stage.innerHTML='<div class="motion-row">'+cards(sample)+'</div>';
      const items=[...stage.querySelectorAll('.motion-card')];
      const center=items[1].getBoundingClientRect();
      items.forEach((element,index)=>{
        const offset=center.left-element.getBoundingClientRect().left;
        animate(element,[{transform:'translateX('+offset+'px) scale(.93)'},{transform:'none'}],680);
      });
      if(!reduced.matches){
        const cover=document.createElement('div');
        cover.className='motion-card motion-split-cover';
        cover.setAttribute('aria-hidden','true');
        cover.innerHTML='<strong>访问量总览</strong><span>概览、趋势与详情</span>';
        stage.firstElementChild.append(cover);
        const reveal=cover.animate([{opacity:1,transform:'scale(.98)'},{opacity:0,transform:'scale(1.03)'}],
          {duration:310,easing,fill:'forwards'});
        animations.push(reveal);
        reveal.onfinish=()=>cover.remove();
      }
    }
    if(type==='assemble'){
      const parts=[
        ['摘要','<small>日访问量</small><strong>1,280</strong><span>环比增加 12%</span>'],
        ['图表','<small>近 3 日 · 示例数据</small><div class="motion-mini-chart" aria-label="访问量逐日增长"><i></i><i></i><i></i></div>'],
        ['操作区','<small>报告操作</small><span>查看明细</span><span>导出报告</span>']
      ];
      stage.innerHTML='<div class="motion-composition"><strong>访问量报告</strong><div class="motion-depth-grid motion-parts">'+
        parts.map(([title,content])=>'<div class="motion-slot"><span class="motion-slot-label" aria-hidden="true">'+title+'</span>'+
          '<div class="motion-card motion-solid">'+content+'</div></div>').join('')+'</div></div>';
      const starts=[[-89,36,14],[0,-63,28],[89,35,42]];
      stage.querySelectorAll('.motion-solid').forEach((tile,index)=>liftTile(tile,...starts[index],index));
    }
    if(type==='float'||type==='slide'){
      stage.innerHTML=card('访问趋势','近 7 日访问量 · 示例数据');
      const element=stage.firstElementChild;
      if(type==='float'){
        animate(element,[{transform:'translateY(0)',boxShadow:'0 10px 20px #163a2d24'},
          {transform:'translateY(-9px)',boxShadow:'0 17px 26px #163a2d16'},
          {transform:'translateY(0)',boxShadow:'0 10px 20px #163a2d24'}],2300,0,{iterations:Infinity,easing:'ease-in-out'});
      }else{
        animate(element,[{transform:'translate('+directions[direction][1]+')',opacity:.2},{transform:'none',opacity:1}]);
      }
    }
    if(type==='unfold'){
      stage.innerHTML='<div class="motion-layers">'+cards([['封面','访问量报告'],['摘要','近 7 日访问量上升'],['详情','上午增长，午后平稳']])+'</div>';
      stage.querySelectorAll('.motion-card').forEach((element,index)=>{
        animate(element,[{clipPath:'inset(0 0 100% 0)',transform:'translateY(-10px)'},
          {clipPath:'inset(0)',transform:'none'}],510,index*210);
      });
    }
    if(type==='morph'){
      stage.innerHTML='<div class="motion-card motion-shape"><strong>访问趋势</strong><span>近 7 日访问量 · 示例数据</span></div>';
      animate(stage.firstElementChild,[
        {width:'32%',height:'58px',borderRadius:'14px'},
        {width:'91%',height:'68px',borderRadius:'32px',offset:.44},
        {width:'74%',height:'165px',borderRadius:'14px'}
      ],1250);
    }
  }

  function update(parent,child){
    if(parent===currentParent&&child===currentChild)return;
    cancel();
    const keepFocus=panel.contains(document.activeElement);
    currentParent=parent;
    currentChild=parent?child:null;
    panel.hidden=!parent;
    if(!parent){panel.replaceChildren();return;}
    const index=child?parent.children.indexOf(child):-1;
    panel.innerHTML='<header><div><h2 id="motionTitle" tabindex="-1"></h2><p></p></div>'+
      (child?'<button type="button" data-motion-home>全部动画</button>':'')+'</header>'+
      (child?'<div class="motion-stage"></div><footer>'+
        '<button type="button" data-motion-step="-1" '+(index===0?'disabled':'')+'>上一个</button>'+
        '<div class="motion-play">'+(child.motion==='slide'?'<select aria-label="滑入方向">'+Object.entries(directions).map(([value,[label]])=>
          '<option value="'+value+'"'+(direction===value?' selected':'')+'>'+label+'方</option>').join('')+'</select>':'')+
        '<button class="motion-primary" type="button" data-motion-replay>重播</button></div>'+
        '<button type="button" data-motion-step="1" '+(index===parent.children.length-1?'disabled':'')+'>下一个</button></footer>':
        '<div class="motion-grid">'+parent.children.map(item=>'<button type="button" data-motion-child="'+item.id+'">'+
          '<span aria-hidden="true" class="motion-thumb" data-thumb="'+item.motion+'"><i></i><i></i><i></i></span>'+
          '<strong>'+item.label+'</strong><small>'+item.meta+'</small></button>').join('')+'</div>');
    panel.querySelector('h2').textContent=(child||parent).label;
    if(!child){
      const heading=panel.querySelector('h2');
      const focus=document.createElement('button');
      focus.type='button';
      focus.className='panel-title-action';
      focus.textContent=parent.label;
      focus.onclick=()=>selectParent(parent.id);
      heading.replaceChildren(focus);
    }
    panel.querySelector('header p').textContent=(child||parent).desc;
    if(child)play();
    if(keepFocus)panel.querySelector('h2').focus();
  }

  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    const data=button?.dataset;
    if(!data)return;
    if(data.motionChild)selectChild(data.motionChild);
    if('motionHome' in data)selectParent(currentParent.id);
    if(data.motionStep){
      const index=currentParent.children.indexOf(currentChild)+Number(data.motionStep);
      const next=currentParent.children[index];
      if(next)selectChild(next.id);
    }
    if('motionReplay' in data)play(true);
  });
  panel.addEventListener('change',event=>{
    if(event.target.tagName!=='SELECT')return;
    direction=event.target.value;
    play();
  });
  reduced.addEventListener('change',cancel);
  document.addEventListener('visibilitychange',()=>{
    if(currentChild?.motion!=='float')return;
    if(document.hidden)cancel();else play();
  });
  return {update,project};
}
