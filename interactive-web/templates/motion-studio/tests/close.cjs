const {R,models,createCanvas,fs}=require('./common.cjs');
(async()=>{let {m,imgs}=(await models())[1];let g=createCanvas(1024,1536).getContext('2d');g.fillStyle='#cde4ee';g.fillRect(0,0,1024,1536);R.render(g,m,imgs,17,35/72,{face:1,physics:.85});fs.writeFileSync('/tmp/z6.png',g.canvas.toBuffer('image/png'))})()
