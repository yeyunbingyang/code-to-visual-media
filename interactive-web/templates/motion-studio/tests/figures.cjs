const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs');process.chdir(__dirname+'/..');
(async()=>{
 let cv=createCanvas(960,740),g=cv.getContext('2d');
 for(let i=0;i<2;i++){
  const img=await loadImage(i?'assets/reina/reference.png':'source/previous.png'),k=670/img.height,x=i*482+(478-img.width*k)*.5,y=43;
  g.fillStyle=i?'#eeeeF9':'#f1f1f5';g.fillRect(i*482,0,478,740);g.drawImage(img,x,y,img.width*k,670);
  g.fillStyle=i?'#553687':'#656074';g.font='bold 19px "Noto Sans CJK SC"';g.fillText(i?'0.6   正面重建':'0.5   斜身原画',20+482*i,32);
  if(i){
   g.save();g.translate(x,y);g.scale(k,k);g.lineWidth=3;g.setLineDash([9,7]);g.strokeStyle='#0a7376ad';g.fillStyle='#0b7476';
   g.beginPath();g.moveTo(525,155);g.lineTo(525,1515);g.stroke();
   for(let [a,b,h] of [[490,559,228],[440,612,359],[469,582,758],[457,588,994],[425,604,1245],[425,604,1514]]){
    g.beginPath();g.moveTo(186,h);g.lineTo(835,h);g.stroke();
    for(let t of [a,b]){g.beginPath();g.arc(t,h,7,0,7);g.fill()}
   }g.restore()
  }
 }
 fs.writeFileSync('docs/axis.jpg',cv.toBuffer('image/jpeg',93));
 for(let [file,width] of [['reina-choreo',1024],['ocular',980],['reina-parts',700]]){
  let im=await loadImage('docs/'+file+'.png'),s=createCanvas(width,Math.round(im.height*width/im.width)),ctx=s.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,s.width,s.height);fs.writeFileSync('docs/'+file+'.jpg',s.toBuffer('image/jpeg',90))
 }
})()
