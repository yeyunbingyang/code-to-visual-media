const {R,models,createCanvas,fs}=require('./common.cjs'),stage=require('../engine/stage.js');
(async()=>{
const actors=await models(),cv=createCanvas(1440,1000),g=cv.getContext('2d');
const ivory='#f5f3fa',ink='#342341',tint='#795889';
function text(s,x,y,size=20,color=ink,bold=false,right=false){g.fillStyle=color;g.font=(bold?'bold ':'')+size+'px "Noto Sans CJK SC"';g.textAlign=right?'right':'left';g.fillText(s,x,y)}
function box(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function scene(index,frame,slow){
 const t=frame/72;
 box(0,0,1440,1000,0,ivory);
 text('MOTION   /   06',44,56,20,tint,true);text('0'+(index-15)+'     '+R.labels[index],245,62,33,ink,true);
 text(slow?'0.5 ×    /    动作复核':'1.0 ×    /    正常速度',1394,58,22,tint,true,true);
 for(let [i,{m,imgs}] of actors.entries()){
  let x=i?730:36,y=96;
  let bg=g.createLinearGradient(x,96,x,930);
  bg.addColorStop(0,i?'#e7dcf5':'#dcecf1');bg.addColorStop(.72,'#fffefa');bg.addColorStop(1,i?'#e9e2ee':'#e0edf2');
  box(x,y,674,826,24,bg);
  g.save();g.beginPath();g.roundRect(x,y,674,826,24);g.clip();
  g.strokeStyle=i?'#ab7aaf28':'#85a7ad30';g.lineWidth=1;
  for(let radius of [262,274,471]){g.beginPath();g.arc(x+336,555,radius,0,Math.PI*2);g.stroke()}
  const scale=i?.455:2.23;
  g.translate(x+337,877);
  g.scale(scale,scale);g.translate(i?-515:-140,i?-1514:-233);
  const T=R.pose(m,index,t);stage.ground(g,m,T);
  const face=R.choreo.expression(index,frame,i);
  R.render(g,m,imgs,index,t,{face,physics:.85,blink:true});
  if(!slow)stage.fx(g,m,T,index,t);g.restore();
  text(i?'星见玲奈':'企鹅装角色',x+27,141,19,ink,true);
  text(R.faces[face],x+644,141,17,tint,false,true)
 }
 box(42,960,1140,5,2,'#e2dbe9');box(42,960,(frame+1)/72*1140,5,2,'#6d4d94');
 text('F   '+String(Math.floor(frame)+1).padStart(2,'0')+'    /    72',1394,971,20,tint,true,true)
}
if(process.argv[2]){
 for(let [a,f] of [[16,23],[17,35],[18,16],[19,36]]){
 scene(a,f,false);fs.writeFileSync(__dirname+'/../docs/shot-'+a+'.png',cv.toBuffer('image/png'))
 }return
}
for(let slow of [false,true])for(let a=16;a<20;a++)for(let n=0;n<(slow?144:72);n++){
 scene(a,n/(slow?2:1),slow);
 if(!process.stdout.write(cv.data()))await new Promise(res=>process.stdout.once('drain',res))
}
})()
