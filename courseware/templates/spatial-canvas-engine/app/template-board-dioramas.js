/* Spatial Canvas Engine · Architectural 3D Exhibition Booths & Zone Plinths */
(function (global) {
  'use strict';

  const ZONE_PALETTE = {
    canvas: { deck: 0xeae5d8, border: 0x1d7a6e, line: 0x1d7a6e },
    paper: { deck: 0xeee6d8, border: 0x9e2a22, line: 0x9e2a22 },
    pixel: { deck: 0xdce3e8, border: 0x225a7a, line: 0x225a7a }
  };

  function buildTemplateZoneBands(zoneBands, scene, THREE) {
    if (!Array.isArray(zoneBands) || !zoneBands.length) return null;
    const root = new THREE.Group();
    root.name = '风格分区展台';
    for (const band of zoneBands) {
      const colors = ZONE_PALETTE[band.category] || ZONE_PALETTE.canvas;
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(band.width, 0.08, band.depth),
        new THREE.MeshStandardMaterial({ color: colors.deck, roughness: 0.92, metalness: 0.02 })
      );
      deck.position.set(band.x, 0.04, band.z);
      deck.receiveShadow = true;
      root.add(deck);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(band.width + 0.06, 0.09, band.depth + 0.06)),
        new THREE.LineBasicMaterial({ color: colors.border, transparent: true, opacity: 0.45 })
      );
      edges.position.set(band.x, 0.05, band.z);
      root.add(edges);
    }
    scene.add(root);
    return root;
  }

  function buildTemplateBoardDiorama(board, THREE) {
    const group = new THREE.Group();
    group.name = `${board.id}-booth`;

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

    const accentByBoard = {
      'spatial-canvas-engine': 0x1d7a6e,
      'popup-book': 0x9e2a22,
      'papercraft-diorama': 0xc87d4b,
      'map-sandbox': 0x8d673c,
      'isometric-scroll': 0x3b695d,
      'gongbi-glb-sandbox': 0x1f7668,
      'hd2d-pixel-courseware': 0xb56b35,
      'pixel2d-lit-courseware': 0x2689b2
    };
    const accent = accentByBoard[board.id] || 0x1d7a6e;

    // Architectural double-stepped pedestal rim
    const rimMat = std(accent, 0.48, 0.22);
    const w = board.width + 0.24;
    const d = board.depth + 0.24;
    addBox(group, w, 0.14, 0.18, 0, 0.23, d / 2, rimMat);
    addBox(group, w, 0.14, 0.18, 0, 0.23, -d / 2, rimMat);
    addBox(group, 0.18, 0.14, d, -w / 2, 0.23, 0, rimMat);
    addBox(group, 0.18, 0.14, d, w / 2, 0.23, 0, rimMat);

    // Focus glow perimeter
    const focusRingMat = basic(accent, { transparent: true, opacity: 0.0 });
    const focusRing = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.34, 0.18, d + 0.34)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.0 })
    );
    focusRing.position.set(0, 0.25, 0);
    group.add(focusRing);

    // Foreground 3D style-matched architectural diorama (sits on front-right pedestal apron)
    const diorama = new THREE.Group();
    diorama.position.set(board.width * 0.34, 0.28, -board.depth * 0.28);
    group.add(diorama);

    switch (board.id) {
      case 'spatial-canvas-engine': {
        addBox(diorama, 2.5, 0.14, 1.55, 0, 0.07, 0, std(0xfaf6ec, 0.85));
        addBox(diorama, 0.56, 1.05, 0.08, -0.68, 0.68, 0.14, std(0x1d7a6e, 0.4), 0, 0.24, 0);
        addBox(diorama, 0.62, 1.32, 0.08, 0, 0.82, -0.1, std(0x9e2a22, 0.4), 0, 0, 0);
        addBox(diorama, 0.56, 0.92, 0.08, 0.68, 0.62, 0.16, std(0x26444b, 0.4), 0, -0.24, 0);
        addBox(diorama, 2.0, 0.05, 0.05, 0, 0.22, 0.52, std(0xb9965b, 0.35, 0.55));
        break;
      }
      case 'popup-book': {
        addBox(diorama, 1.28, 0.08, 1.55, -0.66, 0.1, 0, std(0xfffaf0, 0.88), 0, 0, 0.16);
        addBox(diorama, 1.28, 0.08, 1.55, 0.66, 0.1, 0, std(0xf2e9d6, 0.88), 0, 0, -0.16);
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.18, 4), std(0xdc6245, 0.62));
        peak.position.set(0, 0.66, -0.05);
        peak.rotation.y = Math.PI / 4;
        peak.castShadow = true;
        diorama.add(peak);
        const sidePeak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 4), std(0x2d7b6f, 0.65));
        sidePeak.position.set(-0.48, 0.44, 0.18);
        sidePeak.rotation.y = Math.PI / 5;
        sidePeak.castShadow = true;
        diorama.add(sidePeak);
        addBox(diorama, 0.14, 0.04, 0.72, 0, 0.06, 0.78, std(0x9e2a22, 0.6));
        break;
      }
      case 'papercraft-diorama': {
        addBox(diorama, 2.5, 0.18, 1.6, 0, 0.09, 0, std(0xeae0cf, 0.88));
        addBox(diorama, 1.75, 0.16, 1.15, -0.18, 0.26, -0.05, std(0xd9ccb7, 0.88));
        addBox(diorama, 0.82, 0.56, 0.68, -0.22, 0.62, -0.05, std(0xfdf8ef, 0.85));
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.52, 4), std(0xe27748, 0.64));
        roof.position.set(-0.22, 1.16, -0.05);
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        diorama.add(roof);
        for (const [tx, tz, h] of [[0.72, 0.15, 0.88], [0.98, -0.22, 0.66]]) {
          const pine = new THREE.Mesh(new THREE.ConeGeometry(0.28, h, 5), std(0x4a8966, 0.72));
          pine.position.set(tx, 0.18 + h / 2, tz);
          pine.castShadow = true;
          diorama.add(pine);
        }
        break;
      }
      case 'map-sandbox': {
        addBox(diorama, 2.55, 0.18, 1.65, 0, 0.09, 0, std(0xd7c8a9, 0.88));
        addBox(diorama, 1.5, 0.22, 0.98, -0.32, 0.29, -0.12, std(0xbcae8a, 0.85));
        addBox(diorama, 0.82, 0.28, 0.62, -0.45, 0.54, -0.18, std(0xa1906c, 0.85));
        addBox(diorama, 0.06, 0.96, 0.06, 0.72, 0.64, 0.24, std(0x3a2e22, 0.55));
        addBox(diorama, 0.38, 0.24, 0.05, 0.88, 0.96, 0.24, std(0x9e2a22, 0.5));
        const arcCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-0.45, 0.72, -0.18),
          new THREE.Vector3(0.15, 1.38, 0.05),
          new THREE.Vector3(0.72, 0.85, 0.24)
        );
        const route = new THREE.Mesh(
          new THREE.TubeGeometry(arcCurve, 18, 0.035, 6, false),
          basic(0xc63c2c)
        );
        diorama.add(route);
        break;
      }
      case 'isometric-scroll': {
        const rollerMat = std(0x5a3922, 0.52, 0.18);
        for (const sx of [-1, 1]) {
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, board.depth * 0.94, 14), rollerMat);
          roller.rotation.x = Math.PI / 2;
          roller.position.set(sx * (board.width / 2 + 0.22), 0.24, 0);
          roller.castShadow = true;
          group.add(roller);
        }
        addBox(diorama, 2.2, 0.14, 1.48, 0, 0.07, 0, std(0xd8e1d1, 0.86));
        addBox(diorama, 0.88, 0.58, 0.88, 0, 0.43, 0, std(0xf8f3e6, 0.82));
        const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.42, 4), std(0x2d5e57, 0.62));
        lowerRoof.position.set(0, 0.92, 0);
        lowerRoof.rotation.y = Math.PI / 4;
        lowerRoof.castShadow = true;
        diorama.add(lowerRoof);
        const topRoof = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.36, 4), std(0x234c46, 0.6));
        topRoof.position.set(0, 1.24, 0);
        topRoof.rotation.y = Math.PI / 4;
        topRoof.castShadow = true;
        diorama.add(topRoof);
        break;
      }
      case 'gongbi-glb-sandbox': {
        addBox(diorama, 2.45, 0.14, 1.6, 0, 0.07, 0, std(0xebe5d4, 0.84));
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 24), std(0x479688, 0.26, 0.12));
        pond.position.set(-0.34, 0.15, 0.12);
        diorama.add(pond);
        addBox(diorama, 0.72, 0.54, 0.72, 0.54, 0.41, -0.14, std(0xfbf6ea, 0.82));
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.46, 4), std(0x1c695d, 0.58));
        roof.position.set(0.54, 0.9, -0.14);
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        diorama.add(roof);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), std(0x7c8e86, 0.86));
        rock.position.set(-0.82, 0.34, -0.32);
        rock.castShadow = true;
        diorama.add(rock);
        break;
      }
      case 'hd2d-pixel-courseware': {
        addBox(diorama, 2.4, 0.18, 1.56, 0, 0.09, 0, std(0x241c19, 0.84));
        addBox(diorama, 0.46, 0.98, 0.46, -0.68, 0.66, 0.12, std(0x744d36, 0.78));
        addBox(diorama, 0.46, 1.32, 0.46, 0, 0.83, -0.14, std(0x3a6d70, 0.72));
        addBox(diorama, 0.46, 0.78, 0.46, 0.68, 0.56, 0.16, std(0xa14a38, 0.78));
        addBox(diorama, 0.28, 0.28, 0.28, 0, 1.62, -0.14, basic(0xffcf6e));
        addBox(diorama, 0.18, 0.18, 0.18, -0.68, 1.24, 0.12, basic(0xff9f5a));
        break;
      }
      default: {
        addBox(diorama, 2.4, 0.16, 1.52, 0, 0.08, 0, std(0x0b1f2e, 0.75));
        addBox(diorama, 1.85, 0.98, 0.1, 0, 0.64, -0.32, std(0x143850, 0.5));
        addBox(diorama, 1.25, 0.72, 0.1, -0.18, 0.52, 0.04, std(0x1f5f7e, 0.45));
        addBox(diorama, 0.72, 0.46, 0.1, 0.36, 0.39, 0.34, std(0x287ca0, 0.4));
        addBox(diorama, 0.24, 0.24, 0.24, 0.62, 0.86, 0.28, basic(0x66e3ff));
        addBox(diorama, 0.2, 0.2, 0.2, -0.62, 0.76, 0.3, basic(0xffb84d));
        break;
      }
    }

    const baseDioramaY = diorama.position.y;

    return {
      group,
      diorama,
      update(mode, isFocused, elapsed, reducedMotion, screenMesh) {
        const isFront = mode === 'front';

        if (screenMesh && !isFront) {
          // Ground & Bird: boards stay cleanly anchored flat on their ground plinths (no billboard occlusion)
          screenMesh.position.set(0, 0.27, 0);
          screenMesh.rotation.set(-Math.PI / 2, 0, 0);
          screenMesh.scale.setScalar(1);
        }

        diorama.visible = !isFront;
        focusRing.material.opacity = isFront ? 0 : (isFocused ? 0.92 : 0);
        if (isFront) return;

        const lift = isFocused ? 0.3 : 0;
        const bob = !reducedMotion && isFocused ? Math.sin(elapsed * 2.2) * 0.04 : 0;
        const targetY = baseDioramaY + lift + bob;
        diorama.position.y += (targetY - diorama.position.y) * 0.16;
        const targetScale = isFocused ? 1.12 : (mode === 'bird' ? 0.95 : 1.0);
        const nextScale = diorama.scale.x + (targetScale - diorama.scale.x) * 0.16;
        diorama.scale.setScalar(nextScale);
        if (!reducedMotion && isFocused) {
          diorama.rotation.y = Math.sin(elapsed * 0.9) * 0.15;
        } else {
          diorama.rotation.y += (0 - diorama.rotation.y) * 0.14;
        }
      }
    };
  }

  global.buildTemplateZoneBands = buildTemplateZoneBands;
  global.buildTemplateBoardDiorama = buildTemplateBoardDiorama;
})(window);
