const experiments = [
  {name:'加速上升', acceleration:2, direction:'向上', prediction:'变大'},
  {name:'匀速上升', acceleration:0, direction:'为零', prediction:'不变'},
  {name:'减速上升', acceleration:-2, direction:'向下', prediction:'变小'},
  {name:'加速下降', acceleration:-2, direction:'向下', prediction:'变小', descending:true},
  {name:'匀速下降', acceleration:0, direction:'为零', prediction:'不变', descending:true},
  {name:'减速下降', acceleration:2, direction:'向上', prediction:'变大', descending:true}
];
const canvas = document.querySelector('canvas');
let book;
try {
  book = createBook(canvas);
} catch (error) {
  document.querySelector(".camera-tip").textContent = "三维场景需要支持 WebGL 的浏览器";
  console.error(error);
  const shaft=document.querySelector('#shaft');
  const cabin=shaft.querySelector('.cabin');
  canvas.hidden=true;
  book = {
    update(height,reading){
      cabin.style.bottom=(height*73+2)+'%';
      cabin.textContent='示数 '+(reading??'?')+' N';
    },
    turn(from,to,progress){shaft.hidden=(progress<.5?from:to)!==5;},
    pose(){}
  };
}
const form = document.querySelector('form');
const output = document.querySelector('output');
const statusText = document.querySelector('#result');
const run = document.querySelector('.run');
let active = 0;
let prediction = '';
let lift = 0;
let force = 600;
let frame;
function choices(id, labels, select) {
  const group = document.getElementById(id);
  return labels.map((text,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.onclick = () => select(index);
    group.append(button);
    return button;
  });
}
function mark(buttons, index) {
  buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
}
const modes = choices('motions', experiments.map(item => item.name), index => selectExperiment(index,true));
const predictions = choices('answers', ['变大','不变','变小'], index => {
  resetReading();
  mark(predictions,index);
  prediction = predictions[index].textContent;
  run.disabled = false;
  statusText.textContent = '已记录预测，运行电梯查看示数。';
});
function resetReading() {
  cancelAnimationFrame(frame);
  lift = experiments[active].descending ? 1 : 0;
  force = 600;
  output.value = force+' N';
  book.update(lift,force);
}
function selectExperiment(index, preview=false) {
  active = index;
  resetReading();
  prediction = '';
  mark(modes,index);
  mark(predictions,-1);
  run.disabled = false;
  statusText.textContent = '乘客质量 60 kg。选择运动可试看，也可直接运行。';
  if(preview){
    force=null;
    output.value='待验证';
    statusText.textContent='观察轿厢运动，选择预测或直接运行查看示数。';
    moveCar(experiments[index]);
  }
}
form.onsubmit = event => {
  event.preventDefault();
  cancelAnimationFrame(frame);
  const experiment = experiments[active];
  force = 60*(10+experiment.acceleration);
  output.value = force+' N';
  statusText.textContent = (prediction ? (prediction === experiment.prediction ? '预测正确。' : '再想一想。') : '')+
    '加速度'+experiment.direction+'，N = 60 × (10 '+(experiment.acceleration<0?'−':'+')+' '+Math.abs(experiment.acceleration)+') = '+force+' N。';
  moveCar(experiment);
};
function moveCar(experiment){
  cancelAnimationFrame(frame);
  lift=experiment.descending ? 1 : 0;
  book.update(lift,force);
  const start = performance.now();
  function animate(now) {
    const t = Math.min(1,(now-start)/3200);
    const alongTravel=experiment.descending ? -experiment.acceleration : experiment.acceleration;
    let travel=t;
    if(alongTravel>0) travel=t*t;
    if(alongTravel<0) travel=t*(2-t);
    lift=experiment.descending ? 1-travel : travel;
    book.update(lift,force);
    if (t < 1) frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}
new ResizeObserver(() => book.update(lift,force)).observe(canvas);
selectExperiment(0);

const chapters = [
  ['苹果的落下','h = ½gt²','释放高度',['1.4 m','2.2 m','3.0 m'],'观察苹果在下落后半程经过的距离。'],
  ['推一辆小车','F = ma','推力',['2 N','3 N','4 N'],'同一辆小车受到的推力越大，相同时间内走得越远。'],
  ['弹簧的伸长','F = kx','悬挂载荷',['1 N','2 N','3 N'],'在弹性限度内，增加载荷会使弹簧伸得更长。'],
  ['杠杆的平衡','τ = Fr','右侧力臂',['短','等长','长'],'两侧砝码等重，力臂较长的一侧下沉。'],
  ['摆锤的节拍','T ≈ 2π√(L/g)','摆长',['1.30 m','2.08 m','2.86 m'],'改变摆线长度，观察摆锤往返的节奏。'],
  ['电梯里的体重秤','N = m (g + a)'],
  ['环绕地球','T = 2πr / v','演示倍速',['0.5×','1×','2×'],'观察卫星沿倾斜轨道绕行。倍速只改变演示时间。']
];
const slider=document.querySelector('#pages');
const setting=document.querySelector('#setting');
const play=document.querySelector('#play');
const lab=document.querySelector('#lab');
let page=5, turning=false, playing=false, elapsed=0;
function positionLab(){
  const level=Number(setting.value);
  book.pose(page,level,page===6?elapsed*[.5,1,2][level]:elapsed);
  output.value=chapters[page][3][level];
}
function stopLab(){
  playing=false;
  cancelAnimationFrame(frame);
  play.textContent='开始演示';
}
play.onclick=()=>{
  if(playing){stopLab();return;}
  if(page<4 && elapsed>=1) elapsed=0;
  playing=true;
  play.textContent='暂停演示';
  const start=performance.now()-elapsed*1000;
  function tick(now){
    elapsed=(now-start)/1000;
    positionLab();
    if(page<4 && elapsed>=1){stopLab();return;}
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
};
setting.oninput=positionLab;
function showPage(){
  const chapter=chapters[page];
  const number=String(page+1).padStart(2,'0');
  document.querySelector('#count').textContent=number+' / 07';
  document.querySelector('.title p').textContent='CHAPTER '+number+' / 07';
  document.querySelector('h1').textContent=chapter[0];
  document.querySelector('.title i').textContent=chapter[1];
  canvas.setAttribute('aria-label',chapter[0]+'，可旋转的三维立体书');
  form.hidden=page!==5;
  lab.hidden=page===5;
  slider.value=page;
  document.querySelector('#prev').disabled=page===0;
  document.querySelector('#next').disabled=page===6;
  document.querySelector('footer small').textContent=page===5?'✦　先预测，再运行':chapter[2];
  document.querySelector('main').classList.toggle('elevator',page===5);
  document.querySelector('#instruction').textContent=page===5?'选择电梯的运动方式，预测示数，再运行验证。':'';
  if(page===5){selectExperiment(0);return;}
  setting.value=1;
  elapsed=0;
  document.querySelector('#parameter').textContent=chapter[2];
  document.querySelector('#note').textContent=chapter[4];
  positionLab();
}
function flip(target){
  if(turning || target===page || target<0 || target>=chapters.length)return;
  turning=true;
  stopLab();
  form.inert=lab.inert=true;
  slider.disabled=true;
  soundEffect();
  const start=performance.now();
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:880;
  function tick(now){
    const t=duration?Math.min(1,(now-start)/duration):1;
    book.turn(page,target,t*t*(3-2*t));
    if(t<1){requestAnimationFrame(tick);return;}
    page=target;
    turning=false;
    slider.disabled=form.inert=lab.inert=false;
    showPage();
  }
  requestAnimationFrame(tick);
}
document.querySelector('#prev').onclick=()=>flip(page-1);
document.querySelector('#next').onclick=()=>flip(page+1);
canvas.addEventListener('bookturn',event=>flip(page+event.detail));
slider.onchange=()=>flip(Number(slider.value));
let audioContext,musicLoop;
function tone(hz,duration,volume){
  const osc=audioContext.createOscillator(),gain=audioContext.createGain();
  const now=audioContext.currentTime;
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(volume,now+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(gain).connect(audioContext.destination);
  osc.start();osc.stop(now+duration);
}
function soundEffect(){
  if(document.querySelector('#sfx').getAttribute('aria-pressed')==='true') tone(530,.16,.045);
}
for(const id of ['music','sfx']){
  const button=document.getElementById(id);
  button.onclick=async()=>{
    audioContext??=new AudioContext();
    await audioContext.resume();
    const enabled=button.getAttribute('aria-pressed')==='false';
    button.setAttribute('aria-pressed',String(enabled));
    if(id==='sfx'){soundEffect();return;}
    clearInterval(musicLoop);
    if(enabled){
      let beat=0;
      const notes=[196,246.94,293.66,246.94,220,261.63,329.63,261.63];
      const chime=()=>tone(notes[beat++%notes.length],.85,.035);
      chime();
      musicLoop=setInterval(chime,900);
    }
  };
}
book.turn(page,page,1);
showPage();
// The opening demonstration is optional; explicit playback always shows the travel.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  selectExperiment(0,true);
}
