// Three.js r160. Scene coordinates are book widths, with +Y pointing upward.
function createBook(canvas) {
  const T = THREE;
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(33, 1, .1, 100);
  scene.add(new T.HemisphereLight(0xfff1d7, 0xb3b99b, 2));
  const sun = new T.DirectionalLight(0xffe3ba, 2.4);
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
  box(0x973e23,0,-.24,0,13,.22,6.4);
  for (const side of [-1,1]) {
    box(0xd6b68b,side*3.19,-.065,0,6.33,.23,6.12);
    box(0xf3e5bd,side*3.19,.075,0,6.33,.09,6.12);
  }
  box(0xb88d54,0,-.07,.06,.13,.21,6.45);
  box(0xc0af88,1,.13,2.1,9,.02,.56);
  for(let i=-3;i<=5;i++) box(0xffebbd,i,.15,2.1,.46,.018,.05);
  for(let i=0;i<13;i++){
    const x=-4.45+i*.78, h=[.87,1.22,.72,1.58][i%4];
    box([0xab7852,0xd29c57,0x856249][i%3],x,.12+h/2,-2,.72,h,.52);
    const roof=mesh(new T.ConeGeometry(.64,.48,4),0xad593a,x,h+.34,-2);
    roof.rotation.y=Math.PI/4;
    for(const dx of [-.17,.17]) box(0xffdda0,x+dx,h-.18,-1.73,.13,.24,.03);
  }
  for(const [x,z] of [[-5.4,-1.7],[.9,1.9],[5.5,1.7]]){
    box(0x705034,x,.4,z,.14,.6,.14);
    mesh(new T.IcosahedronGeometry(.52),0x80964e,x,.99,z);
  }
  const brass=0x996a3a, ink=0x26483e;
  for(const x of [2,3.72]) for(const z of [-.64,.65]) box(brass,x,2.55,z,.11,4.9,.11);
  for(const y of [.24,2.55,4.88]) box(brass,2.86,y,-.64,1.82,.12,.11);
  const roof=mesh(new T.ConeGeometry(1.64,1.03,4),0xcd6238,2.86,5.51,0);
  roof.rotation.y=Math.PI/4;
  const car=new T.Group();
  car.position.x=2.86;
  scene.add(car);
  box(ink,0,.06,0,1.56,.13,1.16,car);
  box(0x3d8071,0,.68,-.53,1.56,1.28,.1,car);
  box(ink,0,1.38,0,1.56,.12,1.16,car);
  for(const x of [-.72,.72]) box(0x56867b,x,.69,.49,.07,1.32,.07,car);
  for(const x of [-.1,.1]) box(0x323f45,x,.34,.07,.14,.38,.16,car);
  box(0x365c77,0,.71,.07,.45,.44,.22,car);
  mesh(new T.SphereGeometry(.18,10,8),0xe7ba8e,0,1.07,.07,car);
  const cable=box(ink,2.86,3,0,.04,1,.04);
  const dialX=-3.12, dialZ=.65;
  mesh(new T.CylinderGeometry(1.68,1.72,.14,80),brass,dialX,.21,dialZ);
  mesh(new T.CylinderGeometry(1.60,1.60,.07,80),0xfff1cf,dialX,.31,dialZ);
  for(let i=0;i<=24;i++){
    const a=(i/24-.5)*Math.PI*1.5;
    const tick=box(ink,dialX+1.42*Math.sin(a),.36,dialZ-1.42*Math.cos(a),.03,.02,i%4?.12:.23);
    tick.rotation.y=-a;
  }
  const needle=new T.Group();
  needle.position.set(dialX,.40,dialZ);
  scene.add(needle);
  box(0xb74726,0,0,-.65,.065,.04,1.36,needle);
  mesh(new T.CylinderGeometry(.1,.1,.07,16),ink,dialX,.46,dialZ);
  let yaw=.13, pitch=.47;
  function render(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio()) || renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const distance=Math.max(12.6,25/camera.aspect);
    camera.position.set(distance*Math.sin(yaw)*Math.cos(pitch),1.6+distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(0,1.6,0);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function rotate(dx,dy){
    yaw+=dx;
    pitch=Math.max(.18,Math.min(1.25,pitch+dy));
    render();
  }
  let drag=null;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
  canvas.onpointermove=e=>{
    if(!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    rotate((drag[0]-e.clientX)*.008,(e.clientY-drag[1])*.006);
    drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.ondblclick=()=>{yaw=.13;pitch=.47;render();};
  canvas.onkeydown=e=>{
    const step={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];
    if(step){e.preventDefault();rotate(...step);}
  };
  return function update(lift,force){
    car.position.y=.21+lift*3.14;
    const top=car.position.y+1.44;
    cable.scale.y=5.03-top;
    cable.position.y=(5.03+top)/2;
    needle.rotation.y=(.5-force/1200)*Math.PI*1.5;
    render();
  };
}
