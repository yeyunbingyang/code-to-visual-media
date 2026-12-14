// Sprite atlas compiler. All animation masks are authored in cuts.js.
const fs=require('fs'),path=require('path'),{createCanvas:mk,loadImage,Path2D}=require('@napi-rs/canvas'),{PNG}=require('pngjs'),psd=require('../src/psd');
const root=path.resolve(__dirname,'..'),cuts=require('./cuts');
function png(f,w,h,data){fs.writeFileSync(f,PNG.sync.write({width:w,height:h,data:Buffer.from(data)}))}
function makeMask(d,w,h){let c=mk(w,h).getContext('2d');c.fill(new Path2D(d));return c.getImageData(0,0,w,h).data}
async function build(name){
 const {w,h,layers,contour}=cuts[name],N=w*h,dir=root+'/assets/'+name,orig=await loadImage(root+'/source/'+name+'.webp'),isR=name==='reina';
 fs.mkdirSync(dir,{recursive:true});
 let ctx=mk(w,h).getContext('2d');ctx.drawImage(orig,0,0);
 let src=ctx.getImageData(0,0,w,h).data,fg=new Uint8Array(N),owner=new Int16Array(N).fill(-1);
 if(!isR){let m=makeMask(contour,w,h);for(let k=0;k<N;k++)fg[k]=m[4*k+3]}
 else{
 // Key white paper, keep small enclosed highlights intact.
 const visited=new Uint8Array(N),queue=new Int32Array(N);
 fg.fill(255);
 for(let k=0;k<N;k++){
  const x=k%w,y=k/w|0,n=k*4;
  if(y>=1080&&x>418||y>1175&&Math.min(src[n],src[n+1],src[n+2])>158&&Math.abs(src[n+1]-src[n+2])<28){fg[k]=0;continue}
  if(Math.min(src[n],src[n+1],src[n+2])>242)visited[k]=1
 }
 for(let k=0;k<N;k++)if(visited[k]===1){
  let count=1;queue[0]=k;visited[k]=2;
  for(let j=0;j<count;j++){let q=queue[j];for(let a of [q-w,q+w,q-1,q+1])if(visited[a]===1){visited[a]=2;queue[count++]=a}}
  if(count>75 && !((k%w>184&&k%w<452&&Math.floor(k/w)>290&&Math.floor(k/w)<615)||(k%w>95&&k%w<225&&Math.floor(k/w)<151)||(k%w>97&&k%w<180&&Math.floor(k/w)>380&&Math.floor(k/w)<460)))for(let j=0;j<count;j++)fg[queue[j]]=0
 }
 }
 let data=[];
 // Remove shadow outside the actual boot outline; preserve the light fabric.
 if(isR)for(let k=0;k<N;k++){
   let x=k%w,y=k/w|0;
   if(y>1175&&src[k*4]>161&&src[k*4+1]>151&&src[k*4+2]>170)fg[k]=0;
   if(y>1080&&x>400)fg[k]=0
 }
 for(let i=0;i<layers.length;i++){
  let [id,cn,parent,px,py,mask,padding]=layers[i],m=makeMask(mask,w,h),n=0;
  for(let k=0;k<N;k++)if(owner[k]===-1&&fg[k]&&m[4*k+3]>=128){owner[k]=i;n++}
  data.push({id,cn,parent,px,py,padding,n})
 }
 if(!isR){
  for(let k=0;k<N;k++)if(fg[k]&&(k/w|0)>172&&owner[k]>=7)owner[k]=(k%w)>198?6:5
 }
 if(isR){
 // Assign all low fragments, including the boot rim, to their own side.
 const id=key=>data.findIndex(a=>a.id===key);
 for(let k=0;k<N;k++)if(fg[k]){
  const x=k%w,y=k/w|0;
  if(y>=945&&x>=150&&x<=249||y>1039&&x>107&&x<239)owner[k]=id('leg_L');
  if(y>=950&&x>249&&x<380)owner[k]=id('leg_R');
  if(y>890&&x<62&&y>=1036)owner[k]=id('charm_1');
  if(x>308&&x<370&&y>=766&&y<950&&owner[k]===id('leg_L'))owner[k]=id('leg_R');
  if(y>843&&y<948&&x>189&&x<=250&&x>208-(y-843)*.16-3)owner[k]=id('leg_L');
  if(y>852&&y<950&&x>255&&x<355)owner[k]=id('leg_R');
  if(y>797&&y<=852&&owner[k]===id('cape')&&x>225&&x<307&&src[k*4]>162&&src[k*4+1]>135)owner[k]=id('leg_L');
  if(y>874&&y<901&&x>112&&x<136&&src[4*k]>244&&src[4*k+1]>244)fg[k]=0;
  if(y>=775&&y<950){
    // Trace the skin / stocking boundary, rather than splitting at canvas center.
    const leftEdge=y<=800?245-.64*(y-775):y<836?229-.45*(y-800):211-.14*(y-836);
    const mid=y<800?308-.6*(y-775):y<=840?293-.41*(y-800):276-.39*(y-840);
    if(x>=Math.floor(leftEdge)-1&&x<=Math.ceil(mid))owner[k]=id('leg_L');
    if(x>Math.ceil(mid)&&x<=(y<840?346:341-(y-840)*.155))owner[k]=id('leg_R');
    if(y>835&&x<Math.floor(leftEdge)-1&&x>192&&y<942&&src[k*4]>230&&src[k*4+1]>226)fg[k]=0;
    if(y>840&&x>Math.ceil(mid)+1&&x<277&&src[k*4]>232&&src[k*4+1]>222)fg[k]=0;
   }
   if(y>946&&y<1018&&x>150&&x<=250)owner[k]=id('leg_L');
   if(y>=823&&y<=937&&x>=265&&x<=286&&owner[k]===id('leg_R')&&x<281-(y-823)*.097&&src[k*4]>145&&src[k*4+1]>100)owner[k]=id('leg_L');
   // Follow the actual ink at the crossing instead of a straight diagonal.
   if(y>=686&&y<948&&x>=230&&x<343){
    const stops=[[686,324],[740,314],[754,312],[768,310],[780,305],[790,298],[800,293],[811,287],[820,284],[830,280],[840,277],[850,274],[860,270],[870,266],[880,262],[890,257],[900,253],[910,249],[920,245],[930,241],[947,235]];
    let t=stops.findIndex(a=>a[0]>y);if(t<0)t=stops.length-1;
    const [ya,xa]=stops[t-1],[yb,xb]=stops[t],edge=Math.round(xa+(xb-xa)*(y-ya)/(yb-ya));
    if(x>=edge-12&&x<=edge+13&&[id('leg_L'),id('leg_R')].includes(owner[k]))owner[k]=id(x<=edge?'leg_L':'leg_R')
   }
   if(y>=588&&y<753&&x<111&&x<86-(y-711)*.74)owner[k]=id('sleeve_L');
   if(y>254&&y<346&&x<134-(y-277)*.4)owner[k]=id('hat');
   if(y<380&&owner[k]===id('cape'))owner[k]=id('hair');
  if(y>358&&y<565&&x<141&&owner[k]===id('cape'))owner[k]=id('hair');
  if(y<714&&y>588&&x<102&&owner[k]===id('cape')&&src[k*4]>100)owner[k]=id('hair');
  if(y>325&&x>70&&owner[k]===id("hat"))owner[k]=id("hair");
  if(y>660&&x<120&&owner[k]===id("hair"))owner[k]=id("sleeve_L");
  if(y<370&&x>385&&x<401&&owner[k]===id('hair')&&src[k*4]<91)owner[k]=id('chest');
  if(x>375&&y<300&&owner[k]===id('forearm_R'))owner[k]=id('hair');
  if(x>240&&x<332&&y>242&&y<387&&owner[k]===id('hair'))owner[k]=id('chest');
 }
 
}
for(const [i,l] of data.entries())l.n=owner.reduce((a,b,k)=>a+(b===i&&fg[k]>0),0)
 let cloth;
 if(isR){let c=mk(w,h).getContext('2d');c.drawImage(await loadImage(root+'/source/lining.png'),-70,345,742,535);cloth=c.getImageData(0,0,w,h).data}
 let files=[],work=[],base=Buffer.alloc(4*N);
 for(let k=0;k<N;k++)if(fg[k]){
  [0,1,2].forEach(j=>base[k*4+j]=src[k*4+j]);base[k*4+3]=fg[k]
 }
 for(let [i,l] of data.entries()){
  if(!l.n)continue;
  const nearest=new Int32Array(N).fill(-1),q=new Int32Array(N),dist=new Uint8Array(N);
  let count=0,x=w,y=h,x1=0,y1=0;
  for(let k=0;k<N;k++)if(owner[k]===i&&fg[k]){q[count++]=k;nearest[k]=k}
  // Extend only under opaque foreground coverage. Transparent boundaries never
  // get a second copy. The touched color is held locally, not stretched at runtime.
  for(let j=0;j<count;j++){
   let k=q[j],u=k%w,v=k/w|0;
   x=Math.min(x,u);y=Math.min(y,v);x1=Math.max(x1,u);y1=Math.max(y1,v);
   if(dist[k]>=l.padding)continue;
   if(isR && ((l.id==='cape' && v>812)||(l.id==='leg_R'&&v>805)||(l.id==='leg_L'&&v>780)))continue;
   if(isR && l.id==='leg_R' && v>756 && u<322)continue;
   if(!isR && (l.id.startsWith('wing')&& (v>165 || v<116) || v>216 && l.id==='body'))continue;
   for(let a of [k-w,k+w,k-1,k+1])if(nearest[a]===-1&&owner[a]<i&&fg[a]===255&&Math.abs(a%w-u)<=1){
    nearest[a]=nearest[k];dist[a]=dist[k]+1;q[count++]=a
   }
  }
  const extra=require('./refine')[name][l.id];
  let cut=null,extraPixels=null;
  if(extra){
   cut=makeMask(extra[0],w,h);
   if(extra[1]==='lining')extraPixels=cloth;
   else{
    let area=mk(w,h).getContext('2d'),g=area.createLinearGradient(x,y,x1,y1);
    g.addColorStop(0,extra[1][0]);g.addColorStop(1,extra[1][1]);area.fillStyle=g;area.fillRect(0,0,w,h);
    extraPixels=area.getImageData(0,0,w,h).data
   }
   for(let k=0;k<N;k++)if(cut[k*4+3]&&owner[k]<i&&fg[k]===255){
     let u=k%w,v=k/w|0;x=Math.min(x,u);y=Math.min(y,v);x1=Math.max(x1,u);y1=Math.max(y1,v)
   }
  }
  const W=x1+1-x,H=y1+1-y,vis=Buffer.alloc(4*W*H),mix=Buffer.alloc(4*W*H),fill=Buffer.alloc(4*W*H),visibleMask=Buffer.alloc(W*H);
  let added=0;
  for(let v=y;v<=y1;v++)for(let u=x;u<=x1;u++){
    let k=v*w+u,z=4*((v-y)*W+u-x);
    const back=cut&&cut[k*4+3]&&owner[k]<i&&fg[k]===255&&extraPixels[k*4+3]>0;
    const a=nearest[k];if(a<0&&!back)continue;
    if(a!==k&&!back&&l.id==='leg_R'&&v>756&&u<322)continue;
    if(a===k){
     visibleMask[z/4]=255;
     for(let j=0;j<4;j++)mix[z+j]=vis[z+j]=base[k*4+j]
    }else{
     added++;
     for(let j=0;j<3;j++)mix[z+j]=fill[z+j]=back?extraPixels[k*4+j]:src[Math.max(0,a)*4+j];
     if(l.id==='hair'&&u<244&&v>390&&u>183-(v-390)*.43)continue;
     if(l.id==='skirt'&&v>412&&u<235)continue;
     if(l.id==='cape'&&v>369&&v<722&&u<240&&u<196-(v-395)*.34&&!back)continue;
     if(l.id==='leg_R'&&v>=670&&v<=800&&u<332){
       let lower=Math.round(304-.19*(v-740)),dist=u-lower;
       if(dist<0)continue;
       for(let j=0;j<3;j++)mix[z+j]=fill[z+j]=Math.max(0,src[(v*w+333)*4+j]-(dist<=1?78:Math.max(0,25-dist)));
     }
     if(l.id==='cape'&&v>=826&&u<344&&u>191)continue;
     if(l.id==='forearm_R'&&v<363&&u<414&&owner[k]===data.findIndex(a=>a.id==='book')){mix[z]=fill[z]=69;mix[z+1]=fill[z+1]=48;mix[z+2]=fill[z+2]=86}
     mix[z+3]=fill[z+3]=255
    }
  }
  let code=String(i+1).padStart(2,'0')+'_'+l.id;
  const part={...l,x,y,w:W,h:H,name:code,added};
  const maskRGBA=Buffer.alloc(w*h*4);
  for(let k=0;k<N;k++){let b=k*4,z=owner[k]===i?fg[k]:0; maskRGBA[b]=maskRGBA[b+1]=maskRGBA[b+2]=z;maskRGBA[b+3]=255}
  fs.mkdirSync(root+'/masks/'+name,{recursive:true});
  work.push({...part,data:vis});
  if(added)work.push({...part,name:code+'_extend',data:fill});
  files.push({...part,data:mix})
 }
 require("./articulate")({name,files,work,w,h,root,dir,png});
 // Recompose exported textures using actual offsets, compare RGBA bytes.
 let result=Buffer.alloc(N*4);
 for(let {x,y,w:W,h:H,name} of files.slice().reverse()){
  const layer=PNG.sync.read(fs.readFileSync(dir+'/'+name+'.png')).data;
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){
   let z=(v*W+u)*4;if(layer[z+3]===0)continue;
   let k=((v+y)*w+u+x)*4;layer.copy(result,k,z,z+4)
  }
 }
 let err=0,active=0;
 for(let k=0;k<N;k++){if(fg[k])active++;for(let j=0;j<4;j++)if(result[4*k+j]!==base[4*k+j]){err++;break}}
 png(dir+'/reference.png',w,h,base);
 const report={name,w,h,layers:files.map(({data,...v})=>v),workLayers:work.length,active,err};
 fs.writeFileSync(dir+'/parts.json',JSON.stringify(report,null,2));
 console.log(name,active,err,work.length,report.layers.map(l=>[l.id,l.n,l.added]));
 psd(root+'/psd/'+name+'_import_t003.psd',w,h,files,base,false);
 psd(root+'/psd/'+name+'_material_separation_t003.psd',w,h,work,base,true)
}
(async()=>{for(const n of ['penguin'])await build(n)})()
