/* Spatial Canvas Engine · V8.5.1 Specialized Component Renderers
 * Renders semantic component kinds into reusable Three.js card objects.
 */
(function (global) {
  'use strict';

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, r);
    else {
      ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y); ctx.quadraticCurveTo(x + width, y, x + width, y + r);
      ctx.lineTo(x + width, y + height - r); ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      ctx.lineTo(x + r, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.closePath();
  }

  function wrapText(ctx, value, x, y, maxWidth, lineHeight, maxLines) {
    const source = String(value || '');
    const cjk = /[\u4e00-\u9fff]/.test(source);
    const tokens = cjk ? Array.from(source) : source.split(/\s+/);
    const lines = [];
    let line = '';
    tokens.forEach(function (token) {
      const next = line ? (cjk ? line + token : line + ' ' + token) : token;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = token;
      } else line = next;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines || 3).forEach(function (text, index) {
      ctx.fillText(text, x, y + index * lineHeight, maxWidth);
    });
  }

  function drawFrame(ctx, canvas, style) {
    ctx.fillStyle = style.background || '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = style.accent || '#218F80';
    ctx.fillRect(0, 0, 14, canvas.height);
    ctx.strokeStyle = style.border || '#D7E4DE';
    ctx.lineWidth = 3;
    roundRect(ctx, 12, 12, canvas.width - 24, canvas.height - 24, 22);
    ctx.stroke();
  }

  function drawMetric(ctx, node, accent) {
    const c = node.content || {};
    ctx.fillStyle = '#748780'; ctx.font = '700 25px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '关键指标'), 52, 76, 820);
    ctx.fillStyle = accent; ctx.font = '800 78px "Segoe UI","Microsoft YaHei",sans-serif';
    const value = String(c.value === undefined ? '--' : c.value);
    ctx.fillText(value, 52, 218, 690);
    ctx.fillStyle = '#60746D'; ctx.font = '700 32px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(c.unit || ''), Math.min(740, 70 + ctx.measureText(value).width), 218, 170);
    ctx.fillStyle = '#71847C'; ctx.font = '25px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, c.description || c.trend || '', 52, 330, 820, 36, 2);
    if (c.trend) {
      ctx.fillStyle = accent; ctx.font = '700 22px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(c.trend), 52, 390, 820);
    }
  }

  function drawComparison(ctx, node, accent) {
    const c = node.content || {};
    ctx.fillStyle = '#748780'; ctx.font = '700 24px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(c.status || 'COMPARISON'), 52, 65, 820);
    ctx.fillStyle = '#193B36'; ctx.font = '800 40px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '对比对象'), 52, 125, 820);
    ctx.fillStyle = accent; ctx.font = '800 68px "Segoe UI","Microsoft YaHei",sans-serif';
    const value = String(c.value === undefined ? '--' : c.value);
    ctx.fillText(value, 52, 230, 570);
    ctx.fillStyle = '#60746D'; ctx.font = '700 28px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(c.unit || ''), Math.min(700, 70 + ctx.measureText(value).width), 230, 150);
    ctx.fillStyle = '#536A63'; ctx.font = '25px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, c.description || node.description || '', 52, 295, 820, 34, 2);
    (c.metrics || []).slice(0, 3).forEach(function (item, index) {
      const x = 52 + index * 275;
      ctx.fillStyle = '#EAF2EE'; roundRect(ctx, x, 365, 245, 48, 12); ctx.fill();
      ctx.fillStyle = '#36564D'; ctx.font = '700 20px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(item), x + 12, 390, 220);
    });
  }

  function drawCode(ctx, node) {
    const c = node.content || {};
    const lines = String(c.code || c.text || c.prompt || '// 在此展示代码或 Prompt').split(String.fromCharCode(10));
    ctx.fillStyle = '#17252B'; roundRect(ctx, 18, 18, 924, 404, 20); ctx.fill();
    ctx.fillStyle = '#E8F1EE'; ctx.font = '700 24px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(c.language || 'CODE').toUpperCase() + ' / ' + String(node.title || '代码片段'), 48, 62, 840);
    ['#E46B64', '#E5B85C', '#55B89B'].forEach(function (color, index) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(62 + index * 25, 100, 6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.font = '22px Consolas,"Courier New",monospace';
    lines.slice(0, 10).forEach(function (line, index) {
      ctx.fillStyle = '#83C9B6'; ctx.fillText(String(index + 1).padStart(2, '0'), 48, 145 + index * 27, 36);
      ctx.fillStyle = index % 3 === 0 ? '#E6C37A' : '#D7E6E1';
      ctx.fillText(line, 100, 145 + index * 27, 790);
    });
  }

  function drawTable(ctx, node) {
    const c = node.content || {};
    const headers = c.headers || ['项目', '说明', '状态'];
    const rows = c.rows || [['输入', '准备资料', '完成'], ['处理', '执行流程', '进行中'], ['输出', '生成结果', '待确认']];
    const cols = Math.max(1, headers.length), left = 42, top = 104, width = 876;
    const rowH = Math.min(64, 270 / Math.max(1, rows.length + 1)), colW = width / cols;
    ctx.fillStyle = '#193B36'; ctx.font = '800 39px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '数据表格'), 48, 62, 850);
    for (let r = 0; r <= rows.length; r++) {
      for (let col = 0; col < cols; col++) {
        const x = left + col * colW, y = top + r * rowH;
        ctx.fillStyle = r === 0 ? '#E5F1EC' : (r % 2 === 0 ? '#F7FAF8' : '#FFFFFF');
        ctx.fillRect(x, y, colW, rowH);
        ctx.strokeStyle = '#D7E4DE'; ctx.strokeRect(x, y, colW, rowH);
        ctx.fillStyle = r === 0 ? '#24574C' : '#486159';
        ctx.font = r === 0 ? '700 22px "Segoe UI","Microsoft YaHei",sans-serif' : '22px "Segoe UI","Microsoft YaHei",sans-serif';
        const value = r === 0 ? headers[col] : ((rows[r - 1] || [])[col] === undefined ? '' : (rows[r - 1] || [])[col]);
        ctx.fillText(String(value), x + 12, y + rowH / 2, colW - 24);
      }
    }
  }

  function drawChart(ctx, node, accent) {
    const c = node.content || {}, raw = c.data || c.values || [42, 58, 51, 76, 68, 92];
    const values = raw.map(function (item) {
      return Number(typeof item === 'object' ? (item.value === undefined ? item.y : item.value) : item) || 0;
    });
    const labels = raw.map(function (item, index) {
      return String((typeof item === 'object' && item.label) || ((c.labels || [])[index]) || index + 1);
    });
    const max = Math.max(1, ...values), left = 90, top = 118, plotW = 790, plotH = 235, bottom = top + plotH;
    ctx.fillStyle = '#193B36'; ctx.font = '800 38px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '数据趋势'), 48, 65, 850);
    for (let i = 0; i < 4; i++) {
      const y = top + i * plotH / 3;
      ctx.strokeStyle = '#E3ECE8'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(left, y); ctx.lineTo(left + plotW, y); ctx.stroke();
    }
    if (c.chartType === 'line') {
      ctx.strokeStyle = accent; ctx.lineWidth = 7; ctx.beginPath();
      values.forEach(function (value, index) {
        const x = left + (values.length <= 1 ? 0 : index * plotW / (values.length - 1));
        const y = bottom - value / max * plotH;
        if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      values.forEach(function (value, index) {
        const x = left + (values.length <= 1 ? 0 : index * plotW / (values.length - 1));
        const y = bottom - value / max * plotH;
        ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      const step = plotW / Math.max(1, values.length), barW = Math.min(76, step * 0.62);
      values.forEach(function (value, index) {
        const h = value / max * plotH, x = left + index * step + (step - barW) / 2, y = bottom - h;
        ctx.fillStyle = accent; roundRect(ctx, x, y, barW, h, 10); ctx.fill();
      });
    }
    ctx.fillStyle = '#71847C'; ctx.font = '20px "Segoe UI","Microsoft YaHei",sans-serif';
    labels.forEach(function (label, index) {
      const step = plotW / Math.max(1, labels.length), x = left + index * step + step / 2;
      ctx.textAlign = 'center'; ctx.fillText(label, x, bottom + 34, step);
    });
    ctx.textAlign = 'left';
  }

  function drawWaveform(ctx, node, accent) {
    const c = node.content || {}, samples = Array.isArray(c.samples) ? c.samples : [];
    ctx.fillStyle = '#193B36'; ctx.font = '800 38px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '音频波形'), 48, 68, 850);
    ctx.strokeStyle = '#E5EEEA'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(48, 240); ctx.lineTo(912, 240); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.beginPath();
    const count = Math.max(64, samples.length || 128);
    for (let i = 0; i < count; i++) {
      const value = samples.length ? samples[i] : Math.sin(i * 0.31) * 0.52 + Math.sin(i * 0.073) * 0.25;
      const x = 48 + i / (count - 1) * 864;
      const y = 240 - Math.max(-1, Math.min(1, Number(value) || 0)) * 132;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#71847C'; ctx.font = '22px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(c.caption || 'AMPLITUDE / TIME'), 48, 355, 820);
  }

  function drawMedia(ctx, node, accent) {
    const c = node.content || {};
    ctx.fillStyle = '#193B36'; ctx.font = '800 36px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '媒体资料'), 48, 60, 850);
    ctx.fillStyle = '#EAF2EE'; roundRect(ctx, 40, 88, 880, 250, 18); ctx.fill();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(480, 213, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath();
    ctx.moveTo(470, 190); ctx.lineTo(470, 236); ctx.lineTo(506, 213); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#60746D'; ctx.font = '23px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, c.caption || c.text || c.description || node.description || '媒体内容 / 视觉资料', 48, 380, 850, 32, 2);
  }

  function drawTimeline(ctx, node, accent) {
    const c = node.content || {};
    ctx.fillStyle = '#193B36'; ctx.font = '800 36px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '时间节点'), 48, 78, 850);
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.beginPath();
    ctx.moveTo(80, 225); ctx.lineTo(880, 225); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(480, 225, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#60746D'; ctx.font = '700 24px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(c.date || c.time || 'EVENT'), 48, 300, 840);
    ctx.fillStyle = '#304B45'; ctx.font = '26px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, c.description || c.text || node.description || '', 48, 350, 840, 34, 2);
  }

  function drawProgress(ctx, node, accent) {
    const c = node.content || {}, value = Math.max(0, Math.min(100, Number(c.value) || 0));
    ctx.fillStyle = '#193B36'; ctx.font = '800 38px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || '进度'), 48, 92, 850);
    ctx.fillStyle = accent; ctx.font = '800 64px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(value + '%', 48, 210, 360);
    ctx.fillStyle = '#E7EFEB'; roundRect(ctx, 48, 270, 860, 34, 17); ctx.fill();
    ctx.fillStyle = accent; roundRect(ctx, 48, 270, 860 * value / 100, 34, 17); ctx.fill();
    ctx.fillStyle = '#71847C'; ctx.font = '23px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, c.description || '', 48, 365, 850, 32, 2);
  }

  function renderAssemblyPart(context) {
    const THREE = context.THREE, node = context.node, content = node.content || {}, style = node.style || {};
    const fallback = [Math.max(0.35, context.size.width * 0.72), 0.52, Math.max(0.35, context.size.depth * 0.72)];
    const dimensions = Array.isArray(content.dimensions) && content.dimensions.length === 3 ? content.dimensions : fallback;
    const width = Math.max(0.08, Number(dimensions[0]) || fallback[0]);
    const height = Math.max(0.08, Number(dimensions[1]) || fallback[1]);
    const depth = Math.max(0.08, Number(dimensions[2]) || fallback[2]);
    const shape = content.shape || 'box';
    let geometry;
    if (shape === 'cylinder') geometry = new THREE.CylinderGeometry(width / 2, width / 2, height, 32);
    else if (shape === 'sphere') geometry = new THREE.SphereGeometry(Math.max(width, height, depth) / 2, 24, 18);
    else if (shape === 'cone') geometry = new THREE.ConeGeometry(width / 2, height, 32);
    else if (shape === 'torus') geometry = new THREE.TorusGeometry(width / 2, Math.max(0.04, height / 2), 14, 36);
    else geometry = new THREE.BoxGeometry(width, height, depth);

    const color = content.color || style.color || style.accent || '#218F80';
    const material = new THREE.MeshStandardMaterial({
      color: color,
      roughness: Number.isFinite(content.roughness) ? content.roughness : 0.42,
      metalness: Number.isFinite(content.metalness) ? content.metalness : 0.28
    });
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (THREE.EdgesGeometry && THREE.LineSegments && THREE.LineBasicMaterial) {
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({ color: style.edgeColor || 0x173B35, transparent: true, opacity: 0.42 })
      );
      group.add(edges);
    }
    if (Array.isArray(content.explodeOffset) && content.explodeOffset.length === 3) {
      group.userData.explodeOffset = new THREE.Vector3(content.explodeOffset[0], content.explodeOffset[1], content.explodeOffset[2]);
    }
    group.userData.isAssemblyPart = true;
    group.userData.assemblyShape = shape;
    group.userData.assemblyLabel = node.title || node.id;
    return group;
  }

  function renderCanvasComponent(context) {
    const THREE = context.THREE, node = context.node, size = context.size;
    const style = node.style || {}, content = node.content || {}, kind = node.kind;
    const accent = style.accent || '#218F80';
    const canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 440;
    const ctx = canvas.getContext('2d');
    drawFrame(ctx, canvas, style);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';

    if (kind === 'metric-card') drawMetric(ctx, node, accent);
    else if (kind === 'comparison-card') drawComparison(ctx, node, accent);
    else if (kind === 'code-window' || kind === 'prompt-card') drawCode(ctx, node);
    else if (kind === 'table' || kind === 'matrix') drawTable(ctx, node);
    else if (kind === 'chart') drawChart(ctx, node, accent);
    else if (kind === 'waveform') drawWaveform(ctx, node, accent);
    else if (kind === 'image' || kind === 'video-frame' || kind === 'media-card' || kind === 'document-card') drawMedia(ctx, node, accent);
    else if (kind === 'timeline-node') drawTimeline(ctx, node, accent);
    else if (kind === 'progress') drawProgress(ctx, node, accent);
    else if (kind === 'badge') {
      ctx.fillStyle = accent; roundRect(ctx, 42, 150, 876, 140, 26); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 48px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(content.text || node.title || '标签'), 480, 220, 820); ctx.textAlign = 'left';
    } else if (kind === 'step-card') {
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(96, 110, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 30px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(content.number || '01'), 96, 110); ctx.textAlign = 'left';
      ctx.fillStyle = '#193B36'; ctx.font = '800 40px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(node.title || '步骤'), 164, 116, 700);
      ctx.fillStyle = '#536A63'; ctx.font = '27px "Segoe UI","Microsoft YaHei",sans-serif';
      wrapText(ctx, content.text || node.description || '', 58, 240, 830, 38, 3);
      if (content.status) {
        ctx.fillStyle = accent; ctx.font = '700 22px "Segoe UI","Microsoft YaHei",sans-serif';
        ctx.fillText(String(content.status), 58, 380, 820);
      }
    } else if (kind === 'callout') {
      ctx.fillStyle = accent; ctx.fillRect(14, 14, 12, 412);
      ctx.fillStyle = '#193B36'; ctx.font = '800 38px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(node.title || '重点提示'), 54, 104, 840);
      ctx.fillStyle = '#405C54'; ctx.font = '30px "Segoe UI","Microsoft YaHei",sans-serif';
      wrapText(ctx, content.text || content.description || node.description || '', 54, 205, 840, 42, 4);
    } else if (kind === 'heading') {
      ctx.fillStyle = '#748780'; ctx.font = '700 24px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(content.eyebrow || 'SECTION'), 52, 100, 820);
      ctx.fillStyle = style.textColor || '#193B36'; ctx.font = '800 62px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(node.title || content.text || '标题'), 52, 235, 840);
    } else {
      ctx.fillStyle = '#748780'; ctx.font = '700 25px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(kind || 'component').toUpperCase().replace(/-/g, ' '), 58, 64, 820);
      ctx.fillStyle = style.textColor || '#193B36'; ctx.font = '800 43px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(node.title || content.title || kind || '内容组件'), 58, 132, 820);
      const main = content.value !== undefined ? String(content.value) + (content.unit ? ' ' + content.unit : '') :
        (content.text || content.caption || content.description || node.description || '');
      ctx.fillStyle = '#304B45'; ctx.font = '750 32px "Segoe UI","Microsoft YaHei",sans-serif';
      wrapText(ctx, main, 58, 226, 820, 48, 2);
      if (content.description || node.description) {
        ctx.fillStyle = '#71847C'; ctx.font = '25px "Segoe UI","Microsoft YaHei",sans-serif';
        wrapText(ctx, content.description || node.description, 58, 340, 820, 36, 2);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (context.renderer && context.renderer.capabilities) {
      texture.anisotropy = context.renderer.capabilities.getMaxAnisotropy();
    }
    const imageUrl = content.src || content.imageUrl || content.thumbnail;
    if ((kind === 'image' || kind === 'media-card' || kind === 'video-frame') && imageUrl && global.Image) {
      const image = new global.Image();
      image.crossOrigin = 'anonymous';
      image.onload = function () {
        try {
          const box = { x: 52, y: 98, w: 856, h: 238 };
          const scale = Math.max(box.w / image.width, box.h / image.height);
          const w = image.width * scale, h = image.height * scale;
          ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
          ctx.drawImage(image, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
          ctx.restore();
          ctx.fillStyle = 'rgba(20,35,32,.72)'; ctx.fillRect(box.x, box.y + box.h - 48, box.w, 48);
          ctx.fillStyle = '#FFFFFF'; ctx.font = '700 21px "Segoe UI","Microsoft YaHei",sans-serif';
          ctx.fillText(String(content.alt || content.caption || node.title || 'MEDIA'), box.x + 14, box.y + box.h - 23, box.w - 28);
          texture.needsUpdate = true;
        } catch (error) { /* retain the placeholder if a remote image cannot be drawn */ }
      };
      image.onerror = function () { /* retain the placeholder if the remote image is unavailable */ };
      image.src = imageUrl;
    }

    const group = new THREE.Group();
    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(size.width, 0.105, size.depth),
      new THREE.MeshStandardMaterial({
        color: style.background || 0xffffff,
        roughness: style.surface === 'metal' ? 0.35 : 0.72,
        metalness: style.surface === 'metal' ? 0.18 : 0.02
      })
    );
    surface.castShadow = true; surface.receiveShadow = true; group.add(surface);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.2, size.width - 0.1), Math.max(0.2, size.depth - 0.1)),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true, depthWrite: false })
    );
    face.rotation.x = -Math.PI / 2; face.position.y = 0.054; group.add(face);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(size.width, 0.105, size.depth)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 })
    );
    group.add(edges);
    return group;
  }

  const renderers = {};
  [
    'heading','text','callout','annotation','badge','legend','image','video-frame',
    'media-card','document-card','code-window','prompt-card','table','matrix',
    'metric-card','comparison-card','chart','progress','waveform','timeline-node',
    'step-card','input-output','status-node','geometry','device','character',
    'document-stack','assembly-part'
  ].forEach(function (kind) { renderers[kind] = renderCanvasComponent; });

  renderers['assembly-part'] = renderAssemblyPart;

  global.SpatialPanelRenderers = {
    version: '8.5.2',
    renderers: renderers,
    render: renderCanvasComponent,
    kinds: function () { return Object.keys(renderers); }
  };
})(window);
