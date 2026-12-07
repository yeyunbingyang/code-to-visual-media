// Print a paper insert at high resolution. Alpha testing keeps its cut edge in the shadow map.
function paperPrint(width, height, paint) {
  const sheet=document.createElement('canvas');
  sheet.width=width; sheet.height=height;
  const pen=sheet.getContext('2d');
  paint(pen);
  const texture=new THREE.CanvasTexture(sheet);
  texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,alphaTest:.45,roughness:1});
  const card=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);
  card.castShadow=card.receiveShadow=true;
  return card;
}

function townStrip(ink, buildings) {
  for(const [x,w,h,kind,color] of buildings){
    const base=249, top=base-h;
    ink.save(); ink.translate(x,0);
    ink.beginPath(); ink.moveTo(0,base); ink.lineTo(0,top);
    if(kind==='dome'){
      ink.bezierCurveTo(0,top-28,w*.26,top-47,w*.46,top-48);
      ink.lineTo(w*.5,top-70); ink.lineTo(w*.55,top-48);
      ink.bezierCurveTo(w*.84,top-43,w,top-24,w,top);
    }else if(kind==='steps'){
      for(const [dx,dy] of [[.14,0],[.14,-10],[.28,-10],[.28,-20],[.72,-20],[.72,-10],[.86,-10],[.86,0]]) ink.lineTo(w*dx,top+dy);
    }else if(kind==='gable') ink.lineTo(w*.5,top-26);
    ink.lineTo(w,top); ink.lineTo(w,base); ink.closePath();
    ink.strokeStyle='#f6efdf'; ink.lineJoin='round'; ink.lineWidth=10;
    ink.stroke(); ink.fillStyle=color; ink.fill();
    ink.save(); ink.clip();
    for(let j=0;j<800;j++){
      const px=((j*71)%811)/811*w, py=base-((j*317)%821)/821*(h+70);
      ink.fillStyle=j%2?'#ffebc620':'#35201318';ink.fillRect(px,py,1+j%3,2);
    }
    ink.restore();
    for(let row=0;row<Math.max(1,Math.floor(h/32));row++){
      for(let col=0;col<3;col++){
        const wx=w*(.12+col*.29),wy=base-11-row*26;
        ink.fillStyle='#e9c889'; ink.beginPath(); ink.moveTo(wx,wy);
        ink.lineTo(wx,wy-10);ink.quadraticCurveTo(wx+w*.08,wy-23,wx+w*.16,wy-10);
        ink.lineTo(wx+w*.16,wy);ink.fill();
      }
    }
    ink.restore();
  }
}

function passengerPrint(p) {
  p.lineCap='round'; p.lineJoin='round';
  function silhouette(points,fill) {
    p.beginPath();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();
    p.strokeStyle='#f7ecdb';p.lineWidth=4;p.stroke();p.fillStyle=fill;p.fill();
  }
  silhouette([[70,89],[108,89],[106,162],[99,173],[90,170],[89,113],[85,167],[72,170],[69,161]],'#465371');
  silhouette([[69,47],[80,40],[97,40],[110,49],[121,62],[156,74],[153,80],[115,74],[107,65],[107,94],[69,94],[69,65],[56,77],[22,82],[20,75],[51,65]],'#405783');
  silhouette([[78,19],[100,20],[101,31],[95,43],[88,48],[79,41],[75,30]],'#e6b18c');
  silhouette([[75,27],[74,17],[80,11],[99,12],[104,18],[100,28],[96,20],[81,23],[78,32]],'#443830');
  silhouette([[72,162],[84,163],[84,172],[66,173],[66,169]],'#e8dfd1');
  silhouette([[94,163],[105,162],[112,169],[111,172],[93,172]],'#e8dfd1');
  p.strokeStyle='#d1c8b4';p.lineWidth=2;p.beginPath();p.moveTo(76,45);p.lineTo(88,54);p.lineTo(99,45);p.moveTo(88,54);p.lineTo(88,91);p.stroke();
}
