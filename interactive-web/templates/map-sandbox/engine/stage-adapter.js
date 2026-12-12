/* Map Sandbox · Real Internal 3D Instance Adapter (Liberation War 3D Puzzle Map & Zhang Qian Westward) */
(function (global) {
  'use strict';

  function mountZhangQianStage(ctx) {
    const { THREE, bounds, maxAnisotropy, applyClipping } = ctx;
    const root = new THREE.Group();
    root.name = 'map-sandbox-zhang-qian';
    const data = global.ZHANG_QIAN_MAP_DATA;
    const w = bounds.width * 0.94;
    const d = bounds.depth * 0.92;

    const loader = new THREE.TextureLoader();
    const mapTex = loader.load('../../map-sandbox/instances/zhang-qian-westward/assets/western-regions-map.webp');
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = maxAnisotropy;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.22, d),
      [
        new THREE.MeshStandardMaterial({ color: 0xb59c72, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0xb59c72, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0x8d7652, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ color: 0xb59c72, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0xb59c72, roughness: 0.85 })
      ]
    );
    base.position.y = 0.14;
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    // 3D Silk Road route arc & station pins
    const pts = [
      new THREE.Vector3(w * 0.24, 0.28, d * 0.22),
      new THREE.Vector3(w * 0.05, 0.65, d * 0.08),
      new THREE.Vector3(-w * 0.16, 0.72, -d * 0.04),
      new THREE.Vector3(-w * 0.36, 0.32, -d * 0.08)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.055, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x9e2a22, toneMapped: false })
    );
    root.add(tube);

    const pinMat = new THREE.MeshStandardMaterial({ color: 0x9e2a22, roughness: 0.45 });
    for (const p of [pts[0], pts[1], pts[2], pts[3]]) {
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), pinMat);
      pin.position.set(p.x, 0.46, p.z);
      pin.rotation.x = Math.PI;
      root.add(pin);
    }

    applyClipping(root);
    return { root, tick() {}, dispose() {} };
  }

  global.COURSEWARE_MODULES?.register({
    id: 'map-sandbox',
    mode: 'native-3d-stage',
    mount(ctx) {
      const { THREE, instanceId, normalize, applyClipping, reducedMotion, maxAnisotropy } = ctx;
      if (instanceId === 'zhang-qian-westward') {
        return mountZhangQianStage(ctx);
      }

      const root = new THREE.Group();
      root.name = 'map-sandbox-liberation-war';

      if (typeof global.createLiberationWarSpace !== 'function' || !global.LIBERATION_WAR_DATA) {
        return { root, tick() {}, dispose() {} };
      }

      const instance = global.createLiberationWarSpace({
        THREE,
        scene: null,
        renderer: { capabilities: { getMaxAnisotropy: () => maxAnisotropy } },
        camera: null,
        reducedMotion,
        data: global.LIBERATION_WAR_DATA,
        assetBase: '../../map-sandbox/instances/liberation-war/assets',
        embedded: true
      });

      if (instance?.root) {
        root.add(instance.root);
      }

      normalize(root, { padX: 0.94, padZ: 0.92, padY: 1.0, floorOffset: 0.06, ignoreHeight: true });
      applyClipping(root);

      return {
        root,
        tick(dt) {
          instance?.advance?.(performance.now(), dt);
        },
        dispose() {
          instance?.dispose?.();
        }
      };
    }
  });
})(window);
