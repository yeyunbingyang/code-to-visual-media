const {models,createCanvas,R,fs}=require('./common.cjs'),assert=require('assert/strict');
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const apply=(p,x,y)=>[p.x+x*Math.cos(p.a)-y*Math.sin(p.a),p.y+x*Math.sin(p.a)+y*Math.cos(p.a)];
const actors=['penguin','reina'];
async function run(){
 const audits=[];
 for(let {m,imgs} of await models()){
  const peng=m.name==='penguin';
  const points=peng?{body:[139,152],wing_L:[46,116],wing_R:[230,116],foot_L:[101,228],foot_R:[172,228],tail:[220,212]}:{chest:[525,349],glove_L:[229,826],glove_R:[811,826],boot_L:[424,1498],boot_R:[602,1498],cape:[222,1255]};
  const result=[],specific={};let joints=0,worst=0;
  for(let a=0;a<16;a++){
   let before={},peak=0,key='',f=0;
   for(let n=0;n<72;n++){
    const pose=R.pose(m,a,n/72);
    if(!peng)for(let side of ['L','R'])for(let part of ['leg_','shin_']){
     const lockId=part+side,locked=R.pose(m,a,n/72,{stop:lockId}),bone=locked[lockId],child=locked[(part==='leg_'?'shin_':'boot_')+side];
     const current=m.layers.find(l=>l.id===lockId),next=m.layers.find(l=>l.id===(part==='leg_'?'shin_':'boot_')+side);
     const endpoint=apply(bone,current.px+bone.rate*(next.px-current.px),current.py+bone.rate*(next.py-current.py));
     worst=Math.max(worst,dist(endpoint,[child.dx,child.dy]));joints++;
    }
    for(let [id,[x,y]] of Object.entries(points)){
     const p=apply(pose[id],x,y);
     if(!n)before[id]=p;
     const d=dist(p,before[id]);if(d>peak){peak=d;key=id;f=n}
    }
   }
   
   // Test the named limb too. A swaying wing must never count as a raised foot.
   const at=(id,n)=>{
    const p=R.pose(m,a,n/72)[id];return apply(p,...points[id])
   };
   const foot=s=>(peng?'foot_':'boot_')+s;
   const rise=(s,n)=>before[foot(s)][1]-at(foot(s),n)[1];
   const still=(s,n)=>dist(before[foot(s)],at(foot(s),n))<1e-6;
   if(a===3){
    const left=rise('L',18),right=rise('R',54);
    assert(still('R',18)&&still('L',54)&&Math.min(left,right)>m.h*.012);
    specific.footRise=[left,right].map(x=>+x.toFixed(2))
   }
   if(a===1||a===6){
    const id=peng?'wing_L':'glove_L';
    const swings=(a===1?[36]:[18,54]).map(n=>dist(before[id],at(id,n)));
    assert(swings.every(x=>x>m.h*.037));
    specific[a===1?'wave':'twice']=swings.map(x=>+x.toFixed(2));
   }
   if(a===10)assert(still('R',21)&&rise('L',21)>m.h*.009);
   if(a===12||a===15)for(const n of [9,27,45,63]){
    const s=n%36===9?'L':'R';
    assert(rise(s,n)>m.h*.014&&Math.abs(rise(s==='L'?'R':'L',n))<1e-6)
   }
   if([4,9,11].includes(a)){
    const y=Array.from({length:72},(_,n)=>R.pose(m,a,n/72).root.y);
    assert(-Math.min(...y)>m.h*.02&&Math.abs(y[71])<.01)
   }
   for(const n of [9,18,36,54]){
    const pose=R.pose(m,a,n/72,{gain:0});
    for(const p of Object.values(pose))assert(Math.abs(p.a)+Math.abs(p.x)+Math.abs(p.y)<1e-7)
   }
   const min=m.h*(a===0?.0015:.004);
   assert(peak>=min,m.name+' '+R.labels[a]+' '+peak+' < '+min);
   result.push({action:R.labels[a],id:a,part:key,frame:f+1,peak:+peak.toFixed(2),min:+min.toFixed(2)})
  }
  const c=createCanvas(1760,1060),g=c.getContext('2d');
  for(let [j,a] of [1,2,3,6,8,10,12,15].entries()){
   let x=(j%4)*440,y=Math.floor(j/4)*530;g.fillStyle='#f3f0f9';g.fillRect(x,y,438,528);
   g.fillStyle='#3a304a';g.font='bold 21px "Noto Sans CJK SC"';g.fillText(R.labels[a],x+18,y+36);
   const s=peng?1.4:.288;
   g.save();g.translate(x+220,y+503);g.scale(s,s);g.translate(peng?-140:-514,peng?-233:-1514);
   R.render(g,m,imgs,a,(result[a].frame-1)/72,{face:0,blink:false,physics:.85});g.restore();
  }
  fs.writeFileSync(__dirname+'/../docs/'+m.name+'-basic.jpg',c.toBuffer('image/jpeg',92));
  assert(worst<1e-7);audits.push({name:m.name,result,specific,joints,worst})
 }
 fs.writeFileSync(__dirname+'/../docs/body.json',JSON.stringify(audits,null,2));console.log(audits.map(v=>[v.name,v.result.map(r=>r.peak)]))
}
run().catch(e=>{console.error(e);process.exitCode=1})
