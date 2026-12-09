function createTemplateGalleryShowcase(scene, stage, boards, layout, reducedMotion, onSelect, maxAnisotropy = 8) {
  const entries = Object.values(boards);
  const count = entries.length;
  const { width, height, radius, screenY, screenZ } = layout;
  const tiles = new Map();
  const labels = [];
  const belt = document.createElement('canvas');
  belt.width = Math.min(8192, Math.max(4096, count * 1024));
  belt.height = 1024;
  const paint = belt.getContext('2d');
  const tileWidth = belt.width / count;
  const visibleItems = 2.35;
  const texture = new THREE.CanvasTexture(belt);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  const beltScroll = createHolographicBelt(texture, count, visibleItems);
  const { arc, curvedScreen } = createHolographicArc(layout, scene, texture);
  arc.visible = false;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const labelPoint = new THREE.Vector3();
  let progress = 0;
  let position = 0;
  let destination = 0;
  let selected = 0;
  let entryIndex = 0;
  let showing = false;
  let elapsed = 0;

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

  for (const [index, board] of entries.entries()) {
    const tile = document.createElement('canvas');
    tile.width = 1024;
    tile.height = 608;
    const context = tile.getContext('2d');
    const cover = document.createElement('canvas');
    cover.width = 1280;
    cover.height = 720;
    const coverPaint = cover.getContext('2d');
    const map = new THREE.CanvasTexture(cover);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    board.screen.material.map = map;
    board.screen.material.needsUpdate = true;
    tiles.set(board.id, index);

    const label = document.createElement('span');
    label.className = 'template-gallery-board-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = board.title;
    stage.appendChild(label);
    labels.push(label);

    const art = new Image();
    function draw() {
      // Ground / Bird high-res cover (1280x720)
      coverPaint.fillStyle = '#0b2232';
      coverPaint.fillRect(0, 0, 1280, 720);
      drawThumbnail(coverPaint, art, 14, 14, 1252, 692);
      coverPaint.strokeStyle = 'rgba(130, 214, 240, 0.45)';
      coverPaint.lineWidth = 4;
      coverPaint.strokeRect(14, 14, 1252, 692);

      // Front panoramic arc high-res tile (1024x608 -> belt 8192x1024)
      context.fillStyle = '#081b29';
      context.fillRect(0, 0, 1024, 608);
      context.strokeStyle = '#568fa8';
      context.lineWidth = 3;
      context.strokeRect(12, 12, 1000, 584);
      drawThumbnail(context, art, 28, 74, 968, 434);
      context.textBaseline = 'middle';
      context.fillStyle = '#9fe3f7';
      context.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      context.fillText(board.categoryLabel, 30, 44, 700);
      context.textAlign = 'right';
      context.fillStyle = '#7bb8d0';
      context.font = '600 24px ui-monospace, Consolas, monospace';
      context.fillText(`${board.instances?.length || 1} INST`, 994, 44, 240);
      context.textAlign = 'left';
      context.fillStyle = '#f2fcff';
      context.font = '700 46px "PingFang SC", "Microsoft YaHei", sans-serif';
      context.fillText(board.title, 30, 552, 964);

      paint.drawImage(tile, tileWidth * index, 0, tileWidth, belt.height);
      map.needsUpdate = true;
      texture.needsUpdate = true;
    }
    art.addEventListener('load', draw);
    art.src = board.thumb;
    draw();
  }

  function moveTo(next, immediate = reducedMotion.matches) {
    destination = Math.round(next);
    if (immediate) position = destination;
    selected = beltScroll.index(destination);
    onSelect(entries[selected].id, selected, count);
  }

  function setActive(next, boardId, immediate = false) {
    if (next === showing) return;
    showing = next;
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
        THREE.MathUtils.lerp(0.24 + stand * 2.55, screenY, jump) + Math.sin(Math.PI * jump) * 3.5,
        z * jump
      );
      board.screen.rotation.set(-Math.PI / 2 * (1 - stand), -angle * jump, 0);
      board.screen.scale.setScalar(1 - jump * 0.16);
    }
  }

  function hit(event, camera, canvas) {
    if (!showing || progress < 0.74) return null;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(curvedScreen, false)[0] ?? null;
  }

  applyLayout(0);
  return {
    setActive,
    hit,
    step: direction => moveTo(destination + direction),
    pick: hitInfo => moveTo(Math.round(beltScroll.itemAt(position, hitInfo.uv.x))),
    select(id) {
      const index = tiles.get(id);
      if (index !== undefined && index !== selected) moveTo(index);
    },
    projectLabels(camera, left, right, top, bottom) {
      for (const [index, board] of entries.entries()) {
        const label = labels[index];
        const point = labelPoint.set(board.x, 0.25, board.z + board.depth * 0.42).project(camera);
        const x = (point.x + 1) * innerWidth / 2;
        const y = (1 - point.y) * innerHeight / 2;
        const visible = Math.abs(point.z) <= 1;
        const edge = labelPoint.set(board.x + board.width * 0.42, 0.25, board.z + board.depth * 0.42).project(camera);
        const maxWidth = Math.min(235, Math.abs((edge.x + 1) * innerWidth / 2 - x) * 2);
        label.hidden = showing || progress > 0.04 || !visible || maxWidth < 60
          || x - maxWidth / 2 < left || x + maxWidth / 2 > right || y < top || y > bottom;
        if (label.hidden) continue;
        label.style.left = `${Math.round(x)}px`;
        label.style.top = `${Math.round(y)}px`;
        label.style.maxWidth = `${Math.floor(maxWidth)}px`;
      }
    },
    advance(dt, mode = 'ground', focusedId = null) {
      elapsed += dt;
      const target = showing ? 1 : 0;
      if (target !== progress) {
        const next = reducedMotion.matches ? target : progress + Math.sign(target - progress) * dt / 1.35;
        applyLayout(THREE.MathUtils.clamp(next, 0, 1));
      }
      const delta = destination - position;
      position = reducedMotion.matches || Math.abs(delta) < 0.003
        ? destination : position + delta * (1 - Math.exp(-dt * 14));
      beltScroll.seek(position);

      for (const board of entries) {
        board.diorama?.update(showing ? 'front' : mode, board.id === focusedId, elapsed, reducedMotion.matches);
      }
    }
  };
}
