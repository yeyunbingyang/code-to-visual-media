const {models,createCanvas,fs,R}=require('./common.cjs');
(async()=>{
 let all=await models();
 for(let [i,{m,imgs}] of all.entries()){
 let c=createCanvas(m.w+80,m.h+120),g=c.getContext('2d');g.translate(40,90);
 for(let [a,f] of [[0,0],[1,30],[2,36],[3,18],[3,54],[4,33],[5,18]]){
  g.clearRect(-40,-90,c.width,c.height);R.render(g,m,imgs,a,f/72);
  fs.writeFileSync('qa-'+i+'-'+a+'-'+f+'.png',c.toBuffer('image/png'))
 }
 }
})()
