const {R,models,fs}=require('./common.cjs'),assert=require('assert/strict');
(async()=>{
let audit={};
for(let {m} of await models()){
 const r=m.name==='reina',l=m.layers.find(l=>l.id===(r?'hair':'brooch'));
 let out={};audit[m.name]=out;
 for(let a=16;a<20;a++){
  let slide=0,minWidth=Infinity,maxAir=0,jump=0,loops=0,meshTravel=0,peakX=0;
  for(const gain of [.25,.5,.75,1]){
   let first=R.pose(m,a,0,{gain}),last=R.pose(m,a,1,{gain});
   for(let l of m.layers)for(let field of ['x','y','a'])loops=Math.max(loops,Math.abs(first[l.id][field]-last[l.id][field]));
   for(let frame=0;frame<360;frame++){
    let t=frame/360,z=R.choreo.track(a,t,!r),p=R.pose(m,a,t,{gain});
    let g=R.grid(l,R.secondary(a,m.name,t),gain);
    for(let row of g)for(let j=1;j<row.length;j++){
     minWidth=Math.min(minWidth,row[j]-row[j-1]);meshTravel=Math.max(meshTravel,Math.abs(row[j]-l.w*j/(row.length-1)))
    }
    peakX=Math.max(peakX,Math.abs(p.root.x));maxAir=Math.max(maxAir,-p.root.y);
    for(let k=0;k<2;k++){
     if(z.height>1e-7||z.swing[k]>1e-7)continue;
     let foot=p[(r?'boot_':'foot_')+(k?'R':'L')];
     const err=Math.max(Math.abs(foot.x-gain*(z.travel+z.feet[k])),Math.abs(foot.y),Math.abs(foot.a));
     if(err>slide){slide=err;jump=frame}
    }
   }
  }
  out[R.labels[a]]={slide,jump,loops,minWidth,meshTravel,maxAir,peakX}
 }
}
console.log(audit);fs.writeFileSync(__dirname+'/../docs/contact.json',JSON.stringify(audit,null,2));
for(let group of Object.values(audit))for(let info of Object.values(group))assert(info.loops<1e-5&&info.slide<1e-5&&info.minWidth>0)
})()
