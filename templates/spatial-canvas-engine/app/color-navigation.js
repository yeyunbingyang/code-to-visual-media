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
  let selectedId,pulseStart;
  function select(id){
    if(id===selectedId)return;
    selectedId=id;
    pulseStart=performance.now();
    for(const [key,{slabMaterial,rim}] of tiles){
      rim.visible=key===id;
      slabMaterial.emissive.setHex(key===id?0x426783:0x000000);
      slabMaterial.emissiveIntensity=.34;
    }
    for(const link of links){
      const active=link.from===id||link.to===id;
      const color=active?0x203f81:link.color;
      link.line.material.color.setHex(color);
      link.marker.setColor(color);
    }
  }
  function animate(now,mode,reduce){
    const elapsed=(now-pulseStart)/640;
    for(const [id,{group,frontLabel}] of tiles){
      const lift=!reduce&&id===selectedId&&elapsed<1?Math.sin(Math.PI*elapsed)*.14:0;
      group.position.y=baseY+lift;
      frontLabel.visible=mode==='front';
    }
  }
  return {objects,select,animate};
}
