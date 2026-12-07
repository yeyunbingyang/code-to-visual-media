import {downloadSvg, readJson, showStatus, svgDocument, svgElement} from './lab.js';

const roughness = document.querySelector('#roughness');
const seed = document.querySelector('#seed');
const diagram = document.querySelector('#diagram');
const exportButton = document.querySelector('#svg');
const boxWidth = 156;
const boxHeight = 54;

function seededRandom(initialSeed) {
  let state = initialSeed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function boxPath({x, y}, bend) {
  const right = x + boxWidth;
  const bottom = y + boxHeight;
  const middleX = (x + right) / 2;
  const middleY = (y + bottom) / 2;
  return [
    'M', x, y,
    'Q', middleX, y + bend(), right, y,
    'Q', right + bend(), middleY, right, bottom,
    'Q', middleX, bottom + bend(), x, bottom,
    'Q', x + bend(), middleY, x, y, 'Z'
  ].join(' ');
}

function edgePath(from, to, bend) {
  if (from.x === to.x) {
    const x = from.x + boxWidth / 2;
    const down = from.y < to.y;
    const start = from.y + (down ? boxHeight : 0);
    const end = to.y + (down ? 0 : boxHeight);
    return ['M', x, start, 'Q', x + bend(), (start + end) / 2, x, end].join(' ');
  }
  const right = from.x < to.x;
  const start = {x: from.x + (right ? boxWidth : 0), y: from.y + boxHeight / 2};
  const end = {x: to.x + (right ? 0 : boxWidth), y: to.y + boxHeight / 2};
  const middleX = (start.x + end.x) / 2;
  return ['M', start.x, start.y, 'C', middleX, start.y + bend(), middleX, end.y + bend(), end.x, end.y].join(' ');
}

function draw(workflow, amount, initialSeed) {
  const svg = svgDocument(700, 278, '定义图形数据，布置节点，渲染 SVG，最后检查与导出');
  const random = seededRandom(initialSeed);
  const bend = () => Math.round((random() * 2 - 1) * amount * 10) / 10;
  const nodes = new Map(workflow.nodes.map(node => [
    node.id, {...node, x: 36 + node.column * 234, y: 28 + node.row * 84}
  ]));
  const defs = svgElement('defs');
  const arrow = svgElement('marker', {id: 'arrow', viewBox: '0 0 10 10', markerWidth: 8, markerHeight: 8, refX: 10, refY: 5, orient: 'auto'});
  arrow.append(svgElement('path', {d: 'M 1 1 L 10 5 L 1 9', fill: 'none', stroke: '#245a52', 'stroke-width': 1.4}));
  defs.append(arrow);
  svg.append(defs, svgElement('rect', {width: '100%', height: '100%', fill: '#fffaf0'}));

  for (const {from, to} of workflow.edges) {
    svg.append(svgElement('path', {
      d: edgePath(nodes.get(from), nodes.get(to), bend),
      stroke: '#245a52', fill: 'none', 'stroke-width': 2, 'marker-end': 'url(#arrow)'
    }));
  }
  for (const node of nodes.values()) {
    svg.append(svgElement('path', {
      d: boxPath(node, bend), fill: '#e6eee2', stroke: '#245a52', 'stroke-width': 2
    }));
    if (amount > 0) {
      svg.append(svgElement('path', {
        d: boxPath(node, bend), fill: 'none', stroke: '#245a52', 'stroke-width': 1, opacity: .42
      }));
    }
    svg.append(svgElement('text', {
      x: node.x + boxWidth / 2, y: node.y + boxHeight / 2 + 6,
      'text-anchor': 'middle', fill: '#203639',
      'font-family': 'Microsoft YaHei UI, PingFang SC, sans-serif', 'font-size': 18
    }, node.label));
  }
  return svg;
}

try {
  const workflow = await readJson('./workflow.json');
  let current;
  function render() {
    document.querySelector('#roughness-value').value = roughness.value;
    if (!seed.validity.valid) {
      exportButton.disabled = true;
      showStatus('请输入 0 至 4294967295 的整数种子。', true);
      return;
    }
    current = draw(workflow, Number(roughness.value), seed.valueAsNumber);
    diagram.replaceChildren(current);
    exportButton.disabled = false;
    showStatus(workflow.nodes.length + ' 个节点 · ' + workflow.edges.length + ' 条连线');
  }
  render();
  diagram.closest('figure').hidden = false;
  roughness.addEventListener('input', render);
  seed.addEventListener('input', render);
  exportButton.addEventListener('click', () => downloadSvg(current, 'drawing-workflow.svg'));
} catch (error) {
  showStatus('流程图载入失败。' + error.message, true);
}
