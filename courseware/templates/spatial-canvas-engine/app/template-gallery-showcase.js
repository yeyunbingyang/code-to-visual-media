function createTemplateGalleryShowcase(scene, stage, boards, layout, reducedMotion, onSelect, maxAnisotropy = 8, onOpenPreview = null) {
  const entries = Object.values(boards);
  const count = entries.length;
  const { width, height, radius, screenY, screenZ } = layout;
  const tiles = new Map();
  const portal = window.COURSEWARE_PORTAL;

  // Keep lightweight 3D holographic backdrop arc for transition continuity
  const belt = document.createElement('canvas');
  belt.width = Math.min(8192, Math.max(4096, count * 1024));
  belt.height = 1024;
  const paint = belt.getContext('2d');
  const tileWidth = belt.width / count;
  const visibleItems = 2.4;
  const texture = new THREE.CanvasTexture(belt);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  const beltScroll = createHolographicBelt(texture, count, visibleItems);
  const { arc, curvedScreen } = createHolographicArc(layout, scene, texture);
  arc.visible = false;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let progress = 0;
  let position = 0;
  let destination = 0;
  let selected = 0;
  let entryIndex = 0;
  let showing = false;
  let elapsed = 0;
  let activeInstanceId = null;

  const ACCENT_HEX = {
    canvas: '#1d7a6e',
    paper: '#9e2a22',
    pixel: '#2e8bb3'
  };

  function drawThumbnail(context, image, x, y, w, h) {
    if (!image.naturalWidth) return;
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const sourceWidth = w / scale;
    const sourceHeight = h / scale;
    context.drawImage(
      image,
      (image.naturalWidth - sourceWidth) / 2,
      (image.naturalHeight - sourceHeight) / 2,
      sourceWidth,
      sourceHeight,
      x, y, w, h
    );
  }

  // High-resolution 1536x864 board covers (zero floating pill occlusion!)
  for (const [index, board] of entries.entries()) {
    const cover = document.createElement('canvas');
    cover.width = 1536;
    cover.height = 864;
    const coverPaint = cover.getContext('2d');
    const map = new THREE.CanvasTexture(cover);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    board.screen.material.map = map;
    board.screen.material.needsUpdate = true;
    tiles.set(board.id, index);

    const art = new Image();
    function draw() {
      const accent = ACCENT_HEX[board.category] || '#1d7a6e';
      // Crisp museum frame canvas
      coverPaint.fillStyle = '#101d24';
      coverPaint.fillRect(0, 0, 1536, 864);
      drawThumbnail(coverPaint, art, 18, 18, 1500, 828);

      // Subtle bottom gradient scrim for legible title without covering artwork center
      const grad = coverPaint.createLinearGradient(0, 560, 0, 846);
      grad.addColorStop(0, 'rgba(10, 20, 26, 0)');
      grad.addColorStop(0.55, 'rgba(10, 20, 26, 0.72)');
      grad.addColorStop(1, 'rgba(10, 20, 26, 0.94)');
      coverPaint.fillStyle = grad;
      coverPaint.fillRect(18, 560, 1500, 286);

      // Accent top hairline & border
      coverPaint.fillStyle = accent;
      coverPaint.fillRect(18, 18, 1500, 8);
      coverPaint.strokeStyle = 'rgba(255, 250, 240, 0.28)';
      coverPaint.lineWidth = 3;
      coverPaint.strokeRect(18, 18, 1500, 828);

      // Clean typography at bottom
      const instCount = portal?.listVisibleInstances(board.id).length || board.instances?.length || 1;
      coverPaint.textBaseline = 'middle';
      coverPaint.fillStyle = '#9fe3f7';
      coverPaint.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      coverPaint.fillText(`${String(index + 1).padStart(2, '0')} · ${board.categoryLabel}`, 48, 728, 960);

      coverPaint.fillStyle = '#f8fcff';
      coverPaint.font = '700 52px "PingFang SC", "Microsoft YaHei", sans-serif';
      coverPaint.fillText(board.title, 48, 788, 1180);

      coverPaint.textAlign = 'right';
      coverPaint.fillStyle = 'rgba(248, 252, 255, 0.85)';
      coverPaint.font = '600 28px ui-monospace, Consolas, monospace';
      coverPaint.fillText(`${instCount} 个实例`, 1484, 788, 260);
      coverPaint.textAlign = 'left';

      // Mirror onto 3D belt texture
      paint.drawImage(cover, tileWidth * index, 0, tileWidth, belt.height);
      map.needsUpdate = true;
      texture.needsUpdate = true;
    }
    art.addEventListener('load', draw);
    art.src = board.thumb;
    draw();
  }

  // Full-Bleed Crisp Holographic Theater Overlay (Front view)
  let theater = document.getElementById('templateHoloTheater');
  if (!theater) {
    document.body.insertAdjacentHTML('beforeend', `
      <section id="templateHoloTheater" class="holo-theater" aria-label="平视全息主屏" hidden>
        <div class="holo-theater-stage">
          <div class="holo-theater-media">
            <img id="holoMainImg" alt="" />
            <span class="holo-media-badge" id="holoMainBadge"></span>
          </div>
          <div class="holo-theater-info">
            <div class="holo-info-meta" id="holoMainMeta"></div>
            <h2 id="holoMainTitle"></h2>
            <p id="holoMainSub"></p>
            <div class="holo-tags" id="holoMainTags"></div>
            <div class="holo-instances-wrap">
              <div class="holo-instances-label">切换预览实例</div>
              <div class="holo-instances" id="holoMainInstances" role="group" aria-label="模板实例"></div>
            </div>
            <div class="holo-cta-row">
              <button type="button" class="holo-cta primary" id="holoQuickPreview">快速预览</button>
              <button type="button" class="holo-cta" id="holoOpenFull">进入模板</button>
              <button type="button" class="holo-cta" id="holoOpenNewWin">新窗口</button>
            </div>
          </div>
        </div>
        <div class="holo-filmstrip-bar">
          <button type="button" class="holo-strip-arrow" id="holoStripPrev" aria-label="上一个模板">‹</button>
          <div class="holo-filmstrip" id="holoFilmstrip" role="listbox" aria-label="全部模板列表"></div>
          <button type="button" class="holo-strip-arrow" id="holoStripNext" aria-label="下一个模板">›</button>
        </div>
      </section>
    `);
    theater = document.getElementById('templateHoloTheater');
  }

  const holoMainImg = document.getElementById('holoMainImg');
  const holoMainBadge = document.getElementById('holoMainBadge');
  const holoMainMeta = document.getElementById('holoMainMeta');
  const holoMainTitle = document.getElementById('holoMainTitle');
  const holoMainSub = document.getElementById('holoMainSub');
  const holoMainTags = document.getElementById('holoMainTags');
  const holoMainInstances = document.getElementById('holoMainInstances');
  const holoFilmstrip = document.getElementById('holoFilmstrip');

  const stripButtons = entries.map((board, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'holo-strip-item';
    btn.setAttribute('role', 'option');
    btn.dataset.boardId = board.id;
    btn.innerHTML = `
      <span class="holo-strip-thumb"><img src="${board.thumb}" alt="" loading="lazy" /></span>
      <span class="holo-strip-title">${String(index + 1).padStart(2, '0')} ${board.title}</span>
    `;
    btn.addEventListener('click', () => moveTo(index));
    return btn;
  });
  holoFilmstrip.replaceChildren(...stripButtons);

  function renderTheaterContent() {
    const board = entries[selected];
    if (!board) return;
    const instances = portal?.listVisibleInstances(board.id) || board.instances || [];
    if (!instances.some(inst => inst.id === activeInstanceId)) {
      activeInstanceId = (instances.find(inst => inst.default) || instances[0])?.id || null;
    }

    holoMainImg.src = board.thumb;
    holoMainImg.alt = `${board.title} 实景预览`;
    holoMainBadge.textContent = `${String(selected + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')} · ${board.categoryLabel}`;
    holoMainMeta.textContent = `TEMPLATE · ${board.id.toUpperCase()}`;
    holoMainTitle.textContent = board.title;
    holoMainSub.textContent = board.subtitle || '';
    holoMainTags.innerHTML = (board.tags || []).map(tag => `<span class="holo-tag">${tag}</span>`).join('');

    holoMainInstances.replaceChildren(...instances.map(inst => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'holo-inst-pill';
      btn.setAttribute('aria-pressed', String(inst.id === activeInstanceId));
      btn.textContent = inst.label;
      btn.addEventListener('click', () => {
        activeInstanceId = inst.id;
        renderTheaterContent();
      });
      return btn;
    }));

    stripButtons.forEach((btn, idx) => {
      const isCurrent = idx === selected;
      btn.setAttribute('aria-selected', String(isCurrent));
      btn.classList.toggle('is-active', isCurrent);
      if (isCurrent && !theater.hidden) {
        btn.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  document.getElementById('holoStripPrev').addEventListener('click', () => moveTo(destination - 1));
  document.getElementById('holoStripNext').addEventListener('click', () => moveTo(destination + 1));
  document.getElementById('holoQuickPreview').addEventListener('click', () => {
    const board = entries[selected];
    if (board && onOpenPreview) onOpenPreview(board.id, activeInstanceId, false);
  });
  document.getElementById('holoOpenFull').addEventListener('click', () => {
    const board = entries[selected];
    if (!board || !portal) return;
    const inst = portal.listVisibleInstances(board.id).find(item => item.id === activeInstanceId)
      || portal.listVisibleInstances(board.id)[0];
    portal.openTemplatePortal(board.id, {
      params: inst?.params || {},
      returnTo: window.location.href,
      returnLabel: '返回三维画布总览',
      returnNode: board.id
    });
  });
  document.getElementById('holoOpenNewWin').addEventListener('click', () => {
    const board = entries[selected];
    if (!board || !portal) return;
    const inst = portal.listVisibleInstances(board.id).find(item => item.id === activeInstanceId)
      || portal.listVisibleInstances(board.id)[0];
    portal.openTemplatePortal(board.id, {
      params: inst?.params || {},
      newWindow: true
    });
  });

  // Crisp wheel scrolling inside the theater
  let lastWheelTs = 0;
  theater.addEventListener('wheel', event => {
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheelTs < 140) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (Math.abs(delta) < 6) return;
    lastWheelTs = now;
    moveTo(destination + Math.sign(delta));
  }, { passive: false });

  function moveTo(next, immediate = reducedMotion.matches) {
    destination = Math.round(next);
    if (immediate) position = destination;
    selected = beltScroll.index(destination);
    activeInstanceId = null;
    renderTheaterContent();
    onSelect(entries[selected].id, selected, count);
  }

  function setActive(next, boardId, immediate = false) {
    if (next === showing) return;
    showing = next;
    theater.hidden = !next;
    document.body.dataset.holoTheaterActive = String(next);
    if (next) {
      if (progress === 0) entryIndex = tiles.get(boardId) ?? 0;
      moveTo(tiles.get(boardId) ?? 0, true);
    }
    if (immediate || reducedMotion.matches) applyLayout(next ? 1 : 0);
  }

  function applyLayout(next) {
    progress = next;
    arc.visible = progress >= 0.43;
    const reveal = THREE.MathUtils.smoothstep(progress, 0.43, 0.74);
    arc.position.y = screenY - (1 - reveal) * 0.7;
    arc.scale.set(1, Math.max(0.015, reveal), 1);
    for (const [index, board] of entries.entries()) {
      if (progress <= 0.001) {
        board.screen.visible = true;
        continue;
      }
      const stagger = index / Math.max(1, count - 1) * 0.35;
      const stand = THREE.MathUtils.smoothstep(progress, 0, 0.26);
      const jump = THREE.MathUtils.smoothstep(progress, 0.27 + stagger, 0.64 + stagger);
      const offset = beltScroll.index(index - entryIndex + Math.floor(count / 2)) - Math.floor(count / 2);
      const angle = THREE.MathUtils.clamp(offset / visibleItems, -0.47, 0.47) * width / radius;
      const x = radius * Math.sin(angle) - board.x;
      const z = screenZ + radius * (1 - Math.cos(angle)) - board.z;
      board.screen.visible = jump < 1;
      board.screen.position.set(
        x * jump,
        THREE.MathUtils.lerp(2.95, screenY, jump) + Math.sin(Math.PI * jump) * 2.5,
        z * jump
      );
      board.screen.rotation.set(-0.32 * (1 - stand), -angle * jump, 0);
      board.screen.scale.setScalar(1 - jump * 0.16);
    }
  }

  function hit(event, camera, canvas) {
    if (!showing || progress < 0.74) return null;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(curvedScreen, false)[0] ?? null;
  }

  portal?.subscribeAdminChange?.(() => renderTheaterContent());
  applyLayout(0);
  renderTheaterContent();

  return {
    setActive,
    hit,
    step: direction => moveTo(destination + direction),
    pick: hitInfo => moveTo(Math.round(beltScroll.itemAt(position, hitInfo.uv.x))),
    select(id) {
      const index = tiles.get(id);
      if (index !== undefined && index !== selected) moveTo(index);
    },
    projectLabels() {
      // Titles are rendered cleanly inside high-DPI 1536x864 textures without occluding artwork.
    },
    advance(dt, mode = 'ground', focusedId = null) {
      elapsed += dt;
      const target = showing ? 1 : 0;
      if (target !== progress) {
        const next = reducedMotion.matches ? target : progress + Math.sign(target - progress) * dt / 0.85;
        applyLayout(THREE.MathUtils.clamp(next, 0, 1));
      }
      const delta = destination - position;
      position = reducedMotion.matches || Math.abs(delta) < 0.003
        ? destination : position + delta * (1 - Math.exp(-dt * 14));
      beltScroll.seek(position);

      for (const board of entries) {
        board.diorama?.update(showing ? 'front' : mode, board.id === focusedId, elapsed, reducedMotion.matches, progress <= 0.001 ? board.screen : null);
      }
    }
  };
}
