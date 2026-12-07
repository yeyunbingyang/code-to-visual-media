// Three.js r160. Scene coordinates are book widths, with +Y pointing upward.
function createBook(canvas) {
  const T = THREE;
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(33, 1, .1, 100);
  scene.add(new T.HemisphereLight(0xfffbef, 0xb3b5a6, 2));
  const sun = new T.DirectionalLight(0xfff8ef, 1.65);
  sun.position.set(-5,10,6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-9,right:9,top:8,bottom:-8});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias = .015;
  scene.add(sun);

  function mesh(geometry, color, x,y,z, parent=scene) {
    const item = new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.92,flatShading:true}));
    item.position.set(x,y,z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function box(color,x,y,z,w,h,d,parent) {
    return mesh(new T.BoxGeometry(w,h,d),color,x,y,z,parent);
  }
  box(0x9b492e,0,-.24,0,13,.22,6.4);
  for (const side of [-1,1]) {
    box(0xd4cbb8,side*3.19,-.065,0,6.33,.23,6.12);
    box(0xe8e1d2,side*3.19,.075,0,6.33,.09,6.12);
  }
  box(0xb88d54,0,-.07,.06,.13,.21,6.45);
  // Keep the binding and page block fixed while the pop-up inserts fold flat.
  for (const side of [-1,1]) {
    for (let layer=0; layer<4; layer++) box(0xe7d3ae,side*3.19,-.13+layer*.043,3.061,6.3,.012,.012);
  }
  box(0xad4e30,.13,-.19,3.63,.2,.04,1.3);
  const inserts = Array.from({length:7},()=>new T.Group());
  for(const side of [-1,1]){
    const inset=paperPrint(512,480,p=>{
      p.fillStyle=side<0?'#dfd4bd':'#e0d7c2';
      p.beginPath();p.roundRect(0,0,512,480,14);p.fill();
      if(side<0){
        p.fillStyle='#514b3d';p.font='bold 14px serif';p.fillText('体重秤示数',22,36);
        p.font='italic 13px Georgia';p.fillText('N = m (g + a)',22,55);
      }
    });
    inset.scale.set(5.98,5.73,1);inset.rotation.x=-Math.PI/2;inset.position.set(side*3.21,.123,0);
    inset.castShadow=false;scene.add(inset);
  }
  const fixed = new Set(scene.children);
  // Two cream-edged sheets overlap like the tabs of a theatre book.
  const backTown=paperPrint(950,256,p=>townStrip(p,[
    [12,65,102,'flat','#ba903e'],[74,72,131,'steps','#665746'],[170,85,70,'gable','#bb7842'],
    [244,99,123,'dome','#c69c55'],[333,72,130,'flat','#b19154'],[397,73,102,'gable','#915c39'],
    [465,91,85,'steps','#a37b4e'],[550,97,128,'dome','#cba05b'],[657,53,130,'gable','#906538'],
    [723,85,88,'steps','#84734f'],[812,86,116,'flat','#ae874d']]));
  backTown.scale.set(10.9,3,1);backTown.position.set(2.75,1.57,-2.42);scene.add(backTown);
  const frontTown=paperPrint(950,256,p=>townStrip(p,[
    [4,81,45,'gable','#645443'],[81,82,61,'gable','#87603c'],[160,67,46,'flat','#c49754'],
    [226,91,48,'gable','#574b3c'],[312,76,57,'gable','#845437'],[385,79,43,'flat','#be9456'],
    [458,86,67,'gable','#715a40'],[541,96,57,'gable','#9c754d'],[633,83,73,'gable','#514a40'],
    [716,75,49,'gable','#b77c43'],[790,93,56,'gable','#835938'],[880,60,48,'gable','#674933']]));
  frontTown.scale.set(10.9,3,1);frontTown.position.set(2.44,1.58,-2.1);scene.add(frontTown);
  box(0xc5bca8,3.2,.131,1.85,5.9,.02,.41);
  for(let x=.52;x<6;x+=.62) box(0xfff1d5,x,.15,1.85,.27,.012,.033);
  for(const [x,z] of [[-5.4,-1.7],[.9,1.9],[5.5,1.7]]){
    box(0x705034,x,.4,z,.14,.6,.14);
    if(x<0){
      for(let layer=0;layer<3;layer++) mesh(new T.ConeGeometry(.36-layer*.07,.55,5),[0x536f49,0x627e51,0x72905c][layer],x,.53+layer*.26,z);
      continue;
    }
    mesh(new T.IcosahedronGeometry(.52),0x80964e,x,.99,z);
  }
  const brass=0x996a3a, ink=0x26483e;
  for(const x of [2,3.72]) for(const z of [-.64,.65]) box(brass,x,2.55,z,.11,4.9,.11);
  for(const y of [.24,2.55,4.88]) box(brass,2.86,y,-.64,1.82,.12,.11);
  const roof=mesh(new T.ConeGeometry(1.64,1.03,4),0xcd6238,2.86,5.51,0);
  roof.rotation.y=Math.PI/4+.22;
  roof.material.flatShading=true;
  roof.scale.set(1.09,1,.94);
  const car=new T.Group();
  car.position.x=2.86;
  scene.add(car);
  box(ink,0,.06,0,1.56,.13,1.16,car);
  box(0x3d8071,0,.68,-.53,1.56,1.28,.1,car);
  box(ink,0,1.38,0,1.56,.10,.72,car);
  for(const x of [-.72,.72]) box(0x56867b,x,.69,.49,.07,1.32,.07,car);
  const person=paperPrint(180,180,passengerPrint);
  person.scale.set(1.13,1.13,1);person.position.set(0,.72,.51);
  person.material.emissive.setHex(0x4b443d);
  car.add(person);
  box(0xd1c7af,2.86,2.55,-.72,1.68,4.78,.05);
  for(const y of [1.94,3.20]) box(brass,2.86,y,.65,1.8,.065,.08);
  const cable=box(ink,2.86,3,0,.04,1,.04);
  const dialX=-3.12, dialZ=.65;
  mesh(new T.CylinderGeometry(1.59,1.60,.025,80),0x594c3e,dialX,.15,dialZ);
  mesh(new T.CylinderGeometry(1.57,1.57,.02,80),0xeee6d6,dialX,.173,dialZ);
  for(let i=0;i<=24;i++){
    const a=(i/24-.5)*Math.PI*1.5;
    const tick=box(ink,dialX+1.42*Math.sin(a),.195,dialZ-1.42*Math.cos(a),.03,.02,i%4?.12:.23);
    tick.rotation.y=-a;
  }
  const needle=new T.Group();
  needle.position.set(dialX,.23,dialZ);
  scene.add(needle);
  box(0xb74726,0,0,-.65,.065,.04,1.36,needle);
  mesh(new T.CylinderGeometry(.1,.1,.07,16),ink,dialX,.25,dialZ);
  const face = document.createElement('canvas');
  face.width=face.height=512;
  const print = face.getContext('2d');
  const texture = new T.CanvasTexture(face);
  texture.colorSpace=T.SRGBColorSpace;
  const plate = new T.Mesh(new T.PlaneGeometry(3.15,3.15),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  plate.rotation.x=-Math.PI/2;
  plate.position.set(dialX,.205,dialZ);
  scene.add(plate);
  const tag=document.createElement('canvas');
  tag.width=320; tag.height=92;
  const tagInk=tag.getContext('2d');
  const tagMap=new T.CanvasTexture(tag);
  tagMap.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Sprite(new T.SpriteMaterial({map:tagMap}));
  plaque.position.set(1.42,.79,.54);
  plaque.scale.set(1.24,.36,1);
  car.add(plaque);
  let lastForce;
  function printDial(value){
    if(value===lastForce) return;
    lastForce=value;
    print.clearRect(0,0,512,512);
    print.textAlign='center';
    print.fillStyle='#423826';
    print.font='bold 22px Georgia';
    for(let n=0;n<=1200;n+=200){
      const a=(n/1200-.5)*1.5*Math.PI;
      print.fillText(n,256+179*Math.sin(a),263-179*Math.cos(a));
    }
    print.font='italic bold 42px Georgia';
    print.fillText(value===null?'? N':value+' N',256,365);
    texture.needsUpdate=true;
    tagInk.fillStyle='#f8e9c9';
    tagInk.fillRect(0,0,320,92);
    tagInk.fillStyle='#382b19';
    tagInk.font='bold 43px serif';
    tagInk.textAlign='center';
    tagInk.fillText('示数 '+(value??'?')+' N',160,62);
    tagMap.needsUpdate=true;
  }
  // Folded paper clouds on brass stems behind the town.
  for(const [x,height] of [[-.9,3.4],[4.9,4.1]]){
    box(0xc6b88d,x,height/2,-2.55,.026,height,.026);
    for(const [dx,dy,r] of [[-.3,0,.28],[0,.12,.36],[.33,0,.26]]){
      const puff=mesh(new T.SphereGeometry(r,20,12),0xece4d2,x+dx,height+dy,-2.55);
      puff.scale.z=.10; puff.material.flatShading=false;
    }
  }
  for(const item of [...scene.children]) if(!fixed.has(item)) inserts[5].add(item);
  inserts.forEach(group=>scene.add(group));
  const apple=mesh(new T.IcosahedronGeometry(.39,2),0xb64d31,0,3,0,inserts[0]);
  box(brass,-1.24,2,0,.22,3.8,.24,inserts[0]);
  box(brass,-.68,3.78,0,1.35,.15,.19,inserts[0]);
  const cart=new T.Group();
  inserts[1].add(cart);
  box(0x438176,0,.68,0,1.4,.64,.84,cart);
  for(const x of [-.45,.45]) for(const z of [-.47,.47]){
    const wheel=mesh(new T.CylinderGeometry(.26,.26,.12,20),ink,x,.38,z,cart);
    wheel.rotation.x=Math.PI/2;
  }
  box(brass,0,.15,0,9,.08,1.22,inserts[1]);
  const spring=new T.Group();
  inserts[2].add(spring);
  const points=[];
  for(let i=0;i<=144;i++){
    const a=i*Math.PI/9;
    points.push(new T.Vector3(.23*Math.cos(a),-i/144,.23*Math.sin(a)));
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),144,.035,6,false),brass,0,0,0,spring);
  spring.position.y=3.8;
  box(ink,-1,2,0,.16,3.8,.2,inserts[2]);
  box(ink,-.5,3.86,0,1.2,.15,.25,inserts[2]);
  const weight=box(0x397868,0,2,0,.68,.66,.68,inserts[2]);
  const beam=new T.Group();
  beam.position.y=1.35;
  inserts[3].add(beam);
  mesh(new T.ConeGeometry(.8,1.2,4),brass,0,.73,0,inserts[3]);
  box(ink,0,0,0,5.8,.14,.5,beam);
  box(0xb87944,-1.6,.42,0,.65,.65,.65,beam);
  const load=box(0xb87944,1.6,.42,0,.65,.65,.65,beam);
  const pendulum=inserts[4];
  for(const x of [-1.5,1.5]) box(brass,x,2.05,0,.17,3.85,.22,pendulum);
  box(brass,0,4,0,3.24,.2,.24,pendulum);
  const pivot=new T.Group();
  pivot.position.y=3.96;
  pendulum.add(pivot);
  const thread=box(ink,0,-1,0,.036,1,.036,pivot);
  const bob=mesh(new T.IcosahedronGeometry(.34,1),0xc17a36,0,-2,0,pivot);
  const space=inserts[6];
  const earth=mesh(new T.IcosahedronGeometry(1.24,2),0x437f7a,0,1.95,0,space);
  earth.geometry.setAttribute('color',new T.Float32BufferAttribute(
    Array.from(earth.geometry.attributes.position.array,(_,i)=>{
      const pos=earth.geometry.attributes.position;
      const v=Math.floor(i/3);
      const land=Math.sin(pos.getX(v)*4)+Math.cos(pos.getY(v)*5)+Math.sin(pos.getZ(v)*3)>.5;
      return land?[1,.98,.54][i%3]:[.67,.88,1][i%3];
    }),3));
  earth.material.vertexColors=true;
  const orbit=new T.Group();
  orbit.position.y=1.95;
  orbit.rotation.z=.19;
  space.add(orbit);
  const ring=mesh(new T.TorusGeometry(2.6,.022,6,96),0xaa8847,0,0,0,orbit);
  ring.rotation.x=Math.PI/2;
  const satellite=new T.Group();
  orbit.add(satellite);
  box(0xd6ac58,0,0,0,.35,.38,.35,satellite);
  for(const side of [-1,1]) box(0x416581,side*.44,0,0,.5,.07,.38,satellite);
  const leafGeometry=new T.PlaneGeometry(6.33,6.1,40,1);
  leafGeometry.rotateX(-Math.PI/2);
  leafGeometry.translate(3.165,0,0);
  const leaf=new T.Mesh(leafGeometry,new T.MeshStandardMaterial({color:0xf3e4c3,side:T.DoubleSide}));
  leaf.castShadow=leaf.receiveShadow=true;
  leaf.position.y=.15;
  scene.add(leaf);
  leaf.visible=false;
  const flat=leafGeometry.attributes.position.array.slice();
  function turn(from,to,t){
    const angle=Math.PI*(to>from?t:1-t);
    const position=leafGeometry.attributes.position;
    for(let i=0;i<position.count;i++){
      const x=flat[i*3];
      const bend=angle+.33*Math.sin(angle)*(1-x/6.33);
      position.setXY(i,x*Math.cos(bend),x*Math.sin(bend));
    }
    position.needsUpdate=true;
    leafGeometry.computeVertexNormals();
    leafGeometry.computeBoundingSphere();
    leaf.visible=t>0 && t<1;
    inserts.forEach((group,index)=>{
      group.visible=index===(t<.5?from:to);
      group.scale.y=Math.max(.002,Math.abs(Math.cos(t*Math.PI)));
    });
    render();
  }
  function pose(index,length,time){
    const progress=Math.min(1,time);
    apple.position.y=.52+(1.4+.8*length)*(1-progress*progress);
    cart.position.x=-3+progress*progress*(2+length);
    spring.scale.y=1+progress*(.4+.4*length);
    weight.position.y=3.47-spring.scale.y;
    load.position.x=.8+.8*length;
    beam.rotation.z=(1-length)*.13*progress;
    const distance=1.3+length*.78;
    thread.scale.y=distance;
    thread.position.y=-distance/2;
    bob.position.y=-distance;
    pivot.rotation.z=.36*Math.cos(time*Math.sqrt(10/distance));
    satellite.position.set(2.6*Math.cos(time),0,2.6*Math.sin(time));
    satellite.rotation.y=-time;
    render();
  }
  let yaw=-.045, pitch=.50;
  function render(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio()) || renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const distance=Math.max(14.5,26.4/camera.aspect);
    camera.position.set(distance*Math.sin(yaw)*Math.cos(pitch),2.12+distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(0,2.12,0);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function rotate(dx,dy){
    yaw+=dx;
    pitch=Math.max(.18,Math.min(1.25,pitch+dy));
    render();
  }
  let drag=null;
  let edgeStart;
  const ray=new T.Raycaster();
  const pagePlane=new T.Plane(new T.Vector3(0,1,0),-.12);
  function pageEdge(event){
    const bounds=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2),camera);
    const hit=ray.ray.intersectPlane(pagePlane,new T.Vector3());
    return hit && Math.abs(hit.z)<=3.1 && Math.abs(hit.x)>4.9 && Math.abs(hit.x)<6.5 ? Math.sign(hit.x) : 0;
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];edgeStart=pageEdge(e);};
  canvas.onpointermove=e=>{
    if(!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    if(edgeStart)return;
    rotate((drag[0]-e.clientX)*.008,(e.clientY-drag[1])*.006);
    drag=[e.clientX,e.clientY];
  };
  canvas.onpointerup=e=>{
    if(drag && edgeStart && (drag[0]-e.clientX)*edgeStart>32){
      canvas.dispatchEvent(new CustomEvent('bookturn',{detail:edgeStart}));
    }
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.ondblclick=()=>{yaw=-.045;pitch=.50;render();};
  canvas.onkeydown=e=>{
    const step={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];
    if(step){e.preventDefault();rotate(...step);}
  };
  function update(lift,force){
    printDial(force);
    car.position.y=.21+lift*3.14;
    const top=car.position.y+1.44;
    cable.scale.y=5.03-top;
    cable.position.y=(5.03+top)/2;
    needle.visible=force!==null;
    needle.rotation.y=(.5-force/1200)*Math.PI*1.5;
    render();
  }
  return {update,turn,pose};
}
