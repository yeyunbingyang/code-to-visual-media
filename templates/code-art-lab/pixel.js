import {download, downloadSvg, readJson, showStatus, svgDocument, svgElement} from './lab.js';

const bitmap = document.querySelector('#bitmap');
const comparison = document.querySelector('.comparison');
const zoom = document.querySelector('#zoom');
const pngButton = document.querySelector('#png');
const svgButton = document.querySelector('#svg');

function parsePixels({rows, palette}) {
  const width = Array.isArray(rows) && typeof rows[0] === 'string' ? rows[0].length : 0;
  if (!width || rows.some(row => typeof row !== 'string' || row.length !== width)) {
    throw new Error('像素矩阵必须至少有一行，且每行等宽。');
  }
  if (!palette || Object.entries(palette).some(
    ([key, color]) => key === '.' || key.length !== 1 || typeof color !== 'string' || !/^#[\da-f]{6}$/i.test(color)
  )) {
    throw new Error('调色板必须使用单字符和六位十六进制颜色，点号保留给透明像素。');
  }
  const pixels = [];
  for (const [y, row] of rows.entries()) {
    for (const [x, key] of row.split('').entries()) {
      if (key === '.') continue;
      if (!Object.hasOwn(palette, key)) {
        throw new Error('第 ' + (y + 1) + ' 行第 ' + (x + 1) + ' 列使用了未定义颜色「' + key + '」。');
      }
      pixels.push({x, y, color: palette[key]});
    }
  }
  return {width, height: rows.length, pixels};
}

try {
  const {width, height, pixels} = parsePixels(await readJson('./lighthouse.json'));
  bitmap.width = width;
  bitmap.height = height;
  const context = bitmap.getContext('2d');
  if (!context) throw new Error('浏览器无法创建 Canvas 2D 画布。');

  const vector = svgDocument(width, height, '夜色中的海岬灯塔像素画');
  vector.setAttribute('shape-rendering', 'crispEdges');
  for (const {x, y, color} of pixels) {
    context.fillStyle = color;
    context.fillRect(x, y, 1, 1);
    vector.append(svgElement('rect', {x, y, width: 1, height: 1, fill: color}));
  }
  document.querySelector('#vector').replaceChildren(vector);

  function updateZoom() {
    comparison.style.setProperty('--pixel-width', width * Number(zoom.value) + 'px');
    document.querySelector('#zoom-value').value = zoom.value + '×';
  }
  zoom.addEventListener('input', updateZoom);
  updateZoom();
  comparison.hidden = false;
  pngButton.disabled = false;
  svgButton.disabled = false;
  showStatus(width + ' × ' + height + ' 像素 · 棋盘底纹表示透明区域');

  pngButton.addEventListener('click', () => {
    bitmap.toBlob(blob => {
      if (blob) download(blob, 'lighthouse.png');
      else showStatus('无法导出 PNG，请重新载入页面后重试。', true);
    }, 'image/png');
  });
  svgButton.addEventListener('click', () => downloadSvg(vector, 'lighthouse.svg'));
} catch (error) {
  showStatus('像素画载入失败。' + error.message, true);
}
