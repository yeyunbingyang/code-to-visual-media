const svgNamespace = 'http://www.w3.org/2000/svg';

export async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('无法读取图形数据（HTTP ' + response.status + '）。');
  }
  return response.json();
}

export function svgElement(name, attributes = {}, content = '') {
  const element = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  element.textContent = content;
  return element;
}

export function svgDocument(width, height, label) {
  return svgElement('svg', {
    viewBox: '0 0 ' + width + ' ' + height,
    width,
    height,
    role: 'img',
    'aria-label': label
  });
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function downloadSvg(element, filename) {
  const source = new XMLSerializer().serializeToString(element);
  download(new Blob([source], {type: 'image/svg+xml;charset=utf-8'}), filename);
}

export function showStatus(text, error = false) {
  const status = document.querySelector('#status');
  status.textContent = text;
  status.toggleAttribute('data-error', error);
}
