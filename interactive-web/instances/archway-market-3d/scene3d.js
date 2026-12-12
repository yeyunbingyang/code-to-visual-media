// 真实三维几何以参考的 512 像素标尺布置。Z 朝向街面，Y 向上。
const SIZE = 512;
const PPU = 40;
const RISE = 444;
const { sin, cos, PI } = Math;
const X = x => (x - 256) / PPU;
const Y = y => (RISE - y) / PPU;

// 舞台由调用方提供 Three.js 和根节点。每次创建独立的材质与几何，随舞台卸载释放。
export function createMarketArtwork(T, stage = 'final', root = new T.Scene()) {
  function random(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function texture(kind, colors) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const rand = random(78 + colors[0]);
    const fill = (c, x, y, w, h) => {
      ctx.fillStyle = '#' + c.toString(16).padStart(6, '0');
      ctx.fillRect(x, y, w, h);
    };
    fill(colors[0], 0, 0, 32, 32);
    for (let i = 0; i < 140; i++) {
      const x = Math.floor(rand() * 32), y = Math.floor(rand() * 32);
      const w = kind === 'wood' ? 2 + rand() * 9 : 1 + rand() * 4;
      fill(colors[1 + (rand() < .24 ? 1 : 0)], x, y, Math.round(w), rand() < .22 ? 2 : 1);
    }
    if (kind === 'brick') {
      for (let y = 0; y < 32; y += 8) {
        fill(colors[1], 0, y, 32, 1);
        for (let x = y % 16 === 0 ? 0 : 8; x < 32; x += 16) fill(colors[1], x, y, 1, 8);
      }
    }
    const tex = new T.CanvasTexture(canvas);
    tex.minFilter = tex.magFilter = T.NearestFilter;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.generateMipmaps = false;
    setTextureColorSpace(tex);
    return tex;
  }
  function setTextureColorSpace(tex) {
    if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    else tex.encoding = T.sRGBEncoding;
  }
  function sizeMat(color, map, roughness = .91) {
    return new T.MeshStandardMaterial({color,map,roughness});
  }
  const stone = sizeMat(0xa7a3b1,texture('brick',[0x655f70,0x383545,0x807382]));
  const cutStone = [
    sizeMat(0x98949d,texture('stone',[0x66626f,0x434253,0x8d8190])),
    sizeMat(0xad9590,texture('stone',[0x756a67,0x504650,0x8e7b72])),
    sizeMat(0x8c91ab,texture('stone',[0x686878,0x444355,0x93828b])),
  ];
  const paving = sizeMat(0xd5d2c9,texture('stone',[0xcac6c7,0xacb3b4,0xe3d2c1]));
  const wood = sizeMat(0xb89073,texture('wood',[0x8b5739,0x513129,0xbe7951]));
  const beam = sizeMat(0x714331,texture('wood',[0x8e5e45,0x472d29,0x9e654b]));
  const shade = sizeMat(0x413c52,texture('wood',[0x857376,0x655764,0x967e74]));
  const tile = sizeMat(0xb37972,texture('stone',[0x8e5055,0x523244,0xb16a64]));
  const coolTile = sizeMat(0x98b0aa,texture('stone',[0x698181,0x4b535d,0xb6b9a4]));
  const towerStone = sizeMat(0xe6d6b5,texture('brick',[0xafa395,0x777574,0xd5bda3]));
  const towerRoof = sizeMat(0x77989b,texture('stone',[0x626e6d,0x445565,0xa3a494]));
  const metal = sizeMat(0x5c3d2f,null,.53);
  const gold = sizeMat(0xb47f40,null,.53);
  const glass = [0x30836d,0x997548,0x6c9d9a,0x995342,0x716394,0xbb803b].map(color=>new T.MeshStandardMaterial({color,roughness:.34,metalness:.16,emissive:color,emissiveIntensity:.08}));
  const redCloth = sizeMat(0xc85f59,texture('wood',[0xaf4d43,0x753037,0xc96451]));
  const goldCloth = sizeMat(0xef9e76,texture('wood',[0xbb8a5c,0x886358,0xd4a276]));
  const warmGlass = new T.MeshBasicMaterial({color:0xffcb72});
  const tealGlass = new T.MeshBasicMaterial({color:0x8adccb});
  const skin = sizeMat(0xa87d64);
  const gray = new T.MeshStandardMaterial({color:0xc1c5c8,roughness:.92});

  function mesh(parent, geometry, material, x, y, z) {
    const object = new T.Mesh(geometry,material);
    object.position.set(x,y,z);
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  const unitBox = new T.BoxGeometry(1,1,1);
  function box(parent,x,y,z,w,h,depth,material) {
    const b = mesh(parent,unitBox,material,X(x),Y(y),z);
    b.scale.set(w/PPU,h/PPU,depth);
    return b;
  }
  function path(points) {
    const shape = new T.Shape();
    points.forEach(([x,y],i)=> i ? shape.lineTo(X(x),Y(y)) : shape.moveTo(X(x),Y(y)));
    shape.closePath();
    return shape;
  }
  function prism(parent,points,z,depth,material) {
    return mesh(parent,new T.ExtrudeGeometry(path(points),{depth,bevelEnabled:false,curveSegments:8}),material,0,0,z);
  }
  function lathe(parent,x,y,z,profile,material,steps=10) {
    return mesh(parent,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),steps),material,X(x),Y(y),z);
  }
  function instances(parent,geometry,material,items) {
    const group = new T.InstancedMesh(geometry,material,items.length);
    const transform = new T.Object3D();
    items.forEach(([x,y,z,w,h,d,tint,rotation],i)=>{
      transform.position.set(x,y,z);
      transform.scale.set(w,h,d);
      transform.rotation.set(0,rotation??0,0);
      transform.updateMatrix();
      group.setMatrixAt(i,transform.matrix);
      if(tint)group.setColorAt(i,new T.Color(tint));
    });
    group.castShadow = group.receiveShadow = true;
    parent.add(group);
    return group;
  }
  function skyTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const c = canvas.getContext('2d');
    const rand = random(803);
    const field = c.createLinearGradient(0,0,0,512);
    field.addColorStop(0,'#4a9db1');
    field.addColorStop(.4,'#72bfc1');
    field.addColorStop(1,'#87989b');
    c.fillStyle=field;c.fillRect(0,0,512,512);
    const colors=['#9bcdca','#b7ded0','#d9ead0','#ebedcc'];
    for (const [x,y,w,h] of [[132,116,26,10],[172,96,21,8],[195,83,14,11],[264,82,23,11],[293,60,22,15],[338,32,19,15],[251,132,16,9]]) {
      for(let i=0;i<38;i++){
        const dx=(rand()*2-1)*w,dy=(rand()*2-1)*h,r=3+rand()*8;
        c.fillStyle=colors[Math.floor(rand()*colors.length)];
        c.fillRect(Math.floor(x+dx-r),Math.floor(y+dy),Math.floor(r*2),3+Math.floor(rand()*6));
      }
    }
    const tex=new T.CanvasTexture(canvas);
    setTextureColorSpace(tex);tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;
    return tex;
  }

  const upperRoof = { x:415,y:98,z:-1.38,width:238,pitch:34,depth:2.0,
    profile:t=>31-52*sin(PI*t*.83)**.91+3*t };
  function roofHeight({y,pitch,profile},t,d,curved){
    return y-pitch*(.72*d+.28*d*d)+profile(t)+(curved?8*sin(PI*d)*sin(PI*t):0);
  }
  function upperRoofAt(x,z){
    const t=(x-upperRoof.x+upperRoof.width/2)/upperRoof.width;
    const d=(upperRoof.z+upperRoof.depth-z)/upperRoof.depth;
    return roofHeight(upperRoof,t,d,true);
  }
  const archSpecs=[
    {id:'left-arch',cx:134,spring:260,rx:47,rise:44,top:188,base:296,left:63,right:191,z:-.54,depth:.63},
    {id:'center-arch',cx:245,spring:260,rx:44,rise:42,top:188,base:296,left:191,right:313,z:-.54,depth:.63},
    {id:'upper-arch',cx:418,spring:166,rx:72,rise:74,top:81,base:209,left:313,right:512,z:-.38,depth:.78},
  ];
  function arcade(parent, a, detailed=true) {
    const {id,cx,spring,rx,rise,top,base,left,right,z,depth}=a;
    const group=new T.Group();group.name=id;parent.add(group);
    const radial=(t,offset=0)=>[cx+cos(t)*(rx+offset),spring-sin(t)*(rise+offset)];
    const bottomLeft=[cx-rx,base],bottomRight=[cx+rx,base];
    const curve=Array.from({length:33},(_,i)=>radial(i*PI/32));
    // 门洞从墙体底边开口。轮廓沿右柱进入拱洞，再沿左柱返回外墙。
    const topLine=id==='upper-arch'
      // 墙帽跟随墙体前缘的屋顶高程。向下留出檐底装饰所需空间。
      ? Array.from({length:30},(_,i)=>{
        const tx=left+(right-left)*i/29;
        return [tx,upperRoofAt(tx,z+depth)+1.7];
      })
      : [[left,top],[right,top]];
    prism(group,[[left,base],...topLine,[right,base],bottomRight,...curve,bottomLeft],z,depth,stone);
    if(!detailed)return;
    const count=id==='upper-arch'?21:15;
    const rand=random(id==='upper-arch'?339:56);
    for(let i=0;i<count;i++) {
      const lo=(i+(i===0?0:.13*sin(i*2)))*PI/count;
      const hi=(i+.92)*PI/count;
      const thick=9+rand()*4;
      const k=(lo+hi)/2;
      const depthWithLip=depth+.118+rand()*.045;
      const frontZ=z-.035+depthWithLip;
      function stoneEdge(angle,offset){
        const [x,y]=radial(angle,offset);
        return [x,id==='upper-arch'?Math.max(y,upperRoofAt(x,frontZ)+2.3):y];
      }
      prism(group,[stoneEdge(lo,-.5),stoneEdge(k,-.6),stoneEdge(hi,-.25),stoneEdge(hi,thick-1),
        stoneEdge(k,thick),stoneEdge(lo,thick-2)],z-.035,depthWithLip,cutStone[i%3]);
    }
    for (const x of [cx-rx-5,cx+rx+5]) {
      box(group,x,(spring+base)/2,z+depth*.53,10,base-spring,depth+.13,cutStone[1]);
      box(group,x,spring+1,z+depth*.53,13,5,depth+.2,cutStone[0]);
    }
  }

  // 从檐口往脊线逐步抬瓦。排瓦跟随同一曲面，檐口薄板遮住筒瓦背面。
  function roof(parent,x,y,z,width,pitch,depth,material,profile=()=>0) {
    const group=new T.Group();group.name=x>300?'右上曲檐':'左侧瓦顶';parent.add(group);
    const front=z+depth;
    const roofY=(t,d)=>Y(roofHeight({y,pitch,profile},t,d,x>300));
    const roofX=t=>X(x-width/2+t*width);
    const subjects = [0,.10,.24,.40,.57,.71,.85,1];
    const cover=material.clone();cover.side=T.DoubleSide;
    const positions=[],uv=[];
    function quad(t0,t1,d0,d1){
      for(const [t,d] of [[t0,d0],[t1,d0],[t1,d1],[t0,d0],[t1,d1],[t0,d1]]) {
        positions.push(roofX(t),roofY(t,d),front-depth*d);
        uv.push(t*5,d*2);
      }
    }
    for(let i=0;i<subjects.length-1;i++)for(let row=0;row<8;row++)quad(subjects[i],subjects[i+1],row/8,(row+1)/8);
    const deck=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3))
      .setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    deck.computeVertexNormals();
    mesh(group,deck,cover,0,0,0);
    const edge=Array.from({length:25},(_,i)=>[x-width/2+i*width/24,y+profile(i/24)]);
    const eaveMaterial=sizeMat(x>300?0xa47b79:0x8d6f62,null,.76);
    prism(group,[...edge,...edge.map(([px,py])=>[px,py+3]).reverse()],front-.115,.16,beam);
    const rand=random(Math.floor(x*11)),tiles=[];
    const rows=Math.ceil(depth/.18);
    for(let row=0;row<=rows;row++){
      const d=row/rows;
      for(let q=2+(row%2)*1.8;q<width-1;q+=3.9+rand()*.52){
        const t=q/width;
        const tint=[0xc2a4ac,0xd9cbc3,0x91777f,0xc99891][Math.floor(rand()*4)];
        tiles.push([roofX(t),roofY(t,d)+.022,front-depth*d,.087+rand()*.032,.062,depth/rows*.94,tint,0]);
      }
    }
    const barrel = new T.CylinderGeometry(.49,.54,1,7,1,false).rotateX(PI/2);
    instances(group,barrel,material,tiles);
    // 檐头的前沿高光只落在隔几列的瓦端。
    for(let q=3;q<width-3;q+=5.5){
      const t=q/width;
      const rim=mesh(group,new T.TorusGeometry(.032,.009,4,8),eaveMaterial,roofX(t),roofY(t,0)+.018,front+.062);
      rim.scale.y=.75;
    }
  }

  function tower(parent,x,top,base,w,z,detailed) {
    const shaftHeight=base-top-w*1.45;
    const topShaft=base-shaftHeight;
    const f=w/PPU;
    const g=new T.Group();g.name='远景尖塔';parent.add(g);
    lathe(g,x,base,z,[[0,0],[f*.5,0],[f*.5,shaftHeight/PPU],[f*.54,shaftHeight/PPU]],towerStone,8);
    if(!detailed){
      lathe(g,x,topShaft,z,[[f*.58,0],[.018,w*1.45/PPU]],towerRoof,8);
      return;
    }
    lathe(g,x,topShaft,z,[[f*.61,0],[f*.53,.09],[f*.42,w*.42/PPU],[f*.26,w*.97/PPU],[.014,w*1.45/PPU]],towerRoof,8);
    for(let y=topShaft+8;y<base-4;y+=18) {
      lathe(g,x,y,z,[[f*.52,0],[f*.58,.015],[f*.58,.047],[f*.5,.06]],towerStone,8);
      box(g,x,y+8,z+f*.45,Math.max(2,w*.19),9,.022,shade);
    }
    for(const side of [-1,1]) {
      const px=x+side*w*.37;
      lathe(g,px,topShaft+3,z+f*.13,[[.069,0],[.069,.19],[.018,.37]],towerRoof,6);
    }
  }
  function jar(parent,x,y,z,h,r,palette) {
    const bottle=lathe(parent,x,y,z,[[0,0],[r*.79,0],[r,.028],[r,h*.40],[r*.89,h*.67],[r*.42,h*.79],[r*.4,h],[0,h]],palette,10);
    bottle.name='玻璃瓶身';
    lathe(parent,x,y-h*PPU,z,[[r*.47,0],[r*.53,.011],[r*.48,.04],[0,.04]],gold,8);
  }
  function shelf(parent, x1,x2,y,z,serial) {
    const h=x2-x1, rand=random(serial);
    box(parent,(x1+x2)/2,y+2,z,h,5,.52,wood);
    box(parent,(x1+x2)/2,y,z+.26,h,1.8,.062,gold);
    const jars=new T.Group();jars.name='货架瓶罐';parent.add(jars);
    for(let x=x1+4;x<x2-2;x+=6+rand()*5) {
      jar(jars,x,y-.9,z+.08+rand()*.15,.13+rand()*.28,.039+rand()*.064,glass[Math.floor(rand()*glass.length)]);
    }
  }
  function table(parent,x,y,z,w,h) {
    for(const tx of [x-w/2+4,x+w/2-4]){
      box(parent,tx,y+h/2,z-.22,5,h,.11,beam);
      box(parent,tx,y+h/2,z+.24,5,h,.12,beam);
    }
    box(parent,x,y+1,z,w,5,.74,wood);
    box(parent,x,y+h*.49,z+.305,w-7,h*.55,.1,beam);
    for(let i=x-w/2+8;i<x+w/2-5;i+=9)box(parent,i,y+9,z+.37,7,9,.09,wood);
  }
  function lantern(parent,x,y,z,tint=0xffb563) {
    const o=new T.Group();o.name='悬挂灯具';parent.add(o);
    box(o,x,y-14,z,1,18,.025,metal);
    box(o,x,y,z,8,12,.19,metal);
    box(o,x,y,z+.05,6,8,.15,tint===0x91d6c0?tealGlass:warmGlass);
    for(const dx of [-2,2])box(o,x+dx,y,z+.151,.65,10,.028,metal);
    box(o,x,y+6,z,8,1.65,.23,gold);
    const light=new T.PointLight(tint,1.86,3.25,1.29);
    light.position.set(X(x),Y(y),z+.255);
    o.add(light);
    return light;
  }
  function foliage(parent,specs,autumn=false) {
    const rand=random(autumn?79:1103),leaves=[];
    const shades=autumn?(specs[0][0]>390?[0xac3652,0x713040,0xd45a60,0x613b5b,0xae374e]:[0xef9c51,0xa7643e,0xffc17b,0x934d3e,0xd3945b]):[0x457b4f,0x579359,0x27694b,0x819e57,0x194a41];
    for(const [x,y,z,rx,ry,n] of specs) {
      for(let i=0;i<n;i++) {
        const a=rand()*2*PI, d=Math.sqrt(rand());
        const xx=x+cos(a)*rx*d, yy=y+sin(a)*ry*d;
        const wide=.08+rand()*(autumn?.24:.14);
        leaves.push([X(xx),Y(yy),z+(rand()-.32)*.55,wide*(1.2+rand()),wide*.58,wide*(.8+rand()),
          shades[Math.floor(rand()*shades.length)],rand()*PI]);
      }
    }
    return instances(parent,unitBox,sizeMat(0xffffff),leaves);
  }
  function vines(parent, specs) {
    const leaves=[];
    for(const [x,y,z,span,length] of specs) {
      const rand=random(x*23+y);
      for(let rope=0;rope<Math.ceil(span/5);rope++){
        const start=x-span/2+rope*5, len=length*(.3+.8*rand());
        for(let d=0;d<len;d+=2.5+rand()*2.5) {
          const sway=sin(d*.19+rope)*2.25;
          const tint=[0x2d6d49,0x4f9055,0x65975a,0x316342,0x7aa963][Math.floor(rand()*5)];
          const flip=rand()>.5?1:-1;
          leaves.push([X(start+sway+flip*rand()*3),Y(y+d),z+rand()*.15,.05+rand()*.085,.065+rand()*.05,.035,tint,rand()]);
        }
      }
    }
    instances(parent,new T.OctahedronGeometry(.68),sizeMat(0xffffff),leaves);
  }
  function cloth(parent) {
    const g=new T.Group();g.name='红色遮阳篷';parent.add(g);
    for(let i=0;i<17;i++){
      const xl=322+i*11.6;
      const frontY=292-i*.79, backY=263-i*.89;
      const verts=[
        X(xl),Y(frontY),1.54,X(xl+11.6),Y(frontY-.8),1.54,X(xl+30),Y(backY-.9),.28,
        X(xl),Y(frontY),1.54,X(xl+30),Y(backY-.9),.28,X(xl+18.4),Y(backY),.28,
      ];
      const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(verts,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
      geometry.computeVertexNormals();
      const mat=(i%2?redCloth:goldCloth).clone();mat.side=T.DoubleSide;
      mesh(g,geometry,mat,0,0,0);
      prism(g,[[xl,frontY],[xl+11.6,frontY-.8],[xl+10,frontY+5.5],[xl+3,frontY+6]],1.53,.045,mat);
    }
    box(g,420,283,1.57,194,2,.11,beam);
  }
  function joint(parent,from,to,aRadius,bRadius,material) {
    const a=new T.Vector3(X(from[0]),Y(from[1]),from[2]);
    const b=new T.Vector3(X(to[0]),Y(to[1]),to[2]);
    const axis=b.clone().sub(a);
    const center=a.clone().lerp(b,.5);
    const part=mesh(parent,new T.CylinderGeometry(bRadius,aRadius,axis.length(),7),material,center.x,center.y,center.z);
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    return part;
  }
  function actor(parent) {
    const g=new T.Group();g.name='披斗篷的旅人';parent.add(g);
    const cape=sizeMat(0x695363),fold=sizeMat(0x464151),silver=sizeMat(0xd8d1be),slate=sizeMat(0x594c55);
    const boots=sizeMat(0x513637),satchel=sizeMat(0xa33d48);
    // 前脚向左，后脚略向外踏。肩膀和胯部分别朝向草药柜。
    joint(g,[307,405,2.48],[300,439,2.64],.09,.067,slate);
    joint(g,[314,409,2.41],[319,440,2.40],.09,.06,fold);
    const lead=box(g,298,442,2.65,11,5,.29,boots);
    lead.rotation.y=.35;
    box(g,320,442,2.43,10,5,.29,boots).rotation.y=-.25;
    const body=lathe(g,310,429,2.47,[[.15,0],[.259,.11],[.225,.44],[.177,.76],[.222,1.19],[.095,1.36]],cape,12);
    body.scale.z=.79;body.rotation.z=-.14;
    for(const [x,z,toX] of [[299,2.58,297],[312,2.64,313],[315,2.28,317]]){
      joint(g,[x,392,z],[toX,426,z-.035],.029,.04,fold);
    }
    // 兜帽朝左，脸和抬到身前的手只露出小面积暖色。
    const hood=lathe(g,307,379,2.49,[[.10,0],[.158,.1],[.197,.29],[.160,.49],[.08,.61],[0,.69]],silver,11);
    hood.name='旅人兜帽';
    hood.scale.z=.89;hood.rotation.z=-.19;
    const hoodRim=sizeMat(0xa3a5b1), hoodShadow=sizeMat(0x4e4e62), hoodSeam=sizeMat(0xeee1c8);
    // 软布前沿从帽顶经过侧脸延伸到肩头，内口留暗面。
    prism(g,[[304,356],[311,354],[312,359],[305,365],[302,371],[307,380],[311,382],[304,384],[298,375],[299,366]],
      2.604,.077,hoodRim);
    prism(g,[[304,359],[308,358],[304,364],[302,371],[305,378],[302,378],[299,372],[300,366]],
      2.673,.017,hoodSeam);
    prism(g,[[299,363],[302,365],[301,373],[298,377],[295,370],[296,367]],2.666,.032,hoodShadow);
    box(g,298.2,370,2.704,3.4,5.1,.048,skin).rotation.y=-.48;
    prism(g,[[305,380],[309,381],[314,389],[313,394],[308,392],[303,385]],2.646,.047,hoodRim);
    joint(g,[308,357,2.695],[305,364,2.703],.012,.016,hoodSeam);
    joint(g,[310,383,2.691],[312,390,2.69],.017,.011,hoodShadow);
    joint(g,[302,386,2.62],[298,398,2.77],.085,.075,cape);
    joint(g,[298,398,2.77],[286,395,2.84],.075,.045,fold);
    mesh(g,new T.IcosahedronGeometry(.058,0),skin,X(285),Y(395),2.86);
    joint(g,[315,387,2.47],[320,402,2.62],.092,.064,cape);
    joint(g,[320,402,2.62],[315,408,2.73],.06,.045,fold);
    const bag=box(g,299,403,2.80,13,10,.20,satchel);
    bag.rotation.z=-.13;
    box(g,298,399,2.91,10,2.5,.035,sizeMat(0xbf6b62)).rotation.z=-.13;
    joint(g,[313,381,2.62],[297,400,2.82],.023,.023,boots);
    box(g,296,401,2.918,4,3,.035,gold);
  }
  function createArtwork(scene,stage) {
    const form=stage==='form'||stage==='final';
    const calibration=stage==='calibration';
    const block=stage==='gray'||calibration;
    if(scene.isScene)scene.background=stage==='final'?skyTexture():new T.Color(0x87939e);
    const geometry=new T.Group();geometry.name='三维市集';scene.add(geometry);
    const pavingMesh=mesh(geometry,new T.BoxGeometry(15,.28,18.8),paving,0,-.14,5.9);
    pavingMesh.name='石路底盘';
    if(calibration){
      arcade(geometry,archSpecs[2],false);
      return {lights:[], actor:null};
    }
    for(const spec of archSpecs)arcade(geometry,spec,form);
    // 店铺由背墙、侧墙、柜台和向街面挑出的实体货架围合。
    // 双拱洞口后保留可见的纵深，实体背墙封住天空。
    box(geometry,183,241,-1.31,252,110,.29,shade);
    box(geometry,53,225,-.94,27,149,1.54,stone);
    box(geometry,312,288,-.99,18,109,1.11,stone);
    box(geometry,181,368,-.95,247,156,.5,shade);
    box(geometry,418,343,-.99,196,214,.68,shade);
    box(geometry,416,234,-.17,205,42,.8,stone);
    box(geometry,419,207,.16,208,12,1.35,wood);
    box(geometry,417,142,-1.24,207,139,.39,shade);
    box(geometry,304,345,-.14,10,195,1.5,stone);
    box(geometry,26,304,-.21,58,306,1.24,stone);
    const far=new T.Group();far.name='远城与塔楼';scene.add(far);
    for(const [x,top,base,w,z] of [[83,-21,151,27,-6],[191,90,209,18,-4.4],[255,95,204,18,-5.25],[220,28,214,31,-4.7],[315,11,138,13,-5]])tower(far,x,top,base,w,z,form);
    // 远城从后侧石阶起塔，机位改变时仍能看到塔座与地面的接合。
    box(far,175,340,-4.95,410,235,3.75,towerStone);
    for (const [x,y,d,w,h] of [[65,209,-6,67,131],[166,244,-4.5,65,140],[243,249,-4.65,62,115],[306,215,-5.15,25,156]]) {
      box(far,x,y,d,w,h,1.25,towerStone);
    }
    if(block){
      box(geometry,419,274,.45,192,21,1.55,gray);
      for(const [x,y,z,w] of [[149,407,1.04,82],[242,404,.86,55],[407,413,1.12,113]])box(geometry,x,y,z,w,30,.95,gray);
      for(const [x,y,w] of [[132,260,77],[242,260,95],[195,287,195]])box(geometry,x,y,.49,w,5,.59,gray);
      box(geometry,310,400,2.44,26,85,.38,gray);
      box(geometry,420,153,-.79,34,69,.42,gray);
      return {lights:[], actor:null};
    }
    prism(geometry,[[24,166],[70,129],[106,131],[148,173],[148,190],[25,190]],-1.84,1.23,stone);
    roof(geometry,38,165,-1.45,95,34,2.1,tile);
    roof(geometry,94,174,-1.67,118,41,1.45,coolTile);
    roof(geometry,upperRoof.x,upperRoof.y,upperRoof.z,upperRoof.width,upperRoof.pitch,upperRoof.depth,tile,upperRoof.profile);
    // 用同一剖面画内退的木压条和檐底托头，两者都落在瓦面下方。
    const supportDepth=.415;
    const trim=Array.from({length:26},(_,i)=>{
      const x=311+i*8;
      return [x,upperRoofAt(x,supportDepth)+2.2];
    });
    prism(geometry,[...trim,...trim.map(([x,y])=>[x,y+2.5]).reverse()],supportDepth,.07,beam);
    for(let x=323;x<508;x+=12) {
      const h=upperRoofAt(x,supportDepth)+5.0;
      const corbel=box(geometry,x,h,supportDepth+.049,3.5,5,.20,wood);
      corbel.rotation.z=(upperRoofAt(x+2,supportDepth)-upperRoofAt(x-2,supportDepth))*.045;
    }
    roof(geometry,112,159,-1.69,82,27,1.17,coolTile,t=>21*Math.abs(t-.41));
    const road=[], edges=[];
    const rand=random(415);
    for(let row=0;row<30;row++){
      const z=-.2+row*.53;
      for(let x=-7.3+(row%2)*.47;x<7.5;x+=.94){
        const tone=[0xb8ced9,0xc9c9c9,0xabc0cd,0xd3ccca,0xffd6aa,0xaec5cd];
        const warm=Math.abs(x-(1+z*.17))<1.32 && rand()<.72;
        const ox=x+(rand()-.5)*.09, oy=.012+rand()*.015, oz=z+(rand()-.5)*.09;
        const w=.82+rand()*.07, d=.42+rand()*.06;
        const c=warm?tone[4]:tone[Math.floor(rand()*4)], angle=(rand()-.5)*.05;
        road.push([ox,oy,oz,w,.043,d,c,angle]);
        if(z>1.2 && rand()>.42)edges.push([ox-w*.10,oy+.023,oz+d*.41,w*.62,.006,.022,
          warm?0xffd3b0:0xa1b5c2,angle]);
      }
    }
    instances(geometry,unitBox,paving,road);
    instances(geometry,unitBox,sizeMat(0xc5b9bc),edges);
    for(const x of [38,74,104,179,211,271,294,334,445,506]){
      box(geometry,x,368,.43,4.4,151,.28,beam);
      box(geometry,x,426,.45,7.2,9,.34,wood);
    }
    for(const [x1,x2,y,z] of [[95,178,253,.26],[194,296,253,.27],[96,300,280,.55],[343,470,203,.82],[407,450,144,-.35],[407,450,158,-.35],[407,450,172,-.35],[416,491,354,.33],[411,477,377,.55],[115,175,390,.58],[215,270,386,.58],[343,392,407,.64]])shelf(geometry,x1,x2,y,z,x1+y);
    box(geometry,428,153,-.67,46,66,.21,beam);
    for(const x of [405,452])box(geometry,x,156,-.34,3.9,64,.19,wood);
    const tables=[[149,407,1.13,83,34],[244,405,.94,57,32],[383,418,1.14,73,28],[459,408,.98,45,39],[35,435,.84,38,26]];
    for(const [index,[x,y,z,w,h]] of tables.entries()){
      const counter=new T.Group();
      geometry.add(counter);
      table(counter,x,y,z,w,h);
      if(index<3){
        counter.name='市集柜台 '+(index+1);
        counter.userData.stallIndex=index;
        counter.userData.signPosition=[X(x),Y(y)+.55,z+.52];
      }
    }
    for(const [x,y,z] of [[135,400,1.22],[168,398,1.17],[236,399,1.03],[384,410,1.2],[428,400,.96],[371,373,.89],[466,402,1.12]]){
      const basket=lathe(geometry,x,y,z,[[.10,0],[.19,.025],[.25,.085],[.22,.102],[.17,.078],[0,.056]],wood,10);
      basket.name='果篮';
      for(let j=0;j<5;j++){
        const a=j*2.4;
        const fruit=mesh(geometry,new T.IcosahedronGeometry(.054,0),glass[j%2?5:0],X(x)+cos(a)*.115,Y(y)+.115,z+sin(a)*.1);
        fruit.name='果实';
      }
    }
    // 挑梁后面是背板，柜门和柜旁陈设留有可见的前后厚度。
    for(const [x,y,w,h,z] of [[71,375,28,70,.38],[281,365,19,82,.40],[468,413,30,63,.82]]) {
      box(geometry,x,y,z,w,h,.26,wood);
      for(let j=0;j<3;j++){
        box(geometry,x,y-h*.34+j*h*.31,z+.16,w-5,h*.26,.045,beam);
        box(geometry,x,y-h*.34+j*h*.31,z+.192,4,1,.07,gold);
      }
    }
    for(const [x,y,z] of [[157,310,.61],[227,316,.66],[368,317,1.04],[435,317,.91],[460,315,1.07]]){
      box(geometry,x,y-9,z,1,16,.03,metal);
      lathe(geometry,x,y+15,z,[[0,0],[.07,0],[.115,.08],[.091,.26],[.045,.33],[0,.33]],gold,8);
    }
    // 退后的暗架、挑向街面的桌面和紫布侧柜分开布置。
    for(const [x,y,w,h,z] of [[144,366,43,33,-.39],[237,374,41,27,-.29],[414,368,54,42,.03]]) {
      box(geometry,x,y,z,w,h,.22,shade);
      shelf(geometry,x-w*.48,x+w*.48,y+8,z+.21,719+x);
    }
    for(const [x,y,z,w] of [[164,413,1.57,37],[429,413,1.51,32]]){
      const clothMaterial=sizeMat(0x6d456b,texture('wood',[0x9b6c97,0x64315e,0xb98caf]));
      prism(geometry,[[x-w/2,y],[x+w/2,y],[x+w/2-1,y+15],[x+5,y+17],[x-w/2+3,y+15]],z,.067,clothMaterial);
      for(let dx=-w/2+4;dx<w/2-4;dx+=5)box(geometry,x+dx,y+8,z+.075,1,14,.025,shade);
    }
    for(const [x,y,z,w] of [[104,397,1.53,19],[246,398,1.37,23],[381,410,1.59,28]]){
      box(geometry,x,y+6,z,w,13,.31,beam);
      box(geometry,x,y,z+.02,w+2,2,.35,wood);
      for(let j=0;j<3;j++)jar(geometry,x-6+j*5,y-1,z+.03,.15+j*.035,.057,glass[(j+x)%glass.length]);
    }
    // 前层杂货按店铺用途落位。左边箱箧、中央药罐、右边果盘在各自的深度上。
    const crates=new T.Group();crates.name='摊位前排陈设';geometry.add(crates);
    for(const [x,y,z,w,h,tint] of [[25,448,1.22,26,14,wood],[38,431,1.14,26,15,beam],[61,420,1.24,17,18,wood],
        [120,425,1.54,25,18,wood],[251,427,1.44,27,14,beam],[373,430,1.62,28,14,wood],[421,419,1.69,21,16,beam]]){
      box(crates,x,y,z,w,h,.29,tint);
      for(const inset of [-1,1])box(crates,x,y+inset*h*.31,z+.152,w-2,1.8,.037,beam);
      box(crates,x,y-2,z+.179,5,1.6,.033,gold);
    }
    for(const [x,y,z,color] of [[50,375,1.08,3],[151,376,.86,0],[198,366,.79,5],[257,376,.97,1],
      [366,360,.94,5],[410,393,1.3,0],[456,353,.75,4]]){
      lathe(crates,x,y,z,[[0,0],[.09,0],[.12,.035],[.145,.165],[.068,.27],[.058,.30],[0,.30]],glass[color],10);
    }
    // 色布与吊壶固定在梁下，各自保留体积，鸟瞰时不会与背板重合。
    for(const [x,y,z,w,h,mat] of [[341,306,1.26,7,24,redCloth],[357,309,1.11,9,25,goldCloth],
      [420,309,1.02,8,23,glass[4]],[437,311,1.18,9,19,glass[4]]]){
      prism(geometry,[[x-w/2,y],[x+w/2,y],[x+w/2-1,y+h-3],[x,y+h],[x-w/2+1,y+h-3]],z,.028,mat);
      box(geometry,x,y-2,z,w+2,1.5,.05,beam);
    }
    const herbLantern=lantern(geometry,395,315,1.14,0x91d6c0);
    herbLantern.intensity=.74;
    const display=new T.Group(); display.name='红篷玻璃柜';geometry.add(display);
    box(display,467,414,1.27,35,61,.38,beam);
    for(const x of [449,484]){
      box(display,x,414,1.58,3.2,63,.11,wood);
      box(display,x,414,1.652,1,61,.022,gold);
    }
    for(const y of [386,400,416,431,445])box(display,466.5,y,1.46,32,2,.38,wood);
    for(const [x,y,h,color] of [[454,399,.25,5],[466,399,.25,2],[477,399,.2,1],[458,415,.26,2],
      [472,415,.29,0],[478,430,.28,5],[456,430,.23,1],[467,430,.29,2]]){
      jar(display,x,y,1.45,h,.064,glass[color]);
    }
    const pane=new T.MeshBasicMaterial({color:0xc5e5d3,transparent:true,opacity:.15,depthWrite:false});
    const glassFace=box(display,466.5,415,1.64,32,55,.025,pane);
    glassFace.castShadow=false;
    glassFace.renderOrder=4;
    const glint=new T.MeshBasicMaterial({color:0xbae5d2,transparent:true,opacity:.39,depthWrite:false});
    joint(display,[453,409,1.664],[459,392,1.664],.009,.01,glint).castShadow=false;
    joint(display,[472,431,1.664],[479,411,1.664],.009,.01,glint).castShadow=false;
    cloth(geometry);
    for(const [x,y,z,h,r,c] of [[55,414,.98,.4,.16,2],[63,433,1.16,.33,.12,3],[281,444,1.28,.34,.12,2],
      [328,447,2.01,.28,.105,2],[342,447,2.04,.46,.15,0],[403,440,1.62,.31,.12,3],[495,431,1.52,.45,.18,4]]) {
      jar(geometry,x,y,z,h,r,glass[c]);
    }
    for(const [x,y,z] of [[33,394,.82],[54,376,1.05],[176,383,.9],[278,420,1.46],[485,437,1.20],[462,196,1.03]]){
      lathe(geometry,x,y+14,z,[[.10,0],[.14,.028],[.185,.27],[.17,.29],[0,.265]],glass[4],9);
      foliage(geometry,[[x,y-3,z,9,7,32]]);
    }
    vines(geometry,[[105,186,.31,108,25],[209,185,.38,39,59],[278,191,.39,55,31],[60,181,.38,31,86],[475,172,.91,52,62],[318,153,.48,18,51]]);
    for(const [x,y,w,h] of [[22,83,56,39],[62,116,45,28],[473,14,48,31],[279,171,24,19]]) {
      box(geometry,x,y+37,-1.72,7,83,.23,beam).rotation.z=(x>390?-.08:.12);
      foliage(geometry,[[x,y,-.85,w,h,260],[x+7,y+16,-1.45,w*.88,h*.69,120]],true);
    }
    const lights=[
      lantern(geometry,51,321,.80),lantern(geometry,122,317,.81),lantern(geometry,257,324,.88),
      lantern(geometry,370,329,1.04),lantern(geometry,402,120,.55),lantern(geometry,491,403,1.12),
    ];
    actor(geometry);
    return {lights};
  }

  const {lights} = createArtwork(root, stage);
  return {scene: root, lights, gray};
}

const views={
  primary: {position:[0,7.05,19],target:[0,4.84,0],extent:6.4},
  aerial: {position:[7.2,16.2,19],target:[0,2.75,.9],extent:8.25},
  ground: {position:[-4.45,3.72,23.8],target:[0,4.15,1.55],extent:7.15},
  eye: {position:[5.9,5.35,16.8],target:[0,4.55,0],extent:7.2},
};

export function startMarket(canvas,motion) {
  const T = window.THREE;
  const query=new URLSearchParams(location.search);
  const stage=['calibration','gray','form'].includes(query.get('stage'))?query.get('stage'):'final';
  const frameTime=query.has('t')?Number(query.get('t')):null;
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:true});
  renderer.setSize(SIZE,SIZE,false);
  renderer.setPixelRatio(1);
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.NoToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.BasicShadowMap;
  const {scene,lights,gray}=createMarketArtwork(T,stage);
  if(stage!=='final')scene.overrideMaterial=gray;
  scene.add(new T.HemisphereLight(0xd7e5f5,0x795b62,stage==='final'?1.26:1.09));
  scene.add(new T.AmbientLight(0xffffff,.46));
  if(stage==='final'){
    // 冷色街光落进暗架，暖色灯继续在前景形成局部焦点。
    for(const [color,power,radius,position] of [
      [0xb5c9ff,1.12,6.6,[-2.43,2.47,3.28]],
      [0xfdd1bb,1.14,6.0,[3.24,1.96,3.24]],
      [0xfde0d4,1.05,9.0,[.68,2.53,6.38]],
    ]){
      const fill=new T.PointLight(color,power,radius,1.05);
      fill.position.fromArray(position);
      scene.add(fill);
    }
  }
  const sun=new T.DirectionalLight(0xffe9d0,1.18);
  sun.position.set(-7,13,8);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:12,bottom:-9,near:.1,far:36});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.0007;
  sun.target.position.set(0,3,0);
  scene.add(sun,sun.target);
  const camera=new T.OrthographicCamera(-6.4,6.4,6.4,-6.4,.1,75);
  const controls=[...document.querySelectorAll('[data-view]')];
  const pins=[...document.querySelectorAll('.pin')];
  const pinPoints=[new T.Vector3(X(140),Y(344),1.34),new T.Vector3(X(241),Y(371),1.43),new T.Vector3(X(420),Y(371),1.75)];
  let current,selected=0,lastTick=-1;
  const savedLight=lights.map(l=>l.intensity);
  let viewChanges=0, latestTick=0;
  let timer=0;
  function draw(t=0){
    latestTick=Math.floor(t*8);
    const affected=[[0,1],[2],[3,5]][selected];
    for(const [i,l] of lights.entries()){
      l.intensity=savedLight[i]*(affected.includes(i)?1.28:1)*(1+.065*sin(latestTick*.91+i));
    }
    renderer.render(scene,camera);
  }
  function view(name){
    const {position,target,extent}=views[name];
    current=name;
    camera.position.fromArray(position);
    camera.lookAt(...target);
    Object.assign(camera,{left:-extent,right:extent,top:extent,bottom:-extent});
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for(const control of controls)control.setAttribute('aria-pressed',String(control.dataset.view===name));
    for(const [i,pin] of pins.entries()){
      const p=pinPoints[i].clone().project(camera);
      pin.hidden=stage!=='final'||Math.abs(p.x)>.92||Math.abs(p.y)>.94;
      pin.style.setProperty('--x',(p.x+1)*50+'%');
      pin.style.setProperty('--y',(1-p.y)*50+'%');
    }
    viewChanges++;
    draw(frameTime??0);
  }
  function loop(now){
    if(frameTime!==null)return;
    if(motion.matches){
      if(latestTick!==0)draw(0);
      return;
    }
    const tick=Math.floor(now/125);
    if(tick!==lastTick){lastTick=tick;draw(now/1000);}
    timer=requestAnimationFrame(loop);
  }
  function motionChanged(){
    cancelAnimationFrame(timer);
    if(motion.matches||frameTime!==null)draw(frameTime??0);
    else timer=requestAnimationFrame(loop);
  }
  for(const control of controls)control.addEventListener('click',()=>view(control.dataset.view));
  window.addEventListener('market:stall',event=>{selected=event.detail;draw(frameTime??0);});
  motion.addEventListener('change',motionChanged);
  view(Object.hasOwn(views,query.get('view'))?query.get('view'):'primary');
  motionChanged();
  function inspect(){
    const probes=['left-arch','center-arch','upper-arch','红色遮阳篷','披斗篷的旅人','远城与塔楼','石路底盘','玻璃瓶身','右上曲檐','红篷玻璃柜','旅人兜帽','摊位前排陈设'];
    const objects=probes.flatMap(name=>{
      const item=scene.getObjectByName(name);
      if(!item)return [];
      const b=new T.Box3().setFromObject(item), extent=b.getSize(new T.Vector3()), center=b.getCenter(new T.Vector3());
      return [{name,extent:extent.toArray(),center:center.toArray(),depth:extent.z}];
    });
    return {stage,view:current,camera:camera.position.toArray(),matrix:camera.matrixWorldInverse.toArray(),drawCalls:renderer.info.render.calls,
      triangles:renderer.info.render.triangles,viewChanges,reduced:motion.matches,tick:latestTick,objects,
      probes:pinPoints.map(p=>({world:p.toArray(),screen:p.clone().project(camera).toArray()}))};
  }
  window.market3d=Object.freeze({inspect});
}
