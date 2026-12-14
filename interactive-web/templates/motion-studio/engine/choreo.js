// Frame-space animation with coordinated contacts and independent recoil.
// f | trunk | head | leading arm | hand | elbow | held object | pelvis drop | hem
(function(global){
const {sin,cos,PI}=Math;
const clamp=t=>Math.min(1,Math.max(0,t)),ramp=t=>clamp(t)**2*(3-2*clamp(t));
const rest=[0,0,0,0,0,0,0,0,0],end=[72,...rest.slice(1)];
const clips=[
 [rest,[7,-1.1,-2,-1,2,2,3,1,0],[13,1,1.2,-2.2,-3,3,4,4,-.28],[16,1.6,1,3,4,-2,-5,.3,-.55],[23,1.8,2,9,8,-5,-6,.3,-.92],[30,-1.1,-1,3,2,-2,-4,0,.22],[34,-1.8,-2,-1,-4,3,2,4,.6],[41,.6,1,.5,3,-1,-3,.3,.5],[48,-.4,1,-1.4,-4,2,3,2.5,-.28],[52,-1.2,-1,3,6,-2,-4,0,-.4],[57,-.8,-1.2,5,5,-3,-4,0,.3],[62,.8,.8,.5,-2,1,2,2.8,.46],end],
 [rest,[8,.9,2,-1,-2,-3,-5,.6,.2],[16,1.5,3,-2,-5,-5,-7,2,.4],[22,1,2,-1.5,-3,-4,-5,3,.1],[28,-1.6,-2.5,6.5,9,-2,1,.2,-.5],[35,-2.1,-2.5,11,12,0,1,0,-.9],[43,-1.7,-1.2,9,6,-1,-1,.3,-.5],[49,-.8,.5,6,1,-2,-2,1.3,.3],[56,.6,1.3,2,-3,-1,-1,1,.55],[64,.2,-.6,.5,1,0,0,0,-.12],end],
 [rest,[6,1.5,1,-1.6,-4,1,2,2,.25],[12,-1.2,-1.4,5,5,-2,0,.6,-.58],[18,-1.8,-1.5,7,8,-4,-5,1,-.68],[23,-.3,.5,1,1,2,2,3,.19],[30,1.4,2,-1.5,-3,4,3,.3,.5],[36,1.5,1.7,3,3,1,1,1,.38],[41,1.1,-1,6,6,-1,-2,2.3,-.36],[47,-1.5,-1.6,1,-1,-4,-5,.4,-.58],[54,-1,-.3,5,8,-2,-1,.7,-.12],[60,1.2,1.7,-1.2,-5,3,4,3,.48],[65,.8,.7,.8,1,1,0,1,.42],end],
 [rest,[7,-.45,-.6,-1,-5,1,2,3,0],[10,-1,1,4,4,-2,-2,0,-.29],[15,.5,1.6,6,4,-4,-3,0,-.58],[21,1.6,-1,-1,-3,1,3,3,.17],[25,1.1,-1.5,-1.5,-5,3,4,3.5,.54],[28,-.85,1,4,4,-3,-4,0,-.4],[36,-1.6,2,9,11,-5,-7,0,-.91],[43,.5,-1,6,7,-1,-2,0,.15],[47,1.85,-2.2,-1,-2,3,4,4,.84],[55,-.9,-1.5,3,2,-2,-2,.4,-.3],[61,-1.2,.7,6,6,-2,-1,1,-.42],[67,.5,.4,1.5,0,1,.5,.3,.28],end]
];
function sample(keys,f){
 let i=1;while(i<keys.length-1&&keys[i][0]<f)i++;
 const b=keys[i-1],c=keys[i],a=keys[i-2]||b,d=keys[i+1]||c;
 const step=c[0]-b[0],t=clamp((f-b[0])/step);
 // Slope-limited Hermite interpolation avoids overshooting artist pose limits.
 return c.map((val,j)=>{
  let l=(b[j]-a[j])/(b[0]-a[0]||1),m=(c[j]-b[j])/step,r=(d[j]-c[j])/(d[0]-c[0]||1);
  const tangent=(x,y)=>x*y<=0?0:2*x*y/(x+y);
  return b[j]+(val-b[j])*t*t*(3-2*t)+step*t*(1-t)*((1-t)*tangent(l,m)-t*tangent(m,r))
 })
}
function track(index,t,p){
 let f=Math.min(72,Math.max(0,72*t)),id=index-16;
 let [,trunk,head,arm,hand,elbow,item,drop,hem]=sample(clips[id],f);
 let travel=0,height=0,feet=[0,0],swing=[0,0],wing=[0,0],point=[0,0];
 function jump(start,stop,x,y,side){
  const r=clamp((f-start)/(stop-start)),h=4*r*(1-r);
  travel+=r*x;height+=h*y;
  if(h>0){
   const arc=sin(r*PI);
   swing[side]=arc**1.25*1.12;swing[1-side]=arc**2*.62;
   point[0]=7*arc*(1-r);point[1]=-5*arc*r;
  }
 }
 function step(side,start,stop,d,amp){
  const v=clamp((f-start)/(stop-start));feet[side]+=d*ramp(v);
  swing[side]+=amp*sin(PI*v)**2
 }
 if(id===0){
  jump(16,31,-76,108,0);jump(51,61,76,49,1)
 }else if(id===1){
  step(0,15,27,-17,.76);step(0,48,62,17,.76);
 }else if(id===2){
  step(0,4,14,-21,1);step(1,14,23,-21,1);
  step(0,23,32,-16,.82);step(1,32,39,-16,.82);
  step(1,39,46,20,.88);step(0,46,54,20,.84);
  step(1,54,61,17,1);step(0,61,69,17,.95)
 }else{
  jump(10,19,39,42,1);jump(28,44,-39,136,0);
  step(0,51,60,-12,.62);step(0,60,69,12,.65)
 }
 if(p){
  feet=feet.map(x=>x*.37);travel*=.36;height*=.244;
  // Chibi anatomy: wing beats counterbalance small hops.
  wing=[arm*2.35+hand*.59+height*.36,elbow*3.45+item*.87-height*.32];
  if(id===1){wing[0]+=8*sin(PI*clamp((f-23)/22));wing[1]+=4*sin(PI*clamp((f-21)/23))}
  if(id===2){wing[0]+=7*sin(PI*f/9);wing[1]+=7*sin(PI*f/9)}
 }
 const shift=(feet[0]+feet[1])*.5;
 return {trunk,head,arm,hand,elbow,item,drop,hem,travel,height,feet,swing,point,wing,shift}
}
function expression(i,f,k){
 if(i===16)return f<12?0:f<17?6:f<34?(k?5:2):f<45?3:f<52?1:f<63?2:1;
 if(i===17)return f<21?0:f<25?16:f<47?(k?1:11):f<57?3:1;
 if(i===18)return f<17?1:f<25?3:f<43?1:f<53?4:f<63?2:1;
 if(i===19)return f<8?0:f<18?5:f<26?6:f<45?(k?11:2):f<52?16:f<66?2:1;
 return 0
}
const api={track,expression,clips};if(typeof module==='object'&&module.exports)module.exports=api;else global.Choreo=api
})(globalThis);
