export const track=base=>({base,keys:{}})
export function sample({base,keys},tick,ease){
 const times=Object.keys(keys).map(Number).sort((a,b)=>a-b)
 if(!times.length)return {...base}
 const right=times.find(t=>t>=tick)
 if(right===undefined)return {...keys[times.at(-1)]}
 if(right===tick)return {...keys[right]}
 const left=times[times.indexOf(right)-1]??0
 const a=keys[left]??base,b=keys[right]
 let u=(tick-left)/(right-left)
 if(ease===0)u=u*u*(3-2*u)
 if(ease===2)u=0
 return Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>[k,(a[k]??0)*(1-u)+(b[k]??0)*u]))
}
export const camera={x:0,y:10,z:36,tx:0,ty:9,tz:0,fov:32}
export const light={key:1.75,fill:1.55,rim:1.2,angle:-28}
export const pose={x:0,y:0,z:0,turn:0}
export function validate(p,models,motions){
 const valid=(tr,defaults)=>tr&&tr.keys&&Object.keys(tr.keys).every(t=>/^\d+$/.test(t)&&+t<=72000)&&
 [tr.base,...Object.values(tr.keys)].every(v=>v&&Object.keys(defaults).every(k=>Object.hasOwn(v,k))&&Object.entries(v).every(([k,n])=>(Object.hasOwn(defaults,k)||k.startsWith('m:'))&&Number.isFinite(n)&&Math.abs(n)<10000))
 if(p?.version!==1||!Array.isArray(p.actors)||!Number.isInteger(p.duration)||p.duration<1||p.duration>120||![24,30,60].includes(p.fps)||![0,1,2].includes(p.ease)||![0,1,2,3].includes(p.stage)||![720,1080,2160].includes(p.size)||!valid(p.camera,camera)||!valid(p.light,light)||!p.actors.every(a=>models.some(m=>m.pmx===a.pmx)&&(!a.vmd||motions.some(m=>m.vmd===a.vmd))&&typeof a.physics==='boolean'&&valid(a.track,pose)))throw Error('工程格式错误或素材不在当前清单中')
}
