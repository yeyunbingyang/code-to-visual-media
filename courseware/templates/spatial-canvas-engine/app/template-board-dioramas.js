/* Spatial Canvas Engine · Style-Matched 3D Miniature Dioramas for Template Gallery Boards */
(function (global) {
  'use strict';

  function buildTemplateBoardDiorama(board, THREE) {
    const group = new THREE.Group();
    group.name = `${board.id}-diorama`;
    const diorama = new THREE.Group();
    diorama.position.set(board.width * 0.31, 0.24, -board.depth * 0.24);
    group.add(diorama);

    const std = (color, roughness = 0.72, metalness = 0.08, extra = {}) =>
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

    function addRim(color, height = 0.08, thickness = 0.14) {
      const mat = std(color, 0.55, 0.15);
      const w = board.width + thickness * 0.5;
      const d = board.depth + thickness * 0.5;
      addBox(group, w, height, thickness, 0, 0.22, d / 2, mat);
      addBox(group, w, height, thickness, 0, 0.22, -d / 2, mat);
      addBox(group, thickness, height, d, -w / 2, 0.22, 0, mat);
      addBox(group, thickness, height, d, w / 2, 0.22, 0, mat);
    }

    switch (board.id) {
      case 'spatial-canvas-engine': {
        addRim(0x1d7a6e, 0.07, 0.12);
        addBox(diorama, 1.9, 0.08, 1.3, 0, 0.04, 0, std(0xfcf9f2, 0.85));
        addBox(diorama, 0.44, 0.68, 0.08, -0.5, 0.42, 0.15, std(0x1d7a6e, 0.45), 0, 0.2, 0);
        addBox(diorama, 0.48, 0.86, 0.08, 0, 0.52, -0.05, std(0x9e2a22, 0.45), 0, 0, 0);
        addBox(diorama, 0.44, 0.58, 0.08, 0.5, 0.37, 0.12, std(0x28474d, 0.45), 0, -0.2, 0);
        break;
      }
      case 'popup-book': {
        addRim(0x9e2a22, 0.07, 0.12);
        addBox(diorama, 0.96, 0.06, 1.25, -0.52, 0.08, 0, std(0xfffaf0, 0.9), 0, 0, 0.14);
        addBox(diorama, 0.96, 0.06, 1.25, 0.52, 0.08, 0, std(0xf3ead8, 0.9), 0, 0, -0.14);
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 0.85, 4),
          std(0xdc6245, 0.62)
        );
        cone.position.set(0, 0.46, 0);
        cone.rotation.y = Math.PI / 4;
        cone.castShadow = true;
        diorama.add(cone);
        addBox(diorama, 0.12, 0.03, 0.55, 0, 0.04, 0.65, std(0x9e2a22, 0.7));
        break;
      }
      case 'papercraft-diorama': {
        addRim(0xd29c68, 0.08, 0.14);
        addBox(diorama, 1.9, 0.14, 1.3, 0, 0.07, 0, std(0xe8dfd0, 0.88));
        addBox(diorama, 1.2, 0.12, 0.9, -0.18, 0.2, 0, std(0xd7cbb8, 0.88));
        addBox(diorama, 0.62, 0.42, 0.52, -0.2, 0.47, 0, std(0xfaf5ec, 0.85));
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 4), std(0xe3784a, 0.65));
        roof.position.set(-0.2, 0.86, 0);
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        diorama.add(roof);
        const tree = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 5), std(0x4b8b68, 0.72));
        tree.position.set(0.55, 0.46, 0.15);
        tree.castShadow = true;
        diorama.add(tree);
        break;
      }
      case 'map-sandbox': {
        addRim(0x8e6b43, 0.08, 0.14);
        addBox(diorama, 1.95, 0.14, 1.35, 0, 0.07, 0, std(0xd5c7a8, 0.88));
        addBox(diorama, 1.1, 0.18, 0.75, -0.25, 0.23, -0.1, std(0xbcae8a, 0.85));
        addBox(diorama, 0.58, 0.22, 0.46, -0.35, 0.43, -0.15, std(0xa39370, 0.85));
        addBox(diorama, 0.05, 0.68, 0.05, 0.55, 0.48, 0.22, std(0x3a2f24, 0.6));
        addBox(diorama, 0.28, 0.18, 0.04, 0.68, 0.72, 0.22, std(0x9e2a22, 0.5));
        break;
      }
      case 'isometric-scroll': {
        addRim(0x526b5c, 0.07, 0.12);
        const rollerMat = std(0x593a24, 0.62, 0.12);
        for (const sx of [-1, 1]) {
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, board.depth * 0.92, 12), rollerMat);
          roller.rotation.x = Math.PI / 2;
          roller.position.set(sx * (board.width / 2 + 0.16), 0.22, 0);
          roller.castShadow = true;
          group.add(roller);
        }
        addBox(diorama, 1.65, 0.1, 1.15, 0, 0.05, 0, std(0xd9e1d2, 0.86));
        addBox(diorama, 0.64, 0.44, 0.64, 0, 0.32, 0, std(0xf7f2e6, 0.85));
        const eaves = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.38, 4), std(0x2f5f59, 0.68));
        eaves.position.set(0, 0.72, 0);
        eaves.rotation.y = Math.PI / 4;
        eaves.castShadow = true;
        diorama.add(eaves);
        break;
      }
      case 'gongbi-glb-sandbox': {
        addRim(0x2a7a6d, 0.08, 0.14);
        addBox(diorama, 1.85, 0.1, 1.28, 0, 0.05, 0, std(0xe9e4d3, 0.85));
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), std(0x4f9a8c, 0.32, 0.1));
        pond.position.set(-0.22, 0.12, 0.12);
        diorama.add(pond);
        addBox(diorama, 0.52, 0.38, 0.52, 0.42, 0.29, -0.12, std(0xfaf6eb, 0.82));
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.34, 4), std(0x20685c, 0.6));
        roof.position.set(0.42, 0.64, -0.12);
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        diorama.add(roof);
        break;
      }
      case 'hd2d-pixel-courseware': {
        addRim(0x3b2a22, 0.09, 0.16);
        addBox(diorama, 1.8, 0.14, 1.24, 0, 0.07, 0, std(0x231c1a, 0.85));
        addBox(diorama, 0.34, 0.76, 0.34, -0.5, 0.52, 0.1, std(0x6e4a35, 0.8));
        addBox(diorama, 0.34, 0.96, 0.34, 0, 0.62, -0.12, std(0x3c6e71, 0.75));
        addBox(diorama, 0.34, 0.58, 0.34, 0.5, 0.43, 0.14, std(0x9e4b3a, 0.8));
        addBox(diorama, 0.22, 0.22, 0.22, 0, 1.2, -0.12, basic(0xffc966));
        break;
      }
      default: {
        // pixel2d-lit-courseware & fallback
        addRim(0x1f5f7a, 0.08, 0.14);
        addBox(diorama, 1.8, 0.12, 1.2, 0, 0.06, 0, std(0x0b1f2e, 0.75));
        addBox(diorama, 1.35, 0.72, 0.08, 0, 0.48, -0.24, std(0x143850, 0.55));
        addBox(diorama, 0.9, 0.52, 0.08, -0.15, 0.38, 0.04, std(0x1e5b78, 0.45));
        addBox(diorama, 0.2, 0.2, 0.2, 0.46, 0.62, 0.2, basic(0x66e3ff));
        addBox(diorama, 0.16, 0.16, 0.16, -0.46, 0.54, 0.24, basic(0xffb84d));
        break;
      }
    }

    const baseDioramaY = diorama.position.y;
    const baseDioramaScale = 1;

    return {
      group,
      diorama,
      update(mode, isFocused, elapsed, reducedMotion) {
        if (mode === 'front') {
          diorama.visible = false;
          return;
        }
        diorama.visible = true;
        const targetLift = isFocused ? 0.28 : 0;
        const bob = !reducedMotion && isFocused ? Math.sin(elapsed * 2.2) * 0.05 : 0;
        const targetY = baseDioramaY + targetLift + bob;
        diorama.position.y += (targetY - diorama.position.y) * 0.16;
        const targetScale = isFocused ? 1.14 : (mode === 'bird' ? 1.05 : baseDioramaScale);
        const s = diorama.scale.x + (targetScale - diorama.scale.x) * 0.16;
        diorama.scale.setScalar(s);
        if (!reducedMotion && isFocused) {
          diorama.rotation.y = Math.sin(elapsed * 0.9) * 0.18;
        } else {
          diorama.rotation.y += (0 - diorama.rotation.y) * 0.14;
        }
      }
    };
  }

  global.buildTemplateBoardDiorama = buildTemplateBoardDiorama;
})(window);
