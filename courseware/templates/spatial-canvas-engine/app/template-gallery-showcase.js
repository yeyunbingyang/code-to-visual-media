function createTemplateGalleryShowcase(scene, stage, boards, layout, reducedMotion, onSelect, maxAnisotropy = 8, onOpenPreview = null) {
  const entries = Object.values(boards);
  const count = entries.length;
  const portal = window.COURSEWARE_PORTAL;
  const tiles = new Map();

  // Remove any legacy 2D theater overlay if present
  document.getElementById('templateHoloTheater')?.remove();
  document.body.dataset.holoTheaterActive = 'false';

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

  // Root 3D group for Front Coverflow + Ground Reflection Rings + Bottom 3D Arc Rail
  const holoRoot = new THREE.Group();
  holoRoot.name = '平视全息屏阵';
  holoRoot.visible = false;
  scene.add(holoRoot);

  const deckY = 6.3;
  const deckZ = -5.8;

  // 1) Ground reflection halo rings beneath the floating 3D Coverflow deck
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.1, deckZ);
  holoRoot.add(haloGroup);
  for (const [rIn, rOut, op] of [[5.2, 5.38, 0.42], [8.8, 8.96, 0.28], [12.6, 12.74, 0.16]]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(rIn, rOut, 72),
      new THREE.MeshBasicMaterial({ color: 0x56d8ff, transparent: true, opacity: op, side: THREE.DoubleSide, toneMapped: false })
    );
    ring.rotation.x = -Math.PI / 2;
    haloGroup.add(ring);
  }
  const floorGlow = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 48),
    new THREE.MeshBasicMaterial({ color: 0x0e4d6e, transparent: true, opacity: 0.22, toneMapped: false })
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -0.02;
  haloGroup.add(floorGlow);

  // 2) Bottom floating 3D luminous arc rail
  const arcRailGroup = new THREE.Group();
  arcRailGroup.position.set(0, 1.38, deckZ + 2.3);
  holoRoot.add(arcRailGroup);
  const railRadius = 15.5;
  const railSpread = THREE.MathUtils.degToRad(56);
  const railPoints = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48 - 0.5) * railSpread;
    return new THREE.Vector3(Math.sin(a) * railRadius, -0.72, (1 - Math.cos(a)) * railRadius);
  });
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const railTube = new THREE.Mesh(
    new THREE.TubeGeometry(railCurve, 48, 0.032, 8, false),
    new THREE.MeshBasicMaterial({ color: 0x62e0ff, transparent: true, opacity: 0.78, toneMapped: false })
  );
  arcRailGroup.add(railTube);

  // 3) Build per-board 1600x900 independent textures + Coverflow 3D cards + Arc Rail 3D cards
  const coverflowCards = [];
  const railCards = [];
  const pickTargets = [];

  const mainW = 14.2;
  const mainH = 8.0;

  for (const [index, board] of entries.entries()) {
    tiles.set(board.id, index);

    // 1) Pure unobstructed 1600x900 artwork texture for Ground/Bird museum plinth (zero duplicate text!)
    const pureCanvas = document.createElement('canvas');
    pureCanvas.width = 1600;
    pureCanvas.height = 900;
    const pureCtx = pureCanvas.getContext('2d');
    const pureTex = new THREE.CanvasTexture(pureCanvas);
    pureTex.colorSpace = THREE.SRGBColorSpace;
    pureTex.anisotropy = maxAnisotropy;
    pureTex.minFilter = THREE.LinearMipmapLinearFilter;
    pureTex.magFilter = THREE.LinearFilter;

    // 2) Holographic titled 1600x900 texture for Front 3D Coverflow & bottom 3D arc rail
    const cover = document.createElement('canvas');
    cover.width = 1600;
    cover.height = 900;
    const ctx = cover.getContext('2d');
    const tex = new THREE.CanvasTexture(cover);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    // Bind PURE artwork texture to the ground museum plinth card
    board.screen.material.map = pureTex;
    board.screen.material.needsUpdate = true;

    // Coverflow 3D floating card
    const cardGroup = new THREE.Group();
    const cardMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, toneMapped: false });
    const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(mainW, mainH), cardMat);
    cardMesh.userData.holoPick = { kind: 'coverflow', index, id: board.id };
    cardGroup.add(cardMesh);
    pickTargets.push(cardMesh);

    // Subtle glass backing & luminous cyan border frame
    const backMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(mainW + 0.36, mainH + 0.36),
      new THREE.MeshBasicMaterial({ color: 0x072336, transparent: true, opacity: 0.72, toneMapped: false })
    );
    backMesh.position.z = -0.06;
    cardGroup.add(backMesh);

    const frameMat = new THREE.LineBasicMaterial({ color: 0x76e6ff, transparent: true, opacity: 0.85 });
    const frameLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(mainW + 0.36, mainH + 0.36, 0.08)),
      frameMat
    );
    frameLine.position.z = -0.02;
    cardGroup.add(frameLine);

    holoRoot.add(cardGroup);
    coverflowCards.push({ group: cardGroup, mat: cardMat, backMat: backMesh.material, frameMat, index, id: board.id });

    // Bottom 3D arc rail miniature selector card
    const frac = count > 1 ? index / (count - 1) - 0.5 : 0;
    const angle = frac * railSpread * 0.88;
    const railGroup = new THREE.Group();
    railGroup.position.set(Math.sin(angle) * railRadius, 0, (1 - Math.cos(angle)) * railRadius);
    railGroup.rotation.y = -angle;

    const rMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.88, toneMapped: false });
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.15), rMat);
    rMesh.userData.holoPick = { kind: 'rail', index, id: board.id };
    railGroup.add(rMesh);
    pickTargets.push(rMesh);

    const rEdgeMat = new THREE.LineBasicMaterial({ color: 0x4fc3e8, transparent: true, opacity: 0.55 });
    const rEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.14, 1.24, 0.04)),
      rEdgeMat
    );
    railGroup.add(rEdge);

    arcRailGroup.add(railGroup);
    railCards.push({ group: railGroup, mat: rMat, edgeMat: rEdgeMat, baseY: 0, index, id: board.id });

    // Draw pure 1600x900 ground artwork + titled 1600x900 Front holographic texture
    const art = new Image();
    function draw() {
      const accent = ACCENT_HEX[board.category] || '#1d7a6e';

      // Pure Ground/Bird Museum Artwork (100% clean, zero overlapping text)
      pureCtx.fillStyle = '#f8f4ea';
      pureCtx.fillRect(0, 0, 1600, 900);
      drawThumbnail(pureCtx, art, 14, 14, 1572, 872);
      pureCtx.strokeStyle = 'rgba(24, 32, 34, 0.18)';
      pureCtx.lineWidth = 4;
      pureCtx.strokeRect(14, 14, 1572, 872);
      pureTex.needsUpdate = true;

      // Front 3D Coverflow & Arc Rail Holographic Texture
      ctx.fillStyle = '#081b29';
      ctx.fillRect(0, 0, 1600, 900);
      drawThumbnail(ctx, art, 22, 22, 1556, 856);

      // Subtle bottom scrim for ultra-crisp text legibility
      const grad = ctx.createLinearGradient(0, 560, 0, 878);
      grad.addColorStop(0, 'rgba(7, 21, 33, 0)');
      grad.addColorStop(0.52, 'rgba(7, 21, 33, 0.78)');
      grad.addColorStop(1, 'rgba(7, 21, 33, 0.96)');
      ctx.fillStyle = grad;
      ctx.fillRect(22, 560, 1556, 318);

      // Top accent line
      ctx.fillStyle = accent;
      ctx.fillRect(22, 22, 1556, 8);
      ctx.strokeStyle = 'rgba(130, 228, 255, 0.38)';
      ctx.lineWidth = 3;
      ctx.strokeRect(22, 22, 1556, 856);

      const instCount = portal?.listVisibleInstances(board.id).length || board.instances?.length || 1;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#8ee6ff';
      ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')} · ${board.categoryLabel}`, 54, 710, 1100);

      ctx.fillStyle = '#f5fdff';
      ctx.font = '700 54px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.title, 54, 774, 1180);

      ctx.fillStyle = '#b4d6e6';
      ctx.font = '400 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.subtitle || '', 54, 834, 1180);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#8ee6ff';
      ctx.font = '700 28px ui-monospace, Consolas, monospace';
      ctx.fillText(`${instCount} 个实例`, 1542, 774, 280);
      ctx.textAlign = 'left';

      tex.needsUpdate = true;
    }
    art.addEventListener('load', draw);
    art.src = board.thumb;
    draw();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let progress = 0;
  let position = 0;
  let destination = 0;
  let selected = 0;
  let showing = false;
  let elapsed = 0;

  function cyclicDelta(index, pos) {
    let d = THREE.MathUtils.euclideanModulo(index - pos + count / 2, count) - count / 2;
    if (d < -count / 2) d += count;
    return d;
  }

  function updateCoverflowLayout() {
    const reveal = THREE.MathUtils.smoothstep(progress, 0.12, 1);
    holoRoot.visible = progress > 0.04;
    if (!holoRoot.visible) return;

    haloGroup.scale.setScalar(0.75 + reveal * 0.25);
    arcRailGroup.position.y = THREE.MathUtils.lerp(0.2, 1.38, reveal);

    const wingAngle = THREE.MathUtils.degToRad(28);
    for (const card of coverflowCards) {
      const d = cyclicDelta(card.index, position);
      const absD = Math.abs(d);
      const visible = absD <= 3.3;
      card.group.visible = visible;
      if (!visible) continue;

      const sign = Math.sign(d);
      // Center card faces camera straight (rotation.y = 0); neighbors angle cleanly at +-28 deg
      const centerMix = THREE.MathUtils.smoothstep(absD, 0, 1);
      const x = sign * (centerMix * 9.8 + Math.max(0, absD - 1) * 5.6);
      const z = deckZ - centerMix * 2.5 - Math.max(0, absD - 1) * 2.1;
      const y = deckY + (1 - reveal) * -2.2 + (1 - centerMix) * 0.18;
      const rotY = -sign * wingAngle * centerMix;
      const scale = (1 - centerMix * 0.16 - Math.max(0, absD - 1) * 0.1) * (0.86 + reveal * 0.14);
      const opacity = THREE.MathUtils.clamp((1 - Math.max(0, absD - 1) * 0.34) * reveal, 0.14, 1);

      card.group.position.set(x, y, z);
      card.group.rotation.set(0, rotY, 0);
      card.group.scale.setScalar(Math.max(0.4, scale));
      card.mat.opacity = opacity;
      card.backMat.opacity = 0.72 * opacity;
      card.frameMat.opacity = (absD < 0.35 ? 0.96 : 0.42) * opacity;
      card.frameMat.color.setHex(absD < 0.35 ? 0x86f0ff : 0x3b8eb0);
    }

    for (const r of railCards) {
      const isCurrent = r.index === selected;
      const targetY = isCurrent ? 0.24 : 0;
      r.group.position.y += (targetY - r.group.position.y) * 0.2;
      const targetS = isCurrent ? 1.2 : 0.96;
      const nextS = r.group.scale.x + (targetS - r.group.scale.x) * 0.2;
      r.group.scale.setScalar(nextS);
      r.mat.opacity = (isCurrent ? 1 : 0.72) * reveal;
      r.edgeMat.opacity = (isCurrent ? 0.98 : 0.38) * reveal;
      r.edgeMat.color.setHex(isCurrent ? 0x88f0ff : 0x3a82a3);
    }
  }

  function moveTo(next, immediate = reducedMotion.matches) {
    destination = Math.round(next);
    if (immediate) position = destination;
    selected = THREE.MathUtils.euclideanModulo(destination, count);
    onSelect(entries[selected].id, selected, count);
  }

  function setActive(next, boardId, immediate = false) {
    if (next === showing) return;
    showing = next;
    document.body.dataset.holographicActive = String(next);
    if (next) {
      moveTo(tiles.get(boardId) ?? 0, true);
    }
    if (immediate || reducedMotion.matches) {
      progress = next ? 1 : 0;
      updateCoverflowLayout();
    }
  }

  function hit(event, camera, canvas) {
    if (!showing || progress < 0.5) return null;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false).filter(item => item.object.parent?.visible);
    return hits[0] ?? null;
  }

  function pick(hitInfo) {
    const info = hitInfo?.object?.userData?.holoPick;
    if (!info) return;
    if (info.kind === 'coverflow' && info.index === selected) {
      if (onOpenPreview) onOpenPreview(info.id);
      return;
    }
    const delta = cyclicDelta(info.index, position);
    moveTo(Math.round(position + delta));
  }

  return {
    setActive,
    hit,
    pick,
    step: direction => moveTo(destination + direction),
    select(id) {
      const index = tiles.get(id);
      if (index !== undefined && index !== selected) {
        const delta = cyclicDelta(index, position);
        moveTo(Math.round(position + delta));
      }
    },
    projectLabels() {},
    advance(dt, mode = 'ground', focusedId = null, hoveredId = null, activeSelectedId = null) {
      elapsed += dt;
      const target = showing ? 1 : 0;
      if (target !== progress) {
        const next = reducedMotion.matches ? target : progress + Math.sign(target - progress) * dt / 0.55;
        progress = THREE.MathUtils.clamp(next, 0, 1);
      }
      const delta = destination - position;
      position = reducedMotion.matches || Math.abs(delta) < 0.003
        ? destination : position + delta * (1 - Math.exp(-dt * 12));

      updateCoverflowLayout();

      for (const board of entries) {
        board.group.visible = !showing;
        board.screen.visible = !showing;
        board.diorama?.update(
          showing ? 'front' : mode,
          board.id === focusedId,
          elapsed,
          reducedMotion.matches,
          !showing ? board.screen : null,
          board.id === hoveredId,
          board.id === activeSelectedId
        );
      }
    }
  };
}
