const {R,models,createCanvas,fs}=require('./common.cjs'),assert=require('assert/strict');
(async()=>{
 const {m,imgs}= (await models())[1];
 const c=createCanvas(1264,1776).getContext('2d');
 const at=Object.fromEntries(m.layers.map(l=>[l.id,l]));
 const pair=(a,b)=>({yDelta:Math.abs(at[a].py-at[b].py),center:(at[a].px+at[b].px)/2});
 const anchors=[pair('eye_L','eye_R'),pair('sleeve_L','forearm_R'),pair('leg_L','leg_R'),pair('shin_L','shin_R'),pair('boot_L','boot_R')];
 const baseline=anchors[0].center,centerError=Math.max(...anchors.map(q=>Math.abs(q.center-baseline)));
 assert(centerError<=.012*m.w);assert(anchors.every(a=>a.yDelta<=2));
 let stats={anchors,centerError,checks:0,frames:0,holes:{},cut:0,touch:0,scaleRange:[1,1]};
 for(let a=16;a<=19;a++)for(let f=0;f<72;f++){
  c.resetTransform();c.clearRect(0,0,1264,1776);c.translate(120,175);
  const T=R.render(c,m,imgs,a,f/72,{physics:.85,face:R.choreo.expression(a,f,1),blink:true});
  let d=c.getImageData(0,0,1264,1776).data,alpha=(x,y)=>d[(y*1264+x)*4+3];
  stats.frames++;
  for(let id of ['head','chest','skirt','glove_L','glove_R','sleeve_L','forearm_R','shin_L','shin_R','boot_L','boot_R']){
   let v=T[id],x=Math.round(v.dx)+120,y=Math.round(v.dy)+175;
   let min=255;
   for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)min=Math.min(min,alpha(x+i,y+j));
   stats.checks++;if(min<200)stats.holes[id]=(stats.holes[id]||0)+1
  }
  for(let id of ['leg_L','leg_R','shin_L','shin_R']){let v=T[id].rate;stats.scaleRange=[Math.min(stats.scaleRange[0],v),Math.max(stats.scaleRange[1],v)]}
  for(let y=0;y<1776;y++)if(alpha(0,y)>0||alpha(1263,y)>0)stats.cut++;
  for(let x=0;x<1264;x++)if(alpha(x,0)>0||alpha(x,1775)>0)stats.cut++;
  const z=R.choreo.track(a,f/72,false);
  for(let i=0;i<2;i++)if(z.height<1e-6&&z.swing[i]<1e-6){
   const x=Math.round(T[i?'boot_R':'boot_L'].dx)+120;
   let y=175+1524;while(y>1660&&alpha(x,y)<120)y--;
   if(Math.abs(y-175-1514)>2)stats.touch++
  }
 }
 console.log(stats);
 fs.writeFileSync(__dirname+'/../docs/front.json',JSON.stringify(stats,null,2));
 assert.equal(Object.keys(stats.holes).length,0);assert.equal(stats.cut+stats.touch,0);assert(stats.scaleRange[0]>.9&&stats.scaleRange[1]<1.1)
})()
