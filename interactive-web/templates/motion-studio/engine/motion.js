// Articulated skeleton. Only the local scarf and hair meshes accept deformation.
(function(global){
const F=typeof module==='object'&&module.exports?require('./face.js'):global.LayerFace;
const O=typeof module==='object'&&module.exports?require('./ocular.js'):global.Ocular;
const S=typeof module==='object'&&module.exports?require('./secondary.js'):global.Secondary;
const K=typeof module==='object'&&module.exports?require('./choreo.js'):global.Choreo;
const tau=Math.PI*2, sin=Math.sin,cos=Math.cos,rad=Math.PI/180;
const labels=['静立呼吸','摆臂示意','侧倾致意','左右提脚','轻轻跃起','左右律动','双拍招呼','浮空读书','屈膝行礼','吃惊后跳','单脚点地','庆祝连跳','原地走步','环顾四周','迎风摇摆','侧步往返','蓄力跃移','引星施法','碎步折返','二段腾跃'];
const marks=[[0,18,36],[0,18,30],[0,21,36],[0,18,54],[8,33,58],[0,18,54],[18,36,54],[0,32,48],[0,36,60],[6,18,44],[14,30,51],[12,36,60],[9,27,45,63],[18,36,54],[9,32,62],[9,27,45,63],[13,23,34,56],[16,28,35,56],[14,32,46,61],[15,25,36,47]];
function plan(kind,index,t,g=1,exact=false){
 const h=t*tau,p=kind==='penguin',w=sin(h),u=(1-cos(h))*.5,b=sin(h*3)*u;
 let a={};function add(name,rotation=0,x=0,y=0){a[name]=[rotation*g*rad,x*g,y*g]}
 let walk=index===12||index===15,shift=0,foot=[0,0],book=0,bend=0,tilt=0,head=0,torso=0,arm=0,other=0,lift=0,drop=0,right=0,left=0,pend=0;
 const bound=z=>Math.max(0,Math.min(1,z));
 switch(index){
  case 0:head=w*.68;torso=-.22*w;arm=.48*u;other=-.52*u;drop=-(p?1.6:4.6)*u;pend=.35*w;break;
  case 1:head=-1.45*u;torso=-.72*u;arm=(p?1.9:6.2)*u+(p?.4:.92)*b;other=-1.48*u+.75*b;pend=1.2*w;break;
  case 2:head=-2.25*u;torso=-1.64*u;arm=1.2*u;other=.46*u;drop=(p?2.4:6.4)*u;pend=1.1*w;break;
  case 3:head=-.7*w;torso=.94*w;left=Math.max(0,w)**1.8;right=Math.max(0,-w)**1.8;arm=1.35*w;other=1.3*w;pend=w;break;
  case 4:{let q=bound((t-.22)/.47);lift=q*(1-q)*4;drop=2*(sin(Math.PI*bound(t/.22))**2+.7*sin(Math.PI*bound((t-.69)/.24))**2);head=.66*lift;arm=1.45*lift;other=-1.22*lift;pend=sin(2*h);break}
  case 5:head=.56*w;torso=1.64*w;arm=1.28*sin(h*2);other=-1.2*w;pend=1.4*w;break;
  case 6:{let beat=Math.sin(h)**2;arm=(p?2.3:6.8)*beat;other=-.73*beat;head=1.13*w;torso=-.65*beat;pend=1.7*w;tilt=beat;break}
  case 7:head=2.1*u;torso=.42*u;other=-1.52*u;book=-2.4*u;arm=-.45*u;drop=2*u;pend=.73*w;break;
  case 8:bend=u*(p?3.3:8.6);drop=(p?2.2:4.2)*u;head=-2.08*u;torso=-.62*u;arm=2.05*u;other=-2.22*u;pend=1.1*w;break;
  case 9:{let q=bound((t-.12)/.36);lift=Math.sin(q*Math.PI)**2*.68;head=-1.1*lift+.56*u;arm=1.76*lift;other=-1.91*lift;pend=1.26*sin(2*h);drop=1.45*u;left=lift;right=.34*lift;break}
  case 10:left=sin(Math.PI*bound(t/.58))**2;head=-1.32*left;torso=1.15*left;arm=1.76*left;other=-.81*left;pend=w;tilt=left;break;
  case 11:lift=sin(h)**4*.82;arm=1.9*lift;other=-1.88*lift;head=1.1*w;pend=1.55*sin(h*2);torso=.4*w;left=lift*.57;right=lift*.6;break;
  case 12:case 15:{
   // Four alternating contacts. Stationary support foot, swinging opposite foot.
   const f=t*4,n=Math.min(3,Math.floor(f)),q=f-n;
   const step=sin(q*Math.PI)**2,l=n%2===0;
   left=l?step:0;right=l?0:step;
   const pass=q*q*(3-2*q);
   if(index===15){
    const length=p?8:26;
    const travel=[0,1,1,0,0],lag=[0,0,1,1,0];
    foot=[travel,lag].map(seq=>-length*(seq[n]*(1-pass)+seq[n+1]*pass));
    shift=(foot[0]+foot[1])/2
   }
   const sway=sin(h*2);
   bend=(p?1.65:3.1)*(1-step)+.7;drop=1.75*(1-step);
   head=-.61*sway;torso=.68*sway;pend=1.3*sway;arm=(p?1.35:2.65)*sway;other=(p?1.35:2.65)*sway;tilt=.4*step;break;
  }
  case 13:head=1.9*Math.tanh(1.8*w);torso=.49*w;arm=-.65*w;other=.67*w;pend=1.2*w;break;
  case 14:head=-.83*w;torso=.39*w;pend=1.7*w+.35*sin(h*3);arm=(p?1.15:2.65)*u;other=-(p?1.5:2.8)*u;break;
 }
 let z=null;
 if(index>=16){
  z=K.track(index,t,p);head=z.head;torso=z.trunk;arm=z.arm*.83/1.24;other=z.elbow/.96;pend=z.hem*2.1;
  shift=z.shift;foot=z.feet;[left,right]=z.swing;bend=z.drop;walk=true;
 }
 add('root',0,shift+(z?z.travel:0),z?-z.height:-lift*(p?15:55));
 if(p){
  add('body',torso*2.3,0,.64*drop+.48*bend);add('hood',head*2.02,0,-.35*u+.41*bend-book*.54);add('brooch',.65*pend);add('tail',3*w);
  add('wing_L',8*arm+2*tilt);add('wing_R',7*other);
  add('foot_L',-7*left-(walk?0:6*tilt)-3*lift,foot[0]-shift-left*.8,-left*(walk?6.4:4.8)-lift*1.2);
  add('foot_R',(walk?7:4)*right+3*lift,foot[1]-shift+right*.8,-right*(walk?6.4:4.8)-lift*1.2)
  if(z){
   add('wing_L',z.wing[0]);add('wing_R',z.wing[1]);
   add('body',z.trunk*1.96,0,z.drop*.65);add('hood',z.head*2,0,z.drop*.21);
   add('tail',-z.hem*7+z.item*.38);add('brooch',z.hem*2);
  }
 }else{
  // Front view: two independently projected leg segments. Boots retain their full shape.
  const sink=z?bend*3.3:bend*2.1;
  add('chest',torso*.78,0,drop+sink);add('skirt',0,0,sink);
  add('head',head*.87,0,.35*drop);add('hair',.16*pend);
  const reach=z&&index===17?1.2:1;
  add('sleeve_L',Math.max(-1.8,arm*1.35*reach));
  add('glove_L',z?z.hand*.63:1.45*arm+tilt*2);
  add('forearm_R',Math.min(1.8,other*1.45));add('glove_R',z?z.item*.77:other);
  for(const [i,s] of ['L','R'].entries()){
   const v=(i===0?left:right)*g,dir=i===0?-1:1;
   const reachFoot=index===10?29:index===3?16:11;
   const rise=index===3?36:index===10?26:index===12||index===15?31:22;
   const dx=(foot[i]-shift)*g+dir*v*reachFoot,dy=-v*rise;
   a['leg_'+s]=[0,0,sink*g];a['shin_'+s]=[0,0,0];
   a['boot_'+s]=[rad*((z?z.point[i]*.48*g:0)+dir*(v*(index===10?5.2:2.25)+1.6*g*lift)),0,0];
   a['end_'+s]=[dx,dy,dir*(sink*g*.39+4*v)]
  }
  add('cape',z?z.hem*.7:.21*pend,0,sink*.69);
  for(let i=1;i<=4;i++)add('charm_'+i,(i===4?3:7)*pend+1.25*sin(h*2)*u);
 }
 if(exact)for(let k in a)a[k]=[0,0,0];
 return a
}
function pose(model,action,phase,opt={}){
 const params=plan(model.name,action,phase,opt.gain??1,opt.rest);
 const out={root:{a:0,x:params.root[1],y:params.root[2]}},lookup=Object.fromEntries(model.layers.map(l=>[l.id,l]));
 function get(id){
  if(out[id])return out[id];
  const {parent,px,py}=lookup[id],par=get(parent),[a,x,y]=opt.stop===id?[0,0,0]:(params[id]||[0,0,0]);
  let q=par.a+a,dx=cos(par.a)*(px+x)-sin(par.a)*(py+y)+par.x,dy=sin(par.a)*(px+x)+cos(par.a)*(py+y)+par.y;
  return out[id]={a:q,x:dx-cos(q)*px+sin(q)*py,y:dy-sin(q)*px-cos(q)*py,dx,dy,local:a/rad}
 }
 if(model.name==='reina'&&!opt.rest){
  const base=out.root;
  for(let s of ['L','R']){
   const ids=['leg_'+s,'shin_'+s,'boot_'+s],pts=ids.map(i=>lookup[i]);
   let [dx,dy,side]=params['end_'+s],hip=params[ids[0]][2];
   const offsets=[[0,hip],[dx*.48+side,.5*(dy+hip)],[dx,dy]];
   let parent=0,offsetX=0,offsetY=0;
   for(let i=0;i<3;i++){
    let {px,py}=pts[i],a=0,rate=1;
    if(i<2){
      const u=pts[i+1].px-px,v=pts[i+1].py-py;
      const U=u+offsets[i+1][0]-offsets[i][0],V=v+offsets[i+1][1]-offsets[i][1];
      a=Math.atan2(V,U)-Math.atan2(v,u);rate=Math.hypot(U,V)/Math.hypot(u,v)
    }else a=params[ids[i]][0];
    let local=a-parent;
    if(opt.stop===ids[i]){a=parent;local=0}
    const X=px+offsets[i][0]+base.x+offsetX,Y=py+offsets[i][1]+base.y+offsetY;
    const axis=i<2?Math.atan2(pts[i+1].py-py,pts[i+1].px-px):0;
    out[ids[i]]={a,rate,axis,dx:X,dy:Y,local:local/rad,x:X-cos(a)*px+sin(a)*py,y:Y-sin(a)*px-cos(a)*py};
    // Only the selected segment loses its local rotation. Translate the rest of the chain.
    if(i<2&&opt.stop===ids[i]){
     const vx=pts[i+1].px-px,vy=pts[i+1].py-py;
     offsetX+=rate*(cos(a)*vx-sin(a)*vy)-vx+offsets[i][0]-offsets[i+1][0];
     offsetY+=rate*(sin(a)*vx+cos(a)*vy)-vy+offsets[i][1]-offsets[i+1][1];
    }
    parent=a
   }
  }
 }
 model.layers.forEach(l=>get(l.id));
 return out
}
function render(c,m,imgs,index,phase,opt={}){
 const T=pose(m,index,phase,opt),set=opt.hide||new Set();
 const face=F.recipe(opt.rest?0:(opt.face||0),phase,opt.rest?{}:{...opt,dynamic:true});
 const faceID=m.name==='reina'?'head':'hood';
 const spring=S.sample(index,m.name,phase,plan),dynamicLayer=m.name==='reina'?'hair':'brooch';
 const amount=opt.rest||opt.stop===dynamicLayer||opt.raw?0:(opt.physics??1)*(opt.gain??1);
 const suppressed=face.hide,state=O.state(m.name,index,phase,opt);
 for(let j=m.layers.length-1;j>=0;j--){
  let l=m.layers[j];if(set.has(l.id)||opt.solo&&opt.solo!==l.id)continue;
  const t=T[l.id];
  c.save();c.translate(t.x,t.y);c.rotate(t.a);
  if(t.rate&&Math.abs(t.rate-1)>1e-8){
   c.translate(l.px,l.py);c.rotate(t.axis);c.scale(t.rate,1);c.rotate(-t.axis);c.translate(-l.px,-l.py)
  }
  if(!suppressed.includes(l.id)||opt.solo===l.id){
   const pic=opt.raw&&imgs['raw_'+l.id]||imgs[l.id];let eye=l.id==='eye_L'?0:l.id==='eye_R'?1:-1; const original=()=>{if(l.id===dynamicLayer&&amount)S.render(c,l,pic,spring,amount,false);else c.drawImage(pic,l.x,l.y)};
   if(eye>=0&&!opt.rest&&!opt.solo&&!opt.raw&&imgs.eyeRig&&['base','sad','mad'].includes(face.modes[eye]))O.eye(c,m,imgs,eye,state,original,face.modes[eye]);else original();
  }
  c.restore()
 }
 if(!opt.rest&&imgs.atlas&&!opt.solo){
  const d=imgs.atlas,t=T[faceID];
  c.save();c.translate(t.x,t.y);c.rotate(t.a);
  for(let [key,id] of face.over)if(!set.has(id||faceID)&&(!opt.solo||opt.solo===(id||faceID)))c.drawImage(imgs[key],d.x,d.y,d.w,d.h);
  c.restore()
 }
 if(!opt.rest&&!opt.solo&&m.name==='reina'&&index===7&&imgs.book){
   const gain=opt.gain??1;c.save();c.translate(525+T.root.x,598+T.root.y+12*gain*sin(phase*tau));c.rotate(.12+.042*gain*sin(phase*tau));c.drawImage(imgs.book,-128,-102,256,207);c.restore()
 }
 if(opt.mesh&&!opt.rest&&!set.has(dynamicLayer)&&(!opt.solo||opt.solo===dynamicLayer)){
  const l=m.layers.find(l=>l.id===dynamicLayer),t=T[dynamicLayer];
  c.save();c.translate(t.x,t.y);c.rotate(t.a);S.wire(c,l,spring,amount);c.restore()
 }
 if(opt.joints){
  c.save();let size=m.w/144;
  c.strokeStyle='#0a566fd9';c.lineWidth=size*.68;c.fillStyle='#f7ec8a';
  for(let l of m.layers){
   if(set.has(l.id)||opt.solo)continue;
   let a=T[l.id],b=T[l.parent];if(set.has(l.parent))continue;if(b.dx!=null){c.beginPath();c.moveTo(a.dx,a.dy);c.lineTo(b.dx,b.dy);c.stroke()}
  }
  for(let l of m.layers)if(!set.has(l.id)&&(!opt.solo||opt.solo===l.id)){let a=T[l.id];c.beginPath();c.arc(a.dx,a.dy,(opt.select===l.id?2.8:1.7)*size,0,tau);c.fill();c.stroke()}
  c.restore()
 }
 return T
}
const api={choreo:K,state:O.state,secondary:(index,name,t)=>S.sample(index,name,t,plan),grid:S.grid,faces:F.presets.map(a=>a[0]),pose,render,labels,marks};if(typeof module==='object'&&module.exports)module.exports=api;else global.LayerMotion=api
})(globalThis);
