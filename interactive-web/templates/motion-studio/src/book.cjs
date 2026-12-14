const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs');process.chdir(__dirname+'/..');
(async()=>{
let c=createCanvas(205,168),g=c.getContext('2d');g.translate(-20,-30);
g.clip(new Path2D('M24 72L32 68L38 57Q75 37 111 52Q138 29 179 38L189 45L195 62Q219 68 207 94L222 155L208 158L187 160L194 190L188 183L185 193L180 162L153 165L131 172L51 187Z'));
g.drawImage(await loadImage('source/reina.webp'),-757,-1050);fs.writeFileSync('assets/reina/book.png',c.toBuffer('image/png'))
})()
