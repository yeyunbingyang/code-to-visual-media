const {R,models,createCanvas}=require('./common.cjs'),stage=require('../engine/stage.js');
(async()=>{
 const list=await models(),canvas=createCanvas(1280,900),ctx=canvas.getContext('2d');
 function txt(s,x,y,size,color,align='left'){ctx.font='bold '+size+'px "Noto Sans CJK SC"';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y)}
 for(let a=0;a<16;a++)for(let n=0;n<72;n++){
  ctx.fillStyle='#f4f2fa';ctx.fillRect(0,0,1280,900);
  txt('Motion Studio    /    0.6.1',40,52,23,'#635282');
  txt(String(a+1).padStart(2,'0')+'   '+R.labels[a],643,56,30,'#34264a','center');
  txt('表情联动关闭',1230,52,22,'#655188','right');
  for(const [i,{m,imgs}] of list.entries()){
   const x=33+i*614,s=i?.41:2,t=n/72;
   const grad=ctx.createLinearGradient(0,80,0,830);
   grad.addColorStop(0,i?'#e8dff3':'#dcebf1');grad.addColorStop(.68,'#fffefa');grad.addColorStop(1,'#ebe6f4');
   ctx.fillStyle=grad;ctx.beginPath();ctx.roundRect(x,80,598,744,20);ctx.fill();
   txt(i?'星见玲奈':'企鹅装角色',x+23,121,19,'#533f71');
   ctx.save();ctx.translate(x+299,785);ctx.scale(s,s);ctx.translate(i?-515:-139,i?-1515:-233);
   stage.ground(ctx,m,R.pose(m,a,t));
   R.render(ctx,m,imgs,a,t,{face:0,blink:false,physics:.85,fixed:true});ctx.restore()
  }
  ctx.fillStyle='#dcd5e6';ctx.fillRect(38,862,1022,6);ctx.fillStyle='#67519a';ctx.fillRect(38,862,1022*(n+1)/72,6);
  txt('F '+String(n+1).padStart(2,'0')+'  /  72',1230,872,21,'#67519a','right');
  if(!process.stdout.write(canvas.data()))await new Promise(resolve=>process.stdout.once('drain',resolve))
 }
})()
