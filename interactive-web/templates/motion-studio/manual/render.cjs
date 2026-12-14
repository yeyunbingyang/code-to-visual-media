const fs=require('fs'),hash=require('crypto'),read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const version=json('package.json').version,releases=json('manual/releases.json'),item=releases[0];
if(item.version!==version||['method','change','verify','files','title'].some(k=>!item[k]?.trim()))throw Error('缺少本版实现文档');
function digest(){
 const h=hash.createHash('sha256');
 function add(p){if(fs.statSync(p).isDirectory()){for(let k of fs.readdirSync(p).sort())add(p+'/'+k);return}
 h.update(p);h.update(fs.readFileSync(p))}
 for(let p of ['build.cjs','release-check.cjs','package-release.py','package.json','engine','studio','src','assets','tests','manual/template.html','manual/render.cjs','psd'])add(p);
 return h.digest('hex')
}
function manual(online){
 const front=json('docs/front.json'),contact=json('docs/contact.json'),psd=read('docs/psd-check.txt').trim().split(/\s+/);
 const contactList=Object.values(contact).flatMap(Object.values);
 const body=json('docs/body.json'),r=body.find(k=>k.name==='reina');
 const report=[
 ['基础动作独立性',body.length===2&&body.every(actor=>actor.result.length===16&&actor.result.every(x=>x.peak>=x.min)),'两人各 16 段，每段 72 帧，测量手、脚等非面部标记相对首帧的最大位移。静立呼吸至少达原画高度 0.15%，其余动作至少 0.4%。本指标只说明肢体确实移动。'],
 ['指定部位核对',body.every(x=>x.specific?.footRise?.length===2&&x.specific.twice.length===2),'左右提脚对比首帧，F19、F55 的玲奈靴子标记分别上移 '+r.specific.footRise.join('、')+' 个原图像素，另一侧支撑脚保持原位。另测摆臂、双拍、点地、走步和跳跃。'],
 ['冻结关节',r.joints===4608&&r.worst<1e-7,'冻结两侧大腿或小腿后核对下一关节。共 4,608 次，端点偏差均小于 0.0000001 px。'],
 ['正面参考点',front.centerError<=12.288&&front.anchors.every(a=>a.yDelta<=2),'5 组配对支点高度差为 '+Math.max(...front.anchors.map(a=>a.yDelta))+' px，中点相对双眼中点最大横向偏差 '+front.centerError+' px。判定上限分别为 2 px 和画布宽的 1.2%。此项检查绑定位置。'],
 ['PSD 与底图',psd.length===8&&psd.filter((x,i)=>i%2).every(x=>x==='0'),'4 份 PSD 去除合成预览，读取实际图层重组，按像素对比两位角色的去背基准。差异像素分别为 '+psd.filter((x,i)=>i%2).join('、')+'。'],
 ['支撑与网格',contactList.length===8&&contactList.every(i=>i.slide<1e-5&&i.loops<1e-5&&i.minWidth>0),'两位角色各 4 段动作、4 档幅度、每档 360 次采样。支撑期变换误差与循环首尾骨架偏差均低于 0.00001，横向网格顶点次序正常。'],
 ['正面逐帧检查',front.frames===288&&front.checks===3168&&front.touch===0&&front.cut===0&&!Object.keys(front.holes).length,'玲奈 288 帧，每帧 11 个关节中心的 9 × 9 像素区域，要求透明度至少 200/255。检查共 '+front.checks+' 次。支撑鞋底偏差不超过 2 px，完整导出画布边缘未触及角色。'],
 ['腿部投影',front.scaleRange[0]>.9&&front.scaleRange[1]<1.1,'大腿、小腿纵向比例为 '+front.scaleRange.map(v=>(100*v).toFixed(2)+'%').join(' 至 ')+'，允许范围 90% 至 110%。']
 ];
 let rows=report.map(([title,pass,body])=>'<tr><td>'+title+'</td><td><b class="pass">'+(pass?'通过':'未通过')+'</b>　'+body+'</td></tr>').join('');
 if(!report.every(x=>x[1]))throw Error('质量检查未通过');
 if(fs.existsSync('docs/checks.json')&&json('docs/checks.json').regression?.independent===36)rows+='<tr><td>交互回归</td><td>默认与手选状态合计 36 次切换。旧文件 8 份、异常输入 7 组，另测单角色表情、联动还原与连播时钟。</td></tr>';
 if(fs.existsSync('docs/browser.json')&&json('docs/browser.json').version===version)rows+='<tr><td>在线预览</td><td>'+json('docs/browser.json').summary+'</td></tr>';
 let html=read('manual/template.html').replace('__VERSION__',version).replace('__BACK__',online?'<a href="./" target="_top">打开预演台</a>':'<small>实现文档</small>').replace('__REPORT__','<table><tbody>'+rows+'</tbody></table>').replace('__RELEASES__',releases.map((e,i)=>'<details '+(i===0?'open':'')+'><summary><strong>v'+e.version+'</strong>'+e.title+'</summary><p>'+e.change+'</p><p>'+e.method+'</p><p>'+e.verify+'</p><code>'+e.files+'</code></details>').join(''));
 return html.replace(/__IMG_([\w-]+)__/g,(_,file)=>'data:image/jpeg;base64,'+fs.readFileSync('docs/'+file+'.jpg').toString('base64'))
}
module.exports={version,manual,digest,item}
