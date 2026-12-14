const {R,models,createCanvas,fs}=require('./common.cjs');
(async()=>{for(let [k,{m,imgs}] of (await models()).entries()){
let w=k?385:254,h=k?642:260;
let cv=createCanvas(w*4,h*2),g=cv.getContext('2d');g.fillStyle='#f8f6fc';g.fillRect(0,0,cv.width,cv.height);
for(let [j,[a,n]] of [[16,13],[16,23],[17,16],[17,35],[18,16],[18,32],[19,36],[19,47]].entries()){
g.save();g.translate((j%4+.5)*w,(Math.floor(j/4)+1)*h-12);g.scale(k?.366:.87,k?.366:.87);g.translate(k?-512:-138,k?-1514:-233);
R.render(g,m,imgs,a,n/72,{face:R.choreo.expression(a,n,k)});g.restore()
}
fs.writeFileSync(__dirname+'/../docs/'+m.name+'-choreo.png',cv.toBuffer('image/png'))
}})()
