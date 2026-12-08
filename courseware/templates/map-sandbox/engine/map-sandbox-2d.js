/* Map Sandbox · 2D Illustrated Map Sandtable Engine with Unified Bird / Ground / Front Views & Upright 3D Standees */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const VIEW_PRESETS = {
    bird: {
      elevation: 88,
      azimuth: 0,
      targetY: 0,
      distScale: 1.0,
      standeeOpen: 0,
      cardOpen: 0,
      label: '鸟瞰'
    },
    ground: {
      elevation: 45,
      azimuth: -8,
      targetY: 0.12,
      distScale: 0.94,
      standeeOpen: 1,
      cardOpen: 0,
      label: '地面'
    },
    front: {
      elevation: 11.5,
      azimuth: 0,
      targetY: 0.72,
      distScale: 0.34,
      standeeOpen: 1,
      cardOpen: 1,
      label: '平视'
    }
  };

  function createSvgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      node.setAttribute(k, String(v));
    }
    if (parent) parent.append(node);
    return node;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // Draw crisp illustrated cardstock artwork matching the 2D SVG landmark icons
  function makeLandmarkTexture(THREE, iconType, labelText, highlighted) {
    const w = 384;
    const h = 384;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Subtle paper cutout backing silhouette
    ctx.save();
    ctx.translate(w / 2, h - 54);

    if (iconType === 'gate' || iconType === 'city') {
      const s = iconType === 'city' ? 1.55 : 2.25;
      ctx.scale(s, s);
      // Warm cream cardstock cut halo
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = highlighted ? '#f7df9c' : '#f4ead2';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-56, 14); ctx.lineTo(-49, -15); ctx.lineTo(-41, -15);
      ctx.lineTo(-41, -27); ctx.lineTo(-48, -27); ctx.lineTo(-25, -39);
      ctx.lineTo(-26, -51); ctx.lineTo(-35, -49); ctx.lineTo(-12, -60);
      ctx.lineTo(4, -60); ctx.lineTo(33, -49); ctx.lineTo(22, -51);
      ctx.lineTo(22, -36); ctx.lineTo(47, -27); ctx.lineTo(39, -27);
      ctx.lineTo(39, -15); ctx.lineTo(46, -15); ctx.lineTo(56, 14);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#f4ead2';
      ctx.fill();

      // Base wall
      ctx.strokeStyle = '#633e25';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#ca904d';
      ctx.beginPath();
      ctx.moveTo(-56, 14); ctx.lineTo(-49, -15); ctx.lineTo(46, -15);
      ctx.lineTo(56, 14); ctx.lineTo(9, 14); ctx.lineTo(9, -4);
      ctx.lineTo(-8, -4); ctx.lineTo(-8, 14); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Lower hall
      ctx.fillStyle = '#9c4e29';
      ctx.fillRect(-41, -28, 80, 12);
      ctx.strokeRect(-41, -28, 80, 12);

      // Lower roof
      ctx.fillStyle = '#494239';
      ctx.beginPath();
      ctx.moveTo(-48, -27);
      ctx.quadraticCurveTo(-32, -26, -25, -39);
      ctx.lineTo(22, -39);
      ctx.quadraticCurveTo(29, -27, 47, -27);
      ctx.lineTo(39, -23);
      ctx.lineTo(-40, -23);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Upper pavilion
      ctx.fillStyle = '#b76d37';
      ctx.fillRect(-26, -51, 48, 15);
      ctx.strokeRect(-26, -51, 48, 15);

      // Upper roof
      ctx.fillStyle = '#504638';
      ctx.beginPath();
      ctx.moveTo(-35, -49);
      ctx.quadraticCurveTo(-19, -49, -12, -60);
      ctx.lineTo(4, -60);
      ctx.quadraticCurveTo(14, -48, 33, -49);
      ctx.lineTo(28, -45);
      ctx.lineTo(-28, -45);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Gold beams & pillars
      ctx.strokeStyle = '#ecc487';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, -20); ctx.lineTo(35, -20);
      ctx.moveTo(-22, -33); ctx.lineTo(19, -33);
      ctx.moveTo(-22, -40); ctx.lineTo(18, -40);
      ctx.stroke();

      ctx.strokeStyle = '#603823';
      ctx.lineWidth = 4;
      [-20, -7, 7, 21].forEach(px => {
        ctx.beginPath();
        ctx.moveTo(px, -23); ctx.lineTo(px, -15);
        ctx.stroke();
      });
    } else if (iconType === 'tent') {
      ctx.scale(2.8, 2.8);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = highlighted ? '#f7df9c' : '#f4ead2';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-26, -10);
      ctx.quadraticCurveTo(-26, -20, 0, -33);
      ctx.quadraticCurveTo(24, -21, 26, -10);
      ctx.lineTo(26, 13);
      ctx.quadraticCurveTo(4, 21, -26, 13);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#f4ead2';
      ctx.fill();

      ctx.strokeStyle = '#74422c';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#d99c51';
      ctx.beginPath();
      ctx.moveTo(-26, -10);
      ctx.quadraticCurveTo(-26, -20, 0, -33);
      ctx.quadraticCurveTo(24, -21, 26, -10);
      ctx.lineTo(26, 13);
      ctx.quadraticCurveTo(4, 21, -26, 13);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-26, -10);
      ctx.quadraticCurveTo(-2, -24, 26, -10);
      ctx.moveTo(-20, -15); ctx.lineTo(0, -30); ctx.lineTo(20, -15);
      ctx.stroke();

      ctx.fillStyle = '#99482c';
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.quadraticCurveTo(-1, 0, 26, -6);
      ctx.lineTo(26, 0);
      ctx.quadraticCurveTo(2, 7, -26, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#67432b';
      ctx.beginPath();
      ctx.moveTo(-6, 14); ctx.lineTo(-6, 2);
      ctx.quadraticCurveTo(0, -5, 6, 2);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-4, -32); ctx.lineTo(5, -32);
      ctx.stroke();
    } else {
      // Beacon tower with smoke plume
      ctx.scale(3.1, 3.1);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = highlighted ? '#f7df9c' : '#f4ead2';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-10, 7); ctx.lineTo(-6, -14); ctx.lineTo(-7, -14);
      ctx.lineTo(-7, -19); ctx.lineTo(8, -19); ctx.lineTo(8, -14);
      ctx.lineTo(7, -14); ctx.lineTo(12, 7); ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(97, 89, 76, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(-12, -27, -1, -33);
      ctx.quadraticCurveTo(10, -39, -2, -42);
      ctx.quadraticCurveTo(18, -36, 4, -29);
      ctx.quadraticCurveTo(-8, -23, 0, -20);
      ctx.fill();

      ctx.strokeStyle = '#775136';
      ctx.lineWidth = 1.6;
      ctx.fillStyle = '#c18d50';
      ctx.beginPath();
      ctx.moveTo(-10, 7); ctx.lineTo(-6, -14); ctx.lineTo(7, -14); ctx.lineTo(12, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#976440';
      ctx.fillRect(-7, -19, 15, 5);
      ctx.strokeRect(-7, -19, 15, 5);
    }
    ctx.restore();

    // Small nameplate pill at base of interactive landmarks
    if (labelText) {
      ctx.save();
      ctx.font = '700 28px "Noto Serif CJK SC", "Songti SC", "STSong", SimSun, serif';
      const tw = ctx.measureText(labelText).width;
      const pw = Math.max(96, tw + 34);
      const ph = 40;
      const px = (w - pw) / 2;
      const py = h - 44;

      ctx.fillStyle = highlighted ? '#8f432b' : 'rgba(250, 244, 229, 0.96)';
      ctx.strokeStyle = highlighted ? '#f2d39c' : '#8d7956';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = highlighted ? '#fffaf0' : '#3a2c1b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, w / 2, py + ph / 2 + 1);
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function makeShadowTexture(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(54, 39, 19, 0.45)');
    grad.addColorStop(0.6, 'rgba(54, 39, 19, 0.20)');
    grad.addColorStop(1, 'rgba(54, 39, 19, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    let current = '';
    for (const ch of text) {
      if (ctx.measureText(current + ch).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current += ch;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  // Draw crisp upright exhibition story card texture for Front view
  function paintStoryPlaque(canvas, act, siteName, citeText) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Warm museum parchment card with double ink border
    ctx.fillStyle = '#faf4e5';
    ctx.fillRect(0, 0, w, h);

    // Subtle top accent bar
    ctx.fillStyle = '#312b1c';
    ctx.fillRect(0, 0, w, 12);

    // Double border
    ctx.strokeStyle = '#c5b38c';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 24, w - 32, h - 40);
    ctx.strokeStyle = '#d8c9a8';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 34, w - 52, h - 60);

    // Red vermilion seal
    ctx.fillStyle = '#8f432b';
    ctx.fillRect(52, 58, 48, 48);
    ctx.fillStyle = '#fff9ee';
    ctx.font = '700 28px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('使', 76, 84);

    // Act kicker + site badge
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6d573b';
    ctx.font = '600 24px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    ctx.fillText(`${act.act}  ·  ${siteName}`, 118, 72);

    ctx.fillStyle = '#8f432b';
    ctx.font = '700 44px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    ctx.fillText(act.dates, 118, 120);

    // Event title
    ctx.fillStyle = '#2e2214';
    ctx.font = '700 36px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    ctx.fillText(act.event, 54, 188);

    // Hairline divider
    ctx.strokeStyle = '#d3c3a0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, 214);
    ctx.lineTo(w - 54, 214);
    ctx.stroke();

    // Description text (high-contrast crisp museum print)
    ctx.fillStyle = '#2d2214';
    ctx.font = '600 31px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    const descLines = wrapLines(ctx, act.desc, w - 104);
    descLines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line, 52, 260 + idx * 46);
    });

    // Classical quote box
    const qTop = 414;
    ctx.fillStyle = 'rgba(143, 67, 43, 0.10)';
    ctx.fillRect(52, qTop, w - 104, 108);
    ctx.fillStyle = '#8f432b';
    ctx.fillRect(52, qTop, 9, 108);

    ctx.fillStyle = '#261a0e';
    ctx.font = '700 32px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    const quoteLines = wrapLines(ctx, `「${act.quote}」`, w - 144);
    quoteLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, 78, qTop + 38 + idx * 44);
    });

    // Citation footer
    ctx.fillStyle = '#5c4b34';
    ctx.font = '600 22px "Noto Serif CJK SC", "Songti SC", SimSun, serif';
    ctx.fillText(citeText || '', 52, h - 50);
  }

  function createMapSandbox2D({
    container,
    THREE,
    data,
    assetBase = './instances/zhang-qian-westward/assets',
    onViewChange
  }) {
    if (!container || !data) return null;

    const vw = data.viewBox.width;
    const vh = data.viewBox.height;
    const cx0 = vw / 2;
    const cy0 = vh / 2;
    const boardWidth = data.board?.width || 18.4;
    const boardDepth = data.board?.depth || 14.6;
    const scaleX = boardWidth / vw;
    const scaleZ = boardDepth / vh;

    function mapToWorld(mx, my) {
      return { x: (mx - cx0) * scaleX, z: (my - cy0) * scaleZ };
    }

    const root = document.createElement('main');
    root.className = 'map2d-root';
    root.innerHTML = `
      <section class="map2d-map" aria-label="${data.mapAriaLabel || '路线地图'}">
        <div class="map2d-surface">
          <svg class="map2d-atlas" viewBox="0 0 ${vw} ${vh}" preserveAspectRatio="xMidYMid meet" aria-label="${data.atlasAriaLabel || data.title}">
            <defs>${data.svgDefsMarkup || ''}</defs>
            <g class="map2d-world">
              <image class="map2d-base-image" width="${vw}" height="${vh}" preserveAspectRatio="none" href="${assetBase}/${data.mapImage}"/>
              <g class="map2d-geo-names"></g>
              <g class="map2d-compass" fill="#554933"></g>
              <path class="map2d-road" d="${data.routePath}" fill="none" stroke="#882e1f" stroke-width="4" stroke-dasharray="7 5" opacity=".72"/>
              <g class="map2d-sites"></g>
              <g class="map2d-traveler" pointer-events="none" aria-label="${data.traveler.ariaLabel || '使者'}"></g>
            </g>
          </svg>
        </div>
        <header class="map2d-header">
          <small>${data.kicker || ''}</small>
          <h1>${data.title || ''}</h1>
        </header>
        <div class="map2d-bottom-dock">
          <div class="map2d-tools" role="group" aria-label="地图缩放与重置">
            <span class="map2d-view-pill" data-role="viewBadge">地面 · 45°</span>
            <button type="button" data-role="zoomOut" aria-label="缩小地图">−</button>
            <button type="button" data-role="zoomIn" aria-label="放大地图">＋</button>
            <button type="button" data-role="overview" title="回到全图总览（0）">全图</button>
          </div>
          <div class="map2d-timeline">
            <label for="map2dTimeRange">${data.timeline.label} <output data-role="year"></output></label>
            <input id="map2dTimeRange" data-role="time" type="range" min="${data.timeline.min}" max="${data.timeline.max}" value="${data.timeline.initialValue}" aria-label="${data.timeline.ariaLabel}">
            <div class="map2d-ticks"></div>
            <div class="map2d-note">${data.timeline.note || ''}</div>
          </div>
        </div>
      </section>
      <aside class="map2d-aside" aria-live="polite">
        <small data-role="act"></small>
        <h2 data-role="dates"></h2>
        <h3 data-role="event"></h3>
        <p data-role="desc"></p>
        <blockquote data-role="quote"></blockquote>
        <cite>${data.cite || ''}</cite>
        <div class="map2d-actions">
          <button type="button" data-role="prev">上一幕</button>
          <button type="button" data-role="next">下一幕</button>
        </div>
      </aside>
    `;

    container.innerHTML = '';
    container.appendChild(root);

    const q = sel => root.querySelector(sel);
    const stage = q('.map2d-map');
    const surface = q('.map2d-surface');
    const atlas = q('.map2d-atlas');
    const world = q('.map2d-world');
    const route = q('.map2d-road');
    const sitesLayer = q('.map2d-sites');
    const geoLayer = q('.map2d-geo-names');
    const compassLayer = q('.map2d-compass');
    const traveler = q('.map2d-traveler');

    const viewBadge = q('[data-role="viewBadge"]');
    const btnZoomOut = q('[data-role="zoomOut"]');
    const btnZoomIn = q('[data-role="zoomIn"]');
    const btnOverview = q('[data-role="overview"]');
    const timeInput = q('[data-role="time"]');
    const yearOut = q('[data-role="year"]');
    const ticksEl = q('.map2d-ticks');
    const actEl = q('[data-role="act"]');
    const datesEl = q('[data-role="dates"]');
    const eventEl = q('[data-role="event"]');
    const descEl = q('[data-role="desc"]');
    const quoteEl = q('[data-role="quote"]');
    const btnPrev = q('[data-role="prev"]');
    const btnNext = q('[data-role="next"]');

    // Populate geographic names
    (data.geoNames || []).forEach(g => {
      createSvgEl('text', { x: g.x, y: g.y }, geoLayer).textContent = g.text;
    });

    // Populate compass rose
    if (data.compass) {
      compassLayer.setAttribute('transform', `translate(${data.compass.x} ${data.compass.y})`);
      createSvgEl('path', { d: 'M0-25 7 8 0 3-7 8Z' }, compassLayer);
      createSvgEl('text', { y: -32, 'text-anchor': 'middle' }, compassLayer).textContent = data.compass.label || '北';
    }

    // Populate timeline ticks
    (data.timeline.ticks || []).forEach(label => {
      const span = document.createElement('span');
      span.textContent = label;
      ticksEl.appendChild(span);
    });

    // Populate 2D SVG traveler gait sprites (shown cleanly in Bird view)
    const gaitNodes = (data.traveler.frames || []).map((file, idx) => {
      return createSvgEl('image', {
        class: 'map2d-gait',
        x: data.traveler.x,
        y: data.traveler.y,
        width: data.traveler.width,
        height: data.traveler.height,
        style: idx === 0 ? 'display:inline' : 'display:none',
        href: `${assetBase}/${file}`
      }, traveler);
    });

    // Populate interactive 2D sites
    const siteIconUses = [];
    const siteLabels = [];
    const siteGroups = (data.sites || []).map((site, idx) => {
      const g = createSvgEl('g', {
        class: 'map2d-loc',
        transform: `translate(${site.x} ${site.y})`,
        role: 'button',
        tabindex: 0,
        'aria-label': site.name
      }, sitesLayer);
      createSvgEl('ellipse', {
        class: 'halo',
        cy: 8,
        rx: 39,
        ry: 11,
        fill: '#b56c36',
        'fill-opacity': 0.22,
        stroke: '#a65e37',
        'stroke-dasharray': '3 4'
      }, g);
      const useEl = createSvgEl('use', {
        class: 'map2d-flat-icon',
        href: `#map2d-${site.icon}`,
        transform: 'scale(1.1)'
      }, g);
      siteIconUses.push(useEl);
      const txtEl = createSvgEl('text', { y: 36, 'text-anchor': 'middle' }, g);
      txtEl.textContent = site.name;
      siteLabels.push(txtEl);

      const activate = () => show(site.actIndex, data.acts[site.actIndex].timeValue, idx);
      g.addEventListener('click', activate);
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
      return g;
    });

    // Populate decorative 2D landmarks (faded out when 3D standees are upright)
    const decoUses = (data.decorations || []).map(dec => {
      const scaleAttr = dec.scale && dec.scale !== 1 ? ` scale(${dec.scale})` : '';
      return createSvgEl('use', {
        class: 'map2d-flat-icon',
        href: `#map2d-${dec.icon}`,
        transform: `translate(${dec.x} ${dec.y})${scaleAttr}`,
        'pointer-events': 'none'
      }, sitesLayer);
    });

    // Route helpers
    const routeLength = route.getTotalLength();
    function closestStop(x, y) {
      let best = 0;
      let min = Infinity;
      for (let i = 0; i <= 500; i++) {
        const p = route.getPointAtLength((routeLength * i) / 500);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < min) {
          min = d;
          best = i / 500;
        }
      }
      return best;
    }
    const stops = (data.sites || []).map(s => closestStop(s.x, s.y));

    const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');
    let current = data.initialAct ?? 1;
    let activeSiteIndex = data.acts[current]?.siteIndex ?? 1;
    let progress = stops[activeSiteIndex] ?? 0;
    let travelerFacing = 1;
    let travelerPose = 0;
    let motion = null;
    let viewTween = null;
    let follow = true;
    let first = true;
    let rafId = 0;

    let viewMode = 'ground';
    const camera = {
      x: cx0,
      y: cy0,
      z: 1.12,
      elevation: VIEW_PRESETS.ground.elevation,
      azimuth: VIEW_PRESETS.ground.azimuth,
      targetY: VIEW_PRESETS.ground.targetY,
      distScale: VIEW_PRESETS.ground.distScale,
      standeeOpen: VIEW_PRESETS.ground.standeeOpen,
      cardOpen: VIEW_PRESETS.ground.cardOpen
    };

    // Dual-layer WebGL setup: back slab canvas (z=0) + front upright 3D standee canvas (z=2)
    let space = null;
    let standeeCtx = null;

    if (THREE) {
      try {
        // 1. Back layer: physical wooden sandtable slab + studio grid
        const slabRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        slabRenderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        slabRenderer.domElement.className = 'map2d-floor-canvas';
        stage.prepend(slabRenderer.domElement);

        const slabScene = new THREE.Scene();
        const eye = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
        slabScene.fog = new THREE.Fog(0xdce0d5, 45, 110);
        slabScene.add(new THREE.HemisphereLight(0xfff7da, 0x738177, 2.5));
        const slabLight = new THREE.DirectionalLight(0xffe4bd, 2.1);
        slabLight.position.set(-12, 22, 8);
        slabScene.add(slabLight);

        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(boardWidth, 0.38, boardDepth),
          new THREE.MeshStandardMaterial({ color: 0x90663e, roughness: 0.9 })
        );
        slab.position.y = -0.2;
        slabScene.add(slab);

        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(boardWidth + 0.14, 0.09, boardDepth + 0.14),
          new THREE.MeshStandardMaterial({ color: 0xb79350, roughness: 0.55 })
        );
        rim.position.y = -0.09;
        slabScene.add(rim);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(240, 240),
          new THREE.MeshBasicMaterial({ color: 0xd8dcd0 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.57;
        slabScene.add(floor);

        const grid = new THREE.GridHelper(160, 120, 0xa1ae9f, 0xb8c2b3);
        grid.position.y = -0.56;
        slabScene.add(grid);

        space = { renderer: slabRenderer, scene: slabScene, eye };

        // 2. Front layer: depth-sorted upright 3D standees, camel traveler, and Front-view exhibition story plaque
        const standeeRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        standeeRenderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        standeeRenderer.domElement.className = 'map2d-standee-canvas';
        surface.after(standeeRenderer.domElement);

        const standeeScene = new THREE.Scene();
        standeeScene.add(new THREE.HemisphereLight(0xfffaf0, 0x7a6a55, 2.2));
        const keyLight = new THREE.DirectionalLight(0xfff0d4, 1.35);
        keyLight.position.set(-8, 18, 14);
        standeeScene.add(keyLight);

        // Depth-only slab plane so nothing under y=0 can poke through
        const depthFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(boardWidth + 2, boardDepth + 2),
          new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
        );
        depthFloor.rotation.x = -Math.PI / 2;
        depthFloor.position.y = -0.002;
        standeeScene.add(depthFloor);

        const shadowTex = makeShadowTexture(THREE);
        const plinthMat = new THREE.MeshStandardMaterial({ color: 0x7c5534, roughness: 0.85 });
        const plinthSelectedMat = new THREE.MeshStandardMaterial({ color: 0x9b4b2e, roughness: 0.65 });
        const slotMat = new THREE.MeshBasicMaterial({ color: 0x2c1d11 });
        const cardBackMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.92 });

        const interactivePickables = [];
        const allHinges = [];
        const siteStandees = [];

        function buildStandee({ wx, wz, icon, label, width, height, siteIdx }) {
          const group = new THREE.Group();
          group.position.set(wx, 0, wz);

          // Grounded contact shadow
          const shadow = new THREE.Mesh(
            new THREE.PlaneGeometry(width * 1.12, width * 0.42),
            new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.75 })
          );
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.y = 0.004;
          group.add(shadow);

          // Thin wooden slotted pedestal sitting flush on the map
          const plinth = new THREE.Mesh(
            new THREE.BoxGeometry(width * 0.72, 0.055, 0.24),
            plinthMat
          );
          plinth.position.y = 0.028;
          group.add(plinth);

          const slot = new THREE.Mesh(
            new THREE.BoxGeometry(width * 0.62, 0.015, 0.05),
            slotMat
          );
          slot.position.y = 0.058;
          group.add(slot);

          // Hinge group rooted at slot
          const hinge = new THREE.Group();
          hinge.position.y = 0.045;
          group.add(hinge);

          const texNormal = makeLandmarkTexture(THREE, icon, label, false);
          const texActive = label ? makeLandmarkTexture(THREE, icon, label, true) : texNormal;
          const cardGeo = new THREE.PlaneGeometry(width, height);
          const cardMat = new THREE.MeshStandardMaterial({
            map: texNormal,
            transparent: true,
            alphaTest: 0.14,
            roughness: 0.82,
            metalness: 0.02,
            side: THREE.DoubleSide
          });
          const cardMesh = new THREE.Mesh(cardGeo, cardMat);
          cardMesh.position.y = height / 2;
          cardMesh.userData.siteIdx = siteIdx;
          hinge.add(cardMesh);

          if (siteIdx !== undefined && siteIdx !== null) {
            interactivePickables.push(cardMesh);
            siteStandees.push({
              group,
              hinge,
              plinth,
              cardMesh,
              texNormal,
              texActive,
              siteIdx,
              wx,
              wz
            });
          }

          allHinges.push({ hinge, shadow, plinth, slot });
          standeeScene.add(group);
          return group;
        }

        // Build 4 interactive site standees
        (data.sites || []).forEach((site, idx) => {
          const wPos = mapToWorld(site.x, site.y);
          const dims = site.icon === 'gate'
            ? { width: 1.85, height: 1.85 }
            : site.icon === 'city'
              ? { width: 1.55, height: 1.55 }
              : { width: 1.48, height: 1.55 };
          buildStandee({
            wx: wPos.x,
            wz: wPos.z,
            icon: site.icon,
            label: site.name,
            width: dims.width,
            height: dims.height,
            siteIdx: idx
          });
        });

        // Build decorative Xiongnu tents & Hexi beacons
        (data.decorations || []).forEach(dec => {
          const wPos = mapToWorld(dec.x, dec.y);
          const sc = dec.scale || 1;
          buildStandee({
            wx: wPos.x,
            wz: wPos.z,
            icon: dec.icon,
            label: '',
            width: 1.05 * sc,
            height: 1.1 * sc,
            siteIdx: null
          });
        });

        // Build animated upright 3D Traveler & Bactrian Camel standee
        const loader = new THREE.TextureLoader();
        const offlineMap = global.ZHANG_QIAN_OFFLINE_SPRITES || {};
        const gaitTextures = (data.traveler.frames || []).map(fn => {
          const src = (global.location.protocol === 'file:' && offlineMap[fn])
            ? offlineMap[fn]
            : `${assetBase}/${fn}`;
          const tex = loader.load(src, () => renderAll());
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        });

        const travelerGroup = new THREE.Group();
        const travelerShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(1.55, 0.45),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
        );
        travelerShadow.rotation.x = -Math.PI / 2;
        travelerShadow.position.y = 0.005;
        travelerGroup.add(travelerShadow);

        const travelerHinge = new THREE.Group();
        travelerHinge.position.y = 0.02;
        travelerGroup.add(travelerHinge);

        const travelerW = 1.68;
        const travelerH = 1.08;
        const travelerMat = new THREE.MeshStandardMaterial({
          map: gaitTextures[0],
          transparent: true,
          alphaTest: 0.12,
          roughness: 0.85,
          side: THREE.DoubleSide
        });
        const travelerMesh = new THREE.Mesh(new THREE.PlaneGeometry(travelerW, travelerH), travelerMat);
        travelerMesh.position.y = travelerH / 2;
        travelerHinge.add(travelerMesh);
        standeeScene.add(travelerGroup);

        // Build Front-view upright exhibition story plaque rising from slotted base
        const plaqueCanvas = document.createElement('canvas');
        plaqueCanvas.width = 940;
        plaqueCanvas.height = 620;
        const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
        plaqueTex.colorSpace = THREE.SRGBColorSpace;
        plaqueTex.anisotropy = 4;

        const plaqueGroup = new THREE.Group();
        const plaqueW = 2.48;
        const plaqueH = 1.64;

        const plaqueShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(plaqueW * 1.04, 0.5),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
        );
        plaqueShadow.rotation.x = -Math.PI / 2;
        plaqueShadow.position.y = 0.004;
        plaqueGroup.add(plaqueShadow);

        const plaquePlinth = new THREE.Mesh(
          new THREE.BoxGeometry(plaqueW * 0.82, 0.075, 0.26),
          plinthSelectedMat
        );
        plaquePlinth.position.y = 0.038;
        plaqueGroup.add(plaquePlinth);

        const plaqueSlot = new THREE.Mesh(
          new THREE.BoxGeometry(plaqueW * 0.76, 0.02, 0.06),
          slotMat
        );
        plaqueSlot.position.y = 0.078;
        plaqueGroup.add(plaqueSlot);

        const plaqueRiser = new THREE.Group();
        plaqueRiser.position.y = 0.06;
        plaqueGroup.add(plaqueRiser);

        const plaqueBody = new THREE.Mesh(
          new THREE.BoxGeometry(plaqueW, plaqueH, 0.045),
          [
            cardBackMat,
            cardBackMat,
            cardBackMat,
            cardBackMat,
            new THREE.MeshBasicMaterial({ map: plaqueTex }),
            cardBackMat
          ]
        );
        plaqueBody.position.y = plaqueH / 2;
        plaqueRiser.add(plaqueBody);
        standeeScene.add(plaqueGroup);

        standeeCtx = {
          renderer: standeeRenderer,
          scene: standeeScene,
          interactivePickables,
          allHinges,
          siteStandees,
          plinthMat,
          plinthSelectedMat,
          travelerGroup,
          travelerHinge,
          travelerShadow,
          travelerMesh,
          travelerMat,
          gaitTextures,
          plaqueGroup,
          plaqueRiser,
          plaqueCanvas,
          plaqueTex
        };
      } catch {
        stage.classList.add('flat');
        space = null;
        standeeCtx = null;
      }
    } else {
      stage.classList.add('flat');
    }

    if (!space) {
      viewMode = 'bird';
      camera.elevation = VIEW_PRESETS.bird.elevation;
      camera.standeeOpen = 0;
      camera.cardOpen = 0;
    }

    function getPlaqueOffset(siteIdx, wPos) {
      // Tailored collision-free offsets around each historical site so decorative beacons/tents and camel never block the story card
      if (siteIdx === 0) return { dx: 2.35, dz: 0.16, camCenterDx: 1.05 }; // 长安 -> clear space to east
      if (siteIdx === 1) return { dx: -2.45, dz: 0.18, camCenterDx: -1.15 }; // 河西 -> clear desert to west, away from SE beacons
      if (siteIdx === 2) return { dx: 2.75, dz: -0.10, camCenterDx: 1.30 }; // 大宛 -> open Tarim Basin to east of camel
      if (siteIdx === 3) return { dx: 2.55, dz: 0.22, camCenterDx: 1.20 }; // 大月氏 -> clear foreground to east
      const fallbackDx = wPos.x > 3.6 ? -2.35 : 2.35;
      return { dx: fallbackDx, dz: 0.12, camCenterDx: fallbackDx * 0.45 };
    }

    function updatePlaqueContent() {
      if (!standeeCtx) return;
      const act = data.acts[current];
      const site = data.sites[activeSiteIndex] || data.sites[act.siteIndex] || data.sites[0];
      if (!act || !site) return;

      paintStoryPlaque(standeeCtx.plaqueCanvas, act, site.name, data.cite);
      standeeCtx.plaqueTex.needsUpdate = true;

      const wPos = mapToWorld(site.x, site.y);
      const off = getPlaqueOffset(activeSiteIndex, wPos);
      const px = Math.max(-boardWidth / 2 + 1.45, Math.min(boardWidth / 2 - 1.45, wPos.x + off.dx));
      const pz = Math.max(-boardDepth / 2 + 0.9, Math.min(boardDepth / 2 - 0.9, wPos.z + off.dz));
      standeeCtx.plaqueGroup.position.set(px, 0, pz);
    }

    function syncStandeeSelection() {
      if (!standeeCtx) return;
      standeeCtx.siteStandees.forEach(item => {
        const selected = data.isSiteSelected
          ? data.isSiteSelected(current, item.siteIdx)
          : item.siteIdx === activeSiteIndex;
        const isPrimary = item.siteIdx === activeSiteIndex;
        item.plinth.material = selected ? standeeCtx.plinthSelectedMat : standeeCtx.plinthMat;
        item.cardMesh.material.map = isPrimary ? item.texActive : item.texNormal;
        item.cardMesh.material.needsUpdate = true;
      });
    }

    function syncTravelerOnRoute() {
      const p = route.getPointAtLength(routeLength * progress);
      traveler.setAttribute(
        'transform',
        `translate(${p.x + (data.traveler.offsetX || 0)} ${p.y + (data.traveler.offsetY || 0)}) scale(${travelerFacing} 1)`
      );
      gaitNodes.forEach((node, i) => {
        node.style.display = i === travelerPose ? 'inline' : 'none';
      });

      if (standeeCtx) {
        const wPos = mapToWorld(p.x, p.y);
        // Offset traveler gently beside landmarks so site nameplates and story plaques stay unobstructed in Front view
        const sideShift = activeSiteIndex === 1 ? 0.95 : activeSiteIndex === 0 ? -1.05 : 1.05;
        standeeCtx.travelerGroup.position.set(wPos.x + sideShift, 0, wPos.z + 0.24);
        standeeCtx.travelerMesh.scale.x = travelerFacing;
        const tex = standeeCtx.gaitTextures[travelerPose] || standeeCtx.gaitTextures[0];
        if (standeeCtx.travelerMat.map !== tex) {
          standeeCtx.travelerMat.map = tex;
          standeeCtx.travelerMat.needsUpdate = true;
        }
      }
      return p;
    }

    function update2DAnd3DStandeeBlend() {
      const open = space ? Math.max(0, Math.min(1, camera.standeeOpen)) : 0;
      const flatOpacity = Math.max(0, Math.min(1, 1 - open * 1.45));

      siteIconUses.forEach(el => {
        el.style.opacity = String(flatOpacity);
      });
      decoUses.forEach(el => {
        el.style.opacity = String(flatOpacity);
      });
      traveler.style.opacity = String(flatOpacity);
      // In Ground/Front views, standee nameplates carry the label; keep 2D labels crisp in Bird view and subtle in Ground
      const labelOpacity = open < 0.2 ? 1 : Math.max(0, 1 - open * 1.15);
      siteLabels.forEach(el => {
        el.style.opacity = String(labelOpacity);
      });

      if (!standeeCtx) return;

      const visible = open > 0.015;
      standeeCtx.renderer.domElement.style.opacity = visible ? '1' : '0';

      const hingeRotX = -Math.PI / 2 * (1 - open);
      const baseScale = Math.max(0.001, open);
      standeeCtx.allHinges.forEach(({ hinge, shadow, plinth, slot }) => {
        hinge.visible = visible;
        hinge.rotation.x = hingeRotX;
        hinge.scale.setScalar(baseScale);
        shadow.visible = visible;
        shadow.material.opacity = 0.72 * open;
        plinth.visible = visible;
        plinth.scale.set(1, baseScale, 1);
        slot.visible = visible;
      });

      standeeCtx.travelerGroup.visible = visible;
      standeeCtx.travelerHinge.rotation.x = hingeRotX;
      standeeCtx.travelerHinge.scale.setScalar(baseScale);
      standeeCtx.travelerShadow.material.opacity = 0.72 * open;

      // Story plaque rises cleanly from its base slot in Front view
      const cardOpen = Math.max(0, Math.min(1, camera.cardOpen));
      const cardVis = cardOpen > 0.015;
      standeeCtx.plaqueGroup.visible = cardVis;
      standeeCtx.plaqueRiser.scale.set(1, Math.max(0.001, cardOpen), 1);
    }

    function renderAll() {
      update2DAnd3DStandeeBlend();

      if (!space) {
        world.setAttribute('transform', `translate(${cx0} ${cy0}) scale(${camera.z}) translate(${-camera.x} ${-camera.y})`);
        return;
      }

      const { renderer, scene, eye } = space;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;

      const dpr = renderer.getPixelRatio();
      if (
        renderer.domElement.clientWidth !== w ||
        renderer.domElement.clientHeight !== h ||
        renderer.domElement.width !== Math.floor(w * dpr)
      ) {
        renderer.setSize(w, h);
        if (standeeCtx) standeeCtx.renderer.setSize(w, h);
      }

      eye.aspect = w / h;
      eye.updateProjectionMatrix();

      const focus = new THREE.Vector3((camera.x - cx0) * scaleX, camera.targetY, (camera.y - cy0) * scaleZ);
      const baseDist = Math.max(25.5, 31.5 / Math.min(eye.aspect, 1.35));
      const dist = (baseDist * camera.distScale) / camera.z;

      const elevRad = THREE.MathUtils.degToRad(camera.elevation);
      const azimRad = THREE.MathUtils.degToRad(camera.azimuth);
      const horiz = dist * Math.cos(elevRad);
      const camX = focus.x + horiz * Math.sin(azimRad);
      const camY = focus.y + dist * Math.sin(elevRad);
      const camZ = focus.z + horiz * Math.cos(azimRad);

      eye.position.set(camX, camY, camZ);
      eye.up.set(0, 1, 0);
      eye.lookAt(focus);
      eye.updateMatrixWorld();

      renderer.render(scene, eye);

      // Project the 2D SVG map plane using the exact clip-space matrix of the sandtable slab (y = 0.001)
      const plane = new THREE.Matrix4().set(
        scaleX, 0, 0, -boardWidth / 2,
        0, 0, 1, 0.001,
        0, scaleZ, 0, -boardDepth / 2,
        0, 0, 0, 1
      );
      const screen = new THREE.Matrix4().set(
        w / 2, 0, 0, w / 2,
        0, -h / 2, 0, h / 2,
        0, 0, 0, 0,
        0, 0, 0, 1
      );
      const matrix = screen.multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse).multiply(plane);
      matrix.elements[10] = 1;
      surface.style.transform = 'matrix3d(' + matrix.elements.join(',') + ')';

      if (standeeCtx) {
        standeeCtx.renderer.render(standeeCtx.scene, eye);
      }
    }

    function computeGoalFocus(mode, siteIdx, routePt) {
      const site = data.sites[siteIdx] || data.sites[0];
      const pt = routePt || { x: site.x, y: site.y };
      if (mode === 'front') {
        const wPos = mapToWorld(site.x, site.y);
        const off = getPlaqueOffset(siteIdx, wPos);
        return {
          x: site.x + off.camCenterDx / scaleX,
          y: site.y + (off.dz * 0.35) / scaleZ,
          z: 1.02
        };
      }
      if (mode === 'bird') {
        return {
          x: pt.x * 0.45 + cx0 * 0.55,
          y: pt.y * 0.45 + cy0 * 0.55,
          z: 1.04
        };
      }
      return {
        x: pt.x * 0.62 + cx0 * 0.38,
        y: pt.y * 0.62 + cy0 * 0.38,
        z: data.acts[current]?.zoom ?? 1.18
      };
    }

    function scheduleLoop() {
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function tick(now) {
      rafId = 0;
      let keepGoing = false;

      if (motion) {
        const m = motion;
        const t = m.duration ? Math.min(1, (now - m.start) / m.duration) : 1;
        const e = t * t * (3 - 2 * t);
        progress = lerp(m.from, m.to, e);
        travelerFacing = m.to < m.from ? -1 : 1;
        const interval = data.traveler.frameIntervalMs || 155;
        travelerPose = t < 1 && Math.abs(m.to - m.from) > 0.002
          ? Math.floor((now - m.start) / interval) % gaitNodes.length
          : 0;

        const pt = syncTravelerOnRoute();
        if (follow) {
          const goal = computeGoalFocus(viewMode, activeSiteIndex, pt);
          camera.x = lerp(m.cx, goal.x, e);
          camera.y = lerp(m.cy, goal.y, e);
          camera.z = lerp(m.cz, goal.z, e);
        }
        if (t < 1) {
          keepGoing = true;
        } else {
          motion = null;
        }
      }

      if (viewTween) {
        const vt = viewTween;
        const t = vt.duration ? Math.min(1, (now - vt.start) / vt.duration) : 1;
        const e = easeInOutCubic(t);
        camera.elevation = lerp(vt.from.elevation, vt.to.elevation, e);
        camera.azimuth = lerp(vt.from.azimuth, vt.to.azimuth, e);
        camera.targetY = lerp(vt.from.targetY, vt.to.targetY, e);
        camera.distScale = lerp(vt.from.distScale, vt.to.distScale, e);
        camera.standeeOpen = lerp(vt.from.standeeOpen, vt.to.standeeOpen, e);
        camera.cardOpen = lerp(vt.from.cardOpen, vt.to.cardOpen, e);
        if (vt.moveFocus) {
          camera.x = lerp(vt.from.x, vt.to.x, e);
          camera.y = lerp(vt.from.y, vt.to.y, e);
          camera.z = lerp(vt.from.z, vt.to.z, e);
        }
        if (t < 1) {
          keepGoing = true;
        } else {
          viewTween = null;
        }
      }

      renderAll();
      if (keepGoing) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function updateViewBadge(mode) {
      if (!viewBadge) return;
      const preset = VIEW_PRESETS[mode] || VIEW_PRESETS.ground;
      const deg = Math.round(preset.elevation);
      viewBadge.textContent = `${preset.label} · ${deg}°`;
    }

    function setView(mode, opts = {}) {
      const normalized = mode === 'top' ? 'bird' : mode === 'oblique' ? 'ground' : mode;
      if (!VIEW_PRESETS[normalized]) return;
      if (!space && normalized !== 'bird') return;

      viewMode = normalized;
      const preset = VIEW_PRESETS[normalized];
      updateViewBadge(normalized);
      if (typeof onViewChange === 'function') onViewChange(normalized);

      const moveFocus = opts.moveFocus !== false;
      const pt = route.getPointAtLength(routeLength * progress);
      const goal = opts.overview
        ? { x: cx0, y: cy0, z: 1.0 }
        : computeGoalFocus(normalized, activeSiteIndex, pt);

      const duration = opts.instant || reducedMotion.matches ? 0 : 680;
      viewTween = {
        start: performance.now(),
        duration,
        moveFocus,
        from: { ...camera },
        to: {
          elevation: preset.elevation,
          azimuth: preset.azimuth,
          targetY: preset.targetY,
          distScale: preset.distScale,
          standeeOpen: preset.standeeOpen,
          cardOpen: preset.cardOpen,
          x: goal.x,
          y: goal.y,
          z: goal.z
        }
      };
      if (duration === 0) {
        Object.assign(camera, viewTween.to);
        viewTween = null;
        renderAll();
      } else {
        scheduleLoop();
      }
    }

    function resetOverview() {
      follow = false;
      const targetMode = space ? 'bird' : 'bird';
      setView(targetMode, { overview: true });
    }

    function mapPoint(clientX, clientY) {
      if (!space) {
        return new DOMPoint(clientX, clientY).matrixTransform(atlas.getScreenCTM().inverse());
      }
      const b = stage.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      const p = new THREE.Vector3();
      ray.setFromCamera(
        new THREE.Vector2((2 * (clientX - b.left)) / b.width - 1, 1 - (2 * (clientY - b.top)) / b.height),
        space.eye
      );
      ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.001), p);
      return {
        x: p.x / scaleX + cx0,
        y: p.z / scaleZ + cy0
      };
    }

    function pickStandeeSite(clientX, clientY) {
      if (!space || !standeeCtx || camera.standeeOpen < 0.25) return -1;
      const b = stage.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        (2 * (clientX - b.left)) / b.width - 1,
        1 - (2 * (clientY - b.top)) / b.height
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, space.eye);
      const hits = ray.intersectObjects(standeeCtx.interactivePickables, false);
      if (hits.length > 0 && typeof hits[0].object.userData.siteIdx === 'number') {
        return hits[0].object.userData.siteIdx;
      }
      return -1;
    }

    function zoom(factor, anchor = space ? camera : { x: cx0, y: cy0 }) {
      follow = false;
      viewTween = null;
      const old = camera.z;
      const next = Math.max(0.75, Math.min(3.5, old * factor));
      if (space) {
        camera.x += (anchor.x - camera.x) * (1 - old / next);
        camera.y += (anchor.y - camera.y) * (1 - old / next);
      } else {
        camera.x += (anchor.x - cx0) * (1 / old - 1 / next);
        camera.y += (anchor.y - cy0) * (1 / old - 1 / next);
      }
      camera.z = next;
      renderAll();
    }

    btnZoomIn.addEventListener('click', () => zoom(1.25));
    btnZoomOut.addEventListener('click', () => zoom(0.8));
    btnOverview.addEventListener('click', resetOverview);

    atlas.addEventListener('wheel', e => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015), mapPoint(e.clientX, e.clientY));
    }, { passive: false });

    atlas.addEventListener('contextmenu', e => e.preventDefault());

    let drag = null;
    atlas.addEventListener('pointerdown', e => {
      // Right-click or Alt+left-click orbits camera gently in Ground / Front
      if (space && (e.button === 2 || (e.button === 0 && e.altKey))) {
        follow = false;
        viewTween = null;
        drag = { mode: 'orbit', id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: false };
        atlas.setPointerCapture(e.pointerId);
        return;
      }
      if (e.button !== 0 || e.target.closest('.map2d-loc')) return;

      // Check upright 3D standee click hit before starting pan
      const hitSiteIdx = pickStandeeSite(e.clientX, e.clientY);
      if (hitSiteIdx >= 0) {
        const site = data.sites[hitSiteIdx];
        if (site) show(site.actIndex, data.acts[site.actIndex].timeValue, hitSiteIdx);
        return;
      }

      drag = { mode: 'pan', id: e.pointerId, p: mapPoint(e.clientX, e.clientY), moved: false };
      atlas.setPointerCapture(e.pointerId);
    });

    atlas.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      follow = false;
      viewTween = null;
      if (drag.mode === 'orbit') {
        const dx = e.clientX - drag.lx;
        const dy = e.clientY - drag.ly;
        drag.lx = e.clientX;
        drag.ly = e.clientY;
        camera.azimuth = Math.max(-55, Math.min(55, camera.azimuth - dx * 0.25));
        camera.elevation = Math.max(8, Math.min(88, camera.elevation + dy * 0.22));
        camera.standeeOpen = camera.elevation > 76 ? Math.max(0, (88 - camera.elevation) / 12) : 1;
        camera.cardOpen = camera.elevation < 24 ? Math.min(1, (24 - camera.elevation) / 12) : 0;
        renderAll();
      } else {
        const p = mapPoint(e.clientX, e.clientY);
        camera.x -= (p.x - drag.p.x) / (space ? 1 : camera.z);
        camera.y -= (p.y - drag.p.y) / (space ? 1 : camera.z);
        renderAll();
        drag.p = mapPoint(e.clientX, e.clientY);
      }
    });

    const endDrag = () => { drag = null; };
    atlas.addEventListener('pointerup', endDrag);
    atlas.addEventListener('pointercancel', endDrag);

    function moveTo(actIndex, siteIndex) {
      const targetSite = siteIndex ?? data.acts[actIndex].siteIndex;
      activeSiteIndex = targetSite;
      const destination = stops[targetSite] ?? 0;
      const start = performance.now();
      const distance = Math.abs(destination - progress);
      motion = {
        start,
        from: progress,
        to: destination,
        duration: first || reducedMotion.matches ? 0 : Math.max(850, distance * 6400),
        cx: camera.x,
        cy: camera.y,
        cz: camera.z
      };
      follow = true;
      first = false;
      if (motion.duration === 0) {
        progress = destination;
        travelerPose = 0;
        const pt = syncTravelerOnRoute();
        const goal = computeGoalFocus(viewMode, activeSiteIndex, pt);
        camera.x = goal.x;
        camera.y = goal.y;
        camera.z = goal.z;
        motion = null;
        renderAll();
      } else {
        scheduleLoop();
      }
    }

    function show(actIndex, timeValue, explicitSite) {
      const clamped = Math.max(0, Math.min(data.acts.length - 1, actIndex));
      current = clamped;
      const act = data.acts[clamped];
      const tVal = timeValue ?? act.timeValue;
      const targetSite = data.resolveSiteForShow
        ? data.resolveSiteForShow(clamped, tVal, explicitSite)
        : (explicitSite ?? act.siteIndex);

      activeSiteIndex = targetSite;
      updatePlaqueContent();
      syncStandeeSelection();
      moveTo(clamped, targetSite);

      actEl.textContent = act.act;
      datesEl.textContent = act.dates;
      eventEl.textContent = act.event;
      descEl.textContent = act.desc;
      quoteEl.textContent = act.quote;

      timeInput.value = String(tVal);
      yearOut.textContent = data.formatYear ? data.formatYear(tVal) : String(tVal);
      btnPrev.disabled = clamped === 0;
      btnNext.disabled = clamped === data.acts.length - 1;

      siteGroups.forEach((g, idx) => {
        const selected = data.isSiteSelected
          ? data.isSiteSelected(clamped, idx)
          : idx === act.siteIndex;
        g.classList.toggle('selected', selected);
      });
    }

    btnPrev.addEventListener('click', () => show(current - 1));
    btnNext.addEventListener('click', () => show(current + 1));
    timeInput.addEventListener('input', e => {
      const t = Number(e.target.value);
      const actIdx = data.resolveActByTime ? data.resolveActByTime(t) : 0;
      show(actIdx, t);
    });

    function onKeyDown(e) {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' && current > 0) {
        e.preventDefault();
        show(current - 1);
      } else if (e.key === 'ArrowRight' && current < data.acts.length - 1) {
        e.preventDefault();
        show(current + 1);
      } else if (e.key === '0') {
        resetOverview();
      } else if (e.key === '3') {
        setView('bird');
      } else if (e.key === '2') {
        setView('ground');
      } else if (e.key === '1') {
        setView('front');
      }
    }
    global.addEventListener('keydown', onKeyDown);

    const resizeObserver = new ResizeObserver(() => renderAll());
    resizeObserver.observe(stage);

    // Initialize default view & act
    updateViewBadge(viewMode);
    if (typeof onViewChange === 'function') onViewChange(viewMode);
    show(data.initialAct ?? 1);

    return {
      show,
      setView,
      chooseView: setView,
      resetOverview,
      zoom,
      getState: () => ({
        current,
        activeSiteIndex,
        view: viewMode,
        camera: { ...camera },
        hasWebGLSlab: Boolean(space),
        hasStandees: Boolean(standeeCtx)
      }),
      destroy() {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        global.removeEventListener('keydown', onKeyDown);
        if (space) space.renderer.dispose();
        if (standeeCtx) standeeCtx.renderer.dispose();
      }
    };
  }

  global.createMapSandbox2D = createMapSandbox2D;
})(window);
