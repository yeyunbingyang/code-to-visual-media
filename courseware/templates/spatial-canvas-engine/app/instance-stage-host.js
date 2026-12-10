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
      if (node.isMesh) {
        node.userData.pick = pickMeta;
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
      const instTag = activeInst ? `${activeInst.label} · 共 ${visible.length} 实例` : `${visible.length} 个实例`;

      ctx.fillStyle = '#fcf9f2';
      ctx.fillRect(0, 0, 1400, 240);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 18, 240);
      ctx.strokeStyle = 'rgba(24, 26, 25, 0.28)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 1396, 236);

      ctx.textBaseline = 'middle';
      ctx.fillStyle = accentHex;
      ctx.font = '700 34px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${String(index + 1).padStart(2, '0')} · ${board.categoryLabel}`, 44, 58, 760);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#3f5256';
      ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(instTag, 1356, 58, 540);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#182426';
      ctx.font = '700 54px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(board.title, 44, 126, 1310);

      ctx.fillStyle = '#4f5e61';
      ctx.font = '500 32px "PingFang SC", "Microsoft YaHei", sans-serif';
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

    const plaqueW = board.width * 0.94;
    const plaqueH = plaqueW * (240 / 1400);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    mesh.position.set(0, 0.28, board.depth / 2 + plaqueH * 0.56);
    mesh.rotation.x = -Math.PI / 2 + 0.14;
    mesh.userData.pick = { type: 'template-gallery', id: board.id, title: board.title };
    return mesh;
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

    // Thin precision plinth border (no extra under-layer)
    const rimMat = new THREE.MeshStandardMaterial({ color: accent.hex, roughness: 0.46, metalness: 0.2 });
    const rw = board.width + 0.16;
    const rd = board.depth + 0.16;
    const addRimBar = (bw, bh, bd, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), rimMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.pick = pickMeta;
      group.add(m);
    };
    addRimBar(rw, 0.1, 0.12, 0, 0.22, rd / 2);
    addRimBar(rw, 0.1, 0.12, 0, 0.22, -rd / 2);
    addRimBar(0.12, 0.1, rd, -rw / 2, 0.22, 0);
    addRimBar(0.12, 0.1, rd, rw / 2, 0.22, 0);

    // Front-edge ground text description nameplate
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
    showcase3D.position.set(0, 0.25, 0);
    group.add(showcase3D);

    // Subtle matte backdrop plane inside the stage (visible while async instance loads)
    const backdropMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(board.width - 0.5, board.depth - 0.5),
      new THREE.MeshStandardMaterial({ color: 0xf0eadc, roughness: 0.92, metalness: 0.02 })
    );
    backdropMesh.rotation.x = -Math.PI / 2;
    backdropMesh.position.y = 0.02;
    backdropMesh.receiveShadow = true;
    backdropMesh.userData.pick = pickMeta;
    showcase3D.add(backdropMesh);

    const mountContainer = new THREE.Group();
    showcase3D.add(mountContainer);

    let activeHandle = null;
    let mountedInstanceId = null;
    let mountToken = 0;
    let foldProgress = 0;

    function unmountCurrent() {
      if (activeHandle) {
        try { activeHandle.dispose?.(); } catch {}
        activeHandle = null;
      }
      while (mountContainer.children.length) {
        const child = mountContainer.children[0];
        mountContainer.remove(child);
        disposeObjectTree(child);
      }
    }

    function mountForInstance(instanceId) {
      const mod = global.COURSEWARE_MODULES?.get(board.id);
      if (!mod) return;
      const token = ++mountToken;
      mountedInstanceId = instanceId;

      enqueueMount(async () => {
        if (token !== mountToken) return;
        unmountCurrent();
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
        } catch (err) {
          console.warn(`[InstanceStageHost] Failed to mount ${board.id}/${instanceId}:`, err);
        }
      });
    }

    // Mount immediately if module is registered, or auto-mount as soon as module registers
    const initialInst = getActiveInstanceId(board.id);
    if (global.COURSEWARE_MODULES?.has(board.id)) {
      mountForInstance(initialInst);
    }
    global.COURSEWARE_MODULES?.onRegister?.(mod => {
      if (mod.id === board.id && !activeHandle) {
        mountForInstance(getActiveInstanceId(board.id));
      }
    });

    // Hot-reload real instance when admin changes the default instance!
    global.COURSEWARE_PORTAL?.subscribeAdminChange?.(() => {
      const nextInst = getActiveInstanceId(board.id);
      if (nextInst !== mountedInstanceId) {
        mountForInstance(nextInst);
      }
    });

    return {
      group,
      showcase3D,
      update(mode, isFocused, elapsed, reduced, screenMesh) {
        const isFront = mode === 'front';
        const target2D = (mode === 'bird' || isFocused) ? 1 : 0;
        if (reduced) foldProgress = target2D;
        else foldProgress += (target2D - foldProgress) * 0.16;

        plaque.visible = !isFront && foldProgress < 0.5;

        if (isFront) {
          showcase3D.visible = false;
          return;
        }

        const show3D = foldProgress < 0.96;
        showcase3D.visible = show3D;
        if (show3D) {
          const ease = 1 - Math.pow(1 - foldProgress, 3);
          if (typeof activeHandle?.setFold === 'function') {
            showcase3D.scale.set(1, 1, 1);
            activeHandle.setFold(ease);
          } else {
            showcase3D.position.set(0, 0.25, 0);
            showcase3D.scale.set(1, Math.max(0.008, 1 - ease), 1);
          }
          // Only tick active 3D stage when upright (saves GPU when folded to 2D or in bird view)
          if (foldProgress < 0.5 && typeof activeHandle?.tick === 'function') {
            try { activeHandle.tick(0.016, elapsed, isFocused ? 'high' : 'overview'); } catch {}
          }
        }

        if (screenMesh) {
          screenMesh.visible = true;
          screenMesh.position.set(0, 0.25, 0);
          screenMesh.rotation.set(-Math.PI / 2, 0, 0);
          screenMesh.scale.setScalar(1);
          if (screenMesh.material) {
            screenMesh.material.transparent = true;
            screenMesh.material.opacity = THREE.MathUtils.smoothstep(foldProgress, 0.15, 0.85);
          }
        }
      },
      dispose: unmountCurrent
    };
  }

  global.COURSEWARE_STAGE_HOST = {
    create: createInstanceStageHost,
    normalizeStageToBounds,
    applyClippingAndPick,
    disposeObjectTree
  };
  // Backward-compatible alias for index.html wiring
  global.buildTemplateBoardDiorama = createInstanceStageHost;
})(window);
