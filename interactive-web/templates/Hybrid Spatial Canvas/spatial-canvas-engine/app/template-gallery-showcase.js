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

  const deckY = 6.25;
  const deckZ = -6.0;

  // 1) Tiangong gilded astrolabe & celadon floor rings beneath the floating 3D Coverflow deck
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.08, deckZ);
  holoRoot.add(haloGroup);
  const haloMats = [];
  for (const [rIn, rOut, op, hex] of [
    [5.0, 5.14, 0.34, 0xb88b3a],
    [8.5, 8.62, 0.24, 0x1d7a6e],
    [12.2, 12.32, 0.16, 0xb88b3a]
  ]) {
    const rMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, side: THREE.DoubleSide, toneMapped: false });
    haloMats.push({ mat: rMat, base: op });
    const ring = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 72), rMat);
    ring.rotation.x = -Math.PI / 2;
    haloGroup.add(ring);
  }
  const floorGlowMat = new THREE.MeshBasicMaterial({ color: 0xe4dac4, transparent: true, opacity: 0.32, toneMapped: false });
  haloMats.push({ mat: floorGlowMat, base: 0.32 });
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(10.2, 48), floorGlowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -0.02;
  haloGroup.add(floorGlow);

  // 2) Bottom floating 3D gilded cloud-arc rail
  const arcRailBaseY = 2.05;
  const arcRailGroup = new THREE.Group();
  arcRailGroup.position.set(0, arcRailBaseY, deckZ + 2.6);
  holoRoot.add(arcRailGroup);
  const railRadius = 15.2;
  const railSpread = THREE.MathUtils.degToRad(54);
  const railPoints = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48 - 0.5) * railSpread;
    return new THREE.Vector3(Math.sin(a) * railRadius, -0.72, (1 - Math.cos(a)) * railRadius);
  });
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const railTubeMat = new THREE.MeshBasicMaterial({ color: 0xa67c37, transparent: true, opacity: 0.68, toneMapped: false });
  const railTube = new THREE.Mesh(
    new THREE.TubeGeometry(railCurve, 48, 0.032, 8, false),
    railTubeMat
  );
  arcRailGroup.add(railTube);

  // Vermilion jade anchor bead beneath the active arc-rail card
  const activeAnchorMat = new THREE.MeshBasicMaterial({ color: 0x9e2a22, transparent: true, opacity: 0.96, toneMapped: false });
  const activeAnchorDot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), activeAnchorMat);
  arcRailGroup.add(activeAnchorDot);

  // 3) Build per-board 1600x900 independent textures + Coverflow 3D cards + Arc Rail 3D cards
  const coverflowCards = [];
  const railCards = [];
  const pickTargets = [];

  const mainW = 11.4;
  const mainH = 6.4;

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

    // Warm-ivory museum backing & soft-ink border frame (matches Ground/Bird aesthetic!)
    const backMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(mainW + 0.42, mainH + 0.42),
      new THREE.MeshBasicMaterial({ color: 0xfffdf9, transparent: true, opacity: 0.96, toneMapped: false })
    );
    backMesh.position.z = -0.06;
    cardGroup.add(backMesh);

    const frameMat = new THREE.LineBasicMaterial({ color: 0x1b1d26, transparent: true, opacity: 0.72 });
    const frameLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(mainW + 0.42, mainH + 0.42, 0.08)),
      frameMat
    );
    frameLine.position.z = -0.02;
    cardGroup.add(frameLine);

    holoRoot.add(cardGroup);
    coverflowCards.push({
      group: cardGroup,
      mat: cardMat,
      backMat: backMesh.material,
      frameMat,
      index,
      id: board.id,
      groundX: board.x,
      groundZ: board.z,
      groundScaleX: (board.width || 11.4) / mainW,
      groundScaleY: (board.depth || 7.0) / mainH
    });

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

    const rEdgeMat = new THREE.LineBasicMaterial({ color: 0x7c67e8, transparent: true, opacity: 0.55 });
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

      // Front 3D Coverflow & Arc Rail Museum Card Texture (Cohesive Warm-Ivory Mat + Clean Ink Caption)
      ctx.fillStyle = '#fffdf9';
      ctx.fillRect(0, 0, 1600, 900);
      drawThumbnail(ctx, art, 22, 22, 1556, 856);

      // Gentle bottom caption scrim for ultra-crisp legibility without harsh sci-fi neon
      const grad = ctx.createLinearGradient(0, 590, 0, 878);
      grad.addColorStop(0, 'rgba(24, 27, 38, 0)');
      grad.addColorStop(0.54, 'rgba(24, 27, 38, 0.74)');
      grad.addColorStop(1, 'rgba(24, 27, 38, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(22, 590, 1556, 288);

      // Top style accent bar & crisp mat border
      ctx.fillStyle = accent;
      ctx.fillRect(22, 22, 1556, 10);
      ctx.strokeStyle = 'rgba(27, 29, 38, 0.22)';
      ctx.lineWidth = 4;
      ctx.strokeRect(22, 22, 1556, 856);

      const instCount = portal?.listVisibleInstances(board.id).length || board.instances?.length || 1;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fbed9e';
      ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')} · ${board.categoryLabel}`, 54, 712, 1100);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 54px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.title, 54, 774, 1180);

      ctx.fillStyle = '#d8deeb';
      ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.subtitle || '', 54, 834, 1180);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fbed9e';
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
    const isTransitioning = progress > 0.005 && progress < 0.995;
    const chromeReveal = THREE.MathUtils.smoothstep(progress, 0.65, 1);
    holoRoot.visible = progress > 0.005;
    if (!holoRoot.visible) return;

    haloGroup.visible = chromeReveal > 0.01;
    haloGroup.scale.setScalar(0.72 + chromeReveal * 0.28);
    for (const h of haloMats) h.mat.opacity = h.base * chromeReveal;

    arcRailGroup.visible = chromeReveal > 0.01;
    arcRailGroup.position.y = THREE.MathUtils.lerp(0.85, arcRailBaseY, chromeReveal);
    railTubeMat.opacity = 0.78 * chromeReveal;
    activeAnchorMat.opacity = 0.95 * chromeReveal;

    const wingAngle = THREE.MathUtils.degToRad(28);
    for (const card of coverflowCards) {
      const d = cyclicDelta(card.index, position);
      const absD = Math.abs(d);
      const visibleInDeck = absD <= 3.3;
      const visible = isTransitioning || visibleInDeck;
      card.group.visible = visible;
      if (!visible) continue;

      const sign = Math.sign(d);
      const centerMix = THREE.MathUtils.smoothstep(absD, 0, 1);
      const targetX = sign * (centerMix * 9.0 + Math.max(0, absD - 1) * 5.2);
      const targetZ = deckZ - centerMix * 2.4 - Math.max(0, absD - 1) * 2.0;
      const targetY = deckY + (1 - centerMix) * 0.16;
      const targetRotY = -sign * wingAngle * centerMix;
      const targetScale = Math.max(0.42, 1 - centerMix * 0.16 - Math.max(0, absD - 1) * 0.1);
      const targetOpacity = visibleInDeck
        ? THREE.MathUtils.clamp(1 - Math.max(0, absD - 1) * 0.34, 0.16, 1)
        : 0;

      // Full-chain staggered 8-card parabolic relay flight between ground plinth & Coverflow slot
      const stagger = count > 1 ? (card.index / (count - 1)) * 0.16 : 0;
      const localT = THREE.MathUtils.clamp((progress - stagger * 0.6) / (1 - stagger * 0.6), 0, 1);
      const ease = localT < 0.5
        ? 4 * localT * localT * localT
        : 1 - Math.pow(-2 * localT + 2, 3) / 2;
      const arcLift = Math.sin(ease * Math.PI) * (2.5 + (card.index % 3) * 0.35);

      const x = THREE.MathUtils.lerp(card.groundX, targetX, ease);
      const y = THREE.MathUtils.lerp(0.36, targetY, ease) + arcLift;
      const z = THREE.MathUtils.lerp(card.groundZ, targetZ, ease);
      const rotX = THREE.MathUtils.lerp(-Math.PI / 2, 0, ease);
      const rotY = THREE.MathUtils.lerp(0, targetRotY, ease);
      const sx = THREE.MathUtils.lerp(card.groundScaleX, targetScale, ease);
      const sy = THREE.MathUtils.lerp(card.groundScaleY, targetScale, ease);

      card.group.position.set(x, y, z);
      card.group.rotation.set(rotX, rotY, 0);
      card.group.scale.set(sx, sy, 1);

      const cardOpacity = THREE.MathUtils.lerp(1, targetOpacity, ease);
      card.mat.opacity = cardOpacity;
      card.backMat.opacity = 0.96 * cardOpacity * chromeReveal;
      card.frameMat.opacity = (absD < 0.35 ? 0.92 : 0.42) * cardOpacity * chromeReveal;
      card.frameMat.color.setHex(absD < 0.35 ? 0x9e2a22 : 0x8a7d66);
    }

    for (const r of railCards) {
      const isCurrent = r.index === selected;
      const targetY = isCurrent ? 0.32 : 0;
      r.group.position.y += (targetY - r.group.position.y) * 0.22;
      const targetS = isCurrent ? 1.24 : 0.95;
      const nextS = r.group.scale.x + (targetS - r.group.scale.x) * 0.22;
      r.group.scale.setScalar(nextS);
      r.mat.opacity = (isCurrent ? 1 : 0.84) * chromeReveal;
      r.edgeMat.opacity = (isCurrent ? 0.98 : 0.48) * chromeReveal;
      r.edgeMat.color.setHex(isCurrent ? 0x9e2a22 : 0x8a7d66);
      if (isCurrent) {
        activeAnchorDot.position.set(r.group.position.x, -0.72, r.group.position.z);
      }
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
    getHolographicBlend: () => THREE.MathUtils.smoothstep(progress, 0.18, 0.85),
    getRelayProgress: () => progress,
    projectLabels() {},
    advance(dt, mode = 'ground', focusedId = null, hoveredId = null, activeSelectedId = null) {
      elapsed += dt;
      const target = showing ? 1 : 0;
      if (target !== progress) {
        const next = reducedMotion.matches ? target : progress + Math.sign(target - progress) * dt / 0.76;
        progress = THREE.MathUtils.clamp(next, 0, 1);
      }
      const delta = destination - position;
      position = reducedMotion.matches || Math.abs(delta) < 0.003
        ? destination : position + delta * (1 - Math.exp(-dt * 12));

      updateCoverflowLayout();

      const hasFocus = Boolean(focusedId) && progress < 0.05;
      for (const board of entries) {
        const boardVisible = progress < 0.5;
        board.group.visible = boardVisible;
        board.diorama?.update(
          showing ? 'front' : mode,
          board.id === focusedId,
          elapsed,
          reducedMotion.matches,
          progress < 0.01 ? board.screen : null,
          board.id === hoveredId,
          board.id === activeSelectedId,
          { isDimmed: hasFocus && board.id !== focusedId, relayProgress: progress }
        );
      }
    }
  };
}
