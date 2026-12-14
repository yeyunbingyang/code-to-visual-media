const assert=require('assert/strict'),fs=require('fs'),crypto=require('crypto');
const {version,item,digest,manual}=require('./manual/render.cjs');
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
function reportHash(){
 const h=crypto.createHash('sha256');
 for(let name of ['body.json','reina-basic.jpg','front.json','contact.json','checks.json','psd-check.txt','browser.json','axis.jpg','reina-parts.jpg','reina-choreo.jpg','ocular.jpg'])h.update(fs.readFileSync('docs/'+name));
 return h.digest('hex')
}
function gate(entry){
 assert(entry.version===version&&entry.method&&entry.verify&&entry.change&&entry.files,'缺少当版实现文档');
 assert.equal(entry.implementation,digest(),'实现已变化，请更新实现说明并重新执行检测');
 assert.equal(entry.evidence,reportHash(),'检测数据已变化，请复核文档和检测记录');
 const c=json('docs/checks.json');
 for(let actor of ['reina','penguin']){
  assert.equal(c[actor].canvas_assembly_AE,0);assert(c[actor].combinations>=360&&c[actor].frames>=1440)
 }
 assert(c.regression?.independent===36&&c.regression.invalidFiles===7&&c.regression.oldFiles>=8&&c.regression.clockCarry&&c.regression.reset,'动作与表情回归未完成');
 assert.equal(json('docs/browser.json').version,version);
 assert.equal(read('Motion-Docs-v'+version+'.html'),manual(false),'离线文档与当前版本不一致');
 const html=read('Motion-Studio-v'+version+'.html');
 assert(html.includes(Buffer.from(manual(false)).toString('base64')),'预演台内嵌文档未同步');
}
if(process.argv.includes('--selftest')){
 for(let field of ['version','method','implementation','evidence']){
  assert.throws(()=>gate({...item,[field]:''}),undefined,'拦截测试失败 '+field)
 }
 console.log('4/4 rejected stale or incomplete documentation')
}
gate(item);console.log('Release check passed v'+version)
