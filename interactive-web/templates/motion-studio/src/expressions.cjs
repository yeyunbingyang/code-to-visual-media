// Generate a transparent overlay atlas. Whole heads are never replaced.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
process.chdir(__dirname+'/..');
(async()=>{
const source=await loadImage('source/reina.webp');
for(const R of [false,true]){
 const root='assets/'+(R?'reina':'penguin')+'/',m=require('../'+root+'parts.json');
 const x0=R?445:83,y0=R?185:68,W=R?160:112,H=R?110:63,dir=root+'swap/';
 fs.mkdirSync(dir,{recursive:true});
 const atlas={x:x0,y:y0,w:W,h:H,keys:[]};
 let c;
 function plate(key,draw){
  const canvas=createCanvas(W*3,H*3);c=canvas.getContext('2d');c.scale(3,3);c.translate(-x0,-y0);c.lineJoin=c.lineCap='round';
  draw();fs.writeFileSync(dir+key+'.png',canvas.toBuffer('image/png'));atlas.keys.push(key)
 }
 const ink=R?'#56203e':'#452529';
 function path(d,color,width=0){let p=new Path2D(d);if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}else{c.fillStyle=color;c.fill(p)}}
 function oval(x,y,u,v,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,u,v,0,0,Math.PI*2);c.fill()}
 function glow(x,y,u,v,color){c.save();c.translate(x,y);c.scale(u,v);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'#fc829000');oval(0,0,1,1,g);c.restore()}
 // Local sample from the four official-to-this-character expression panels supplied with the project.
 function sample(x,y,w,h,width,height,threshold){
  const b=createCanvas(w,h),g=b.getContext('2d');g.drawImage(source,x,y,w,h,0,0,w,h);
  const p=g.getImageData(0,0,w,h),d=p.data;
  for(let i=0;i<w*h;i++){
   const u=(i%w+.5)/w-.5,v=((i/w|0)+.5)/h-.5;
   const falloff=Math.min(1,Math.max(0,(.53-Math.hypot(u,v))*14));
   d[4*i+3]=255*falloff*(threshold?Math.max(0,Math.min(1,(threshold-d[4*i+1])/60)):1)
  }
  g.putImageData(p,0,0);c.drawImage(b,-width/2,-height/2,width,height)
 }
 let eyes=R?[[490,228],[559,228]]:[[112,94],[165,94]];
 for(let [i,[x,y]] of eyes.entries()){
  let side=i?'R':'L',s=i?-1:1;
  const draw=(id,fn)=>plate(id+'_'+side,()=>{c.translate(x,y);if(R)c.scale(1.35,1.35);fn()});
  draw('joy',()=>{if(R){if(!i)sample(741,495,26,14,28,14,218);else sample(790,490,26,14,28,14,218)}
   else{path('M-14 2 Q-3 -10 12 -1 Q13 0 12 2 Q-2 -4 -14 4Z',ink);path('M-12 1L-15 0',ink,1.4)}});
  draw('shut',()=>{path('M-14 -1 Q-1 4 13 -1 Q4 7 -9 3Z',ink);path('M'+(-s*11)+' 1 l'+(-s*4)+' -2',ink,1.4)});
  draw('mad',()=>{c.scale(s,1);path('M-14 -13 Q-7 -12 10 -5',ink,2.3)});
  draw('sad',()=>{c.scale(s,1);path('M-12 -9 Q-3 -10 7 -16',ink,1.6);oval(-3,5,5,1.3,'#e6faffaa')});
  draw('star',()=>{c.scale(R?.91:1,R?.91:1);let d='M0 -9 L2 -3 L8 -3 L3 1 L5 7 L0 3 L-6 7 L-4 1 L-9 -3 L-2 -3Z';path(d,'#a9513d',1.6);path(d,'#ffdf66');oval(-1,-2,1.7,1.1,'white')});
  draw('heart',()=>{let d='M0 7C-14 -3 -5 -11 0 -5C6 -12 13 -4 0 7Z';path(d,'#a62959',2);path(d,'#ff749d');oval(-3,-3.8,1.9,1.2,'white')});
  draw('spiral',()=>{oval(0,0,9,8.8,'#fff5ed');c.beginPath();for(let t=0;t<15;t+=.1)c.lineTo(Math.cos(t)*t*.58,Math.sin(t)*t*.58);c.strokeStyle=ink;c.lineWidth=1.75;c.stroke()});
  draw('tear',()=>{let a=-s*6;glow(a,8,6,4,'#71ccef');oval(a,7,5,1.7,'#b8eeffff');path('M'+a+' 8 q '+(-s*2)+' 4 '+s+' 11','#95d9f4bf',2.8);oval(a+s,19,1.8,3.1,'#b6eaff');oval(a,18,1,1.2,'white')});
 }
 plate('blush',()=>{for(let [i,[x,y]] of eyes.entries()){x+=i?1:-1;y+=R?19:13;glow(x,y,15,7,'#ff647a99');for(let j=-1;j<2;j++)path('M'+(x+4*j-1)+' '+(y+1)+' l2 -3','#d6556666',.85)}});
 function lip(id,fn){plate('lip_'+id,()=>{c.translate(R?526:141,R?270:115);if(R){c.scale(1.08,1.08)}fn()})}
 const red=R?'#bb666a':'#95434b';
 lip('smile',()=>path('M-8 -1Q0 5 8 -1',red,R?1.22:1.55));
 lip('frown',()=>path('M-6 2Q0 -3 6 2',red,1.55));
 lip('pout',()=>path('M-6 -1Q-2 3 0 0Q3 3 6 -1',red,1.75));
 lip('closed',()=>path('M-5 0 Q0 1 5 0',red,1.4));
 lip('open',()=>{if(R)sample(768,518,26,17,25,17,0);else{oval(0,0,8,5.4,'#962e41');oval(0,2,6.3,3.3,'#eb858a')}});
 lip('round',()=>{if(R)sample(936,522,14,12,14,13,0);else{oval(0,0,5,5.6,'#a3424b');oval(0,2,4,3.4,'#f28c89')}});
 fs.writeFileSync(dir+'atlas.json',JSON.stringify(atlas,null,2))
}
})()
