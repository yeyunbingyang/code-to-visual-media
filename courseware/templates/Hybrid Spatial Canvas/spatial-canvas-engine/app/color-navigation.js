function createColorZoom({THREE,trigger,container,getBounds}){
  const title=container.querySelector('h2');
  const closeButton=container.querySelector('button');
  const image=container.querySelector('canvas');
  const message=container.querySelector('p');
  const context=image.getContext('2d');
  const point=new THREE.Vector3();
  let currentId=null;

  function close(restoreFocus=false){
    if(!currentId)return false;
    currentId=null;
    container.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    if(restoreFocus)trigger.focus({preventScroll:true});
    return true;
  }

  function open(id,label){
    if(!context||!getBounds(id))return;
    if(currentId===id){close(true);return;}
    currentId=id;
    title.textContent=label+' · 局部';
    container.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    closeButton.focus({preventScroll:true});
  }
  closeButton.onclick=()=>close(true);

  function render(camera,source){
    if(!currentId)return;
    const bounds=getBounds(currentId);
    if(!bounds){close();return;}
    const {clientWidth:width,clientHeight:height}=source;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const x of [bounds.min.x,bounds.max.x]){
      for(const y of [bounds.min.y,bounds.max.y]){
        for(const z of [bounds.min.z,bounds.max.z]){
          point.set(x,y,z).project(camera);
          if(point.z<-1||point.z>1)continue;
          const px=(point.x+1)*width/2,py=(1-point.y)*height/2;
          left=Math.min(left,px);right=Math.max(right,px);
          top=Math.min(top,py);bottom=Math.max(bottom,py);
        }
      }
    }
    const a=Math.max(0,left),b=Math.max(0,top),c=Math.min(width,right),d=Math.min(height,bottom);
    const visible=c-a>=2&&d-b>=2;
    message.hidden=visible;
    image.hidden=!visible;
    if(visible){
      const ratio=source.width/width;
      const sourceWidth=(c-a)*ratio,sourceHeight=(d-b)*ratio;
      const size=Math.min(470/sourceWidth,330/sourceHeight);
      const imageWidth=Math.max(1,Math.round(sourceWidth*size)),imageHeight=Math.max(1,Math.round(sourceHeight*size));
      if(image.width!==imageWidth||image.height!==imageHeight){image.width=imageWidth;image.height=imageHeight;}
      context.drawImage(source,a*ratio,b*ratio,sourceWidth,sourceHeight,0,0,imageWidth,imageHeight);
    }
    const gap=14,inset=12;
    const windowWidth=container.offsetWidth,windowHeight=container.offsetHeight;
    const proposed=right+gap+windowWidth<=width-inset?right+gap:left-windowWidth-gap;
    const clamp=(value,limit)=>Math.max(inset,Math.min(Number.isFinite(value)?value:limit,limit-inset));
    const x=clamp(proposed,width-windowWidth),y=clamp(top,height-windowHeight);
    container.style.transform='translate('+x+'px,'+y+'px)';
  }

  return {open,close,render,keepFor:id=>{if(currentId&&id!==currentId)close();}};
}

function createColorNavigation({THREE,scene,board,config,addBox,addPick,makeGroundLabel,makeSprite}){
  if(!board||!config)return null;
  const width=3.65,depth=2.15,height=.28;
  const baseY=.22;
  const material=color=>new THREE.MeshStandardMaterial({color,roughness:.68});
  const paper=material('#fff9ee');
  const ink=material('#334568');
  const accent=material('#5075a5');
  const tiles=new Map();

  function makeComponents(group,kind){
    const top=height;
    if(kind==='cards'){
      for(let index=0;index<3;index++){
        const card=addBox(group,[1.8,.09,.83],[-.22+index*.20,top+.046+index*.092,-.32],index===1?accent:paper);
        card.rotation.y=index*.065;
      }
      return;
    }
    if(kind==='steps'){
      addBox(group,[1.63,.04,.07],[0,top+.022,-.36],ink);
      [-.81,0,.81].forEach((x,index)=>{
        addBox(group,[.54,.32,.61],[x,top+.16,-.36],index===1?ink:paper);
      });
      return;
    }
    if(kind==='compare'){
      [-.55,.55].forEach((x,index)=>{
        const card=addBox(group,[.79,.53,.16],[x,top+.28,-.35],index?paper:ink);
        card.rotation.x=-.22;
      });
      return;
    }
    [.28,.51,.76].forEach((size,index)=>{
      addBox(group,[.38,size,.59],[(index-1)*.57,top+size/2,-.40],index===2?ink:paper);
    });
  }

  for(const tile of config.tiles){
    const group=new THREE.Group();
    group.position.set(board.x+tile.x,baseY,board.z+tile.z);
    const slabMaterial=material(tile.color);
    addBox(group,[width,height,depth],[0,height/2,0],slabMaterial);
    const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>
      new THREE.Vector3(x*(width/2-.055),height+.011,z*(depth/2-.055)));
    const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners),
      new THREE.LineBasicMaterial({color:0x253d73}));
    rim.visible=false;
    group.add(rim);
    makeComponents(group,tile.kind);
    group.add(makeGroundLabel(tile.label,[0,height+.004,.65],2.95,.43,
      {fontSize:151,color:'#233248',weight:900}));
    const frontLabel=makeSprite(tile.label,[0,1.28,.06],{
      w:2.7,h:.44,fontSize:79,color:'#263754',texW:960,texH:170
    });
    frontLabel.visible=false;
    group.add(frontLabel);
    addPick(group,'color-nav-tile',tile.id,tile.label,tile.desc);
    frontLabel.userData.pick=group.userData.pick;
    scene.add(group);
    tiles.set(tile.id,{group,slabMaterial,frontLabel,rim});
  }

  function atEdge(from,to){
    const diff=to.clone().sub(from);
    const scale=Math.min(width/2/Math.abs(diff.x),depth/2/Math.abs(diff.z));
    return from.clone().addScaledVector(diff,scale).setY(.235);
  }

  const links=config.links.map(link=>{
    const from=tiles.get(link.from).group.position;
    const to=tiles.get(link.to).group.position;
    const start=atEdge(from,to);
    const end=atEdge(to,from);
    const direction=end.clone().sub(start).normalize();
    const branch=link.kind==='branch';
    const color=branch?0x8065a9:0x557c9b;
    const lineMaterial=branch?new THREE.LineDashedMaterial({color,dashSize:.10,gapSize:.065}):
      new THREE.LineBasicMaterial({color});
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,end]),lineMaterial);
    line.computeLineDistances();
    const marker=new THREE.ArrowHelper(direction,end.clone().addScaledVector(direction,-.25),.25,color,.16,.15);
    scene.add(line,marker);
    return {...link,line,marker,color};
  });

  const objects=Object.fromEntries([...tiles].map(([id,{group}])=>[id,{
    group,center:group.position.clone(),type:'color-nav-tile'
  }]));
  const signal=buildSignal();
  let selectedId,pulseStart,flowStarted=null,flowPhase='';
  function paint(){
    for(const [key,{slabMaterial,rim}] of tiles){
      const complete=flowPhase==='complete'&&key==='color-results';
      rim.visible=key===selectedId||complete;
      slabMaterial.emissive.setHex(complete?0x367f52:key===selectedId?0x426783:0x000000);
      slabMaterial.emissiveIntensity=complete?.65:.34;
    }
    for(const link of links){
      const active=link.from===selectedId||link.to===selectedId;
      const color=flowStarted!==null?0xa6b1ba:active?0x203f81:link.color;
      link.line.material.color.setHex(color);
      link.marker.setColor(color);
    }
  }
  function select(id){
    if(id===selectedId)return;
    selectedId=id;
    pulseStart=performance.now();
    paint();
  }

  function buildSignal(){
    const ids=['color-overview','color-path','color-compare','color-results'];
    if(ids.some(id=>!tiles.has(id)))return null;
    const [source,path,compare,result]=ids.map(id=>tiles.get(id).group.position);
    const relay=source.clone();
    relay.z=compare.z;
    const root=new THREE.Group();
    root.name='color-signal-flow';
    root.visible=false;
    scene.add(root);
    const relayMesh=addBox(root,[width,.17,depth],[relay.x,baseY+.085,relay.z],material('#f4d592'));
    const label=makeGroundLabel('核验',[relay.x,baseY+.175,relay.z],2,.43,{fontSize:138,color:'#263754'});
    root.add(label);
    const relayFront=makeSprite('核验',[relay.x,baseY+1,relay.z],{w:1.55,h:.35,color:'#263754'});
    root.add(relayFront);
    const particleGeometry=new THREE.SphereGeometry(.12,14,10);

    function route(from,to,color,waypoints=[]){
      const start=atEdge(from,waypoints[0]??to);
      const end=atEdge(to,waypoints.at(-1)??from);
      const points=[start,...waypoints,end];
      const curve=new THREE.CurvePath();
      for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(points[i-1],points[i]));
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({color:0x9aabc0}));
      const direction=end.clone().sub(points.at(-2)).normalize();
      const arrow=new THREE.ArrowHelper(direction,end.clone().addScaledVector(direction,-.25),.25,0x9aabc0,.18,.14);
      const particle=new THREE.Mesh(particleGeometry,new THREE.MeshBasicMaterial({color}));
      particle.visible=false;
      root.add(line,arrow,particle);
      return {curve,line,arrow,particle,color};
    }

    const waypoint=(x,z)=>new THREE.Vector3(board.x+x,.235,board.z+z);
    const upperPath=[waypoint(-4.85,-3.36),waypoint(7,-3.36),waypoint(7,1.25)];
    const destinations=[path,compare,relay];
    const colors=[0x177a71,0x6549a6,0x986018];
    return {
      root,relayMesh,relayFront,
      outgoing:destinations.map((to,index)=>route(source,to,colors[index])),
      incoming:destinations.map((from,index)=>route(from,result,colors[index],index===2?upperPath:[]))
    };
  }

  function setSignal(active,now=performance.now()){
    if(!signal)return false;
    flowStarted=active?now:null;
    flowPhase='';
    signal.root.visible=active;
    paint();
    return active;
  }

  function advanceSignal(now,mode,reduce){
    if(flowStarted===null||!signal)return '';
    const elapsed=reduce?2600:Math.max(0,now-flowStarted);
    const phase=elapsed>=2600?'complete':elapsed>=1660?'merge':elapsed>=1360?'received':'send';
    if(flowPhase==='complete'&&phase==='complete'){
      signal.relayFront.visible=mode==='front';
      return phase;
    }
    function updateRoute(route,start,duration){
      const progress=(elapsed-start)/duration;
      const sent=progress>=0;
      const color=sent?route.color:0x9aabc0;
      route.line.material.color.setHex(color);
      route.arrow.setColor(color);
      route.particle.visible=sent&&progress<1;
      if(route.particle.visible){
        const point=route.curve.getPointAt(progress);
        route.particle.position.copy(point).setY(.38);
      }
    }
    signal.outgoing.forEach((route,index)=>updateRoute(route,index*390,580));
    signal.incoming.forEach(route=>updateRoute(route,1660,940));
    signal.relayMesh.material.emissive.setHex(elapsed>=1360?0x996a18:0x000000);
    signal.relayMesh.material.emissiveIntensity=.3;
    signal.relayFront.visible=mode==='front';
    if(phase!==flowPhase){
      flowPhase=phase;
      paint();
    }
    return phase;
  }

  function magnifyBounds(id){
    const group=tiles.get(id)?.group;
    if(!group)return null;
    const {x,y,z}=group.position;
    return new THREE.Box3(
      new THREE.Vector3(x-width/2-.10,y,z-depth/2-.10),
      new THREE.Vector3(x+width/2+.10,y+1.52,z+depth/2+.10)
    );
  }
  function animate(now,mode,reduce){
    const elapsed=(now-pulseStart)/640;
    for(const [id,{group,frontLabel}] of tiles){
      const lift=!reduce&&id===selectedId&&elapsed<1?Math.sin(Math.PI*elapsed)*.14:0;
      group.position.y=baseY+lift;
      frontLabel.visible=mode==='front';
    }
  }
  return {objects,select,animate,magnifyBounds,setSignal,advanceSignal,hasSignal:!!signal};
}
