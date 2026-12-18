import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {MMDLoader} from 'three/examples/jsm/loaders/MMDLoader.js'
import {MMDAnimationHelper} from 'three/examples/jsm/animation/MMDAnimationHelper.js'
import {createModelLoader,modelUrl,disposeObject} from '../scene/model-loader.js'
import ammoScript from 'three/examples/jsm/libs/ammo.wasm.js?url'
import wasm from 'three/examples/jsm/libs/ammo.wasm.wasm?url'

let ready
async function ammo(){
 if(!ready)ready=new Promise((resolve,reject)=>{
 const script=document.createElement('script')
 script.src=ammoScript
 script.onload=resolve
 script.onerror=()=>reject(Error('无法加载物理引擎'))
 document.head.append(script)
 }).then(async()=>{window.Ammo=await window.Ammo({locateFile:()=>wasm})})
 await ready
}

export async function actor(item,config){
 const root=new T.Group()
 let mesh,fail
 const loader=createModelLoader({scene:root,onLoaded:r=>mesh=r.mesh,onError:(_,e)=>fail=e})
 await loader.select(item)
 if(!mesh)throw fail||Error('无法读取角色')
 let helper,last=-1,signature
 async function setup({vmd,physics}){
 const id=JSON.stringify([vmd,physics])
 if(signature===id)return
 const next=new MMDAnimationHelper({sync:false,pmxAnimation:true})
 const animation=vmd?await new Promise((ok,no)=>new MMDLoader().loadAnimation(modelUrl(vmd),mesh,ok,undefined,no)):undefined
 if(physics)await ammo()
 if(helper)helper.remove(mesh)
 mesh.pose()
 mesh.morphTargetInfluences.fill(0)
 next.add(mesh,{animation,physics,warmup:8})
 helper=next
 signature=id
 last=-1
 }
 await setup(config)
 return {root,mesh,setup,dispose(){helper?.remove(mesh);root.removeFromParent();disposeObject(root)},
 apply(t,v,reset){
 root.position.set(v.x,v.y,v.z)
 root.rotation.y=T.MathUtils.degToRad(v.turn)
 root.updateMatrixWorld(true)
 const obj=helper.objects.get(mesh)
 if(reset||last<0||last>t||t-last>.2){
 obj.mixer?.setTime(0)
 if(obj.mixer)obj.mixer.time=t
 if(obj.mixer)obj.mixer.setTime(t)
 obj.physics?.reset()
 helper.update(0)
 }else if(t>last) helper.update(t-last)
 last=t
 for(const [name,weight] of Object.entries(v)){
 if(name.startsWith('m:')){
 const index=mesh.morphTargetDictionary[name.slice(2)]
 if(index!==undefined)mesh.morphTargetInfluences[index]=weight
 }
 }
 }}
}

export function createScene(frame){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,16/9,.1,600)
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 frame.append(renderer.domElement)
 const controls=new OrbitControls(camera,renderer.domElement)
 controls.minDistance=2;controls.maxDistance=150
 function resize(){
 const {clientWidth:w,clientHeight:h}=frame.parentElement
 const width=Math.min(w,h*16/9)
 frame.style.width=width+'px';frame.style.height=width*9/16+'px'
 renderer.setSize(Math.round(width*devicePixelRatio),Math.round(width*9/16*devicePixelRatio),false)
 }
 new ResizeObserver(resize).observe(frame.parentElement)
 const set=new T.Group(),key=new T.DirectionalLight(0xffebd4),fill=new T.HemisphereLight(0xebf4ff,0xbcb2c5),rim=new T.DirectionalLight(0xb2eaff)
 rim.position.set(-10,20,-22)
 scene.add(set,key,fill,rim)
 const gold=new T.MeshBasicMaterial({color:0xcaa56e})
 function prop(geo,material,x,y,z,flat=false){
 const obj=new T.Mesh(geo,material)
 obj.position.set(x,y,z)
 if(flat)obj.rotation.x=-Math.PI/2
 set.add(obj);return obj
 }
 prop(new T.CylinderGeometry(24,25,1,128),new T.MeshStandardMaterial({color:0x28333d}),0,-.51,0)
 for(const r of [10,19,19.3,23.7])prop(new T.RingGeometry(r,r+.048,160),gold,0,0,0,true)
 for(const r of [13,13.4,20])prop(new T.TorusGeometry(r,.045,8,180),gold,0,9,-15)
 for(let n=0;n<48;n++){
 const a=n*Math.PI/24
 prop(new T.BoxGeometry(.08,n%6===0?1:.38,.06),gold,13.9*Math.sin(a),9+13.9*Math.cos(a),-15).rotation.z=-a
 }
 for(let i=-18;i<=18;i++){
 const x=i*2.5,h=16+8*Math.cos(i*.44)
 prop(new T.BoxGeometry(2.38,h,1),new T.MeshStandardMaterial({color:0x1c3943}),x,h/2-2,-24)
 }
 const dust=[]
 for(let i=1;i<380;i++)dust.push(Math.sin(i*89)*43,13+Math.cos(i*47)*16,-8-i%15)
 set.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dust,3)),new T.PointsMaterial({color:0xffdaa4,size:.085})))
 return {scene,camera,controls,renderer,resize,apply(stage,v){
 set.visible=stage===0
 scene.background=new T.Color([0x11252e,0xece7e1,0x000000,0x00ff00][stage])
 key.position.set(30*Math.sin(v.angle*Math.PI/180),18,30*Math.cos(v.angle*Math.PI/180))
 key.intensity=v.key;fill.intensity=v.fill;rim.intensity=v.rim
 }}
}
