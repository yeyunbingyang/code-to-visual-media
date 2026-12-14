// Partition an existing sprite, retaining the original and occluded artwork separately.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
module.exports=function({name,files,work,w,h,root,dir,png}){
 const out=[],ws=[],R=name==='reina',head=R?'head':'hood',md=root+'/masks/'+name;
 fs.mkdirSync(md,{recursive:true});fs.mkdirSync(dir+'/visible',{recursive:true});
 const defs=R?[
 ['eye_L','左眼',277,163,'M258 164 Q262 163 265 156 Q276 146 291 149 L295 159 Q290 161 287 171 Q277 178 269 171 L264 167 L258 166Z'],
 ['eye_R','右眼',330,158,'M320 157 Q323 146 333 145 Q341 145 345 150 L354 157 L348 157 L343 157 L339 166 Q331 171 322 167Z'],
 ['mouth','嘴',311,195,'M303 194L317 191L318 197L304 200Z']
 ]:[
 ['eye_L','左眼',112,93,'M93 83 Q108 75 124 80 L129 87 L127 100 Q119 108 106 104 L99 101 L97 95Z'],
 ['eye_R','右眼',165,93,'M151 87Q158 75 181 80L187 84L183 96L178 102 Q166 108 157 103L153 98Z'],
 ['mouth','嘴',141,115,'M125 108Q138 103 153 106Q160 112 152 123Q141 129 129 123Q124 119 125 108Z']
 ];
 const masks=defs.map(d=>{const g=createCanvas(w,h).getContext('2d');g.fill(new Path2D(d[4]));return g.getImageData(0,0,w,h).data});
 for(const l of files){
  const orig=work.find(k=>k.name===l.name).data,side=l.id.slice(-1),isL=side==='L',leg=l.id.startsWith('leg_'),face=l.id===head;
  let W=l.w,H=l.h,kx=isL?284:346,ky=isL?761:766,ax=isL?214:298,ay=isL?941:982;
  const parts=face?[...defs.map(([id,cn,px,py])=>({id,cn,px,py,parent:head})),{...l,cn:R?'头部与刘海':'头罩与脸底'}]:leg?
  [{...l,cn:(isL?'左':'右')+'大腿'},{id:'boot_'+side,cn:(isL?'左':'右')+'靴与脚踝',px:ax,py:ay,parent:'shin_'+side},
  {id:'shin_'+side,cn:(isL?'左':'右')+'小腿',px:kx,py:ky,parent:l.id}]:[l];
  let planes=parts.map(()=>({ink:Buffer.alloc(l.data.length),patch:Buffer.alloc(l.data.length)}));
  const at=(x,y)=>4*((y-l.y)*W+x-l.x);
  for(let y=l.y;y<l.y+H;y++)for(let x=l.x;x<l.x+W;x++){
   let z=at(x,y);if(!l.data[z+3])continue;
   let j=0;
   if(face){j=masks.findIndex(m=>m[4*(y*w+x)+3]>100);if(j<0)j=3}
   if(leg){
    let dx=x-kx,r=isL?29:26;
    let cut=ky+.21*dx+Math.sqrt(Math.max(0,r*r-dx*dx))*.51;
    j=y<cut?0:y>=ay?1:2;
    if(j!==2&&l.data[z+3]===255){
     const inside=j===0?((dx+0.19*(y-ky))**2+(y-ky)**2<(r-1)**2):y<ay+14&&Math.abs(x-ax+(y-ay)*.25)<(isL?17:16);
     if(inside||j===0&&y>ky-12&&Math.abs(dx)<(isL?28:42)||j===1&&y<ay+6){
      let yy=j===0?ky+17:ay-1,xx=Math.round(x+(y-yy)*(isL?.36:.14));
      if(j===0)xx=Math.max(kx-23,Math.min(kx+16,xx));
      const b=at(xx,yy);if(l.data[b+3]===255)l.data.copy(planes[2].patch,z,b,b+4);
      else l.data.copy(planes[2].patch,z,z,z+4)
     }
    }
   }
   l.data.copy(orig[z+3]?planes[j].ink:planes[j].patch,z,z,z+4);
   if(face&&j<3){
    const a=planes[3].patch;
    // A local painted skin ramp underneath the swappable features.
    const mix=(v,t,u)=>Math.round(t+(u-t)*Math.max(0,Math.min(1,v)));
    const edge=R?(j===0?(273-x)/11:(x-334)/10):(j===0?(107-x)/11:(x-171)/11);
    let values=j===2?(R?[255,236,226]:[246,210,193]):R?[mix(edge,255,238),mix(edge,232,188),mix(edge,222,185)]:[mix((y-81)/20,230,248),mix((y-81)/20,182,215),mix((y-81)/20,163,200)].map((v,k)=>mix(edge,v,[162,110,99][k]));
    for(let k=0;k<3;k++)a[z+k]=values[k];a[z+3]=255;
   }
  }
  if(face){
   // Solve the discrete Dirichlet problem on each small patch. Retain surrounding skin shading.
   let pixels=Float32Array.from(l.data),fill=planes[3].patch,indices=[];
   for(let z=0;z<fill.length;z+=4)if(planes.slice(0,3).some(t=>t.ink[z+3])){
    indices.push(z);for(let k=0;k<3;k++)pixels[z+k]=fill[z+k];
   }
   for(let n=0;n<88;n++)for(let z of indices){
    const x=z/4%W+l.x,y=(z/4/W|0)+l.y;
    for(let k=0;k<3;k++){
     let i=z+k;
     let avg=(pixels[i-4]+pixels[i+4]+pixels[i+4*W]+pixels[i-4*W])/4;
     let weight=(R?(x>342||x<265):y>=106)?.001:.018;
     pixels[i]=avg*(1-weight)+fill[i]*weight;
    }
   }
   for(let z of indices)for(let k=0;k<3;k++)fill[z+k]=Math.round(pixels[z+k])
  }
  for(let [j,p] of parts.entries()){
   let {ink,patch}=planes[j],x0=W,y0=H,x1=0,y1=0,n=0,added=0;
   for(let z=0;z<ink.length;z+=4)if(ink[z+3]||patch[z+3]){
    let x=z/4%W,y=z/4/W|0;x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1);if(ink[z+3])n++;else added++
   }
   if(!n)throw Error(p.id);
   const code=String(out.length+1).padStart(2,'0')+'_'+p.id;
   const v={id:p.id,cn:p.cn,parent:p.parent,px:p.px,py:p.py,n,x:l.x+x0,y:l.y+y0,w:x1+1-x0,h:y1+1-y0,name:code,added};
   let data=Buffer.alloc(4*v.w*v.h),a=Buffer.alloc(data.length),b=Buffer.alloc(data.length),mask=Buffer.alloc(4*w*h);
   for(let k=3;k<mask.length;k+=4)mask[k]=255;
   for(let y=0;y<v.h;y++)for(let x=0;x<v.w;x++){
    const z=4*((y+y0)*W+x+x0),q=4*(y*v.w+x),k=((y+v.y)*w+v.x+x)*4;
    ink.copy(a,q,z,z+4);patch.copy(b,q,z,z+4);(ink[z+3]?ink:patch).copy(data,q,z,z+4);mask[k]=mask[k+1]=mask[k+2]=ink[z+3];
   }
   ws.push({...v,data:a});if(added)ws.push({...v,name:code+'_extend',data:b});
   out.push({...v,data});png(md+'/'+code+'.png',w,h,mask);png(dir+'/'+code+'.png',v.w,v.h,data);if(added)png(dir+'/visible/'+code+'.png',v.w,v.h,a)
  }
 }
 files.splice(0,files.length,...out);work.splice(0,work.length,...ws)
}
