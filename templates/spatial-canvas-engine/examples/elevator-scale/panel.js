const experiments = [
  {name:'加速上升', acceleration:2, direction:'向上', prediction:'变大'},
  {name:'匀速上升', acceleration:0, direction:'为零', prediction:'不变'},
  {name:'减速上升', acceleration:-2, direction:'向下', prediction:'变小'}
];
const canvas = document.querySelector('canvas');
let updateBook;
try {
  updateBook = createBook(canvas);
} catch (error) {
  document.querySelector(".camera-tip").textContent = "三维场景需要支持 WebGL 的浏览器";
  console.error(error);
  updateBook = () => {};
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
const modes = choices('motions', experiments.map(item => item.name), selectExperiment);
const predictions = choices('answers', ['变大','不变','变小'], index => {
  resetReading();
  mark(predictions,index);
  prediction = predictions[index].textContent;
  run.disabled = false;
  statusText.textContent = '已记录预测，运行电梯查看示数。';
});
function resetReading() {
  cancelAnimationFrame(frame);
  lift = 0;
  force = 600;
  output.value = force+' N';
  updateBook(lift,force);
}
function selectExperiment(index) {
  active = index;
  resetReading();
  prediction = '';
  mark(modes,index);
  mark(predictions,-1);
  run.disabled = true;
  statusText.textContent = '乘客质量 60 kg，静止时示数 600 N。';
  document.querySelector('#count').textContent = '实验 0'+(index+1)+' / 03';
  document.querySelector('#prev').disabled = index === 0;
  document.querySelector('#next').disabled = index === experiments.length-1;
}
document.querySelector('#prev').onclick = () => selectExperiment(active-1);
document.querySelector('#next').onclick = () => selectExperiment(active+1);
form.onsubmit = event => {
  event.preventDefault();
  if (!prediction) return;
  cancelAnimationFrame(frame);
  const experiment = experiments[active];
  force = 60*(10+experiment.acceleration);
  output.value = force+' N';
  statusText.textContent = (prediction === experiment.prediction ? '预测正确。' : '再想一想。')+
    '加速度'+experiment.direction+'，N = 60 × (10 '+(experiment.acceleration<0?'−':'+')+' '+Math.abs(experiment.acceleration)+') = '+force+' N。';
  const start = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate(now) {
    const t = reduced ? 1 : Math.min(1,(now-start)/1700);
    if (experiment.acceleration > 0) lift = t*t;
    else if (experiment.acceleration < 0) lift = t*(2-t);
    else lift = t;
    updateBook(lift,force);
    if (t < 1) frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
};
new ResizeObserver(() => updateBook(lift,force)).observe(canvas);
selectExperiment(0);
