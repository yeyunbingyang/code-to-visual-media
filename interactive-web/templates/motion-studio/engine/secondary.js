// Reproducible 120 Hz damped spring + local, horizontally deforming quad grid.
(function(global){
const node=typeof module==='object'&&module.exports;
const make=node?require('@napi-rs/canvas').createCanvas:(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
const tracks=new Map(),textures=new WeakMap(),N=360,TAU=2*Math.PI;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function spring(index,actor,plan){
 const key=index+actor;if(tracks.has(key))return tracks.get(key);
 const R=actor==='reina',source=[];
 for(let j=0;j<N;j++){
  const t=j/N,h=t*TAU,a=plan(actor,index,t,1,false);
  let driver=(R?a.head[0]+a.chest[0]:a.hood[0]+a.body[0])*20;
  const wind=index===14?Math.sin(h)+.38*Math.sin(3*h-1.2):.12*Math.sin(h);
  source.push(driver+wind+.012*a.root[1]+.007*a.root[2])
 }
 let x=0,v=0,z=0,u=0,trail=[];
 // Warm up several cycles before recording one loop for random seeking.
 for(let j=0;j<N*6;j++){
  const m=j%N,force=source[m],a=force-source[(m+N-1)%N];
  v+=(118*(force-x)-12*v-245*a)/120;x+=v/120;
  u+=(84*(x-z)-10*u)/120;z+=u/120;
  if(j>=5*N)trail.push([clamp(x,-1.55,1.55),clamp(z,-1.55,1.55)])
 }
 tracks.set(key,trail);return trail
}
function sample(index,actor,t,plan){
 const curve=spring(index,actor,plan),f=((t%1+1)%1)*N,i=Math.floor(f)%N,r=f-Math.floor(f);
 return curve[i].map((x,j)=>x+(curve[(i+1)%N][j]-x)*r)
}
function rig(l){
 const R=l.id==='hair',cols=R?12:7,rows=R?16:5,margin=R?22:7;
 return {cols,rows,margin,dx:l.w/cols,dy:l.h/rows,R}
}
function grid(l,s,gain=1){
 const {cols,rows,dx,dy,R}=rig(l);
 const points=[];
 for(let j=0;j<=rows;j++){
  const row=[];for(let i=0;i<=cols;i++){
   const x=dx*i,y=dy*j;
   const a=R?clamp((y-201)/480):clamp((y-7)/25);
   const edge=R?clamp((Math.abs(x-365)-95)/110):clamp(1-Math.abs(x-61)/30);
   const strength=(R?8:4.1)*edge*a*a*(3-2*a);
   const d=strength*(s[0]*(1-a)+s[1]*a)*gain;
   row.push(x+d)
  }points.push(row)
 }return points
}
function render(c,l,img,s,gain,debug){
 let cache=textures.get(img);
 const {cols,rows,margin,dx,dy,R}=rig(l),w=l.w,h=l.h,W=w+margin*2;
 if(!cache){
  const base=make(w,h).getContext('2d');base.drawImage(img,0,0);
  const output=make(W,h),ctx=output.getContext('2d');
  cache={src:base.getImageData(0,0,w,h).data,output,ctx,frame:ctx.createImageData(W,h)};
  textures.set(img,cache)
 }
 const {src,output,ctx,frame}=cache,P=grid(l,s,gain),dst=frame.data;
 const key=s.join(',')+':'+gain;
 if(cache.key!==key){
  // Inverse scan conversion with alpha-correct linear texture sampling.
  // Neighboring cells share their edges. Each output pixel is visited at most once.
  dst.fill(0);
  for(let y=0;y<h;y++){
   const v=(y+.5)/dy,j=Math.min(rows-1,Math.floor(v)),f=v-j;
   let x1=P[j][0]*(1-f)+P[j+1][0]*f;
   for(let i=0;i<cols;i++){
    let x2=P[j][i+1]*(1-f)+P[j+1][i+1]*f,step=dx/(x2-x1);
    for(let x=Math.ceil(x1-.5);x<Math.ceil(x2-.5);x++){
     let u=clamp(i*dx+(x+.5-x1)*step-.5,0,w-1),lo=u|0,r=u-lo;
     const q=(y*w+lo)*4,k=q+(lo+1<w?4:0),a=src[q+3]*(1-r),b=src[k+3]*r,alpha=a+b;
     if(!alpha)continue;
     const o=(y*W+x+margin)*4;
     dst[o+3]=alpha;
     for(let channel=0;channel<3;channel++)dst[o+channel]=(src[q+channel]*a+src[k+channel]*b)/alpha
    }
    x1=x2
   }
  }
  ctx.putImageData(frame,0,0);cache.key=key
 }
 c.drawImage(output,l.x-margin,l.y);
 if(debug)wire(c,l,s,gain)
}
function wire(c,l,s,gain){
 const {dx,dy,cols,rows,R}=rig(l),P=grid(l,s,gain);
 c.save();c.translate(l.x,l.y);c.lineWidth=R?1.4:.45;c.strokeStyle='#007F8EB5';c.fillStyle='#F46942';
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const x=P[j][i],y=dy*j;
  if(Math.abs(i*dx-x)<.000001&&(R?(j<2||Math.abs(i*dx-365)<93||j>12):j<1))continue;
  c.beginPath();c.moveTo(x,y);if(j)c.lineTo(P[j-1][i],y-dy);c.moveTo(x,y);if(i)c.lineTo(P[j][i-1],y);c.stroke();
  c.beginPath();c.arc(x,y,R?2.8:.85,0,TAU);c.fill()
 }c.restore()
}
const api={grid,sample,render,wire};if(node)module.exports=api;else global.Secondary=api
})(globalThis);
