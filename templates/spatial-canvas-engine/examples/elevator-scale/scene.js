// Paper scenery is drawn in book coordinates so the same panel scales inside an iframe.
function drawBook(canvas, lift, force) {
  const ctx = canvas.getContext('2d');
  const bounds = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio, 2);
  canvas.width = Math.max(1, Math.round(bounds.width * density));
  canvas.height = Math.max(1, Math.round(bounds.height * density));
  ctx.setTransform(canvas.width / 1200, 0, 0, canvas.height / 560, 0, 0);
  function paper(color, points, edge) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath(); ctx.fillStyle=color; ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=4;ctx.stroke();}
  }
  function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function oval(color,x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();}
  function label(value,x,y,size,color){ctx.fillStyle=color;ctx.font='bold '+size+'px Georgia,serif';ctx.textAlign='center';ctx.fillText(value,x,y);}
  oval('#20392d',596,520,574,32);
  paper('#a94f31',[[14,524],[150,323],[1030,293],[1183,486],[1183,504],[605,550],[12,542]]);
  paper('#ede0bc',[[22,514],[159,309],[561,308],[603,327],[1030,284],[1168,478],[602,532]]);
  paper('#f6ebcf',[[34,508],[164,316],[551,314],[587,330],[574,518]]);
  paper('#dfcfac',[[594,331],[1032,293],[1154,473],[604,515]]);
  paper('#c4ac85',[[604,467],[1106,423],[1121,442],[606,492]]);
  for(let i=0;i<15;i++){
    const x=373+i*43,y=321-i*1.55,h=[44,61,38,86,53][i%5];
    paper(['#875a40','#b57e46','#c69761'][i%3],[[x,y],[x,y-h],[x+20,y-h-14],[x+41,y-h],[x+41,y]],'#f2e7cb');
    for(let row=0;row<2;row++) for(let col=0;col<3;col++) rect('#ecd5a3',x+5+col*12,y-16-row*14,6,8);
  }
  for(const [x,y,k] of [[158,354,.65],[677,479,.83],[1040,423,.64]]){
    rect('#795738',x-4,y-25*k,8,30*k);
    paper('#567447',[[x-28*k,y-21*k],[x-18*k,y-64*k],[x+5*k,y-79*k],[x+27*k,y-51*k],[x+19*k,y-24*k]]);
    paper('#829851',[[x-28*k,y-21*k],[x+5*k,y-79*k],[x+8*k,y-33*k]]);
  }
  oval('#957e59',346,426,136,66);oval('#f9efd8',346,423,134,64);
  for(let i=0;i<=20;i++){
    const a=Math.PI*(1.1+i*.04);
    ctx.beginPath();ctx.moveTo(346+Math.cos(a)*121,427+Math.sin(a)*54);ctx.lineTo(346+Math.cos(a)*(i%5?115:107),427+Math.sin(a)*(i%5?50:47));ctx.strokeStyle='#84745a';ctx.lineWidth=2;ctx.stroke();
  }
  const angle=Math.PI*(1.1+.8*force/1200);
  paper('#b45736',[[341,426],[346+Math.cos(angle)*112,427+Math.sin(angle)*49],[350,427]]);
  oval('#463e33',346,427,6,4);label(force+' N',346,456,23,'#3e392c');
  paper('#d5ba8d',[[745,86],[851,80],[848,401],[739,416]]);
  for(const y of [155,238,321])rect('#ab916b',741,y,109,3);
  const carY=338-180*lift;
  rect('#4a4234',794,80,3,carY-80);
  rect('#28584e',746,carY,98,68);rect('#588879',754,carY+7,82,54);
  oval('#e8c396',794,carY+20,8,9);paper('#364f63',[[786,carY+29],[802,carY+29],[807,carY+48],[783,carY+48]]);
  rect('#35424a',786,carY+47,6,13);rect('#35424a',797,carY+47,6,13);
  rect('#815838',734,79,8,340);rect('#815838',848,76,8,332);
  paper('#c4673e',[[720,89],[750,37],[804,18],[871,79]]);paper('#e08b54',[[720,89],[804,18],[822,83]]);
  rect('#f5e5c1',856,carY+24,81,25);label(force+' N',896,carY+42,15,'#4e4331');
}
