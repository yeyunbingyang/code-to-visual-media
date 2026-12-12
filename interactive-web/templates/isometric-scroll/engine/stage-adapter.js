/* Isometric Scroll · Real Internal 3D Instance Adapter (Song City Architecture & 3D Citizens) */
(function (global) {
  'use strict';

  global.COURSEWARE_MODULES?.register({
    id: 'isometric-scroll',
    mode: 'native-3d-stage',
    mount(ctx) {
      const { THREE, normalize, applyClipping, reducedMotion } = ctx;
      const root = new THREE.Group();
      root.name = 'isometric-scroll-real-instance';

      if (typeof global.createIsometricScrollEngine !== 'function' || !global.SONG_CITY_SCROLL_DATA) {
        return { root, tick() {}, dispose() {} };
      }

      const embeddedEngine = global.createIsometricScrollEngine({
        THREE,
        data: global.SONG_CITY_SCROLL_DATA,
        reducedMotion,
        embedded: true
      });

      if (embeddedEngine?.scene) {
        const children = [...embeddedEngine.scene.children];
        for (const child of children) {
          if (child.isLight) continue;
          root.add(child);
        }
      }

      normalize(root, { padX: 0.94, padZ: 0.92, padY: 1.0, floorOffset: 0.05 });
      applyClipping(root);

      return {
        root,
        tick(dt) {
          embeddedEngine?.tick?.(dt);
        },
        dispose() {}
      };
    }
  });
})(window);
