/* Spatial Canvas Engine · Real Self-Hosted Instance Adapter (4-Panel Hall / 3D Panel Network) */
(function (global) {
  'use strict';

  function mountPanelNetworkStage(ctx) {
    const { THREE, normalize, applyClipping } = ctx;
    const root = new THREE.Group();
    root.name = 'spatial-panel-network-stage';

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.12, 5.6),
      new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.9 })
    );
    base.position.y = 0.06;
    base.receiveShadow = true;
    root.add(base);

    const nodes = [
      { x: 0, y: 1.55, z: -0.2, w: 2.2, h: 1.35, color: 0x1d7a6e },
      { x: -3.2, y: 1.15, z: -1.2, w: 1.7, h: 1.05, color: 0x9e2a22 },
      { x: 3.2, y: 1.15, z: -1.1, w: 1.7, h: 1.05, color: 0x265d82 },
      { x: -2.4, y: 0.95, z: 1.5, w: 1.6, h: 0.95, color: 0x3b6e64 },
      { x: 2.5, y: 0.95, z: 1.45, w: 1.6, h: 0.95, color: 0xb06834 }
    ];

    const panelMeshes = nodes.map(n => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(n.w, n.h, 0.14),
        new THREE.MeshStandardMaterial({ color: n.color, roughness: 0.45, metalness: 0.12 })
      );
      m.position.set(n.x, n.y, n.z);
      m.castShadow = true;
      root.add(m);
      return m;
    });

    // Curved 3D semantic connectors between root hub and child panels
    const center = new THREE.Vector3(nodes[0].x, nodes[0].y, nodes[0].z);
    for (let i = 1; i < nodes.length; i++) {
      const target = new THREE.Vector3(nodes[i].x, nodes[i].y, nodes[i].z);
      const mid = center.clone().lerp(target, 0.5);
      mid.y += 0.65;
      const curve = new THREE.QuadraticBezierCurve3(center, mid, target);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, 0.045, 8, false),
        new THREE.MeshBasicMaterial({ color: nodes[i].color, toneMapped: false })
      );
      root.add(tube);
    }

    normalize(root, { padX: 0.94, padZ: 0.92, padY: 0.95, floorOffset: 0.05 });
    applyClipping(root);

    return {
      root,
      tick(dt, elapsed) {
        if (ctx.reducedMotion.matches) return;
        panelMeshes.forEach((m, idx) => {
          m.position.y = nodes[idx].y + Math.sin(elapsed * 1.8 + idx) * 0.04;
        });
      },
      dispose() {}
    };
  }

  global.COURSEWARE_MODULES?.register({
    id: 'spatial-canvas-engine',
    mode: 'native-3d-stage',
    mount(ctx) {
      const { THREE, instanceId, normalize, applyClipping, maxAnisotropy } = ctx;
      if (instanceId === 'panel-network') {
        return mountPanelNetworkStage(ctx);
      }

      const root = new THREE.Group();
      root.name = 'spatial-hall-4panel-stage';
      const loader = new THREE.TextureLoader();

      // Main warm museum floorplate + green timeline axis
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(9.8, 0.12, 5.6),
        new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.9 })
      );
      floor.position.y = 0.06;
      floor.receiveShadow = true;
      root.add(floor);

      const axis = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.05, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x268a7b, toneMapped: false })
      );
      axis.position.set(0, 0.16, -1.85);
      root.add(axis);

      // Station 1: Real portrait cards using actual gallery .webp textures!
      const portraits = [
        './assets/gallery/crystal-veil.webp',
        './assets/gallery/flower-letter.webp',
        './assets/gallery/blue-silk.webp'
      ];
      const base1 = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.16, 2.7),
        new THREE.MeshStandardMaterial({ color: 0xc8b9dc, roughness: 0.82 })
      );
      base1.position.set(-3.45, 0.18, 0.25);
      root.add(base1);

      portraits.forEach((url, idx) => {
        const tex = loader.load(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAnisotropy;
        const card = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 1.32, 0.06),
          new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
        );
        card.position.set(-4.05 + idx * 0.6, 0.96 + (idx === 1 ? 0.14 : 0), 0.25 + (idx - 1) * 0.18);
        card.rotation.y = (idx - 1) * -0.18;
        card.castShadow = true;
        root.add(card);
      });

      // Station 2: 3x3 Card Motion Matrix
      const base2 = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.16, 2.7),
        new THREE.MeshStandardMaterial({ color: 0xfaf8f3, roughness: 0.85 })
      );
      base2.position.set(-1.1, 0.18, 0.25);
      root.add(base2);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const tile = new THREE.Mesh(
            new THREE.BoxGeometry(0.52, 0.08 + ((r + c) % 3) * 0.08, 0.62),
            new THREE.MeshStandardMaterial({ color: (r + c) % 2 ? 0x268a7b : 0xddebe6, roughness: 0.65 })
          );
          tile.position.set(-1.68 + c * 0.58, 0.34 + ((r + c) % 3) * 0.04, -0.45 + r * 0.72);
          root.add(tile);
        }
      }

      // Station 3: Real createHolographicArc miniature!
      const base3 = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.16, 2.7),
        new THREE.MeshStandardMaterial({ color: 0x091c2b, roughness: 0.65 })
      );
      base3.position.set(1.3, 0.18, 0.25);
      root.add(base3);
      if (typeof global.createHolographicArc === 'function') {
        const holoTex = loader.load('../../../shared/thumbnails/spatial-hall.jpg');
        holoTex.colorSpace = THREE.SRGBColorSpace;
        const arcHolder = new THREE.Group();
        arcHolder.position.set(1.3, 0.14, 0.35);
        arcHolder.scale.setScalar(0.088);
        global.createHolographicArc({ width: 22, height: 8.2, radius: 16, screenY: 8.5, screenZ: 0 }, arcHolder, holoTex);
        root.add(arcHolder);
      }

      // Station 4: Mini Mechanics Popup Book
      const base4 = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.16, 2.7),
        new THREE.MeshStandardMaterial({ color: 0xf9f3e4, roughness: 0.88 })
      );
      base4.position.set(3.6, 0.18, 0.25);
      root.add(base4);
      const bookL = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 1.35), new THREE.MeshStandardMaterial({ color: 0xfffaf0 }));
      bookL.position.set(3.22, 0.32, 0.25);
      bookL.rotation.z = 0.1;
      root.add(bookL);
      const bookR = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 1.35), new THREE.MeshStandardMaterial({ color: 0xf3ead8 }));
      bookR.position.set(3.98, 0.32, 0.25);
      bookR.rotation.z = -0.1;
      root.add(bookR);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 4), new THREE.MeshStandardMaterial({ color: 0xdc6245 }));
      peak.position.set(3.85, 0.72, 0.22);
      peak.rotation.y = Math.PI / 4;
      root.add(peak);

      normalize(root, { padX: 0.95, padZ: 0.92, padY: 0.96, floorOffset: 0.04 });
      applyClipping(root);

      return { root, tick() {}, dispose() {} };
    }
  });
})(window);
