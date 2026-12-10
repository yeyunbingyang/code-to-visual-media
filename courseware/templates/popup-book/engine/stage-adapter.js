/* Popup Book · Real Internal 3D Instance Adapter (createMechanicsBookPanel) */
(function (global) {
  'use strict';

  global.COURSEWARE_MODULES?.register({
    id: 'popup-book',
    mode: 'native-3d-stage',
    mount(ctx) {
      const { THREE, normalize, applyClipping, reducedMotion } = ctx;
      const root = new THREE.Group();
      root.name = 'popup-book-real-instance';

      if (typeof global.createMechanicsBookPanel !== 'function') {
        return { root, tick() {}, dispose() {} };
      }

      const bookHolder = new THREE.Group();
      root.add(bookHolder);

      const instance = global.createMechanicsBookPanel({
        THREE,
        layout: { id: 'embeddedPopupBook', x: 0, z: 0, width: 11, depth: 7, center: [0, 1, 0] },
        boardGroup: bookHolder,
        reducedMotion,
        onChapterChange() {},
        onOrbitStep() {},
        onOrbitReset() {}
      });
      instance?.setActive?.(false, 'ground');
      // Advance once to ensure initial fold geometry is positioned cleanly
      instance?.advance?.(performance.now(), 0.016);

      normalize(root, { padX: 0.84, padZ: 0.84, padY: 0.94, floorOffset: 0.08 });
      applyClipping(root);

      return {
        root,
        tick(dt) {
          instance?.advance?.(performance.now(), dt);
        },
        dispose() {
          instance?.setActive?.(false, 'ground');
        }
      };
    }
  });
})(window);
