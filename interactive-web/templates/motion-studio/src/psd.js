// Photoshop v1. Raw RGBA per layer, optional full resolution user mask in the
// separation option. This release delivers masks separately for compatibility.
const fs=require('fs'),p=require('path')
const concat=(...bs)=>Buffer.concat(bs.flat(Infinity))
const str=x=>Buffer.from(x,'ascii'),i=x=>{let b=Buffer.alloc(4);b.writeInt32BE(x);return b},s=x=>{let b=Buffer.alloc(2);b.writeInt16BE(x);return b},b=x=>Buffer.from([x]),block=x=>concat(i(x.length),x)
function psd(file,W,H,ls,merged,work){
 const desc=[],buf=[];
 for(const l of ls.slice().reverse()){
  const {x,y,w,h,name,data}=l,box=concat(i(y),i(x),i(y+h),i(x+w));
  const nm=str(name);const mask=work&&l.visibleMask;
  const extra=concat(mask?block(concat(i(0),i(0),i(h),i(w),b(0),b(1),s(0))):i(0),i(0),b(nm.length),nm,Buffer.alloc((3-nm.length%4)%4));
  const channels=mask?[-1,0,1,2,-2]:[-1,0,1,2];
  desc.push(concat(box,s(channels.length),channels.map(j=>concat(s(j),i(2+w*h))),str('8BIMnorm'),b(255),b(0),b(8),b(0),block(extra)));
  for(const j of channels){
   let d=Buffer.alloc(w*h);
   for(let k=0;k<w*h;k++)d[k]=j===-2?l.visibleMask[k]:data[4*k+(j===-1?3:j)];
   buf.push(s(0),d)
  }
 }
 let info=concat(s(-ls.length),desc,buf);if(info.length%2)info=concat(info,b(0));
 let resources=concat(str('8BIM'),s(1039),s(0),block(fs.readFileSync(p.join(__dirname,'../source/sRGB.icc'))));
 let image=Buffer.alloc(4*W*H);
 for(let k=0;k<W*H;k++){let a=merged[k*4+3];for(let j=0;j<3;j++)image[k+j*W*H]=Math.round(255-a+merged[k*4+j]*a/255);image[k+3*W*H]=a}
 fs.writeFileSync(file,concat(str('8BPS'),s(1),Buffer.alloc(6),s(4),i(H),i(W),s(8),s(3),i(0),block(resources),block(concat(block(info),i(0))),s(0),image))
}
module.exports=psd
