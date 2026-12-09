function createTemplateGalleryShowcase(scene, stage, boards, layout, reducedMotion, onSelect) {
  const entries = Object.values(boards);
  const count = entries.length;
  const { width, height, radius, screenY, screenZ } = layout;
  const tiles = new Map();
  const labels = [];
  const belt = document.createElement('canvas');
  belt.width = 4096;
  belt.height = 512;
  const paint = belt.getContext('2d');
  const tileWidth = belt.width / count;
  const visibleItems = 2.65;
  const texture = new THREE.CanvasTexture(belt);
  texture.colorSpace = THREE.SRGBColorSpace;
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

  function drawThumbnail(context, image, x, y, width, height) {
    if (!image.naturalWidth) return;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sourceWidth = width / scale, sourceHeight = height / scale;
    context.drawImage(image, (image.naturalWidth - sourceWidth) / 2,
      (image.naturalHeight - sourceHeight) / 2, sourceWidth, sourceHeight, x, y, width, height);
  }

  for (const [index, board] of entries.entries()) {
    const tile = document.createElement('canvas');
    tile.width = 640;
    tile.height = 380;
    const context = tile.getContext('2d');
    const cover = document.createElement('canvas');
    cover.width = 640;
    cover.height = 360;
    const coverPaint = cover.getContext('2d');
    const map = new THREE.CanvasTexture(cover);
    map.colorSpace = THREE.SRGBColorSpace;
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
      coverPaint.fillStyle = '#0b2232';
      coverPaint.fillRect(0, 0, 640, 360);
      drawThumbnail(coverPaint, art, 7, 7, 626, 346);
      context.fillStyle = '#0b2232';
      context.fillRect(0, 0, 640, 380);
      context.strokeStyle = '#56859a';
      context.strokeRect(8, 8, 624, 364);
      drawThumbnail(context, art, 18, 48, 604, 270);
      context.textBaseline = 'middle';
      context.fillStyle = '#b3deed';
      context.font = '600 20px "Microsoft YaHei", sans-serif';
      context.fillText(board.categoryLabel, 18, 27, 604);
      context.fillStyle = '#f0fbff';
      context.font = '700 32px "Microsoft YaHei", sans-serif';
      context.fillText(board.title, 18, 346, 604);
      paint.drawImage(tile, tileWidth * index, 0, tileWidth, belt.height);
      map.needsUpdate = true;
      texture.needsUpdate = true;
    }
    art.addEventListener('load', draw);
    art.src = board.thumb;
    draw();
  }

  function moveTo(next, immediate = reducedMotion.matches) {
    destination = next;
    if (immediate) position = destination;
    selected = beltScroll.index(next);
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
    arc.visible = progress >= .43;
    const reveal = THREE.MathUtils.smoothstep(progress, .43, .74);
    arc.position.y = screenY - (1 - reveal) * .7;
    arc.scale.set(1, Math.max(.015, reveal), 1);
    for (const [index, board] of entries.entries()) {
      const stagger = index / Math.max(1, count - 1) * .35;
      const stand = THREE.MathUtils.smoothstep(progress, 0, .26);
      const jump = THREE.MathUtils.smoothstep(progress, .27 + stagger, .64 + stagger);
      const offset = beltScroll.index(index - entryIndex + Math.floor(count / 2)) - Math.floor(count / 2);
      const angle = THREE.MathUtils.clamp(offset / visibleItems, -.47, .47) * width / radius;
      const x = radius * Math.sin(angle) - board.x;
      const z = screenZ + radius * (1 - Math.cos(angle)) - board.z;
      board.screen.visible = jump < 1;
      board.screen.position.set(
        x * jump,
        THREE.MathUtils.lerp(.24 + stand * 2.55, screenY, jump) + Math.sin(Math.PI * jump) * 3.5,
        z * jump
      );
      board.screen.rotation.set(-Math.PI / 2 * (1 - stand), -angle * jump, 0);
      board.screen.scale.setScalar(1 - jump * .16);
    }
  }

  function hit(event, camera, canvas) {
    if (!showing || progress < .74) return null;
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
    pick: hit => moveTo(Math.round(beltScroll.itemAt(position, hit.uv.x))),
    select(id) {
      const index = tiles.get(id);
      if (index !== undefined && index !== selected) moveTo(index);
    },
    projectLabels(camera, left, right, top, bottom) {
      for (const [index, board] of entries.entries()) {
        const label = labels[index];
        const point = labelPoint.set(board.x, .25, board.z + board.depth * .42).project(camera);
        const x = (point.x + 1) * innerWidth / 2, y = (1 - point.y) * innerHeight / 2;
        const visible = Math.abs(point.z) <= 1;
        const edge = labelPoint.set(board.x + board.width * .42, .25, board.z + board.depth * .42).project(camera);
        const maxWidth = Math.min(235, Math.abs((edge.x + 1) * innerWidth / 2 - x) * 2);
        label.hidden = showing || progress > .04 || !visible || maxWidth < 60
          || x - maxWidth / 2 < left || x + maxWidth / 2 > right || y < top || y > bottom;
        if (label.hidden) continue;
        label.style.left = `${Math.round(x)}px`;
        label.style.top = `${Math.round(y)}px`;
        label.style.maxWidth = `${Math.floor(maxWidth)}px`;
      }
    },
    advance(dt) {
      const target = showing ? 1 : 0;
      if (target !== progress) {
        const next = reducedMotion.matches ? target : progress + Math.sign(target - progress) * dt / 1.45;
        applyLayout(THREE.MathUtils.clamp(next, 0, 1));
      }
      const delta = destination - position;
      position = reducedMotion.matches || Math.abs(delta) < .002
        ? destination : position + delta * (1 - Math.exp(-dt * 13));
      beltScroll.seek(position);
    }
  };
}
