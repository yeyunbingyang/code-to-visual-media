(function(global){
const {PI,sin,cos}=Math,TAU=PI*2;
function ground(c,m,T){
 const r=m.name==='reina',x=T.root.x+(r?515:140),y=r?1512:232;
 let a=Math.min(1,Math.max(0,-T.root.y/(r?135:35)));
 c.save();c.translate(x,y);c.scale((r?240:124)*(1-.24*a),r?28:10);
 let g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'#54427060');g.addColorStop(1,'#56478100');c.globalAlpha=1-a*.65;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function twinkle(c,x,y,r,angle,color){
 c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();
 for(let i=0;i<8;i++){let size=i%2?r*.25:r;c.lineTo(size*cos(i*PI/4),size*sin(i*PI/4))}c.closePath();c.fill();c.restore()
}
function fx(c,m,T,a,t){
 const r=m.name==='reina',scale=r?1:.29,f=t*72;
 if(a===17&&f>12&&f<62){
  const hand=T[r?'glove_L':'wing_L'],x=r?236:47,y=r?807:115;
  const X=hand.x+cos(hand.a)*x-sin(hand.a)*y,Y=hand.y+sin(hand.a)*x+cos(hand.a)*y;
  let q=(f-12)/50,k=Math.min(1,q*3,(1-q)*4);
  c.save();c.translate(X,Y);c.scale(scale,scale);
  c.translate(r?-61:-85,-(r?105:28)-23*sin(q*PI));c.globalAlpha=k;
  let g=c.createRadialGradient(0,0,0,0,0,108);g.addColorStop(0,'#ffee91f5');g.addColorStop(.35,'#e5aeff97');g.addColorStop(1,'#bd78ec00');
  c.fillStyle=g;c.fillRect(-108,-108,216,216);c.rotate(q*5);
  c.scale(.35+.65*k,.35+.65*k);
  for(let sz of [51,63]){c.beginPath();c.arc(0,0,sz,0,TAU);c.strokeStyle=sz===51?'#9467d3':'#d4934d';c.lineWidth=2;c.stroke()}
  for(let j=0;j<8;j++){
   let theta=TAU*j/8;c.beginPath();c.moveTo(cos(theta)*51,sin(theta)*51);c.lineTo(cos(theta+3*PI/4)*51,sin(theta+3*PI/4)*51);c.strokeStyle='#8a5599';c.lineWidth=1.25;c.stroke();
   twinkle(c,63*cos(theta),63*sin(theta),9,theta,'#cc8334')
  }
  twinkle(c,0,0,41,-5*q,'#e69b42');twinkle(c,0,0,31,-5*q,'#ffffe9');
  for(let i=0;i<21;i++){const d=69+(i*47%54)*(.5+q*.6),th=i*2.4-8*q;twinkle(c,d*cos(th),d*sin(th),3+(i%5)*1.6,th,i%2?'#915acc':'#e4902d')}
  c.restore()
 }
 for(const stamp of (a===16?[31,61]:a===19?[19,44]:[])){
  let h=(f-stamp)/10;if(h<0||h>1)continue;
  c.save();c.translate(T.root.x+(r?515:140),r?1512:231);c.scale(scale,scale);c.globalAlpha=(1-h)**1.4;
  c.lineWidth=2.4;c.strokeStyle='#936ed4';c.beginPath();c.ellipse(0,0,93+171*h,8+22*h,0,0,TAU);c.stroke();
  for(let i=0;i<14;i++){let off=90+h*(117+i%4*22);twinkle(c,(i%2?1:-1)*off,-(sin(PI*h)*((i*17)%103)),(i%3+2)*2.6,h*3,i%2?'#ca9244':'#855eac')}
  c.restore()
 }
}
const api={ground,fx};if(typeof module==='object'&&module.exports)module.exports=api;else global.StageFX=api
})(globalThis);
