const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
(async()=>{for(let name of ['reina','penguin']){
 const base=__dirname+'/../assets/'+name+'/',p=require(base+'parts.json'),N=name==='reina'?4:3, H=name==='reina'?296:178,W=235;
 const a=createCanvas(W*N,H*Math.ceil(p.layers.length/N)),c=a.getContext('2d');
 for(let [i,k] of p.layers.entries()){
 const img=await loadImage(base+k.name+'.png'),s=Math.min((W-18)/k.w,(H-36)/k.h);
 c.save();c.translate((i%N)*W,Math.floor(i/N)*H);c.fillStyle='#ddd7cd';c.fillRect(0,0,W-2,H-2);
 c.fillStyle='#243644';c.font='15px sans-serif';c.fillText(k.name,12,20);c.drawImage(img,(W-s*k.w)/2,26+(H-32-s*k.h)/2,s*k.w,s*k.h);c.restore()
 }
 fs.writeFileSync(__dirname+'/../docs/'+name+'-parts.png',a.toBuffer('image/png'))
}})()
