(function(global){
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
function blink(t){
 // 24 fps. A brisk close, short hold, and slower release.
 let f=t*72;
 return 1-smooth((f-50)/2.7)*(1-smooth((f-54)/4.4))
}
function state(type,index,t,opt={}){
 let x=0,y=0,g=opt.gaze||[0,0],p=t*2*Math.PI;
 if(!opt.fixed){
  x=index===13?.92*Math.tanh(2*Math.sin(p)):index===7?.45*(1-Math.cos(p)):0;
  y=index===13?.48*Math.sin(p*2):index===7?.42*(1-Math.cos(p)):0;
 }
 x*=opt.gain??1;y*=opt.gain??1;
 let eye=(opt.blink?blink(t):1),a=opt.open||[1,1], brow=opt.brow||0;
 if(index===13&&!opt.fixed)brow+=.46*Math.sin(p)**2*(opt.gain??1);
 return {x:clamp((1+x+g[0])/2)*2-1,y:clamp((1+y+g[1])/2)*2-1,open:a.map(v=>clamp(v*eye)),brow:clamp((1+brow)/2)*2-1};
}
function eye(c,m,imgs,i,state,original,mode){
 const e=imgs.eyeRig[i],R=m.name==='reina',s=i?1:-1;
 const [xa,ya,xb,yb]=e.corners,[ix,iy,rx,ry]=e.iris,open=state.open[i];
 let dx=state.x*(R?4.2:3.45),dy=state.y*(R?2.8:1.85);
 const x1=xa+(xb-xa)*.2,x2=xa+(xb-xa)*.8;
 // A moving cubic aperture clips the original iris. The iris is never scaled by lid openness.
 const closed=R?10:7.4,top=closed+(e.up-closed)*open,bottom=closed+(e.down-closed)*open;
 function topPath(){c.moveTo(xa,ya);c.bezierCurveTo(x1,ya+top,x2,yb+top,xb,yb)}
 const motion=Math.min(1,Math.abs(dx)*1.4+Math.abs(dy)*1.5+(1-open)*8);
 const retain=smooth((open-.83)/.17);
 let drawLiner=()=>{
 c.save();c.beginPath();topPath();c.lineTo(xb+8,ya-26);c.lineTo(xa-8,ya-26);c.closePath();c.clip();original();c.restore();
 };
 if(motion<1){c.save();c.globalAlpha*=1-motion;original();c.restore()}
 if(motion>0){
  c.save();c.globalAlpha*=motion;
  if(open>.01){
   c.save();c.beginPath();topPath();c.bezierCurveTo(x2,yb+bottom,x1,ya+bottom,xa,ya);c.closePath();c.clip();
   const white=c.createLinearGradient(ix,iy-9,ix,iy+10);
   white.addColorStop(0,R?'#dbbfc7':'#b99da3');white.addColorStop(.53,R?'#fff6f0':'#e4d7d9');white.addColorStop(1,R?'#ffece2':'#f7dfd4');
   c.fillStyle=white;c.fillRect(xa-2,iy-20,xb-xa+4,45);
   c.drawImage(imgs[e.texture],ix+dx-14,iy+dy-15,28,30);
   let shade=c.createLinearGradient(0,iy-10*open,0,iy+2);
   shade.addColorStop(0,'#230f3353');shade.addColorStop(1,'#34193300');
   c.fillStyle=shade;c.fillRect(xa-2,iy-20,xb-xa+4,45);c.restore()
  }
  if(retain>0){
   c.save();c.globalAlpha*=retain;drawLiner();c.restore()
  }
  c.globalAlpha*=1-.93*retain;
  const thick=(R?4.4:4.4)*(.49+.51*open);
  const ink=c.createLinearGradient(xa,0,xb,0);ink.addColorStop(i?1:0,R?'#441730':'#321e23');ink.addColorStop(i?0:1,R?'#833644':'#522e2a');
  c.fillStyle=ink;c.beginPath();topPath();
  c.lineTo(xb+(i?4.1:1.2),yb+(i?-1.2:.4));c.bezierCurveTo(x2,yb+top-thick*1.35,x1,ya+top-thick*1.35,xa-(i?1.2:4.1),ya+(i?.4:-1.2));c.closePath();c.fill();
  c.strokeStyle=R?'#60233b':'#442629';c.lineCap='round';c.lineWidth=.88;
  c.beginPath();topPath();c.stroke();
  if(open>.12){
   c.strokeStyle=R?'#99425777':'#ac766855';c.lineWidth=.57;c.beginPath();c.moveTo(xa,ya);c.bezierCurveTo(x1,ya+bottom,x2,yb+bottom,xb,yb);c.stroke()
  }
  c.restore()
 }
 if(Math.abs(state.brow)>.001&&mode!=='mad'&&mode!=='sad'){
  let [a,b,d,h]=e.brow,v=state.brow;
  // Brows are drawn beneath the fringe line. They do not alter the reference.
  if(!R){b+=1;h+=1}
  c.save();c.globalAlpha*=Math.min(1,Math.abs(v)*1.8);c.strokeStyle=R?'#783f50':'#5b3629';c.lineWidth=R?1.2:1.5;c.lineCap='round';c.beginPath();
  c.moveTo(a,b-(i?3.3:.5)*v);c.quadraticCurveTo((d+a)/2,(h+b)/2-2-v*3,d,h-(i?.5:3.3)*v);c.stroke();c.restore()
 }
}
const api={state,eye,blink};if(typeof module==='object'&&module.exports)module.exports=api;else global.Ocular=api
})(globalThis);
