const {models,createCanvas,fs,R}=require('./common.cjs'),assert=require('assert/strict'),vm=require('vm'),path=require('path');
process.chdir(__dirname+'/..')
const report={};
(async()=>{
 for(let {m,imgs,ref} of await models()){
  let extent=[1e6,1e6,-1e6,-1e6],maxerror=0,frames=0;
  const c=createCanvas(m.w,m.h),g=c.getContext('2d');R.render(g,m,imgs,0,0,{rest:true});
  const pixels=g.getImageData(0,0,m.w,m.h).data;
  g.clearRect(0,0,m.w,m.h);g.drawImage(ref,0,0);
  const rgb=g.getImageData(0,0,m.w,m.h).data;
  let err=0;for(let k=0;k<rgb.length;k+=4)if(rgb[k+3]!==pixels[k+3]||rgb[k]!==pixels[k]||rgb[k+1]!==pixels[k+1]||rgb[k+2]!==pixels[k+2])err++;
  assert.equal(err,0);assert.equal(m.err,0);assert.equal(m.layers.length,new Set(m.layers.map(l=>l.name)).size);
  let planted=0,combinations=0;
  for(let a=0;a<R.labels.length;a++)for(let f=0;f<R.faces.length;f++){
   g.clearRect(0,0,m.w,m.h);R.render(g,m,imgs,a,.33,{face:f});combinations++;
  }
  for(let a=0;a<R.labels.length;a++)for(let n=0;n<72;n++){
   const P=R.pose(m,a,n/72);
   if(m.name==='reina'&&[3,8,10].includes(a)){
    for(let side of ['L','R']){
     if((a===3&&((n<36)===(side==='L')))||(a===10&&side==='L'))continue;
     const t=P['boot_'+side];
     planted=Math.max(planted,Math.abs(t.x),Math.abs(t.y),Math.abs(t.a));
    }
   }
   for(const l of m.layers){
    const T=P[l.id],u=Math.cos(T.a),v=Math.sin(T.a);
    assert([T.x,T.y,T.a,T.local].every(Number.isFinite));
    maxerror=Math.max(maxerror,Math.abs(u*u+v*v-1));
    for(const x of [l.x,l.x+l.w])for(const y of [l.y,l.y+l.h]){
     const X=T.x+u*x-v*y,Y=T.y+u*y+v*x;
     extent=[Math.min(extent[0],X),Math.min(extent[1],Y),Math.max(extent[2],X),Math.max(extent[3],Y)];
    }
   }frames++;
  }
  assert(planted<1e-7);assert(maxerror<1e-12);report[m.name]={planted:m.name==='reina'?planted:null,combinations,canvas_assembly_AE:err,frames,maxerror,bounds_including_transparent_padding:extent.map(Math.round)}
 }
 const html=fs.readFileSync('Motion-Studio-v'+require('../package.json').version+'.html','utf8');
 const script=html.split('<script>')[1].split('</script>')[0];
 const els={};function elem(){return {value:1,children:[],classList:{toggle(){}},setAttribute(k,v){this[k]=v},append(...kids){this.children.push(...kids)},replaceChildren(){this.children=[]},click(){this.onclick()},showModal(){this.open=true},close(){this.open=false}}}
 for(let [,k] of html.split('<script>')[0].matchAll(/id="([^"]+)"/g))els[k]=elem()
 for(let i=0;i<3;i++){els.views.append(elem());els.cam.append(elem())}
 for(let i=0;i<2;i++){let c=createCanvas(410,530);c.clientWidth=410;c.clientHeight=530;let b=elem();b.querySelector=()=>c;els.stage.append(b)}
 els.desk.append(elem(),elem());els.cam.append(elem());els.curve=createCanvas(690,182);els.actor.value='both';els.gain.value=100;els.apply.value='both';
 const {Image}=require('@napi-rs/canvas');
 let good,bad;let start=new Promise((res,rej)=>{good=res;bad=rej});
 let ctx={Image,matchMedia:()=>({matches:true}),window:{addEventListener(){}},document:{getElementById:k=>els[k],createElement:tag=>tag==='canvas'?createCanvas(1,1):elem()},performance,requestAnimationFrame:good,console:{error:bad}};
 vm.runInNewContext(script,ctx);await start;
 const values=()=>vm.runInNewContext('({playing,mode,focus,action,frame,solo,lock,target})',ctx)
 assert.equal(els.layers.children.length,23);
 const check=code=>vm.runInNewContext(code,ctx);
 const pair=()=>check('currentFaces().join()');
 const camera=()=>check('cam');
 assert.equal(check('match'),false);assert.equal(pair(),'0,0');
 // Count all clip transitions with fixed facial tracks, under the actual packed script.
 let independent=0;
 for(const b of els.actions.children){els.cam.children[1].click();b.click();
 assert.equal(pair(),'0,0');assert.equal(camera(),0);assert(values().playing);independent++;
 els.marks.children[1].click();els.next.click();els.prev.click();assert(!values().playing)}
 els.views.children[1].click();assert.equal(els.layers.children.length,12);
 els.solo.click();assert(values().solo);els.lock.click();assert(values().lock);
 els.base.click();assert.equal(values().mode,'base');els.rest.click();assert.equal(values().mode,'rest');
 els.reset.click();els.views.children[2].click();let cb=els.layers.children[16].children[0];cb.checked=false;cb.onchange();
 assert(vm.runInNewContext('hidden[1].has("leg_L")',ctx));els.resetLayers.click();
 assert.equal(vm.runInNewContext('hidden[1].size',ctx),0);
 assert.equal(els.faces.children.length,18);assert.equal(els.actions.children.length,16);
 for(const b of els.cam.children)b.click();
 for(const b of els.faces.children)b.click();
 const run=str=>vm.runInNewContext(str,ctx);
 els.apply.value='0';els.faces.children[4].click();els.apply.value='1';els.faces.children[9].click();
 for(let b of [...els.actions.children,...els.sequences.children]){
   b.click();assert.equal(pair(),'4,9');assert.equal(camera(),0);
   for(let n of [0,18,35,54,71])assert.equal(run('[shotFace(0,'+n+'),shotFace(1,'+n+')].join()'),'4,9');
   independent++
 }
 els.actions.children[3].click();els.match.click();assert.equal(pair(),'1,3');
 assert.equal(run('faces.join()'),'4,9');
 els.sequences.children[1].click();els.marks.children[2].click();assert.equal(pair(),'11,1');
 els.match.click();assert.equal(pair(),'4,9');
 els.actions.children[7].click();assert.equal(run('faces.join()'),'4,9');els.raw.click();els.raw.click();
 els.marks.children[1].click();run('const old=snapshot();reset();restore(old)');assert(run('JSON.stringify(old)===JSON.stringify(snapshot())'));
 assert.throws(()=>run('restore({...old,faces:[1,55]})'));
 for(let b of els.sequences.children){b.click();els.marks.children[1].click();assert(values().action>=16)}
 els.desk.children[1].click();els.actor.value='0';els.openL.value=25;els.openL.oninput();assert.equal(run('settings[0].openL'),25);assert.equal(run('settings[1].openL'),100);els.mesh.click();els.mesh.click();els.four.click();assert(run('four'));run('restore({schema:"LayerLab/0.4",action:3,faces:[0,0],frame:7,gain:100,talk:false,blink:true,blush:false})');assert.equal(values().frame,7);
 els.reset.click();assert.equal(pair(),'0,0');assert.equal(run('match'),false);assert.equal(values().mode,'rest');assert.equal(values().playing,false);assert.equal(values().action,0);
 els.cam.children[2].click();els.actions.children[10].click();assert.equal(camera(),0);
 els.cycle.click();run('frame=71.75;then=0;loop(50)');assert.equal(values().action,11);assert(Math.abs(values().frame-.95)<1e-7);
 els.four.click();assert(run('four&&!cycle'));els.base.click();assert(run('!four&&!cycle&&!playing'));
 els.rest.click();run('const staticFile=snapshot();restore(staticFile)');assert.equal(values().mode,'rest');
 els.gain.value=0;els.gain.oninput();assert(els.desc.textContent.includes('0%'));els.reset.click();
 els.clean.click();els.joints.click();assert(run('!clean&&joints'));els.axis.click();assert(run('axis&&!joints'));els.rest.click();assert(!run('axis'));
 const previous=run('JSON.stringify(snapshot())');
 for(const field of ['mode:0','frame:-1','match:1','faces:[0,18]','settings:[]','gain:101','blink:1']){
  assert.throws(()=>run('restore({...snapshot(),'+field+'})'));assert.equal(run('JSON.stringify(snapshot())'),previous)
 }
 for(const filename of fs.readdirSync('examples').filter(k=>k.endsWith('.json'))){
  ctx.testFile=JSON.parse(fs.readFileSync('examples/'+filename));run('restore(testFile)');assert.equal(values().action,ctx.testFile.action)
 }
 report.regression={independent,oldFiles:fs.readdirSync('examples').filter(k=>k.endsWith('.json')).length,invalidFiles:7,manualPair:'4,9',clockCarry:true,reset:true};
 report.ui='Simulated events with Canvas. 20 actions, 18 faces, separate character targets, stepping, 4 cameras, layer toggles, baseline modes, JSON parameter roundtrip. Not a browser test.';
 console.log(report);fs.writeFileSync('docs/checks.json',JSON.stringify(report,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
