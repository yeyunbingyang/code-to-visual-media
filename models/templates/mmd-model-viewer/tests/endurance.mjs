// 使用已通过样片测试的原包，所有测试写入单独的工程库。
import {gpuFlag} from '../server/chrome.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {observeEditor} from './physics.mjs'
import {observeMusic} from './voice.mjs'
const root=process.env.MMD_TEST_HOME||'X:/mmd-qa/p2-end'
const zip=process.env.MMD_SAMPLE
if(!zip||!fs.existsSync(zip))throw Error('请用 MMD_SAMPLE 指定 test:voice 生成的 studio.reze.zip')
fs.mkdirSync(root,{recursive:true})
const home=fs.mkdtempSync(path.join(root,'run-')), port=process.env.MMD_TEST_PORT||'8899',base='http://127.0.0.1:'+port+'/'
const env={...process.env,TMP:home,TEMP:home,PORT:port,MMD_HOME:home}
const server=spawn(process.execPath,['server/start.mjs','--no-open'],{env,windowsHide:true})
console.log('测试输出',home)
server.stderr.pipe(process.stderr)
let browser
try {
 await new Promise((ok,fail)=>{server.stdout.on('data',s=>{if(s.toString().includes('工作台已启动'))ok()});server.once('exit',()=>fail(Error('启动失败')))})
 browser=await chromium.launch({channel:'chrome',headless:true,env,downloadsPath:home,args:[gpuFlag,'--disk-cache-dir='+home+'/chrome','--disable-background-networking']})
 const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
 const errors=[]
 page.on('dialog',d=>d.accept())
 page.on('pageerror',e=>errors.push(e.message))
 await observeEditor(page);await observeMusic(page)
 await page.goto(base)
 await page.waitForFunction(()=>window.testEditor?.canEdit)
 await page.click('#utilInfoBtn')
 await page.getByLabel('导入 Reze',{exact:true}).setInputFiles(zip)
 await page.waitForFunction(()=>window.testEditor?.actor?.voice&&window.testEditor.canEdit&&window.testMusic.readyState>=2,null,{timeout:60000})
 await page.click('button[aria-label="关闭工程菜单"]')
 const run=fn=>page.evaluate(fn)
 await run(()=>{const c=window.testEditor;c.monitor=true;c.seek(305);c.change()})
 await page.waitForFunction(()=>window.testEditor.canEdit)
 const cdp=await browser.newBrowserCDPSession()
 const {gpu}=await cdp.send('SystemInfo.getInfo')
 const adapter=await run(()=>{const {vendor,architecture}=window.testEditor.stage.device.adapterInfo;return {vendor,architecture}})
 const renderer=gpu.auxAttributes.glRenderer
 console.log('实际适配器',adapter,renderer)
 if(process.env.MMD_GPU)assert.ok(renderer.includes(process.env.MMD_GPU))
 const face=async tag=>{
   await page.waitForTimeout(250)
   await page.screenshot({path:path.join(home,tag+'.png'),clip:{x:740,y:240,width:440,height:310}})
 }
 await face('warm')
 const diagnostics=await run(()=>{
 const c=window.testEditor,s=c.stage,e=s.engine,i=c.instance,inst=e.modelInstances.get(i.key)
 const test=()=>[e.currentClaims(inst).get('颜'),inst.drawCalls?.find(d=>d.materialName==='颜')?.groupId]
 const original=test()
 s.studio.materials(i,{})
 const reset=test()
 return {original,reset,finishes:c.actor.finishes,groups:[...inst.styleGroups.keys()],textures:e.textureCache.size,stats:e.gpuReport().errors}
 })
 console.log('脸部材质',diagnostics)
 await face('original')
 await run(()=>{const c=window.testEditor;c.stage.studio.materials(c.instance,c.actor.finishes)})
 const checks=await run(async()=>{
 const c=window.testEditor,s=c.stage,e=s.engine,i=c.instance
 let called=0
 const update=e.updateInstances
 e.updateInstances=function(...args){called++;return update.apply(this,args)}
 const film=c.film
 s.studio.install({...film,follow:{全景:{model:c.actor.id,bone:'頭',origin:[0,0,0]}}})
 s.evaluate(0,true,false); s.studio.camera(0,true); s.draw()
 e.updateInstances=update
 s.studio.install(film)
 const destroyed=new WeakSet()
 const destroy=GPUBuffer.prototype.destroy
 GPUBuffer.prototype.destroy=function(){destroyed.add(this);return destroy.call(this)}
 const previous=[e.groundVertexBuffer,e.groundIndexBuffer,e.groundShadowMaterialBuffer]
 s.light({...c.project.light,gridVisible:!c.project.light.gridVisible},false)
 s.light(c.project.light,false)
 const oldCount=previous.filter(b=>b&&!destroyed.has(b)).length
 const setup=e.setupMaterialsForInstance
 let failed=[],message=''
 const textureCount=e.textureCache.size
 try{
  e.setupMaterialsForInstance=async function(inst){await setup.call(this,inst);failed=[...inst.gpuBuffers,inst.lightBuffer];throw Error('模拟材质中断')}
  await s.load({...c.actor,asset:c.catalog[1]})
 }catch(err){message=err.message}
 finally{e.setupMaterialsForInstance=setup;GPUBuffer.prototype.destroy=destroy}
 return {called,oldCount,failed:failed.length,unreleased:failed.filter(b=>!destroyed.has(b)).length,extraTextures:e.textureCache.size-textureCount,message}
 })
 console.log('单帧求值和释放',checks)
 const measure=async ms=>page.evaluate(async ms=>{
 const c=window.testEditor,e=c.stage.engine,a=window.testMusic
 c.seek(0)
 await new Promise(ok=>setTimeout(ok,300))
 c.monitor=true;c.loop=true;c.playing=true
 await new Promise(ok=>setTimeout(ok,1500))
 let prev=c.time,loops=0,maxDrift=0,seeks=0,last=0
 const memory=[],sizes=new Set()
 const times=[]
 await new Promise(done=>{function tick(t){
   times.push(t); sizes.add(c.stage.canvas.width+'x'+c.stage.canvas.height);if(!last||t-last>=10000){last=t;memory.push([t-times[0],performance.memory?.usedJSHeapSize,e.getModelNames().length,e.textureCache.size,c.time])}
   if(c.time<prev)loops++
   prev=c.time
   if(a.seeking)seeks++
   else maxDrift=Math.max(maxDrift,Math.abs(c.time-a.currentTime))
   if(!c.ready||t-times[0]>=ms)return done()
   requestAnimationFrame(tick)
 }requestAnimationFrame(tick)})
 c.playing=false
 const dt=times.slice(1).map((x,n)=>x-times[n]),sorted=[...dt].sort((a,b)=>a-b)
 let consecutive=0,worst=0
 for(const d of dt){consecutive=d>1000/30?consecutive+1:0;worst=Math.max(worst,consecutive)}
 return {memory,sizes:[...sizes],startFps:dt.filter((d,i)=>times[i]<times[0]+5000).length/5,endFps:dt.filter((d,i)=>times[i]>=times.at(-1)-5000).length/5,n:dt.length,fps:dt.length*1000/(times.at(-1)-times[0]),p50:sorted[Math.floor(.5*dt.length)],p95:sorted[Math.floor(.95*dt.length)],slow:dt.filter(d=>d>1000/30).length/dt.length,worst,loops,maxDrift,seeks,ready:c.ready,error:c.error,errors:e.gpuReport().errors}
 },ms)
 const short=await measure(5000)
 console.log('双人样片',short)
 const save=(name,data)=>fs.writeFileSync(path.join(home,name+'.json'),JSON.stringify(data,null,2))
 save('checks',{adapter,renderer,browser:browser.version(),diagnostics,checks,short})
 assert.deepEqual(diagnostics.original,['face','face'])
 assert.equal(checks.called,1)
 assert.equal(checks.oldCount,0)
 assert.ok(checks.failed>0&&checks.message==='模拟材质中断')
 assert.equal(checks.unreleased,0)
 assert.equal(checks.extraTextures,0)
 assert.ok(short.ready&&!short.error&&!short.errors.length)
 if (process.env.MMD_SECONDS) {
   const seconds=Number(process.env.MMD_SECONDS)
   assert.ok(seconds>=30)
   console.log('连续播放开始',seconds,new Date().toISOString())
   const long=await measure(seconds*1000)
   save('playback',long)
   const {memory,...summary}=long
   console.log('连续播放结束',summary)
   assert.ok(long.ready&&!long.error&&!long.errors.length)
   assert.ok(long.loops>=Math.floor(seconds/30)&&long.loops<=Math.ceil(seconds/30)+1)
   assert.ok(memory.every(row=>row[2]===4&&row[3]===memory[0][3]))
   assert.ok(long.fps>=30)
 }
 assert.deepEqual(errors,[])
} finally {
 await browser?.close()
 server.kill()
}
