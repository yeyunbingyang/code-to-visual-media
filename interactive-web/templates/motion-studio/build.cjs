const fs=require('fs'),path=require('path');process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),image=f=>'data:image/'+path.extname(f).slice(1)+';base64,'+fs.readFileSync(f).toString('base64');
const packed=['penguin','reina'].map(name=>{
 let dir='assets/'+name+'/',m=JSON.parse(read(dir+'parts.json')),atlas=JSON.parse(read(dir+'swap/atlas.json'));
 let images=Object.fromEntries(m.layers.map(l=>[l.id,image(dir+l.name+'.png')]));
 if(name==='reina')images.book=image(dir+'book.png');
 for(let l of m.layers)if(l.added)images['raw_'+l.id]=image(dir+'visible/'+l.name+'.png');
 for(let key of atlas.keys)images[key]=image(dir+'swap/'+key+'.png');
 const eyeRig=JSON.parse(read(dir+"eyes/rig.json"));for(let e of eyeRig)images[e.texture]=image(dir+"eyes/"+e.texture+".png");return {m,eyeRig,atlas,images,source:image('source/'+name+'.webp'),ref:image(dir+'reference.png')}
});
let app=read('studio/template.html').replace('__MOTION__',()=>read('engine/stage.js')+'\n'+read('engine/choreo.js')+'\n'+read('engine/ocular.js')+'\n'+read('engine/secondary.js')+'\n'+read('engine/face.js')+'\n'+read('engine/motion.js')).replace('__PACKED__',()=>JSON.stringify(packed)).replace('__PAGE__',()=>read('studio/ui.js').replace('__CONTROL__',()=>read('studio/controls.js')));
const {manual,version,item,digest}=require('./manual/render.cjs');
const site=process.argv.find(v=>v.startsWith('--site='))?.slice(7);
const offline=manual(false);
function make(online){
 const src=online?"el.src='docs.html'":"el.srcdoc=new TextDecoder().decode(Uint8Array.from(atob('"+Buffer.from(offline).toString('base64')+"'),v=>v.charCodeAt(0)))";
 return app.replace('__START__','0').replace('__CAM__','0').replace('__READER__',()=>src).replace('__LINK__',online?'<a target="_blank" rel="noopener" href="docs.html">独立打开</a>':'')
}
const studio=make(false);fs.writeFileSync('Motion-Studio-v'+version+'.html',studio);
fs.writeFileSync('Motion-Docs-v'+version+'.html',offline);
if(site){
 if(!process.argv.includes('--preview'))require('./release-check.cjs');
 fs.mkdirSync(site,{recursive:true});fs.writeFileSync(site+'/index.html',make(true));fs.writeFileSync(site+'/docs.html',manual(true))
}
