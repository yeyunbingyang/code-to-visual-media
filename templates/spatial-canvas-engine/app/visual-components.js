const VisualComponents = (() => {
  'use strict';

  const escape = value => String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const bounded = value => Math.max(0, Math.min(1, value));
  const svg = (body, label) =>
    '<svg viewBox="0 0 720 280" role="img" aria-label="' + escape(label) + '">' + body + '</svg>';
  const text = (x, y, value, extra = '') =>
    '<text x="' + x + '" y="' + y + '" ' + extra + '>' + escape(value) + '</text>';

  function selectable(host, entries, draw, title) {
    const view = document.createElement('div');
    view.className = 'visual-component-view';
    const controls = document.createElement('div');
    controls.className = 'visual-options';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', title);
    let selection = 0;
    let frame;
    let last;
    const buttons = entries.map((entry, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = entry;
      button.onclick = () => {
        selection = index;
        update(frame);
      };
      controls.append(button);
      return button;
    });
    host.append(view, controls);
    function update(next) {
      frame = next;
      const html = draw(next, selection);
      if (last !== html) view.innerHTML = html;
      last = html;
      buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === selection)));
    }
    return update;
  }

  function adjustable(host, label, initial, draw) {
    const view = document.createElement('div');
    view.className = 'visual-component-view';
    const control = document.createElement('label');
    control.className = 'visual-slider';
    control.append(label);
    const input = document.createElement('input');
    input.type = 'range';
    input.value = initial;
    control.append(input);
    host.append(view, control);
    let frame;
    let last;
    function update(next) {
      frame = next;
      const html = draw(frame, Number(input.value) / 100);
      if (last !== html) view.innerHTML = html;
      last = html;
    }
    input.oninput = () => update(frame);
    return update;
  }

  function display(host, draw) {
    let last;
    return frame => {
      const html = draw(frame);
      if (html !== last) host.innerHTML = html;
      last = html;
    };
  }

  function panelMarkup(data, frame, selection) {
    const alternate = frame.effect === 'match-cut' && frame.progress >= .5;
    const detail = frame.effect === 'camera' && frame.stage === 2;
    return '<article class="visual-example visual-page' + (alternate ? ' is-alternate' : '') + '">' +
      '<h3>' + escape(alternate ? '结果核验' : data.title) + '</h3><p>' +
      escape(detail ? '处理模块对齐三个分支，汇聚前检查每路的到达状态。' : data.detail[selection]) +
      '</p><div class="visual-report">' + data.labels.map((label, index) =>
        '<span' + (index === 1 ? ' class="visual-landmark"' : '') + '>' + escape(label) + '</span>'
      ).join('') + '</div></article>';
  }

  function stackMarkup(data, frame, selection) {
    const { effect, progress, stage } = frame;
    const animated = ['layers', 'layered-scene'].includes(effect);
    const spread = animated ? bounded(progress * 2.5) : ['parallax', 'depth-blur'].includes(effect) ? .68 : selection;
    const active = effect === 'layers' && stage >= 3 ? 1 : -1;
    return '<div class="visual-stack">' + data.labels.map((label, index) => {
      const offset = (index - 1) * (26 + spread * 186);
      const parallax = effect === 'parallax' ? (progress - .5) * (index + 1) * 78 : 0;
      const blur = effect === 'depth-blur' && index !== 1 ? progress * 7 : 0;
      const opacity = effect === 'layered-scene' ? (stage >= index ? 1 : .12) : active >= 0 && index !== active ? .45 : 1;
      return '<article style="--x:' + (offset + parallax) + 'px;--y:' + ((index - 1) * (18 - spread * 18)) +
        'px;--blur:' + blur + 'px;--opacity:' + opacity + ';--active:' + (active === index ? 1.13 : 1) +
        '"><h3>' + escape(label) + '</h3><p>' + escape(data.detail[index]) + '</p></article>';
    }).join('') + '</div>';
  }

  function groupMarkup(data, selected) {
    return '<div class="visual-groups">' + data.labels.map((label, index) =>
      '<article' + (selected === index ? ' class="is-active"' : '') + '><h3>' + escape(label) +
      '</h3><p>' + escape(data.detail[index]) + '</p></article>'
    ).join('') + '</div>';
  }

  function stepsMarkup(data, selected, timeline) {
    return '<ol class="visual-steps' + (timeline ? ' visual-timeline' : '') + '">' +
      data.labels.map((label, index) => '<li' + (selected === index ? ' class="is-active"' : '') +
      '><span>' + (timeline ? (index * 400) + ' ms' : index + 1) + '</span><strong>' + escape(label) +
      '</strong><p>' + escape(data.detail[index]) + '</p></li>').join('') + '</ol>';
  }

  function branchMarkup(data, selected) {
    const chosen = selected === 0 ? 'M374 131L544 63' : 'M374 149L544 217';
    return svg('<path d="M150 140H239M374 131L544 63M374 149L544 217" class="visual-route"/>' +
      '<path d="' + chosen + '" class="visual-trace"/>' +
      '<rect x="30" y="112" width="120" height="56" rx="12" class="visual-node"/>' +
      text(90, 147, data.labels[0], 'text-anchor="middle"') +
      '<path d="M240 140L310 88L381 140L310 192Z" class="visual-node"/>' +
      text(310, 147, '齐备？', 'text-anchor="middle"') +
      '<rect x="540" y="35" width="145" height="56" rx="12" class="visual-node' + (selected === 0 ? ' active' : '') + '"/>' +
      text(612, 70, '通过', 'text-anchor="middle"') +
      '<rect x="540" y="190" width="145" height="56" rx="12" class="visual-node' + (selected === 1 ? ' active' : '') + '"/>' +
      text(612, 225, '复核', 'text-anchor="middle"'), '根据数据是否齐备选择通过或复核');
  }

  function networkMarkup(data, frame, selected) {
    const { effect, stage, progress } = frame;
    const diagram = [{ x: 106, y: 140, label: '输入' }, ...data.labels.map((label, index) => ({
      x: 354, y: 55 + index * 83, label
    })), { x: 611, y: 140, label: '汇聚' }];
    const loop = effect === 'loop';
    const routes = loop ? [[0, 1], [1, 4], [4, 0]] : [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4]];
    const updated = effect === 'flow' && stage === 3;
    const draw = effect === 'flow' ? (stage === 0 ? 0 : stage === 1 ? frame.stepProgress : 1) : 1;
    const routePoint = (a, b, fraction) => [a.x + (b.x - a.x) * fraction, a.y + (b.y - a.y) * fraction];
    const edges = routes.map(([start, end], index) => {
      const a = diagram[start], b = diagram[end];
      const closing = end === 0;
      const [x, y] = routePoint(a, b, draw);
      const line = closing ? 'M591 157 Q360 277 128 158' : 'M' + a.x + ' ' + a.y + 'L' + x + ' ' + y;
      const motion = ['direction-flow', 'loop', 'node-pulse', 'stream', 'flow'].includes(effect);
      const outgoing = index < 3;
      const transmission = effect === 'flow' ? bounded(outgoing ?
        (frame.stepProgress - index * .12) / .45 : (frame.stepProgress - .67) / .33) : progress;
      const phase = loop ? (progress * routes.length) % 1 : transmission;
      const moving = motion && (loop ? Math.floor(progress * routes.length) === index :
        effect === 'flow' ? (stage === 2 && (outgoing ? frame.stepProgress >= index * .12 && transmission < 1 : frame.stepProgress >= .67)) :
          index === selected || effect === 'stream' && index < 3);
      const [px, py] = closing ? [591 - phase * 463, 157 + 240 * phase * (1 - phase)] :
        routePoint(a, b, loop ? phase : .16 + phase * .68);
      const arrow = effect === 'direction-flow' || loop;
      const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      return '<path d="' + line + '" class="visual-route"/>' +
        (moving ? '<g transform="translate(' + px + ' ' + py + ')">' +
          (arrow ? '<path d="M-11 -8L11 0L-11 8Z" class="visual-signal" transform="rotate(' + angle + ')"/>' :
            '<circle r="8" class="visual-signal"/>' +
            (effect === 'stream' ? text(12, -8, data.samples[index] + ' 单位') : '')) + '</g>' : '');
    }).join('');
    const nodes = diagram.map((item, index) => {
      const focus = effect === 'flow' ? updated && index === 4 : index === selected + 1;
      const pulse = effect === 'node-pulse' && focus && progress >= .8;
      return '<g transform="translate(' + item.x + ' ' + item.y + ')">' +
        (pulse ? '<rect x="-67" y="-23" width="134" height="46" rx="23" class="visual-pulse" opacity="' +
          (1 - (progress - .8) * 4) + '" transform="scale(' + (1 + (progress - .8) * 1.5) + ')"/>' : '') +
        '<rect x="-67" y="-22" width="134" height="44" rx="22" class="' + (focus ? 'visual-node active' : 'visual-node') + '"/>' +
        text(0, 7, item.label, 'text-anchor="middle"') + '</g>';
    }).join('');
    return svg(edges + nodes, '输入经过三个分支后汇聚的节点网络');
  }

  function comparisonMarkup(data, frame, fraction) {
    const [before, after] = data.compare;
    const animated = frame.effect === 'compare';
    const reveal = !animated || frame.stage >= 1;
    const difference = before - after;
    return '<div class="visual-comparison' + (animated && frame.stage >= 2 ? ' is-emphasized' : '') +
      '" style="--split:' + (animated ? 50 : 25 + 50 * fraction) + '%">' +
      '<section><h3>调整前</h3>' + (reveal ? '<strong>' + before + ' ms</strong>' : '') + '</section>' +
      '<section><h3>调整后</h3>' + (reveal ? '<strong>' + after + ' ms</strong>' : '') + '</section></div>' +
      (animated && frame.stage === 3 ? '<p class="visual-conclusion">处理耗时减少 ' + difference + ' ms</p>' : '');
  }

  function waveformMarkup(data, frame, position, magnified) {
    const sample = frame.effect === 'magnifier' ? frame.progress : position;
    const values = data.samples.flatMap(value => [value / 100, -value / 135, value / 255]);
    const point = index => [66 + index * 24, 138 - values[index] * 83];
    const visible = frame.effect === 'wave' ? Math.max(2, Math.ceil(values.length * frame.progress)) : values.length;
    const points = values.slice(0, visible).map((_, index) => point(index).join(',')).join(' ');
    const index = Math.round(sample * (values.length - 1));
    const [x, y] = point(index);
    const detail = values.map((_, i) => point(i)).filter(([px]) => Math.abs(px - x) <= 65);
    const lens = magnified ? '<svg x="' + Math.min(526, Math.max(84, x - 58)) +
      '" y="10" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" class="visual-lens"/>' +
      '<polyline class="visual-trace" points="' + detail.filter(([px, py]) =>
        Math.hypot((px - x) * 1.65, (py - y) * 1.25) < 59
      ).map(([px, py]) => [64 + (px - x) * 1.65, 64 + (py - y) * 1.25].join(',')).join(' ') + '"/></svg>' : '';
    return svg('<path d="M64 38V224H634M64 138H634" class="visual-axis"/>' +
      text(20, 48, '+1') + text(26, 145, '0') + text(20, 219, '−1') + text(62, 254, '0 ms') +
      text(555, 254, '800 ms') + '<polyline points="' + points + '" class="visual-trace"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="6" class="visual-signal"/>' + lens +
      text(352, 272, '振幅 ' + values[index].toFixed(2), 'text-anchor="middle"'),
      magnified ? '带圆形局部放大的信号波形' : '带时间和振幅刻度的信号波形');
  }

  function gaugeMarkup(value) {
    const angle = (Math.max(0, Math.min(100, value)) / 100) * 180;
    return svg('<path d="M188 195A172 172 0 0 1 532 195" class="visual-gauge-track"/>' +
      '<path d="M188 195A172 172 0 0 1 532 195" pathLength="100" class="visual-gauge-value" stroke-dasharray="' +
      value + ' 100"/><path d="M360 195H220" class="visual-needle" transform="rotate(' + angle + ' 360 195)"/>' +
      '<circle cx="360" cy="195" r="9" class="visual-signal"/>' + text(174, 232, '0') + text(343, 38, '50') +
      text(514, 232, '100') + text(360, 262, value + '%', 'class="visual-chart-value" text-anchor="middle"'), '仪表百分比与刻度');
  }

  function dashboardMarkup(data, frame) {
    const { effect, progress, stage, stepProgress } = frame;
    const final = data.samples.at(-1);
    const samples = data.samples;
    const factor = effect === 'dashboard' ? (stage === 0 ? 0 : stage === 1 ? stepProgress : 1) : progress;
    const value = Math.round(final * factor);
    const left = 76, bottom = 221;
    const axes = '<path d="M69 41V221H653" class="visual-axis"/>' + text(20, 47, '100') +
      text(33, 225, '0') + text(69, 252, '样本 1') + text(560, 252, '样本 ' + samples.length);
    const bars = samples.map((reading, index) => {
      const h = reading * 1.65 * factor;
      return '<rect x="' + (left + index * 69) + '" y="' + (bottom - h) + '" width="44" height="' + h + '" rx="4" class="visual-bar"/>';
    }).join('');
    switch (effect) {
      case 'count': return '<div class="visual-number"><span>处理完成率</span><output>' + value + '%</output><span>最终样本 ' + final + '%</span></div>';
      case 'ring': return svg('<circle cx="360" cy="137" r="93" class="visual-gauge-track"/>' +
        '<circle cx="360" cy="137" r="93" pathLength="100" class="visual-gauge-value" transform="rotate(-90 360 137)" stroke-dasharray="' +
        value + ' 100"/>' + text(360, 152, value + '%', 'class="visual-chart-value" text-anchor="middle"'), '数值和环形进度同步');
      case 'line': {
        const points = samples.map((reading, index) => [left + index * 76, bottom - reading * 1.65]);
        return svg(axes + '<polyline class="visual-trace" pathLength="100" stroke-dasharray="' + factor * 100 +
          ' 100" points="' + points.map(point => point.join(',')).join(' ') + '"/>', '按样本时间绘制的折线');
      }
      case 'heatmap': return '<div class="visual-heatmap">' + samples.map(reading => {
        const level = Math.round(reading * factor);
        return '<output style="--level:' + level + '%">' + level + '</output>';
      }).join('') + '<p>色阶 0–100，颜色越深表示数值越大</p></div>';
      case 'cards': return '<dl class="visual-data-cards"><div><dt>采样路数</dt><dd>3</dd></div><div><dt>完成率</dt><dd>' +
        value + '%</dd></div><div><dt>样本数量</dt><dd>' + samples.length + '</dd></div></dl>';
      case 'dashboard': {
        const gauge = stage < 2 ? 0 : stage === 2 ? Math.round(final * stepProgress) : final;
        return '<div class="visual-dashboard">' + svg(axes + bars, '样本柱高') + gaugeMarkup(gauge) + '</div>' +
          (stage === 3 ? '<p class="visual-conclusion">最终样本 ' + final + '%，共 ' + samples.length + ' 次采样</p>' :
            '<p class="visual-conclusion">输入样本 ' + samples.map(item => item + '%').join('　') + '</p>');
      }
      default: return svg(axes + bars, '样本数值柱状图');
    }
  }

  function emphasisMarkup(data, frame, selection) {
    const { effect, progress } = frame;
    const focus = effect && effect !== 'dim' ? Math.min(2, Math.floor(progress * 3)) : selection;
    const targetX = 130 + focus * 230;
    const movable = effect === 'spotlight' ? 130 + progress * 460 : targetX;
    let overlay = '';
    if (effect === 'dim' || effect === 'spotlight')
      overlay = '<path class="visual-dim" fill-rule="evenodd" d="M0 0H720V280H0Z M' + (movable - 98) +
        ' 70h196v142h-196z" style="opacity:' + (effect === 'dim' ? progress * .56 : .48) + '"/>';
    if (effect === 'focus-ring' || !effect && data.mode === 'spotlight')
      overlay = '<rect x="' + (targetX - 104 + progress * 6) + '" y="74" width="' + (208 - progress * 12) +
        '" height="132" rx="14" class="visual-focus-ring"/>';
    if (effect === 'highlight-sweep' && progress < 1)
      overlay = '<rect x="' + (45 + 579 * progress) + '" y="88" width="36" height="105" rx="8" class="visual-sweep"/>';
    if (effect === 'cursor') {
      const x = 62 + progress * 500;
      const y = progress < .56 ? 224 - progress * 165 : 132 + (progress - .56) * 76;
      overlay = '<g transform="translate(' + x + ' ' + y + ')">' +
        (progress >= .5 && progress < .64 ? '<circle r="22" class="visual-focus-ring"/>' : '') +
        '<path d="M0 0V31L8 23L15 35L21 31L15 20H27Z" class="visual-cursor"/></g>' +
        text(360, 245, progress < .5 ? '移动' : progress < .64 ? '点击' : '拖动', 'text-anchor="middle"');
    }
    if (data.mode === 'annotation' && (!effect || progress >= .3) || data.mode === 'marker') {
      overlay += '<path d="M' + targetX + ' 101L' + targetX + ' 56h43" class="visual-trace"/>' +
        '<circle cx="' + targetX + '" cy="101" r="6" class="visual-signal"/>' +
        text(targetX, 39, data.detail[focus], 'text-anchor="middle"');
    }
    const nodes = data.labels.map((label, index) => {
      const x = 48 + 230 * index;
      const drag = effect === 'cursor' && index === 1 && progress >= .64 ? (progress - .64) * 95 : 0;
      return '<g transform="translate(' + drag + ' 0)"><rect x="' + x +
        '" y="88" width="164" height="106" rx="12" class="visual-node"/>' +
        text(x + 82, 148, label, 'text-anchor="middle"') + '</g>';
    }).join('');
    return svg(nodes + overlay, '三个演示节点及当前强调目标');
  }

  function blockProjection(x, y, width, view, rise, rotation) {
    const angle = rotation * Math.PI / 180;
    const height = view === 'ground' ? .68 : .25;
    const center = x + width / 2;
    return (offsetX, depth, thickness = 0) => {
      const horizontal = offsetX * Math.cos(angle) - depth * Math.sin(angle);
      const vertical = offsetX * Math.sin(angle) + depth * Math.cos(angle);
      return [
        center + offsetX * (1 - rise) + rise * (horizontal + vertical * .35),
        y + 19.5 + depth * (1 - rise) + rise * (vertical * height + thickness - 22)
      ];
    };
  }

  function structureComponent(host, data, effect) {
    const view = document.createElement('div');
    view.className = 'visual-structure';
    host.append(view);
    const selection = [];
    const controls = document.createElement('div');
    controls.className = 'visual-options';
    let frame;
    let chosen = -1;
    const geometry = [{ x: 210, y: 112, width: 300, color: '#529c91' },
      { x: 235, y: 132, width: 250, color: '#e7aa66' },
      { x: 260, y: 152, width: 200, color: '#8885b4' }];
    data.labels.forEach((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => {
        chosen = chosen === index ? -1 : index;
        update(frame);
      };
      selection.push(button);
      controls.append(button);
    });
    host.append(controls);
    let last;
    function update(next) {
      frame = next;
      const { stage, progress, mode, rise } = next;
      let apart = chosen >= 0 ? .8 : effect ? progress : .58;
      if (effect === 'assembly') apart = [0, next.stepProgress, 1, 1 - next.stepProgress][stage];
      if (effect === 'explode') apart = 1 - Math.abs(progress * 2 - 1);
      if (['rotate', 'section', 'transform', 'orbit', 'dimensions'].includes(effect)) apart = 0;
      const pieces = geometry.map(({ x, y, width, color }, index) => {
        const layerApart = effect === 'assemble' ? 1 - bounded(progress * 3 - index) : apart;
        const yPos = y + (index - 1) * layerApart * 49;
        const scale = effect === 'transform' ? 1 + Math.sin(progress * Math.PI) * .34 : 1;
        const angle = effect === 'rotate' ? progress * 360 : 0;
        const half = width * scale / 2;
        const project = blockProjection(x, yPos, width, mode, rise, angle);
        const near = 19.5, far = -near;
        const polygon = (corners, fill) => '<polygon points="' + corners.map(point =>
          project(...point).join(',')).join(' ') + '" fill="' + fill + '" stroke="#314a43"/>';
        const back = angle > 90 && angle < 270;
        const edge = back ? far : near;
        const face = rise ? polygon([[-half, edge], [half, edge], [half, edge, 17], [-half, edge, 17]], '#46625b') : '';
        const section = effect === 'section' && progress >= .5 && index === 2;
        const cover = polygon([[-half, far], [half, far], [half, near], [-half, near]], section ? '#f2f8f4' : color);
        const cells = section ? [0, 1, 2, 3].map(cell => {
          const left = -half + 18 + cell * 42;
          return polygon([[left, -10], [left + 26, -10], [left + 26, 10], [left, 10]], '#8885b4');
        }).join('') : '';
        const solid = effect === 'assemble' && index > Math.floor(progress * 3) ? .48 : 1;
        const [dotX, dotY] = mode === 'bird' ?
          [360 + Math.cos(angle * Math.PI / 180) * 64, yPos + 20 + Math.sin(angle * Math.PI / 180) * 13] :
          project(64, 0);
        const [left, base] = project(-half, near);
        const [right] = project(half, near);
        return '<g opacity="' + (chosen >= 0 && chosen !== index ? .22 : solid) + '">' +
          face + cover + cells + (effect === 'rotate' && index === 2 ?
            '<circle cx="' + dotX + '" cy="' + dotY + '" r="6" class="visual-signal"/>' : '') +
          text(left - 16, yPos + 24, data.labels[index], 'text-anchor="end"') +
          (effect === 'dimensions' && index === 2 ? '<g opacity="' + progress + '"><path class="visual-trace" d="M' +
            left + ' ' + (base + 6) + 'v38m0 -13H' + right + 'm0 -25v38"/>' +
            text((left + right) / 2, base + 62, width / 2 + ' mm', 'text-anchor="middle"') + '</g>' : '') + '</g>';
      }).join('');
      const orbit = effect === 'orbit' ? '<ellipse cx="360" cy="144" rx="215" ry="83" class="visual-axis"/>' +
        [0, 1, 2].map(index => {
          const angle = (progress + index / 3) * Math.PI * 2;
          return '<circle cx="' + (360 + 215 * Math.cos(angle)) + '" cy="' + (144 + 83 * Math.sin(angle)) +
            '" r="9" class="visual-signal"/>';
        }).join('') : '';
      const html = svg(orbit + pieces, mode === 'bird' ? '模块二维结构图' : '由三层组成的抽象结构');
      if (html !== last) view.innerHTML = html;
      last = html;
      selection.forEach((button, index) => button.setAttribute('aria-pressed', String(index === chosen)));
    }
    return update;
  }

  function overview(host, data) {
    const map = document.createElement('ol');
    map.className = 'visual-map';
    map.setAttribute('aria-label', '课件主轴缩略图');
    data.destinations.forEach(({ id, label }) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => data.selectParent(id);
      li.append(button);
      map.append(li);
    });
    host.append(map);
    return () => {};
  }

  const registry = {
    panel: (host, data, effect) => effect ? display(host, frame => panelMarkup(data, frame, 1)) :
      selectable(host, data.labels, (frame, selected) => panelMarkup(data, frame, selected), '切换板面内容'),
    stack: (host, data, effect) => effect ? display(host, frame => stackMarkup(data, frame, 0)) :
      selectable(host, ['叠放', '展开'], (frame, selected) => stackMarkup(data, frame, selected), '卡片状态'),
    group: (host, data) => selectable(host, data.labels, (_, selected) => groupMarkup(data, selected), '选择分组'),
    marker: (host, data) => selectable(host, data.labels, (frame, selected) =>
      emphasisMarkup({ ...data, mode: 'marker' }, frame, selected), '选择锚点'),
    comparison: (host, data, effect) => effect ? display(host, frame => comparisonMarkup(data, frame, .5)) :
      adjustable(host, '对比位置', 50, (frame, fraction) => comparisonMarkup(data, frame, fraction)),
    steps: (host, data) => selectable(host, data.labels, (_, selected) => stepsMarkup(data, selected, false), '选择步骤'),
    timeline: (host, data) => selectable(host, ['0 ms', '400 ms', '800 ms'], (_, selected) =>
      stepsMarkup(data, selected, true), '定位时间点'),
    branch: (host, data) => selectable(host, ['通过路径', '复核路径'], (_, selected) =>
      branchMarkup(data, selected), '查看路径'),
    browser: (host, data) => selectable(host, ['演示概览', '运行结果'], (_, selected) =>
      '<article class="visual-example visual-browser"><header>本地演示 / ' + (selected ? '结果' : '概览') + '</header><h3>' +
      escape(data.title) + '</h3><p>' + escape(data.detail[selected]) + '</p></article>', '切换网页窗口'),
    gallery: (host, data) => selectable(host, data.images.map(([label]) => label), (_, selected) => {
      const [label, source] = data.images[selected];
      return '<figure class="visual-gallery"><img src="' + escape(source) + '" alt="' + escape(label) + '"/></figure>';
    }, '切换图片'),
    device: (host, data) => selectable(host, ['当前读数', '设备状态'], (_, selected) =>
      '<div class="visual-device"><strong>' + (selected ? '信号已就绪' : data.samples.at(-1) + '%') +
      '</strong><span>' + (selected ? '三个通道均在线' : escape(data.title)) + '</span></div>', '切换设备屏幕'),
    code: (host, data, effect) => {
      const markup = selected => '<pre class="visual-code">' + data.snippets.map((line, index) => '<code' +
        (index === selected ? ' class="is-active"' : '') + '>' + escape(line) + '</code>').join('') + '</pre>';
      return effect ? display(host, frame => markup(frame.stage - 1)) :
        selectable(host, data.labels, (_, selected) => markup(selected), '查看关键代码');
    },
    structure: structureComponent,
    gauge: (host, data, effect) => effect ? display(host, frame => gaugeMarkup(Math.round(data.samples.at(-1) * frame.progress))) :
      adjustable(host, '调节仪表输入', 50, (_, fraction) => gaugeMarkup(Math.round(fraction * 100))),
    network: (host, data, effect) => effect ? display(host, frame => networkMarkup(data, frame, 0)) :
      selectable(host, data.labels, (frame, selected) => networkMarkup(data, frame, selected), '查看节点'),
    waveform: (host, data, effect) => effect ? display(host, frame => waveformMarkup(data, frame, frame.progress, false)) :
      adjustable(host, '波形时间位置', 50, (frame, fraction) => waveformMarkup(data, frame, fraction, false)),
    magnifier: (host, data, effect) => effect ? display(host, frame => waveformMarkup(data, frame, frame.progress, true)) :
      adjustable(host, '移动放大取样窗', 50, (frame, fraction) => waveformMarkup(data, frame, fraction, true)),
    spotlight: (host, data, effect) => effect ? display(host, frame => emphasisMarkup(data, frame, 1)) :
      selectable(host, data.labels, (frame, selected) => emphasisMarkup({ ...data, mode: 'spotlight' }, frame, selected), '选择聚光目标'),
    overview,
    annotation: (host, data, effect) => effect ? display(host, frame => emphasisMarkup({ ...data, mode: 'annotation' }, frame, 1)) :
      selectable(host, data.labels, (frame, selected) => emphasisMarkup({ ...data, mode: 'annotation' }, frame, selected), '选择注释'),
    dashboard: (host, data) => display(host, frame => dashboardMarkup(data, frame))
  };

  return {
    mount(host, type, data, effect = '') {
      return registry[type](host, data, effect);
    }
  };
})();
