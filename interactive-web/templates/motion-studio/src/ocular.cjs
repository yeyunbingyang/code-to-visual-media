// Build actor-specific eye textures in neutral model coordinates.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
process.chdir(__dirname+'/..');
const definition={
 // First two points are the corners. up and down are intermediate cubic control offsets.
 penguin:[
 {corners:[97,90,126.5,88],up:-5.6,down:19.8,iris:[115,94,10.8,10.2],brow:[101,80,124,80]},
 {corners:[154,88,182,90],up:-5.6,down:19.8,iris:[165.5,94,10.6,10.2],brow:[155,80,178,80]}],
 reina:[
 {corners:[468,225,505,222],up:-9,down:21,iris:[491,227,11.4,12.7],brow:[468,199,500,197]},
 {corners:[544,222,582,225],up:-9,down:21,iris:[559,227,11.4,12.7],brow:[550,197,582,199]}]
};
(async()=>{for(let [name,eyes] of Object.entries(definition)){
 const dir='assets/'+name+'/eyes/',src=await loadImage(name==='reina'?'source/front.png':'source/penguin.webp'),isR=name==='reina';
 fs.mkdirSync(dir,{recursive:true});
 for(let [i,e] of eyes.entries()){
  const [x,y,rx,ry]=e.iris,side=i?'R':'L',u=3,W=28,H=30;
  let cv=createCanvas(W*u,H*u),g=cv.getContext('2d');
  g.scale(u,u);g.translate(W/2,H/2);
  g.beginPath();g.ellipse(0,0,rx,ry,isR?(i?.19:-.09):0,0,Math.PI*2);g.clip();
  // Extend shadows where the old upper lid obscured the iris.
  g.drawImage(src,-x,-y);
  let grad=g.createLinearGradient(0,-ry,0,-2.6);
  grad.addColorStop(0,isR?'#371934':'#33303b');grad.addColorStop(.42,isR?'#4b2456c4':'#353249ad');grad.addColorStop(1,'#44334b00');
  g.fillStyle=grad;g.fillRect(-14,-15,28,30);
  e.texture='iris_'+side;e.size=[W,H];
  fs.writeFileSync(dir+e.texture+'.png',cv.toBuffer('image/png'));
 }
 fs.writeFileSync(dir+'rig.json',JSON.stringify(eyes,null,2))
}})()
