const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),R=require('../engine/motion.js');
async function models(){
 let ret=[];for(let name of ['penguin','reina']){
 let root=__dirname+'/../assets/'+name+'/',m=require(root+'parts.json'),imgs={};
 for(let l of m.layers)imgs[l.id]=await loadImage(root+l.name+'.png');
 if(name==='reina')imgs.book=await loadImage(root+'book.png');
 imgs.eyeRig=require(root+"eyes/rig.json");for(const e of imgs.eyeRig)imgs[e.texture]=await loadImage(root+"eyes/"+e.texture+".png");
 imgs.atlas=require(root+'swap/atlas.json');
 for(let k of imgs.atlas.keys)imgs[k]=await loadImage(root+'swap/'+k+'.png');
 for(let l of m.layers)if(l.added)imgs['raw_'+l.id]=await loadImage(root+'visible/'+l.name+'.png');
 ret.push({m,imgs,ref:await loadImage(root+'reference.png')})
 }return ret
}
module.exports={models,createCanvas,fs,R}
