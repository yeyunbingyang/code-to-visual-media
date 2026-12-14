const {models,createCanvas,fs,R}=require('./common.cjs');
(async()=>{
const ms=await models();
for(let [k,{m,imgs}] of ms.entries()){
 let canvas=createCanvas(984,6*140),c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,984,840);
 for(let f=0;f<R.faces.length;f++){
  let x=(f%3)*328,y=Math.floor(f/3)*140;
  c.save();c.beginPath();c.rect(x,y,210,139);c.clip();c.translate(x+105,y+70);c.scale(k?1.34:1.62,k?1.34:1.62);c.translate(k?-525:-140,k?-226:-97);
  R.render(c,m,imgs,0,.31,{face:f,gain:0});c.restore();c.fillStyle='#544274';c.font='bold 20px "Noto Sans CJK SC"';c.fillText(R.faces[f],x+226,y+82)
 }
 fs.writeFileSync(__dirname+'/../docs/'+m.name+'-faces.png',canvas.toBuffer('image/png'));
 canvas=createCanvas(1280,840);c=canvas.getContext('2d');c.fillStyle='#f4f2fa';c.fillRect(0,0,1280,840);
 for(let [idx,[a,f]] of [[12,9],[12,27],[15,9],[15,27],[13,18],[13,54],[14,11],[14,47]].entries()){
  let x=idx%4*320,y=Math.floor(idx/4)*420;
  c.save();c.beginPath();c.rect(x,y,319,419);c.clip();c.translate(x+160,y+210);c.scale(k?.71:1.33,k?.71:1.33);c.translate(k?-510:-140,k?(idx<4?-971:-392):-116);R.render(c,m,imgs,a,f/72,{face:0,mesh:idx===7});c.restore()
 }
 fs.writeFileSync(__dirname+'/../docs/'+m.name+'-poses.png',canvas.toBuffer('image/png'))
}
})()
