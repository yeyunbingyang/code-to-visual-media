/* Map Sandbox · Reusable 2D Illustrated Map Sandtable Engine (SVG + WebP + Optional 3D Slab Projection) */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function createSvgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      node.setAttribute(k, String(v));
    }
    if (parent) parent.append(node);
    return node;
  }

  function createMapSandbox2D({
    container,
    THREE,
    data,
    assetBase = './instances/zhang-qian-westward/assets'
  }) {
    if (!container || !data) return null;

    const vw = data.viewBox.width;
    const vh = data.viewBox.height;
    const cx0 = vw / 2;
    const cy0 = vh / 2;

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
          <div class="map2d-tools" role="group" aria-label="地图视角与缩放控制">
            <button type="button" data-role="oblique" aria-pressed="true">斜视</button>
            <button type="button" data-role="top" aria-pressed="false">俯视</button>
            <button type="button" data-role="zoomOut" aria-label="缩小地图">−</button>
            <button type="button" data-role="zoomIn" aria-label="放大地图">＋</button>
            <button type="button" data-role="overview">全图</button>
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

    const btnOblique = q('[data-role="oblique"]');
    const btnTop = q('[data-role="top"]');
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

    // Populate traveler gait sprites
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

    // Populate interactive sites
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
        'fill-opacity': 0.2,
        stroke: '#a65e37',
        'stroke-dasharray': '3 4'
      }, g);
      createSvgEl('use', { href: `#map2d-${site.icon}`, transform: 'scale(1.1)' }, g);
      createSvgEl('text', { y: 36, 'text-anchor': 'middle' }, g).textContent = site.name;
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

    // Populate decorative landmarks
    (data.decorations || []).forEach(dec => {
      const scaleAttr = dec.scale && dec.scale !== 1 ? ` scale(${dec.scale})` : '';
      createSvgEl('use', {
        href: `#map2d-${dec.icon}`,
        transform: `translate(${dec.x} ${dec.y})${scaleAttr}`,
        'pointer-events': 'none'
      }, sitesLayer);
    });

    // Route projection helpers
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
    let progress = stops[data.acts[current]?.siteIndex ?? 1] ?? 0;
    let motion = null;
    let follow = true;
    let first = true;
    let frame = 0;
    const camera = { x: cx0, y: cy0, z: 1 };

    // Optional Three.js physical sandtable slab backing the 2D SVG map via clip-space matrix3d
    const boardWidth = data.board?.width || 18.4;
    const boardDepth = data.board?.depth || 14.6;
    let space = null;
    let view = 'oblique';

    if (THREE) {
      try {
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        renderer.domElement.className = 'map2d-floor-canvas';
        stage.prepend(renderer.domElement);

        const scene = new THREE.Scene();
        const eye = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
        scene.fog = new THREE.Fog(0xdce0d5, 45, 110);
        scene.add(new THREE.HemisphereLight(0xfff7da, 0x738177, 2.5));
        const light = new THREE.DirectionalLight(0xffe4bd, 2.1);
        light.position.set(-12, 22, 8);
        scene.add(light);

        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(boardWidth, 0.38, boardDepth),
          new THREE.MeshStandardMaterial({ color: 0x90663e, roughness: 0.9 })
        );
        slab.position.y = -0.2;
        scene.add(slab);

        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(boardWidth + 0.12, 0.08, boardDepth + 0.12),
          new THREE.MeshStandardMaterial({ color: 0xb79350 })
        );
        rim.position.y = -0.09;
        scene.add(rim);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(220, 220),
          new THREE.MeshBasicMaterial({ color: 0xd8dcd0 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.57;
        scene.add(floor);

        const grid = new THREE.GridHelper(160, 120, 0xa1ae9f, 0xb8c2b3);
        grid.position.y = -0.56;
        scene.add(grid);

        space = { renderer, scene, eye };
      } catch {
        stage.classList.add('flat');
      }
    } else {
      stage.classList.add('flat');
    }

    if (!space) {
      view = 'top';
      btnOblique.disabled = true;
      btnOblique.setAttribute('aria-pressed', 'false');
      btnTop.setAttribute('aria-pressed', 'true');
    }

    function renderSpace() {
      if (!space) {
        world.setAttribute('transform', `translate(${cx0} ${cy0}) scale(${camera.z}) translate(${-camera.x} ${-camera.y})`);
        return;
      }
      const { renderer, scene, eye } = space;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;

      if (
        renderer.domElement.clientWidth !== w ||
        renderer.domElement.clientHeight !== h ||
        renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio())
      ) {
        renderer.setSize(w, h);
      }

      eye.aspect = w / h;
      eye.updateProjectionMatrix();

      const scaleX = boardWidth / vw;
      const scaleZ = boardDepth / vh;
      const focus = new THREE.Vector3((camera.x - cx0) * scaleX, 0, (camera.y - cy0) * scaleZ);
      const dist = Math.max(26, 34 / eye.aspect) / camera.z;
      const offset = view === 'top'
        ? new THREE.Vector3(0, 1, 0.001)
        : new THREE.Vector3(-0.13, 0.84, 0.52).normalize();
      eye.position.copy(focus).addScaledVector(offset, dist);
      eye.lookAt(focus);
      eye.updateMatrixWorld();
      renderer.render(scene, eye);

      // Project the 2D SVG map plane with the exact clip-space matrix of the sandtable slab.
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
        x: (p.x / (boardWidth / vw)) + cx0,
        y: (p.z / (boardDepth / vh)) + cy0
      };
    }

    function chooseView(mode) {
      if (mode === 'oblique' && !space) return;
      view = mode;
      btnOblique.setAttribute('aria-pressed', String(mode === 'oblique'));
      btnTop.setAttribute('aria-pressed', String(mode === 'top'));
      renderSpace();
    }

    btnOblique.addEventListener('click', () => chooseView('oblique'));
    btnTop.addEventListener('click', () => chooseView('top'));

    const resizeObserver = new ResizeObserver(() => renderSpace());
    resizeObserver.observe(stage);

    function draw(now) {
      if (!motion) return;
      const m = motion;
      const t = m.duration ? Math.min(1, (now - m.start) / m.duration) : 1;
      const e = t * t * (3 - 2 * t);
      progress = m.from + (m.to - m.from) * e;

      const p = route.getPointAtLength(routeLength * progress);
      const facing = m.to < m.from ? -1 : 1;
      traveler.setAttribute(
        'transform',
        `translate(${p.x + (data.traveler.offsetX || 0)} ${p.y + (data.traveler.offsetY || 0)}) scale(${facing} 1)`
      );

      const interval = data.traveler.frameIntervalMs || 155;
      const pose = t < 1 && Math.abs(m.to - m.from) > 0.002
        ? Math.floor((now - m.start) / interval) % gaitNodes.length
        : 0;
      gaitNodes.forEach((node, i) => {
        node.style.display = i === pose ? 'inline' : 'none';
      });

      if (follow) {
        const focusX = p.x * 0.65 + cx0 * 0.35;
        const focusY = p.y * 0.65 + cy0 * 0.35;
        const targetZoom = data.acts[current]?.zoom ?? 1.24;
        camera.x = m.cx + (focusX - m.cx) * e;
        camera.y = m.cy + (focusY - m.cy) * e;
        camera.z = m.cz + (targetZoom - m.cz) * e;
        renderSpace();
      }

      if (t < 1) {
        frame = requestAnimationFrame(draw);
      } else {
        motion = null;
      }
    }

    function moveTo(actIndex, siteIndex) {
      const targetSite = siteIndex ?? data.acts[actIndex].siteIndex;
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
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }

    function zoom(factor, anchor = space ? camera : { x: cx0, y: cy0 }) {
      follow = false;
      const old = camera.z;
      const next = Math.max(0.8, Math.min(3.5, old * factor));
      if (space) {
        camera.x += (anchor.x - camera.x) * (1 - old / next);
        camera.y += (anchor.y - camera.y) * (1 - old / next);
      } else {
        camera.x += (anchor.x - cx0) * (1 / old - 1 / next);
        camera.y += (anchor.y - cy0) * (1 / old - 1 / next);
      }
      camera.z = next;
      renderSpace();
    }

    function resetOverview() {
      follow = false;
      camera.x = cx0;
      camera.y = cy0;
      camera.z = 1;
      renderSpace();
    }

    btnZoomIn.addEventListener('click', () => zoom(1.25));
    btnZoomOut.addEventListener('click', () => zoom(0.8));
    btnOverview.addEventListener('click', resetOverview);

    atlas.addEventListener('wheel', e => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015), mapPoint(e.clientX, e.clientY));
    }, { passive: false });

    let drag = null;
    atlas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('.map2d-loc')) return;
      drag = { id: e.pointerId, p: mapPoint(e.clientX, e.clientY) };
      atlas.setPointerCapture(e.pointerId);
    });
    atlas.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      follow = false;
      const p = mapPoint(e.clientX, e.clientY);
      camera.x -= (p.x - drag.p.x) / (space ? 1 : camera.z);
      camera.y -= (p.y - drag.p.y) / (space ? 1 : camera.z);
      renderSpace();
      drag.p = mapPoint(e.clientX, e.clientY);
    });
    const endDrag = () => { drag = null; };
    atlas.addEventListener('pointerup', endDrag);
    atlas.addEventListener('pointercancel', endDrag);

    function show(actIndex, timeValue, explicitSite) {
      const clamped = Math.max(0, Math.min(data.acts.length - 1, actIndex));
      current = clamped;
      const act = data.acts[clamped];
      const tVal = timeValue ?? act.timeValue;
      const targetSite = data.resolveSiteForShow
        ? data.resolveSiteForShow(clamped, tVal, explicitSite)
        : (explicitSite ?? act.siteIndex);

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
      } else if (e.key === '2') {
        chooseView('oblique');
      } else if (e.key === '3') {
        chooseView('top');
      }
    }
    global.addEventListener('keydown', onKeyDown);

    // Initialize default act
    show(data.initialAct ?? 1);

    return {
      show,
      chooseView,
      resetOverview,
      zoom,
      getState: () => ({ current, view, camera: { ...camera }, hasWebGLSlab: Boolean(space) }),
      destroy() {
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        global.removeEventListener('keydown', onKeyDown);
        if (space) {
          space.renderer.dispose();
        }
      }
    };
  }

  global.createMapSandbox2D = createMapSandbox2D;
})(window);
