/* Spatial Canvas Engine · Unified Real Instance Stage Host (Single-Renderer Multi-Stage Scheduler) */
(function (global) {
  'use strict';

  const ACCENT_BY_BOARD = {
    'spatial-canvas-engine': { hex: 0x1d7a6e, css: '#1d7a6e' },
    'popup-book': { hex: 0x9e2a22, css: '#9e2a22' },
    'papercraft-diorama': { hex: 0xc87d4b, css: '#b06434' },
    'map-sandbox': { hex: 0x8d673c, css: '#7c5930' },
    'isometric-scroll': { hex: 0x3b695d, css: '#2e5c50' },
    'gongbi-glb-sandbox': { hex: 0x1f7668, css: '#1a6b5e' },
    'hd2d-pixel-courseware': { hex: 0xc47a3e, css: '#a45d24' },
    'pixel2d-lit-courseware': { hex: 0x2ca2cc, css: '#1e7899' }
  };

  function getActiveInstanceId(templateId) {
    const portal = global.COURSEWARE_PORTAL;
    if (!portal) return 'default';
    const visible = portal.listVisibleInstances(templateId);
    const chosen = visible.find(inst => inst.default) || visible[0];
    return chosen ? chosen.id : 'default';
  }

  function normalizeStageToBounds(root, bounds, THREE, options = {}) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const padX = options.padX ?? 0.92;
    const padZ = options.padZ ?? 0.9;
    const padY = options.padY ?? 1.0;
    const sx = size.x > 1e-4 ? (bounds.width * padX) / size.x : 1;
    const sz = size.z > 1e-4 ? (bounds.depth * padZ) / size.z : 1;
    const sy = size.y > 1e-4 ? (bounds.maxHeight * padY) / size.y : sx;
    const scale = options.ignoreHeight ? Math.min(sx, sz) : Math.min(sx, sz, sy);
    root.scale.multiplyScalar(scale);
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const fitCenter = fitted.getCenter(new THREE.Vector3());
    root.position.x -= fitCenter.x;
    root.position.z -= fitCenter.z;
    root.position.y -= fitted.min.y - (options.floorOffset ?? 0.06);
  }

  function applyClippingAndPick(root, clippingPlanes, pickMeta, THREE) {
    root.traverse(node => {
      if (!node.isMesh && !node.isLine && !node.isLineSegments && !node.isSprite) return;
      const { stageAction } = node.userData;
      if (node.isMesh || stageAction !== undefined) {
        node.userData.pick = stageAction === undefined ? pickMeta : { ...pickMeta, stageAction };
      }
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach(mat => {
        if (!mat) return;
        mat.clippingPlanes = clippingPlanes;
        mat.clipShadows = true;
      });
    });
  }

  function disposeObjectTree(root) {
    if (!root) return;
    root.traverse(node => {
      if (node.geometry && typeof node.geometry.dispose === 'function') {
        node.geometry.dispose();
      }
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach(mat => {
          if (!mat) return;
          if (mat.map && typeof mat.map.dispose === 'function') mat.map.dispose();
          if (typeof mat.dispose === 'function') mat.dispose();
        });
      }
    });
  }

  function buildGroundPlaque(board, index, THREE, maxAnisotropy, accentHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    const portal = global.COURSEWARE_PORTAL;

    function paint() {
      const visible = portal?.listVisibleInstances(board.id) || board.instances || [];
      const activeInst = visible.find(inst => inst.default) || visible[0];
      const instTag = activeInst ? `${activeInst.label} · ${visible.length} 实例` : `${visible.length} 实例`;

      const grad = ctx.createLinearGradient(0, 0, 0, 240);
      grad.addColorStop(0, '#fffdf9');
      grad.addColorStop(1, '#eee7d8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1400, 240);

      // Clean museum top hairline accent + full frame border
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 1400, 10);
      ctx.strokeStyle = 'rgba(24, 30, 32, 0.24)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 1396, 236);

      ctx.textBaseline = 'middle';
      ctx.fillStyle = accentHex;
      ctx.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${String(index + 1).padStart(2, '0')} · ${board.categoryLabel}`, 44, 58, 760);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#47595d';
      ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(instTag, 1356, 58, 540);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#162224';
      ctx.font = '700 54px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.title, 44, 128, 1310);

      ctx.fillStyle = '#526266';
      ctx.font = '500 31px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.subtitle || '', 44, 192, 1310);
    }

    paint();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    portal?.subscribeAdminChange?.(() => {
      paint();
      tex.needsUpdate = true;
    });

    const plaqueW = board.width * 0.92;
    const plaqueH = plaqueW * (240 / 1400);
    const holder = new THREE.Group();
    holder.position.set(0, 0.16, board.depth / 2 + plaqueH * 0.56);

    // Solid museum wedge base supporting the 30 deg beveled nameplate
    const wedgeBase = new THREE.Mesh(
      new THREE.BoxGeometry(plaqueW + 0.14, 0.22, plaqueH * 0.88),
      new THREE.MeshStandardMaterial({ color: 0xddd4c2, roughness: 0.88, metalness: 0.04 })
    );
    wedgeBase.position.set(0, 0.06, -0.04);
    wedgeBase.castShadow = true;
    wedgeBase.receiveShadow = true;
    wedgeBase.userData.pick = { type: 'template-gallery', id: board.id, title: board.title };
    holder.add(wedgeBase);

    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    mesh.position.set(0, 0.34, 0);
    mesh.rotation.x = -Math.PI / 2 + THREE.MathUtils.degToRad(30);
    mesh.userData.pick = { type: 'template-gallery', id: board.id, title: board.title };
    holder.add(mesh);

    holder.userData.faceMesh = mesh;
    return holder;
  }

  // Global staggered hydration queue (1 mount per frame to keep UI smooth)
  const mountQueue = [];
  let queueScheduled = false;

  function enqueueMount(task) {
    mountQueue.push(task);
    if (queueScheduled) return;
    queueScheduled = true;
    const step = () => {
      const next = mountQueue.shift();
      if (next) {
        try { next(); } catch (err) { console.warn('[InstanceStageHost] mount error:', err); }
      }
      if (mountQueue.length) {
        requestAnimationFrame(step);
      } else {
        queueScheduled = false;
      }
    };
    requestAnimationFrame(step);
  }

  function createInstanceStageHost(board, THREE, opts = {}) {
    const index = opts.index ?? 0;
    const maxAnisotropy = opts.maxAnisotropy ?? 8;
    const reducedMotion = opts.reducedMotion || { matches: false };
    const accent = ACCENT_BY_BOARD[board.id] || { hex: 0x1d7a6e, css: '#1d7a6e' };
    const pickMeta = { type: 'template-gallery', id: board.id, title: board.title };

    const group = new THREE.Group();
    group.name = `${board.id}-host`;

    // Scheme A: Stepped Museum Relief Plinth + Ambient Contact Shadow + Hover Glow Strip
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(board.width + 0.9, board.depth + 0.9),
      new THREE.MeshBasicMaterial({ color: 0x182022, transparent: true, opacity: 0.12, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.03;
    group.add(shadowPlane);

    const floatGroup = new THREE.Group();
    group.add(floatGroup);

    // Lower stepped plinth riser
    const lowerPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(board.width + 0.22, 0.14, board.depth + 0.22),
      new THREE.MeshStandardMaterial({ color: 0xd8cfbe, roughness: 0.9, metalness: 0.03 })
    );
    lowerPlinth.position.set(0, 0.11, 0);
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    lowerPlinth.userData.pick = pickMeta;
    floatGroup.add(lowerPlinth);

    // Upper warm-ivory relief museum slab
    const upperSlab = new THREE.Mesh(
      new THREE.BoxGeometry(board.width + 0.06, 0.14, board.depth + 0.06),
      new THREE.MeshStandardMaterial({ color: 0xfcf9f2, roughness: 0.82, metalness: 0.04 })
    );
    upperSlab.position.set(0, 0.25, 0);
    upperSlab.castShadow = true;
    upperSlab.receiveShadow = true;
    upperSlab.userData.pick = pickMeta;
    floatGroup.add(upperSlab);

    // Precision style-colored hairline rim along upper slab
    const rimEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(board.width + 0.08, 0.15, board.depth + 0.08)),
      new THREE.LineBasicMaterial({ color: accent.hex, transparent: true, opacity: 0.72 })
    );
    rimEdge.position.set(0, 0.255, 0);
    floatGroup.add(rimEdge);

    // Ambient base glow strip (illuminates on hover or focus)
    const glowStripMat = new THREE.MeshBasicMaterial({ color: accent.hex, transparent: true, opacity: 0, toneMapped: false });
    const glowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(board.width + 0.28, 0.05, board.depth + 0.28),
      glowStripMat
    );
    glowStrip.position.set(0, 0.19, 0);
    floatGroup.add(glowStrip);

    // Subtle focus-dimming veil placed just above card art when another board is focused
    const dimmerMat = new THREE.MeshBasicMaterial({
      color: 0x161b24,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const dimmerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(board.width + 0.04, board.depth + 0.04),
      dimmerMat
    );
    dimmerMesh.rotation.x = -Math.PI / 2;
    dimmerMesh.position.set(0, 0.355, 0);
    dimmerMesh.visible = false;
    floatGroup.add(dimmerMesh);

    // 30 deg Beveled Museum Nameplate along front edge
    const plaque = buildGroundPlaque(board, index, THREE, maxAnisotropy, accent.css);
    group.add(plaque);

    // 4 world-space clipping planes confining real 3D instances cleanly inside the board aperture
    const halfW = board.width / 2 - 0.18;
    const halfD = board.depth / 2 - 0.18;
    const clippingPlanes = [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -(board.x - halfW)),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), board.x + halfW),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), -(board.z - halfD)),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), board.z + halfD)
    ];

    const bounds = { width: board.width - 0.7, depth: board.depth - 0.7, maxHeight: 3.4 };
    const showcase3D = new THREE.Group();
    showcase3D.position.set(0, 0.26, 0);
    showcase3D.visible = false;
    group.add(showcase3D);

    const mountContainer = new THREE.Group();
    showcase3D.add(mountContainer);

    let activeHandle = null;
    let mountedInstanceId = null;
    let mountToken = 0;
    let liveActive = false;

    function unmountCurrent() {
      const hadActivity = Boolean(activeHandle?.activity);
      mountToken += 1;
      liveActive = false;
      showcase3D.visible = false;
      if (activeHandle) {
        try { activeHandle.dispose?.(); } catch {}
        activeHandle = null;
      }
      mountedInstanceId = null;
      while (mountContainer.children.length) {
        const child = mountContainer.children[0];
        mountContainer.remove(child);
        disposeObjectTree(child);
      }
      if (hadActivity) opts.onActivityChange?.();
    }

    function mountForInstance(instanceId) {
      const mod = global.COURSEWARE_MODULES?.get(board.id);
      if (!mod) return false;
      const token = ++mountToken;
      mountedInstanceId = instanceId;
      liveActive = true;

      enqueueMount(async () => {
        if (token !== mountToken) return;
        if (activeHandle) {
          const hadActivity = Boolean(activeHandle.activity);
          try { activeHandle.dispose?.(); } catch {}
          activeHandle = null;
          if (hadActivity) opts.onActivityChange?.();
        }
        while (mountContainer.children.length) {
          const child = mountContainer.children[0];
          mountContainer.remove(child);
          disposeObjectTree(child);
        }
        try {
          const handle = await mod.mount({
            THREE,
            container: mountContainer,
            board,
            bounds,
            instanceId,
            maxAnisotropy,
            reducedMotion,
            clippingPlanes,
            pickMeta,
            normalize: (root, opt) => normalizeStageToBounds(root, bounds, THREE, opt),
            applyClipping: root => applyClippingAndPick(root, clippingPlanes, pickMeta, THREE)
          });
          if (token !== mountToken) {
            handle?.dispose?.();
            return;
          }
          activeHandle = handle || null;
          if (activeHandle?.root && activeHandle.root.parent !== mountContainer) {
            mountContainer.add(activeHandle.root);
          }
          if (activeHandle?.root) {
            applyClippingAndPick(activeHandle.root, clippingPlanes, pickMeta, THREE);
          }
          if (activeHandle?.activity) opts.onActivityChange?.();
        } catch (err) {
          console.warn(`[InstanceStageHost] Failed to mount ${board.id}/${instanceId}:`, err);
          if (token === mountToken) opts.onMountError?.();
        }
      });
      return true;
    }

    // Hot-reload ONLY if this board currently has an active on-demand live 3D instance
    global.COURSEWARE_PORTAL?.subscribeAdminChange?.(() => {
      if (!liveActive) return;
      const nextInst = getActiveInstanceId(board.id);
      if (nextInst !== mountedInstanceId) {
        mountForInstance(nextInst);
      }
    });

    let currentLift = 0;
    let currentDim = 0;

    return {
      group,
      showcase3D,
      isLive: () => liveActive,
      getActivity: () => liveActive ? activeHandle?.activity : null,
      mountLive() {
        return mountForInstance(getActiveInstanceId(board.id));
      },
      unmountLive: unmountCurrent,
      update(mode, isFocused, elapsed, reduced, screenMesh, isHovered = false, isSelected = false, opts = {}) {
        const relayProgress = Math.max(0, Math.min(1, opts.relayProgress ?? (mode === 'front' ? 1 : 0)));
        const isDimmed = Boolean(opts.isDimmed) && !isFocused && relayProgress < 0.05;
        const plinthAlpha = Math.max(0, 1 - relayProgress * 2.2);

        // Hide plinth & plaque smoothly as relay animation launches cards into Front Coverflow
        const plinthVisible = plinthAlpha > 0.02;
        plaque.visible = plinthVisible;
        floatGroup.visible = plinthVisible;
        shadowPlane.visible = plinthVisible;

        const faceMesh = plaque.userData?.faceMesh;
        if (faceMesh) {
          const targetAngle = mode === 'bird'
            ? -Math.PI / 2 + THREE.MathUtils.degToRad(6)
            : -Math.PI / 2 + THREE.MathUtils.degToRad(30);
          faceMesh.rotation.x = reduced ? targetAngle : faceMesh.rotation.x + (targetAngle - faceMesh.rotation.x) * 0.16;
          faceMesh.material.transparent = plinthAlpha < 0.99 || currentDim > 0.02;
          faceMesh.material.opacity = plinthAlpha * (1 - currentDim * 0.55);
        }

        if (relayProgress > 0.01) {
          showcase3D.visible = false;
          dimmerMesh.visible = false;
          if (screenMesh) {
            // Relay flight takes ownership of screenMesh while relayProgress > 0.01
            screenMesh.visible = false;
          }
          return;
        }

        // Smooth focus-dimming of the other 7 non-focused boards
        const targetDim = isDimmed ? 0.52 : 0;
        currentDim = reduced ? targetDim : currentDim + (targetDim - currentDim) * 0.16;
        dimmerMat.opacity = currentDim;
        dimmerMesh.visible = currentDim > 0.01;

        // Scheme A gentle museum-plinth levitation & ambient base glow on hover / focus
        const highlighted = isHovered || isFocused;
        const targetLift = isDimmed ? -0.05 : (highlighted ? 0.24 : (isSelected ? 0.08 : 0));
        currentLift = reduced ? targetLift : currentLift + (targetLift - currentLift) * 0.16;
        floatGroup.position.y = currentLift;
        glowStripMat.opacity = isDimmed ? 0 : (highlighted ? 0.85 : (isSelected ? 0.32 : 0));
        shadowPlane.material.opacity = (isDimmed ? 0.06 : 0.12 + Math.max(0, currentLift) * 0.28) * plinthAlpha;
        shadowPlane.scale.setScalar(1 + Math.max(0, currentLift) * 0.08);

        // Only render heavy 3D scene if explicitly mounted on-demand for this board
        const show3D = liveActive && Boolean(activeHandle);
        showcase3D.visible = show3D;
        showcase3D.position.y = 0.33 + currentLift;
        if (show3D && typeof activeHandle?.tick === 'function') {
          try { activeHandle.tick(0.016, elapsed, 'high'); } catch {}
        }

        if (screenMesh) {
          screenMesh.visible = !show3D;
          screenMesh.position.set(0, 0.335 + currentLift, 0);
          screenMesh.rotation.set(-Math.PI / 2, 0, 0);
          screenMesh.scale.setScalar(1);
          if (screenMesh.material) {
            screenMesh.material.transparent = false;
            screenMesh.material.opacity = 1;
          }
        }
      },
      dispose: unmountCurrent
    };
  }

  function buildGalleryArchitecturalGuides(rowGuides, scene, THREE, maxAnisotropy = 8) {
    const group = new THREE.Group();
    group.name = 'galleryArchitecturalGuides';
    if (!Array.isArray(rowGuides) || !rowGuides.length) {
      return { group, setOpacity() {} };
    }

    const fadeMaterials = [];

    rowGuides.forEach(row => {
      const accentColor = new THREE.Color(row.accent || '#6c4df6');
      const lineY = 0.036;
      const backZ = row.z - 4.25;
      const leftX = row.minX - 0.6;
      const rightX = row.maxX + 0.6;

      // Subtle architectural datum baseline behind each row
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x8f8a82,
        transparent: true,
        opacity: 0.32
      });
      fadeMaterials.push({ mat: lineMat, base: 0.32 });
      const datumPts = [
        new THREE.Vector3(leftX, lineY, backZ),
        new THREE.Vector3(rightX, lineY, backZ)
      ];
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(datumPts), lineMat));

      // Small corner registration cross-ticks at left & right ends
      const tickMat = new THREE.LineBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.72
      });
      fadeMaterials.push({ mat: tickMat, base: 0.72 });
      const tickPts = [
        new THREE.Vector3(leftX, lineY, backZ - 0.38), new THREE.Vector3(leftX, lineY, backZ + 0.38),
        new THREE.Vector3(leftX - 0.38, lineY, backZ), new THREE.Vector3(leftX + 0.38, lineY, backZ),
        new THREE.Vector3(rightX, lineY, backZ - 0.3), new THREE.Vector3(rightX, lineY, backZ + 0.3)
      ];
      group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tickPts), tickMat));

      // Lightweight warm-paper row-header plaque on the left margin
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 144;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fffdf9';
      ctx.fillRect(0, 0, 640, 144);
      ctx.fillStyle = row.accent || '#6c4df6';
      ctx.fillRect(0, 0, 14, 144);
      ctx.strokeStyle = 'rgba(27, 29, 38, 0.22)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 636, 140);

      ctx.textBaseline = 'middle';
      ctx.fillStyle = row.accent || '#6c4df6';
      ctx.font = '800 32px ui-monospace, Consolas, sans-serif';
      ctx.fillText(row.code || '01', 36, 48);

      ctx.fillStyle = '#5d6577';
      ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`· ${row.count} 个模板`, 96, 48);

      ctx.fillStyle = '#1b1d26';
      ctx.font = '800 44px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(row.label, 36, 102, 576);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      const plaqueMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.94,
        toneMapped: false
      });
      fadeMaterials.push({ mat: plaqueMat, base: 0.94 });
      const plaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.17), plaqueMat);
      plaqueMesh.rotation.x = -Math.PI / 2;
      plaqueMesh.position.set(leftX + 2.6, lineY + 0.015, backZ - 0.85);
      group.add(plaqueMesh);
    });

    // Lightweight Tiangong outer gilded astrolabe & auspicious cloud ring framing the 4-row exhibition
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0xb88b3a,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    fadeMaterials.push({ mat: outerRingMat, base: 0.22 });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(28.4, 28.65, 96), outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.set(0, 0.025, 0.6);
    group.add(outerRing);

    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x1d7a6e,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    fadeMaterials.push({ mat: innerRingMat, base: 0.14 });
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(27.2, 27.32, 96), innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.set(0, 0.024, 0.6);
    group.add(innerRing);

    scene.add(group);
    return {
      group,
      setOpacity(alpha) {
        const clamped = Math.max(0, Math.min(1, alpha));
        group.visible = clamped > 0.02;
        fadeMaterials.forEach(item => {
          item.mat.opacity = item.base * clamped;
        });
      }
    };
  }

  global.COURSEWARE_STAGE_HOST = {
    create: createInstanceStageHost,
    buildGalleryArchitecturalGuides,
    normalizeStageToBounds,
    applyClippingAndPick,
    disposeObjectTree
  };
  // Backward-compatible alias for index.html wiring
  global.buildTemplateBoardDiorama = createInstanceStageHost;
})(window);
