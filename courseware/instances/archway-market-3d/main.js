import { startMarket } from './scene3d.js';

const items = [
  { name: '铜叶', colors: ['#713d30', '#bd7847', '#f2b86c'], pixels: [
    '..........', '......ddd.', '....ddhhd.', '...dhhhd..', '..dhhhd...', '.dhhhd....',
    '.dhhd.....', '..dd......', '.d........', '..........',
  ] },
  { name: '空瓶', colors: ['#2c5960', '#69a8a3', '#d6f3d2'], pixels: [
    '..........', '...dddd...', '...dhhd...', '....hl....', '...dhld...', '..dhhldd..',
    '..dlhhhd..', '..dlhhhd..', '..dddddd..', '..........',
  ] },
  { name: '月桂', colors: ['#3e5d49', '#77a858', '#b5c876'], pixels: [
    '..........', '......ll..', '....dllh..', '..d.dlh...', '..hddh....', '..llhhd...',
    '...dhdhl..', '..d..lll..', '.d...hh...', '..........',
  ] },
  { name: '琥珀果', colors: ['#8e4932', '#d98b40', '#ffdb89'], pixels: [
    '..........', '.....d....', '...dddhl..', '..dhhhdd..', '.dhllhhhd.', '.dhlhhhhd.',
    '.dhhhhhhd.', '..dhhhhd..', '...dddd...', '..........',
  ] },
];
const stalls = [
  { name: '玻璃瓶铺', note: '「用铜叶换一个空瓶吧。隔壁药师正等着装露水。」' },
  { name: '月桂草药铺', note: '「正缺一个空瓶。拿这枝月桂去红篷底下，果商会喜欢。」' },
  { name: '红篷果摊', note: '「这是今年最后一枚琥珀果。用你的月桂来换吧。」' },
];

const byId = (id) => document.getElementById(id);
const trade = byId('trade');
const reset = byId('reset');
const stallControls = document.querySelectorAll('[data-stall]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let holding = 0;
let selected = 0;


function drawIcon(canvas, item) {
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, 16, 16);
  for (const [y, row] of item.pixels.entries()) {
    for (const [x, cell] of [...row].entries()) {
      const index = 'dhl'.indexOf(cell);
      if (index < 0) continue;
      context.fillStyle = item.colors[index];
      context.fillRect(x + 3, y + 3, 1, 1);
    }
  }
}

function update() {
  const stall = stalls[selected];
  const finished = holding === stalls.length;
  const available = holding === selected;
  const wanted = items[selected];
  const offered = items[selected + 1];
  for (const button of stallControls) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.stall) === selected));
  }
  byId('stall-name').textContent = stall.name;
  byId('stall-note').textContent = stall.note;
  byId('wanted-name').textContent = wanted.name;
  byId('offered-name').textContent = offered.name;
  byId('held-name').textContent = items[holding].name;
  drawIcon(byId('wanted-icon'), wanted);
  drawIcon(byId('offered-icon'), offered);
  drawIcon(byId('held-icon'), items[holding]);
  trade.disabled = !available;
  reset.disabled = holding === 0 && selected === 0;
  trade.textContent = available ? '交换' : holding > selected ? '已交换' : '缺少交换物';
  byId('trade-status').textContent = finished
    ? '已换到琥珀果，市集之旅完成。'
    : available ? (holding ? '上一次交换完成，手里有' + wanted.name + '。' : '')
      : holding > selected ? '这笔交换已经完成。' : '先去' + stalls[holding].name + '换取下一件物品。';
}

function select(index) {
  selected = index;
  update();
  window.dispatchEvent(new CustomEvent('market:stall', { detail: index }));
}
for (const button of stallControls) button.addEventListener('click', () => select(Number(button.dataset.stall)));
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const index = ['1', '2', '3'].indexOf(event.key);
  if (index !== -1) select(index);
});
trade.addEventListener('click', () => {
  if (holding !== selected) return;
  holding++;
  select(Math.min(holding, stalls.length - 1));
  (trade.disabled ? reset : trade).focus();
});
reset.addEventListener('click', () => {
  holding = 0;
  select(0);
  trade.focus();
});
update();


try {
  startMarket(byId('view'), reducedMotion);
  byId('load').hidden = true;
} catch (error) {
  byId('load').textContent = '无法启动三维渲染。交换手账仍可操作。';
  console.error(error);
}
