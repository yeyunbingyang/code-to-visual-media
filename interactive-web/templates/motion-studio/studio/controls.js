const paramNames=['openL','openR','gazeX','gazeY','brow'];
const fresh=()=>({openL:100,openR:100,gazeX:0,gazeY:0,brow:0,fixed:false});
let settings=[fresh(),fresh()],tab=cam===3?1:0,follow=true,mesh=cam===3,physics=85,point=null;
function targets(){let v=$('actor').value;return v==='both'?[0,1]:[v==='0'?0:1]}
function params(i){
 const v=settings[i],cursor=follow&&point&&targets().includes(i);
 return {open:[v.openL/100,v.openR/100],gaze:cursor?point[i]:[v.gazeX/100,v.gazeY/100],brow:v.brow/100,fixed:!!cursor||v.fixed,physics:physics/100}
}
function activeControls(){
 $('presets').hidden=tab!==0;$('dynamics').hidden=tab!==1;highlight('desk',tab);
 for(const [id,on] of Object.entries({mesh,follow,autoEye:blink}))press($(id),on);
 const a=targets(),v=settings[a.includes(focus)?focus:a[0]];
 for(let id of paramNames){
  $(id).value=v[id];$('val'+id).textContent=a.length===2&&settings[0][id]!==settings[1][id]?'不同':v[id]+'%'
 }
 $('physics').value=physics;$('valphysics').textContent=physics+'%';
 $('labnote').textContent=a.some(i=>![0,1,5,14,15].includes(shotFace(i,Math.floor(frame)%72)))?'有预设使用专用眼型。点「还原五官」可切回原眼睛。':follow?'在角色区域移动鼠标或触摸。手动调整视线后会固定注视。':'左右与上下取值从 −100 到 100。正值代表向右、向下。'
}
function scope(n){
 if(tab!==1)return;
 const c=$('curve').getContext('2d'),name=packed[focus].m.name,secondary=cam===3||mesh,walk=action===12||action===15;
 const gain=+$('gain').value/100;
 const fun=(j,f)=>{
  if(secondary)return R.secondary(action,name,f/72)[j]*physics/100*gain;
  if(walk)return gain*Math.sin(f*Math.PI/18)**2*((Math.floor(f/18)%2)===j?1:0);
  return R.state(name,action,f/72,{blink,...params(focus)}).open[j]
 };
 const title=secondary?'驱动与跟随':walk?'左右脚摆动':'眼睑开度';
 $('scopeTitle').textContent=title;
 $('scopeData').textContent=secondary?'紫 · 第一节　橙 · 末节':'紫 · 左侧　橙 · 右侧';
 $('mini').textContent=secondary?'橙线比紫线稍晚到达峰值。拖动曲线逐帧查看。':walk?'曲线越高，抬脚进度越大。另一侧脚保持接地。':'显示普通眼型的开度参数。点曲线低谷查看闭眼。';
 c.clearRect(0,0,690,182);c.lineWidth=1;c.strokeStyle='#ddd5e8';
 for(let j=0;j<=4;j++){c.beginPath();c.moveTo(8,15+j*37);c.lineTo(682,15+j*37);c.stroke()}
 for(let j=0;j<2;j++){
  c.strokeStyle=j?'#e28c44':'#7155ad';c.lineWidth=j?3:6;
  c.beginPath();for(let k=0;k<=142;k++){
   const x=8+674*k/142,y=secondary?89-fun(j,k/2)*46:163-fun(j,k/2)*148;
   if(k===0)c.moveTo(x,y);else c.lineTo(x,y)
  }c.stroke()
 }
 const x=8+674*n/71;c.strokeStyle='#2a2444';c.lineWidth=3;c.beginPath();c.moveTo(x,6);c.lineTo(x,173);c.stroke()
}
function timeline(e){
 const r=$('curve').getBoundingClientRect();
 pose(Math.max(0,Math.min(71,Math.round((e.clientX-r.left)/r.width*71))))
}
$('curve').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);timeline(e)};
$('curve').onpointermove=e=>{if(e.buttons)timeline(e)};
$('actor').onchange=()=>{point=null;refresh()};
for(const [i,b] of Array.from($('desk').children).entries())b.onclick=()=>{tab=i;refresh()};
$('follow').onclick=()=>{follow=!follow;point=null;mode='act';refresh()};
$('mesh').onclick=()=>{clean=false;mesh=!mesh;if(mesh)cam=3;mode='act';refresh()};
$('autoEye').onclick=()=>{blink=!blink;mode='act';refresh()};
$('neutral').onclick=()=>{
 if(match&&mode==='act')faces=currentFaces();
 for(let i of targets()){settings[i]=fresh();faces[i]=0}
 point=null;match=false;mode='act';refresh()
};
for(let k of paramNames)$(k).oninput=()=>{
 const v=Number($(k).value);
 for(let i of targets()){
  settings[i][k]=v;
  if(k.startsWith('gaze')){settings[i].fixed=true;follow=false;point=null}
 }
 mode='act';refresh()
};
$('physics').oninput=()=>{physics=Number($('physics').value);mode='act';refresh()};
function track(e){
 if(!follow||mode!=='act')return;
 point=boards.map(b=>{
  let r=b.getBoundingClientRect();
  return [Math.max(-1,Math.min(1,(e.clientX-r.left)/Math.max(r.width,1)*2-1)),Math.max(-1,Math.min(1,(e.clientY-r.top)/Math.max(r.height,1)*2-1))]
 });paint()
}
$('stage').onpointermove=track;$('stage').onpointerdown=track;
$('stage').onpointerleave=()=>{point=null;paint()};
$('stage').onpointerup=e=>{if(e.pointerType==='touch'){point=null;paint()}};
function defaults(){
 settings=[fresh(),fresh()];tab=0;mesh=false;follow=true;physics=85;point=null;$('actor').value='both'
}
let fx=true,four=false,clean=false;
$('fx').onclick=()=>{fx=!fx;refresh()};
$('four').onclick=()=>{four=!four;cycle=false;if(four){fullBody();if(action<16)change(16,true);else enter()}refresh()};
$('clean').onclick=()=>{clean=!clean;if(clean)resetInspection();refresh(true)};
function shotFace(i,n){
 if(mode!=='act')return 0;
 if(!match)return faces[i];
 return action<16?suggested[action][i]:R.choreo.expression(action,n,i)
}
function currentFaces(){return [0,1].map(i=>shotFace(i,Math.floor(frame)%72))}
function showFaces(n){
 const pair=[shotFace(0,n),shotFace(1,n)],dest=$('apply').value;
 const selected=dest==='both'?(pair[0]===pair[1]?pair[0]:-1):pair[+dest];
 const tag=(mode==='act'?'':'静态 · ')+'企鹅 · '+R.faces[pair[0]]+'　/　玲奈 · '+R.faces[pair[1]];
 if($('badges').textContent!==tag)$('badges').textContent=tag;
 highlight('faces',selected)
}
function shotName(n){
 const stages=[
 ['预备','蓄力','起跳','腾空','落地','回跳','回稳'],
 ['预备','引导','聚力','伸手','保持','收势','回稳'],
 ['起步','跟步','换重心','折返','并步','收脚','回稳'],
 ['预备','小跳','落地','再发力','腾空','缓冲','回稳']
 ],times=[[7,16,20,31,51,61],[8,17,25,35,46,60],[4,14,24,39,53,63],[10,19,24,28,44,55]];
 if(mode!=='act')return '静态';
 if(action<16)return '基础动作';
 return stages[action-16][times[action-16].filter(t=>n>=t).length]
}
function eyesPayload(){
 return {match,fx,settings:settings.map(v=>({...v})),follow,physics}
}
function parseEyes(v){
 if(v.schema==='LayerLab/0.4')return {settings:[fresh(),fresh()],follow:false,physics:0};
 const valid=e=>e&&typeof e.fixed==='boolean'&&paramNames.every(k=>Number.isInteger(e[k])&&e[k]>=(k.startsWith('open')?0:-100)&&e[k]<=100);
 if(!Array.isArray(v.settings)||v.settings.length!==2||!v.settings.every(valid)||typeof v.follow!=='boolean'||!Number.isInteger(v.physics)||v.physics<0||v.physics>100)throw Error('五官参数错误');
 return {settings:v.settings.map(v=>Object.fromEntries(Object.keys(fresh()).map(k=>[k,v[k]]))),follow:v.follow,physics:v.physics}
}
