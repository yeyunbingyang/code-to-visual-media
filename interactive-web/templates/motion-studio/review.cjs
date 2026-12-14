process.chdir(__dirname);
const fs=require('fs'),crypto=require('crypto'),{digest}=require('./manual/render.cjs');
const h=crypto.createHash('sha256');
for(let name of ['body.json','reina-basic.jpg','front.json','contact.json','checks.json','psd-check.txt','browser.json','axis.jpg','reina-parts.jpg','reina-choreo.jpg','ocular.jpg'])h.update(fs.readFileSync('docs/'+name));
console.log(JSON.stringify({implementation:digest(),evidence:h.digest('hex')}));
