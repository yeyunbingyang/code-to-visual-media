/* Spatial Canvas Engine · Scheme 1 Open-Air Real Internal 3D Instances + Ground Nameplates + Fold-Flat 2D */
(function (global) {
  'use strict';

  function buildGroundPlaque(board, index, THREE, maxAnisotropy, accentHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    const portal = global.COURSEWARE_PORTAL;

    function paint() {
      const instCount = portal?.listVisibleInstances(board.id).length || board.instances?.length || 1;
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
      ctx.fillText(`${String(index + 1).padStart(2, '0')} · ${board.categoryLabel}`, 44, 58, 920);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#4e5d60';
      ctx.font = '700 32px ui-monospace, Consolas, monospace';
      ctx.fillText(`${instCount} 个实例`, 1356, 58, 320);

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

  function buildTemplateBoardDiorama(board, THREE, opts = {}) {
    const index = opts.index ?? 0;
    const maxAnisotropy = opts.maxAnisotropy ?? 8;
    const reducedMotion = opts.reducedMotion || { matches: false };

    const group = new THREE.Group();
    group.name = `${board.id}-live-stage`;

    const accentByBoard = {
      'spatial-canvas-engine': { hex: 0x1d7a6e, css: '#1d7a6e' },
      'popup-book': { hex: 0x9e2a22, css: '#9e2a22' },
      'papercraft-diorama': { hex: 0xc87d4b, css: '#b06434' },
      'map-sandbox': { hex: 0x8d673c, css: '#7c5930' },
      'isometric-scroll': { hex: 0x3b695d, css: '#2e5c50' },
      'gongbi-glb-sandbox': { hex: 0x1f7668, css: '#1a6b5e' },
      'hd2d-pixel-courseware': { hex: 0xc47a3e, css: '#a45d24' },
      'pixel2d-lit-courseware': { hex: 0x2ca2cc, css: '#1e7899' }
    };
    const accent = accentByBoard[board.id] || { hex: 0x1d7a6e, css: '#1d7a6e' };

    const std = (color, roughness = 0.68, metalness = 0.08, extra = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    const basic = (color, extra = {}) =>
      new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });

    function addBox(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addTexturedFloor(parent, w, d) {
      const loader = new THREE.TextureLoader();
      const map = loader.load(board.thumb);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = maxAnisotropy;
      const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0.04 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.08;
      floor.receiveShadow = true;
      parent.add(floor);
      return floor;
    }

    // Thin precision plinth trim (no extra under-layer)
    const rimMat = std(accent.hex, 0.45, 0.2);
    const w = board.width + 0.16;
    const d = board.depth + 0.16;
    addBox(group, w, 0.1, 0.12, 0, 0.22, d / 2, rimMat);
    addBox(group, w, 0.1, 0.12, 0, 0.22, -d / 2, rimMat);
    addBox(group, 0.12, 0.1, d, -w / 2, 0.22, 0, rimMat);
    addBox(group, 0.12, 0.1, d, w / 2, 0.22, 0, rimMat);

    // Front-edge ground text description nameplate (visible in Ground 45 deg view!)
    const plaque = buildGroundPlaque(board, index, THREE, maxAnisotropy, accent.css);
    group.add(plaque);

    // Open-air Full-Board 3D Live Stage Container (Scheme 1: folds flat along Y when focused/bird)
    const showcase3D = new THREE.Group();
    showcase3D.position.set(0, 0.26, 0);
    group.add(showcase3D);

    const model = new THREE.Group();
    showcase3D.add(model);

    let liveBookInstance = null;

    switch (board.id) {
      case 'popup-book': {
        // REAL INTERNAL INSTANCE: mount actual createMechanicsBookPanel 3D popup book!
        if (typeof global.createMechanicsBookPanel === 'function') {
          const bookHolder = new THREE.Group();
          bookHolder.scale.setScalar(0.76);
          model.add(bookHolder);
          try {
            liveBookInstance = global.createMechanicsBookPanel({
              THREE,
              layout: { id: 'miniPopupBook', x: 0, z: 0, width: 11, depth: 7, center: [0, 1, 0] },
              boardGroup: bookHolder,
              reducedMotion,
              onChapterChange() {},
              onOrbitStep() {},
              onOrbitReset() {}
            });
            liveBookInstance?.setActive?.(false, 'ground');
          } catch {
            addTexturedFloor(model, 9.8, 5.6);
          }
        } else {
          addTexturedFloor(model, 9.8, 5.6);
        }
        break;
      }
      case 'gongbi-glb-sandbox': {
        // REAL INTERNAL INSTANCE: load actual Blender 5.2 garden_mvp.glb via ES module GLTFLoader!
        addTexturedFloor(model, 9.8, 5.6);
        function mountGardenGlb(loader) {
          if (!loader || model.userData.glbMounted) return;
          model.userData.glbMounted = true;
          loader.load(
            '../../3D Diorama/gongbi-glb-sandbox/assets/garden_mvp.glb',
            gltf => {
              const sourceRoot = gltf.scene;
              sourceRoot.updateMatrixWorld(true);
              const holder = new THREE.Group();
              sourceRoot.traverse(node => {
                if (!node.isMesh || !node.geometry) return;
                const srcGeo = node.geometry;
                const geo = new THREE.BufferGeometry();
                const pos = srcGeo.attributes?.position;
                if (!pos) return;
                geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.array), pos.itemSize));
                if (srcGeo.attributes.normal) {
                  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(srcGeo.attributes.normal.array), srcGeo.attributes.normal.itemSize));
                }
                if (srcGeo.attributes.uv) {
                  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(srcGeo.attributes.uv.array), srcGeo.attributes.uv.itemSize));
                }
                if (srcGeo.index) {
                  geo.setIndex(new THREE.BufferAttribute(srcGeo.index.array.slice(), 1));
                }
                if (!srcGeo.attributes.normal) geo.computeVertexNormals();
                const srcMat = Array.isArray(node.material) ? node.material[0] : node.material;
                const matParams = {
                  color: srcMat?.color ? srcMat.color.getHex() : 0xc8d8cc,
                  roughness: srcMat?.roughness ?? 0.78,
                  metalness: srcMat?.metalness ?? 0.05,
                  side: THREE.DoubleSide
                };
                if (srcMat?.map?.image) {
                  const tex = new THREE.Texture(srcMat.map.image);
                  tex.colorSpace = THREE.SRGBColorSpace;
                  tex.flipY = false;
                  tex.needsUpdate = true;
                  matParams.map = tex;
                }
                const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matParams));
                mesh.applyMatrix4(new THREE.Matrix4().fromArray(node.matrixWorld.elements));
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                mesh.userData.pick = { type: 'template-gallery', id: board.id, title: board.title };
                holder.add(mesh);
              });
              const box = new THREE.Box3().setFromObject(holder);
              if (!box.isEmpty()) {
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                const maxSpan = Math.max(size.x, size.z, 0.001);
                const scale = 8.4 / maxSpan;
                holder.scale.setScalar(scale);
                holder.position.set(-center.x * scale, -box.min.y * scale + 0.1, -center.z * scale);
                model.add(holder);
              }
            },
            undefined,
            () => {}
          );
        }
        if (global.COURSEWARE_GLTF_LOADER) mountGardenGlb(global.COURSEWARE_GLTF_LOADER);
        else global.addEventListener('courseware-gltf-ready', () => mountGardenGlb(global.COURSEWARE_GLTF_LOADER), { once: true });
        break;
      }
      case 'spatial-canvas-engine': {
        // Real internal spatial hall miniature with real createHolographicArc!
        addTexturedFloor(model, 9.8, 5.6);
        addBox(model, 8.8, 0.06, 0.08, 0, 0.16, -1.8, basic(0x1d7a6e));
        addBox(model, 0.1, 1.45, 1.0, -3.4, 0.9, 0.2, std(0x9e2a22, 0.45), 0, 0.22, 0);
        addBox(model, 0.1, 1.65, 1.0, -2.7, 1.0, 0.2, std(0x1d7a6e, 0.45), 0, -0.14, 0);
        if (typeof global.createHolographicArc === 'function') {
          const miniTex = new THREE.TextureLoader().load(board.thumb);
          miniTex.colorSpace = THREE.SRGBColorSpace;
          const arcHolder = new THREE.Group();
          arcHolder.position.set(1.2, 0.1, 0.2);
          arcHolder.scale.setScalar(0.14);
          global.createHolographicArc({ width: 24, height: 7.5, radius: 18, screenY: 6.5, screenZ: 0 }, arcHolder, miniTex);
          model.add(arcHolder);
        }
        break;
      }
      case 'map-sandbox': {
        // Real map artwork baseplate + 3D relief & campaign trajectory
        addTexturedFloor(model, 9.8, 5.6);
        addBox(model, 3.6, 0.32, 2.4, -2.0, 0.24, -0.6, std(0xc4b38d, 0.86));
        addBox(model, 2.0, 0.42, 1.4, -2.3, 0.58, -0.8, std(0xa6936c, 0.86));
        const arc1 = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-2.3, 0.85, -0.8),
          new THREE.Vector3(0.3, 2.35, -0.1),
          new THREE.Vector3(2.8, 0.45, 0.8)
        );
        model.add(new THREE.Mesh(new THREE.TubeGeometry(arc1, 24, 0.08, 8, false), basic(0xc93b2b)));
        for (const [fx, fy, fz, col] of [[-2.3, 0.8, -0.8, 0x9e2a22], [2.8, 0.12, 0.8, 0x1d7a6e]]) {
          addBox(model, 0.08, 1.2, 0.08, fx, fy + 0.6, fz, std(0x3a2e22, 0.6));
          addBox(model, 0.56, 0.34, 0.06, fx + 0.28, fy + 1.0, fz, std(col, 0.5));
        }
        break;
      }
      case 'papercraft-diorama': {
        addTexturedFloor(model, 9.8, 5.6);
        addBox(model, 1.85, 1.25, 1.45, -1.5, 0.72, -0.5, std(0xfdf8ef, 0.85));
        const r1 = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.02, 4), std(0xe27748, 0.62));
        r1.position.set(-1.5, 1.82, -0.5);
        r1.rotation.y = Math.PI / 4;
        r1.castShadow = true;
        model.add(r1);
        for (const [tx, tz, h] of [[2.6, -0.9, 1.65], [3.2, 0.6, 1.35], [-3.2, 1.0, 1.4]]) {
          const pine = new THREE.Mesh(new THREE.ConeGeometry(0.54, h, 5), std(0x4b8b68, 0.72));
          pine.position.set(tx, 0.1 + h / 2, tz);
          pine.castShadow = true;
          model.add(pine);
        }
        break;
      }
      case 'isometric-scroll': {
        addTexturedFloor(model, 9.8, 5.6);
        const rollerMat = std(0x5b3a22, 0.52, 0.16);
        for (const sx of [-1, 1]) {
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, board.depth - 0.5, 16), rollerMat);
          roller.rotation.x = Math.PI / 2;
          roller.position.set(sx * 4.95, 0.26, 0);
          roller.castShadow = true;
          model.add(roller);
        }
        for (const [bx, bz, bw, bh, bd] of [[-2.4, -0.5, 1.9, 1.0, 1.5], [0.4, -0.7, 2.2, 1.28, 1.65], [2.9, -0.3, 1.8, 0.92, 1.4]]) {
          addBox(model, bw, bh, bd, bx, 0.1 + bh / 2, bz, std(0xf8f3e6, 0.84));
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.78, 0.82, 4), std(0x2d5e57, 0.62));
          roof.position.set(bx, 0.1 + bh + 0.4, bz);
          roof.rotation.y = Math.PI / 4;
          roof.castShadow = true;
          model.add(roof);
        }
        break;
      }
      case 'hd2d-pixel-courseware': {
        addTexturedFloor(model, 9.8, 5.6);
        addBox(model, 2.1, 2.25, 1.9, 2.1, 1.22, -0.6, std(0x6e5443, 0.78));
        const tRoof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.92, 4), std(0x8e4232, 0.72));
        tRoof.position.set(2.1, 2.78, -0.6);
        tRoof.rotation.y = Math.PI / 4;
        model.add(tRoof);
        addBox(model, 0.62, 0.52, 0.62, 2.1, 1.92, 0.36, basic(0xffd275));
        addBox(model, 2.2, 1.2, 1.8, -2.1, 0.7, -0.3, std(0x574439, 0.8));
        const cRoof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.82, 4), std(0x7c3e2e, 0.72));
        cRoof.position.set(-2.1, 1.7, -0.3);
        cRoof.rotation.y = Math.PI / 4;
        model.add(cRoof);
        addBox(model, 0.42, 0.95, 0.32, -0.2, 0.56, 0.9, std(0x52b6cc, 0.55));
        addBox(model, 0.42, 0.95, 0.32, 0.9, 0.56, 1.05, std(0xd99b52, 0.55));
        break;
      }
      default: {
        addTexturedFloor(model, 9.8, 5.6);
        addBox(model, 8.2, 2.0, 0.14, 0, 1.1, -1.6, std(0x14334a, 0.55));
        addBox(model, 6.6, 1.5, 0.14, -0.3, 0.86, -0.1, std(0x1d4e6e, 0.48));
        addBox(model, 0.46, 0.46, 0.46, -2.1, 1.65, 0.35, basic(0x66e3ff));
        addBox(model, 0.46, 0.46, 0.46, 2.0, 1.4, 0.95, basic(0xffc966));
        break;
      }
    }

    // Scheme 1 Fold-Flat state: 0 = 3D Live Stage upright; 1 = folded flat along Y revealing crisp 2D ground plane
    let foldProgress = 0;

    return {
      group,
      showcase3D,
      update(mode, isFocused, elapsed, reducedMotion, screenMesh) {
        const isFront = mode === 'front';
        const target2D = (mode === 'bird' || isFocused) ? 1 : 0;
        if (reducedMotion) foldProgress = target2D;
        else foldProgress += (target2D - foldProgress) * 0.16;

        plaque.visible = !isFront && foldProgress < 0.5;

        if (isFront) {
          showcase3D.visible = false;
          return;
        }

        if (liveBookInstance?.advance) {
          liveBookInstance.advance(performance.now(), 0.016);
        }

        const show3D = foldProgress < 0.96;
        showcase3D.visible = show3D;
        if (show3D) {
          const ease = 1 - Math.pow(1 - foldProgress, 3);
          showcase3D.position.set(0, 0.26, 0);
          showcase3D.scale.set(1, Math.max(0.008, 1 - ease), 1);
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
      }
    };
  }

  global.buildTemplateBoardDiorama = buildTemplateBoardDiorama;
})(window);
