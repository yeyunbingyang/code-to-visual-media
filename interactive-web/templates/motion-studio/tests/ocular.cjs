const {R,models,createCanvas,fs}=require('./common.cjs');
(async()=>{
const cv=createCanvas(1134,500),c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,1134,500);
for(const [k,{m,imgs}] of (await models()).entries()){
 for(const [i,[x,y,o,b]] of [[0,0,1,0],[-1,0,1,.8],[1,0,1,-.8],[0,0,.6,0],[0,0,.25,0],[0,0,0,0]].entries()){
  c.save();c.beginPath();c.rect(i*189,250*k,188,248);c.clip();c.translate(i*189+94,250*k+120);c.scale(k?1.21:1.75,k?1.21:1.75);c.translate(k?-525:-140,k?-226:-94);
  R.render(c,m,imgs,0,0,{fixed:true,gaze:[x,y],open:[o,o],brow:b});c.restore()
 }
}
fs.writeFileSync(__dirname+'/../docs/ocular.png',cv.toBuffer('image/png'))
})()
