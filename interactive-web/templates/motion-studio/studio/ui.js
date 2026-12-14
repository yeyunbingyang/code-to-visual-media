const R=LayerMotion,$=s=>document.getElementById(s),boards=Array.from($('stage').children),names=['企鹅装角色','星见玲奈'];
const picks=[['hood','head'],['wing_L','sleeve_L'],['hood','chest'],['foot_L','shin_L'],['foot_R','leg_R'],['tail','charm_1'],['wing_L','glove_L'],['hood','head'],['body','shin_R'],['wing_R','forearm_R'],['foot_L','boot_L'],['wing_L','boot_R'],['foot_L','shin_L'],['eye_L','eye_L'],['brooch','hair'],['foot_R','boot_R'],['wing_L','shin_L'],['wing_L','glove_L'],['foot_R','boot_R'],['wing_R','forearm_R']];
const hidden=[new Set(),new Set()],imgs=[{},{}],refs=[];
let action=__START__,playing=false,mode='rest',focus=1,view=2,frame=0,cycle=false,solo=false,lock=false,joints=false,ready=false,then=0;
const suggested=[[1,0],[3,1],[6,4],[1,3],[11,2],[4,1],[2,3],[10,15],[6,6],[13,5],[14,4],[2,11],[1,0],[0,1],[1,1],[0,4],[0,0],[0,0],[1,1],[0,0]];
let cam=__CAM__,faces=[0,0],match=false,blink=true,talk=false,blush=false,raw=false;
let axis=false;let target=picks[action][focus];
__CONTROL__
function press(el,v){if(el.getAttribute?.('aria-pressed')===String(!!v))return;el.setAttribute('aria-pressed',v?'true':'false')}
function addButtons(id,labels,fn){let dom=$(id);dom.replaceChildren();labels.forEach((title,i)=>{let b=document.createElement('button');b.innerHTML=title;b.onclick=()=>fn(i);dom.append(b)})}
function highlight(id,idx){Array.from($(id).children).forEach((el,i)=>press(el,idx===i))}
function enter(){mode='act';playing=true;then=performance.now()}
function pose(n){frame=(n+72)%72;mode='act';playing=false;refresh()}
function resetInspection(){
 solo=lock=raw=mesh=joints=axis=false;
 hidden.forEach(s=>s.clear());point=null;
}
function fullBody(){
 cam=0;mesh=false;point=null;
}
// Change only the clip and its clock. Expression recommendations are read-only.
function change(i,auto=false,overflow=0){
 action=i;frame=overflow;target=picks[i][focus];lock=solo=false;
 if(!auto){cycle=four=false;fullBody()}
 enter();refresh(true)
}
function select(i){
 focus=i;point=null;target=picks[action][focus];solo=lock=false;refresh(true)
}
function layer(){return packed[focus].m.layers.find(l=>l.id===target)}
function list(){
 const top=$('layers').scrollTop;$('layers').replaceChildren();
 for(let l of packed[focus].m.layers){
  let row=document.createElement('div');row.className='part'+(l.id===target?' active':'');
  const check=document.createElement('input');check.type='checkbox';check.checked=!hidden[focus].has(l.id);check.setAttribute('aria-label','显示'+l.cn);
  check.onchange=()=>{clean=false;if(check.checked)hidden[focus].delete(l.id);else hidden[focus].add(l.id);solo=false;if(mode==='base')mode='rest';refresh()};
  let b=document.createElement('button'),img=document.createElement('img');img.alt='';img.src=packed[focus].images[l.id];let code=document.createElement('code');code.textContent=l.name.slice(0,2);
  b.append(img,l.cn,code);b.onclick=()=>{target=l.id;lock=false;if(solo)hidden[focus].delete(target);refresh(true)};row.append(check,b);$('layers').append(row)
 }
 $('layers').scrollTop=top;
}
function paint(){
 if(!ready)return;
 let n=Math.floor(frame)%72;
 $('scrub').value=n;$('time').textContent=(n/24).toFixed(2)+' s';$('counter').textContent=String(n+1).padStart(2,'0')+' / 72';
 for(let [i,b] of boards.entries()){
  if(b.hidden)continue;
  let canvas=b.querySelector('canvas'),m=packed[i].m,d=Math.min(2,window.devicePixelRatio||1);
  let w=Math.max(1,Math.round(canvas.clientWidth*d)),h=Math.max(1,Math.round(canvas.clientHeight*d));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  const c=canvas.getContext('2d');c.clearRect(0,0,w,h);c.imageSmoothingQuality='high';
  const airborne=mode==='act'&&[4,9,11,16,19].includes(action);
  const scale=Math.min(w/(m.w*(i?1.03:1.14)),h/(m.h*(airborne?(i?1.155:1.22):1.075)));
  c.save();
  if(!cam){c.translate(w/2-m.w*scale/2,h*.966-m.h*scale);c.scale(scale,scale)}
  else{
   const P=R.pose(m,action,n/72,{rest:mode!=='act',gain:+$('gain').value/100,stop:lock&&i===focus?target:null});
   let [cx,cy,cw,ch]=cam===1?(i?[525,218,246,253]:[140,88,185,164]):cam===3?(i?[335,565,536,745]:[140,144,117,97]):(i?[518,1062,416,643]:[88,144,140,141]);
   let t=cam===1?P[i?'head':'hood']:P.root,ox=t.x+cx*Math.cos(t.a)-cy*Math.sin(t.a),oy=t.y+cy*Math.cos(t.a)+cx*Math.sin(t.a);
   let k=Math.min(w/cw,h/ch);c.translate(w/2,h/2);c.scale(k,k);c.translate(-ox,-oy)
  }
  if(mode==='base'){c.drawImage(refs[i],0,0);if(i===focus)$('angle').textContent='静态基准图';}
  else{
   const expected=R.pose(m,action,n/72,{gain:+$('gain').value/100,rest:mode!=='act'});
   if(!cam&&mode==='act'&&!solo&&$('bg').value==='')StageFX.ground(c,m,expected);
   const T=R.render(c,m,imgs[i],action,n/72,{...params(i),mesh,face:shotFace(i,n),blink,talk,blush,raw,rest:mode==='rest',gain:+$('gain').value/100,select:i===focus?target:null,stop:lock&&i===focus?target:null,solo:i===focus&&solo?target:null,hide:hidden[i],joints});
   if(fx&&+$('gain').value>0&&!cam&&mode==='act'&&!solo&&!raw&&!hidden[i].size)StageFX.fx(c,m,T,action,n/72);
   if(i===focus){$('pxPos').textContent=T.root.x.toFixed(1)+' px';$('pxUp').textContent=Math.abs(T.root.y).toFixed(1)+' px'}
   if(i===focus)$('angle').textContent='自身角度 '+T[target].local.toFixed(2)+'°　合计 '+(T[target].a*180/Math.PI).toFixed(2)+'°'
  }
  if(axis&&i===1){
   c.save();c.strokeStyle='#158585c9';c.fillStyle='#047474';c.setLineDash([10,7]);c.lineWidth=2.3;c.beginPath();c.moveTo(525,114);c.lineTo(525,1517);c.stroke();
   for(let [x,y,end] of [[490,228,559],[440,359,612],[469,758,582],[457,994,588],[425,1245,604],[425,1514,604]]){
    c.beginPath();c.moveTo(x-132,y);c.lineTo(end+132,y);c.stroke();
    for(let q of [x,end]){c.beginPath();c.arc(q,y,6,0,Math.PI*2);c.fill()}
   }c.restore()
  }
 c.restore()
 }
 if(mode==='base')$('pxPos').textContent=$('pxUp').textContent='0.0 px';
 $('phaseName').textContent=shotName(n);$('clipname').textContent=R.labels[action];
 showFaces(n);
 scope(n)
}
function refresh(rebuild=false){
 if(mode!=='rest'||cam!==0||view!==2)axis=false;
 if(rebuild)list();activeControls();press($('axis'),axis);
 $('stage').classList.toggle('single',view!==0);
 boards.forEach((b,i)=>{b.hidden=view!==0&&view!==i+1;press(b,i===focus);b.className='board '+$('bg').value+(clean?' clean':'')});
 const l=layer();
 $('who').textContent=names[focus]+' · 图层';$('which').textContent=l.cn;$('preview').src=packed[focus].images[target];
 $('coord').textContent='支点 ('+l.px+', '+l.py+') · '+l.w+' × '+l.h;
 $('note').textContent=mode==='base'?'当前查看去背基准，图层调整会返回重组视图。':solo?'单看原始部件，暂时关闭表情替换和其他图层。':'隐藏 '+hidden[focus].size+' 层 · 父级 '+(l.parent==='root'?'整体':packed[focus].m.layers.find(x=>x.id===l.parent).cn);
 $('title').textContent=mode==='base'?'去背景基准图':mode==='rest'?'静止重组 · 按原坐标叠合':String(action+1).padStart(2,'0')+'　'+R.labels[action];
 $('desc').textContent=axis?'参考线经过眼睛、双肩、髋、膝、靴口和鞋底。':mode!=='act'?'在「静止重组」和「去背基准」之间切换，检查接缝与图层顺序。':'正面机位　·　24 帧/秒　·　可逐帧检查';
 $('play').textContent=playing?'暂停':'播放';$('solo').textContent=solo?'退出单看':'单看此层';
 $('lock').textContent=lock?'恢复运动':'冻结此层转动';$('value').textContent=$('gain').value+'%';
 highlight('cam',cam);highlight('views',view);
 $('match').textContent=match?'随动作配表情 · 开':'随动作配表情 · 关';
 $('modeNote').textContent=match?'使用推荐表情，关闭后恢复手选。':'切换动作保留表情';
 if(mode==='act'&&+$('gain').value===0)$('desc').textContent='动作幅度为 0%，调高滑块可恢复肢体动作。';
 if(mode==='act'&&(hidden[focus].size||solo||lock))$('desc').textContent='部分图层被隐藏或冻结，可点击「显示全部」恢复。';
 $('raw').textContent=raw?'恢复补画':'关闭补画';
 if(raw&&mode!=='base')$('desc').textContent='补画已关闭，空洞用于演示遮挡。点击「恢复补画」还原。';highlight('actions',action);highlight('sequences',action-16);
 for(const [name,v] of Object.entries({fx,four,clean,match,blink,talk,blush,raw,cycle,joints,solo,lock,rest:mode==='rest',base:mode==='base'}))press($(name),v);
 addButtons('marks',R.marks[action].map(n=>'F '+String(n+1).padStart(2,'0')),i=>pose(R.marks[action][i]));
 paint()
}
function loop(now){
 if(playing&&!document.hidden&&!$('gallery').open&&!$('guide').open){
  const n=Math.floor(frame);frame+=Math.min(.15,Math.max(0,(now-then)/1000))*24*Number($('rate').value);
  
  if(frame>=72){frame%=72;if(four)change(16+((action-15)%4),true,frame);else if(cycle)change((action+1)%R.labels.length,true,frame)}
  if(n!==Math.floor(frame))paint()
 }
 then=now;requestAnimationFrame(loop)
}
function reset(){
 defaults();resetInspection();
 action=0;frame=0;view=2;focus=1;cam=0;target=picks[0][1];
 fx=blink=true;four=cycle=clean=match=talk=blush=playing=false;
 mode='rest';faces=[0,0];$('gain').value=100;$('rate').value=1;$('bg').value='';$('apply').value='both';
 $('saved').textContent='已恢复正面中立姿势。';refresh(true)
}
addButtons('actions',R.labels.slice(0,16),i=>change(i));
addButtons('sequences',R.labels.slice(16).map((v,i)=>'<small>0'+(i+1)+'</small>'+v),i=>change(16+i));
addButtons('faces',R.faces,i=>{
 const dest=$('apply').value;
 if(match&&mode==='act')faces=currentFaces();
 if(dest==='both')faces=[i,i];else faces[+dest]=i;
 match=false;mode='act';solo=false;refresh()
});
$('apply').onchange=()=>refresh();
Array.from($('cam').children).forEach((el,i)=>el.onclick=()=>{cam=i;if(cam!==3)mesh=false;point=null;refresh()});
for(const key of ['match','blink','talk','blush','raw'])$(key).onclick=()=>{
 if(key==='match')match=!match;
 if(key==='blink')blink=!blink;if(key==='talk')talk=!talk;if(key==='blush')blush=!blush;
 if(key==='raw'){clean=false;raw=!raw;if(mode==='base')mode='rest'}else mode='act';refresh()
};
function download(url,name){let a=document.createElement('a');a.download=name;a.href=url;a.click()}
function snapshot(){return {schema:'LayerLab/0.6.1',mode,...eyesPayload(),action,faces:[...faces],blink,talk,blush,gain:+$('gain').value,frame:Math.floor(frame)%72}}
function restore(o){
 let int=(x,m)=>Number.isInteger(x)&&x>=0&&x<m;
 if(!o||!['LayerLab/0.4','LayerLab/0.5','LayerLab/0.6','LayerLab/0.6.1'].includes(o.schema)||!int(o.action,R.labels.length)||!Array.isArray(o.faces)||o.faces.length!==2||!o.faces.every(x=>int(x,R.faces.length))||!int(o.gain,101)||!int(o.frame,72)||!['blink','talk','blush'].every(k=>typeof o[k]==='boolean'))throw Error('格式不符');
 const latest=o.schema==='LayerLab/0.6.1';
 if(latest&&(!['act','rest','base'].includes(o.mode)||typeof o.match!=='boolean'||typeof o.fx!=='boolean'))throw Error('状态不完整');
 const v=parseEyes(o),oldView=view,oldFocus=focus;
 reset();view=oldView;focus=oldFocus;settings=v.settings;follow=v.follow;physics=v.physics;fx=o.fx!==false;
 // Older files store the visible basic preset in faces, not a separate manual track.
 match=o.match===true&&(latest||o.action>=16);
 action=o.action;target=picks[action][focus];faces=o.faces.slice();blink=o.blink;talk=o.talk;blush=o.blush;$('gain').value=o.gain;
 mode=latest?o.mode:'act';frame=o.frame;playing=false;refresh(true)
}
$('save').onclick=()=>{download('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(snapshot(),null,2)),'layer-look.json');$('saved').textContent='组合已生成。载入时会暂停在保存的帧。'};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>4096)throw Error();restore(JSON.parse(await file.text()));$('saved').textContent='已载入，点击播放继续。'}catch{$('saved').textContent='无法读取。请选择本版导出的组合 JSON。'}finally{e.target.value=''}};
$('framePng').onclick=()=>{
 if(!ready)return;
 const c=document.createElement('canvas'),m=packed[focus].m;c.width=m.w+240;c.height=m.h+240;
 const g=c.getContext('2d');g.translate(120,175);if(mode==='base')g.drawImage(refs[focus],0,0);else R.render(g,m,imgs[focus],action,Math.floor(frame)/72,{rest:mode==='rest',gain:+$('gain').value/100,...params(focus),face:shotFace(focus,Math.floor(frame)%72),blink,talk,blush,stop:lock?target:null});
 download(c.toDataURL('image/png'),m.name+'-'+action+'-'+Math.floor(frame)+'.png');$('saved').textContent='已生成 '+names[focus]+' 的完整透明帧，包含补画。'
};
Array.from($('views').children).forEach((b,i)=>b.onclick=()=>{view=i;select(i?i-1:focus)});
boards.forEach((b,i)=>{b.onclick=()=>{if(i!==focus)select(i)};b.onkeydown=e=>{if(e.key==='Enter'&&i!==focus)select(i)}});
$('reset').onclick=reset;$('resetLayers').onclick=()=>{hidden[focus].clear();solo=lock=raw=false;refresh(true)};
$('solo').onclick=()=>{clean=false;solo=!solo;hidden[focus].delete(target);if(mode==='base')mode='rest';refresh(true)};
$('lock').onclick=()=>{clean=false;lock=!lock;if(mode!=='act')enter();refresh()};
$('png').onclick=()=>{const a=document.createElement('a');a.download=packed[focus].m.name+'-'+layer().name+'.png';a.href=packed[focus].images[target];a.click()};
$('play').onclick=()=>{if(playing)playing=false;else enter();refresh()};
$('prev').onclick=()=>pose(Math.floor(frame)-1);$('next').onclick=()=>pose(Math.floor(frame)+1);
$('home').onclick=()=>{frame=0;enter();refresh()};
$('cycle').onclick=()=>{four=false;cycle=!cycle;if(cycle){fullBody();enter()}refresh()};
$('scrub').oninput=e=>pose(+e.target.value);
$('gain').oninput=()=>{mode='act';refresh()};$('bg').onchange=()=>refresh();
$('joints').onclick=()=>{clean=false;joints=!joints;if(mode==='base')mode='rest';refresh()};
for(let n of ['rest','base'])$(n).onclick=()=>{mode=n;playing=cycle=four=false;axis=false;resetInspection();refresh(true)};
$('axis').onclick=()=>{const nextAxis=!axis;resetInspection();axis=nextAxis;view=2;focus=1;cam=0;target='head';playing=cycle=four=clean=false;mode='rest';refresh(true)};
$('docsBtn').onclick=()=>{const el=$('reader');if(!el.srcdoc&&!el.getAttribute('src')){__READER__}$('guide').showModal()};
$('docsClose').onclick=()=>$('guide').close();
function showSource(i){$('original').src=packed[i].source}
$('source').onclick=()=>{showSource(focus);$('gallery').showModal()};$('close').onclick=()=>$('gallery').close();
$('p0').onclick=()=>showSource(0);$('p1').onclick=()=>showSource(1);
window.addEventListener('resize',paint);
function load(url){return new Promise((res,rej)=>{let a=new Image();a.onload=()=>res(a);a.onerror=rej;a.src=url})}
Promise.all(packed.map(async(p,i)=>{
 refs[i]=await load(p.ref);
 imgs[i].atlas=p.atlas;imgs[i].eyeRig=p.eyeRig;
 await Promise.all(Object.entries(p.images).map(async([k,url])=>{imgs[i][k]=await load(url)}))
})).then(()=>{ready=true;refresh(true);then=performance.now();requestAnimationFrame(loop)}).catch(e=>{$('desc').textContent='图层加载失败，请将完整 HTML 下载后用 Chrome 或 Edge 打开。';console.error(e)});
