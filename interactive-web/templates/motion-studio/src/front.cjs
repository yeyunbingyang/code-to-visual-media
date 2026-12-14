const {PNG}=require('pngjs'),{createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),psd=require('./psd');
process.chdir(__dirname+'/..');
const {width:w,height:h,data:base}=PNG.sync.read(fs.readFileSync('source/front.png')),N=w*h;
const root='assets/reina/',mkdir=p=>fs.mkdirSync(p,{recursive:true}),png=(path,width,height,data)=>fs.writeFileSync(path,PNG.sync.write({width,height,data}));
mkdir(root+'visible');mkdir('masks/reina');mkdir('psd');
const hairTex=PNG.sync.read(fs.readFileSync('source/underhair.png'));
function hairAt(x,y){
 let b=Math.floor((x-126)*hairTex.width/790),a=Math.floor((y-89)*hairTex.height/856);
 return (a*hairTex.width+b)*4
}
let owner=new Int16Array(N).fill(-1),active=0;
for(let i=0;i<N;i++){
 const p=i*4,a=base[p+3];
 if(a<16){base.fill(0,p,p+4);continue}
 if(a>=228)base[p+3]=255;
 active++
}
const parts=[];
function cut(id,cn,parent,px,py,shape,pad=0){
 const c=createCanvas(w,h).getContext('2d');c.fill(new Path2D(shape));let d=c.getImageData(0,0,w,h).data;
 for(let j=0;j<N;j++)if(owner[j]<0&&base[j*4+3]&&d[4*j+3]>=128)owner[j]=parts.length;
 parts.push({id,cn,parent,px,py,pad});
}
cut('eye_L','左眼','head',490,228,'M460 224Q475 199 500 207L510 223L505 240Q483 249 469 235Z');
cut('eye_R','右眼','head',559,228,'M540 223Q548 198 574 208L590 222L581 234Q563 247 546 239Z');
cut('mouth','嘴','head',526,270,'M515 267H535V276H515Z');
cut('hat','星纹帽与垂饰','head',520,170,'M230 0H763V226H641 Q599 28 454 143L426 216L416 337L377 321L353 323L352 361L307 403L296 430L257 416V357L255 357Z');
cut('head','正面头部与鬓发','chest',526,296,'M397 50H639L618 222L606 270L595 335L592 374L606 402L588 411L574 379L573 328L579 266Q566 282 526 297Q493 285 474 266L483 368L465 402L449 410L463 381L450 310L435 254Z',24);
cut('glove_L','左手','sleeve_L',269,756,'M259 741L284 756L280 774L268 794L263 806L252 820L249 816L251 804L246 808L243 824L239 833L230 846L224 839L216 846L221 815L227 794L247 769Z');
cut('glove_R','右手','forearm_R',772,756,'M758 757L781 742L792 758L803 776L818 798L827 842L820 841L812 846L802 836L794 813L789 806L792 819L786 823L777 813L773 801L762 783Z');
cut('sleeve_L','左肩与宽袖','chest',440,359,'M409 407Q418 332 451 341L459 384L450 435L452 470L429 540L410 591L394 660L379 750L379 773L358 784L340 785L339 801L322 804L319 816L305 818L294 832L282 835L265 830L245 833L259 803L270 801L238 777L213 755L203 713L211 696L308 603L294 577L304 546L326 537L335 505L358 525L373 499L347 485L375 439L382 405Z',10);
cut('forearm_R','右肩与宽袖','chest',612,359,'M600 342Q630 335 641 405L669 405L678 441L701 479L681 500L696 526L716 510L733 542L750 550L752 594L739 599L829 701L834 729L810 775L788 795L795 827L777 822L759 826L750 817L738 817L723 807L715 797L682 777L668 703L650 604L622 534L601 472L605 431L594 385Z',10);
for(let [i,x,y] of [[1,222,1260],[2,352,1076],[3,688,1076],[4,806,1260]]){
 cut('charm_'+i,['','左外水晶','左内水晶','右内水晶','右外水晶'][i],'cape',x,y,'M'+(x-18)+' '+y+'h36v126h-36Z',0)
}
cut('chest','上身与领结','root',526,534,'M490 257H557L549 304L591 331L611 354L613 446L588 523L565 534L467 524L445 460L440 336L496 306Z',21);
cut('skirt','腰带与裙摆','root',525,539,'M452 492H602L642 553L704 809L682 861L641 858L635 779L613 773L604 760L580 769L573 765L571 739L540 747L541 765L494 762L484 773L454 783L444 789L425 790L416 804L398 811L393 857L365 845L354 808L402 570Z',13);
for(let [side,cn,hx,kx,ax] of [['L','左',469,457,425],['R','右',582,588,604]]){
 let L=side==='L';
 cut('boot_'+side,cn+'靴与脚踝','shin_'+side,ax,1245,L?'M364 1224L407 1240L425 1248L448 1239L493 1228V1536H355Z':'M548 1225L583 1242L604 1247L629 1237L662 1225V1536H541Z');
 cut('leg_'+side,cn+'大腿','root',hx,758,L?'M418 728L519 728L517 816Q496 955 492 998Q456 1021 430 997L417 867Z':'M535 721L642 721L626 875Q610 921 618 995Q584 1019 551 995L546 879L536 778Z',15);
 cut('shin_'+side,cn+'小腿','leg_'+side,kx,994,L?'M428 990Q458 1000 496 990L478 1044L460 1172L444 1260L403 1263L399 1170L402 1073Z':'M551 986Q590 990 617 982L634 1066L641 1214L625 1262L578 1260L560 1037Z',22)
}
cut('hair','后发','chest',525,242,'M0 0H1024V935H814L777 856L703 744L660 653L613 510L436 511L378 711L302 824L247 909H0Z',34);
cut('cape','披风与后裙','root',520,548,'M0 0H1024V1536H0Z',29);
const id=s=>parts.findIndex(l=>l.id===s);
for(let k=0;k<N;k++)if(base[k*4+3]){
 let x=k%w,y=Math.floor(k/w),label=parts[owner[k]].id;
 if(y>535&&y<840&&label==='hair'&&x>516-Math.min(204,(y-520)*.5+98)&&x<555+Math.min(182,(y-520)*.45+78))owner[k]=id('cape');
 if((x<447||x>601)&&y>497&&y<661&&label==='cape')owner[k]=id('hair');
 if(y>990&&y<1233&&x>397&&x<500&&x<494-(y-990)*.17&&x>399+Math.max(0,420-y*.4))owner[k]=id('shin_L');
 if(y>995&&y<1231&&x>551+(y-995)*.105&&x<644)owner[k]=id('shin_R');
 if(y>840&&y<1050&&(x<384||x>666)&&label==='hair'&&x>297-(y-820)*.52&&x<743+(y-820)*.5)owner[k]=id('cape');
}
// All patches are hidden at the neutral pose.
const skin=Float32Array.from(base),area=[];
for(let k=0;k<N;k++)if(owner[k]>=0&&owner[k]<=2){
 area.push(4*k);skin[4*k]=255;skin[4*k+1]=226;skin[4*k+2]=220;
}
for(let iter=0;iter<150;iter++)for(let z of area)for(let j=0;j<3;j++){
 const x=z/4%w,y=Math.floor(z/4/w),cx=x<526?490:559;
 const u=z+j,avg=.25*(skin[u-4]+skin[u+4]+skin[u-4*w]+skin[u+4*w]);
 const strength=y>251?0:.083*Math.min(1,Math.max(0,(24-Math.abs(x-cx))/8));
 skin[u]=avg*(1-strength)+[255,229,221][j]*strength
}
const layers=[],work=[];
for(const [i,l] of parts.entries()){
 let count=0,source=new Int32Array(N).fill(-1),queue=new Int32Array(N),dist=new Uint8Array(N),n=0;
 for(let k=0;k<N;k++)if(owner[k]===i)source[k]=queue[count++]=k;
 n=count;
 if(l.id==='hair'){
  for(let y=140;y<901;y++)for(let x=180;x<=851;x++){
   const k=x+y*w;
   if(source[k]>=0||base[4*k+3]!==255||owner[k]>=i)continue;
   if(y>799&&x>355&&x<689)continue;
   if(hairTex.data[hairAt(x,y)+3]<116&&!(y>145&&y<255&&x>411&&x<638))continue;
   source[k]=k;dist[k]=l.pad;queue[count++]=k
  }
 }
 if(!n)throw Error(l.id);
 let minX=w,minY=h,maxX=0,maxY=0;
 for(let j=0;j<count;j++){
  let k=queue[j],x=k%w,y=k/w|0;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  if(dist[k]>=l.pad)continue;
  for(let p of [k-1,k+1,k-w,k+w])if(source[p]===-1&&owner[p]<i&&base[p*4+3]===255&&Math.abs(x-p%w)<2){
   if(l.id==='cape'&&y>1050)continue;
   if(l.id==='hair')continue;
   if(l.id==='chest'&&dist[k]>=1&&y>=332)continue;
   if(l.id==='skirt'&&dist[k]>=1)continue;
   if(l.id==='cape'&&y<759)continue;
   source[p]=source[k];dist[p]=dist[k]+1;queue[count++]=p
  }
 }
 let v={...l,n,added:count-n,x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1,name:String(i+1).padStart(2,'0')+'_'+l.id};
 let data=Buffer.alloc(v.w*v.h*4),visible=Buffer.alloc(data.length),extra=Buffer.alloc(data.length),mask=Buffer.alloc(N*4);
 for(let t=3;t<mask.length;t+=4)mask[t]=255;
 for(let j=0;j<count;j++){
  let k=queue[j],x=k%w,y=k/w|0,z=4*((y-minY)*v.w+x-minX);
  if(j<n){
   base.copy(data,z,k*4,k*4+4);base.copy(visible,z,k*4,k*4+4);
   mask[k*4]=mask[k*4+1]=mask[k*4+2]=base[k*4+3]
  }else{
   let u=source[k];base.copy(data,z,4*u,4*u+3);data[z+3]=255;
   let color=null;
   if(l.id==='head'&&x>=456&&x<=594&&y>204&&y<281)color=Array.from(skin.slice(4*k,4*k+3));
   if(l.id==='hair'){let p=hairAt(x,y);color=hairTex.data[p+3]<116?[144,127,167]:[0,1,2].map(j=>hairTex.data[p+j]*.92)}
   if(l.id==='cape'&&y<880&&(x<=386||x>=642))color=[73,53,86];
   if(l.id==='cape'&&y>680&&y<1030&&x>386&&x<642)color=[185+12*Math.cos(x*.15),154+13*Math.cos(x*.15),194+12*Math.cos(x*.15)];
   if(l.id.startsWith('shin_')&&y<1004)color=l.id.endsWith('L')?[254,224,212]:[131,92,121];
   if(l.id.startsWith('leg_')&&y<823)color=[238,191,184];
   if(['forearm_R','sleeve_L'].includes(l.id)&&y>738)color=[207,177,203];
   if(color)for(let j=0;j<3;j++)data[z+j]=Math.round(color[j]);
   data.copy(extra,z,z,z+4)
  }
 }
 png(root+v.name+'.png',v.w,v.h,data);png('masks/reina/'+v.name+'.png',w,h,mask);
 layers.push({...v,data});work.push({...v,data:visible});
 if(v.added){png(root+'visible/'+v.name+'.png',v.w,v.h,visible);work.push({...v,data:extra,name:v.name+'_extend'})}
}
let check=Buffer.alloc(N*4),err=0;
for(let l of [...layers].reverse())for(let k=0;k<l.w*l.h;k++)if(l.data[k*4+3]){
 let q=(l.x+k%l.w+w*(l.y+(k/l.w|0)))*4;l.data.copy(check,q,k*4,k*4+4)
}
for(let j=0;j<base.length;j++)if(check[j]!==base[j])err++;
if(err)throw Error('assembly '+err);
png(root+'reference.png',w,h,base);
fs.writeFileSync(root+'parts.json',JSON.stringify({name:'reina',w,h,err,active,workLayers:work.length,layers:layers.map(({data,...l})=>l)},null,2));
psd('psd/reina_import_t004.psd',w,h,layers,base,false);psd('psd/reina_material_separation_t004.psd',w,h,work,base,true);
console.log(layers.map(l=>l.name),work.length)
