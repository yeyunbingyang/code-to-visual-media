/* Spatial Canvas Engine · Glass-Case Full-Board 3D Internal Instances + Slide-to-2D Animation */
(function (global) {
  'use strict';

  function buildTemplateBoardDiorama(board, THREE) {
    const group = new THREE.Group();
    group.name = `${board.id}-glass-case`;

    const accentByBoard = {
      'spatial-canvas-engine': 0x1d7a6e,
      'popup-book': 0x9e2a22,
      'papercraft-diorama': 0xc87d4b,
      'map-sandbox': 0x8d673c,
      'isometric-scroll': 0x3b695d,
      'gongbi-glb-sandbox': 0x1f7668,
      'hd2d-pixel-courseware': 0xc47a3e,
      'pixel2d-lit-courseware': 0x2ca2cc
    };
    const accent = accentByBoard[board.id] || 0x1d7a6e;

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

    // Thin precision plinth trim (no extra zone deck underneath)
    const rimMat = std(accent, 0.45, 0.2);
    const w = board.width + 0.16;
    const d = board.depth + 0.16;
    addBox(group, w, 0.1, 0.12, 0, 0.22, d / 2, rimMat);
    addBox(group, w, 0.1, 0.12, 0, 0.22, -d / 2, rimMat);
    addBox(group, 0.12, 0.1, d, -w / 2, 0.22, 0, rimMat);
    addBox(group, 0.12, 0.1, d, w / 2, 0.22, 0, rimMat);

    // Glass-Case + Full-Board 3D Internal Instance Container (lifts & fades out when clicked to 2D)
    const showcase3D = new THREE.Group();
    showcase3D.position.set(0, 0.26, 0);
    group.add(showcase3D);

    // Minimalist transparent glass display case wireframe + subtle glass walls
    const caseH = 3.1;
    const caseGeo = new THREE.BoxGeometry(board.width - 0.35, caseH, board.depth - 0.35);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.12,
      metalness: 0.05,
      depthWrite: false
    });
    const glassBox = new THREE.Mesh(caseGeo, glassMat);
    glassBox.position.set(0, caseH / 2, 0);
    showcase3D.add(glassBox);

    const caseEdgeMat = new THREE.LineBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.58
    });
    const caseEdges = new THREE.LineSegments(new THREE.EdgesGeometry(caseGeo), caseEdgeMat);
    caseEdges.position.set(0, caseH / 2, 0);
    showcase3D.add(caseEdges);

    // Full-Board 3D Internal Instance Geometry (fills the entire board interior!)
    const model = new THREE.Group();
    showcase3D.add(model);

    switch (board.id) {
      case 'spatial-canvas-engine': {
        // 4-panel exhibition hall miniature inside the glass case
        addBox(model, 9.6, 0.12, 5.4, 0, 0.06, 0, std(0xf6f1e4, 0.9));
        // Timeline axis line
        addBox(model, 8.6, 0.06, 0.08, 0, 0.16, -1.7, basic(0x1d7a6e));
        // 4 mini exhibit stations: portrait cards, motion grid, holo arc, popup book
        addBox(model, 1.8, 0.16, 2.4, -3.2, 0.2, 0.2, std(0xd7cbe2, 0.8));
        addBox(model, 0.1, 1.35, 0.95, -3.5, 0.95, 0.2, std(0x9e2a22, 0.45), 0, 0.25, 0);
        addBox(model, 0.1, 1.55, 0.95, -2.9, 1.05, 0.2, std(0x1d7a6e, 0.45), 0, -0.15, 0);

        addBox(model, 2.0, 0.16, 2.4, -1.0, 0.2, 0.2, std(0xfaf8f2, 0.85));
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            addBox(model, 0.48, 0.12 + (r + c) * 0.06, 0.62, -1.55 + c * 0.55, 0.36 + r * 0.08, -0.2 + r * 0.85, std(0x2d8b7d, 0.55));
          }
        }
        // Mini curved holo screen
        addBox(model, 2.2, 0.16, 2.4, 1.35, 0.2, 0.2, std(0x0b1f2e, 0.7));
        addBox(model, 1.9, 1.25, 0.1, 1.35, 1.05, -0.15, std(0x134a69, 0.35), 0, 0, 0);
        addBox(model, 1.94, 0.06, 0.14, 1.35, 1.68, -0.15, basic(0x66e3ff));
        // Mini book
        addBox(model, 1.7, 0.14, 2.0, 3.6, 0.2, 0.2, std(0xfaf3e3, 0.88));
        const bCone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 4), std(0xdc6245, 0.6));
        bCone.position.set(3.6, 0.74, 0.2);
        bCone.rotation.y = Math.PI / 4;
        model.add(bCone);
        break;
      }
      case 'popup-book': {
        // Full-board open 3D hardcover book with popped-up mechanics origami
        addBox(model, 4.4, 0.22, 5.2, -2.28, 0.18, 0, std(0xfffaf0, 0.88), 0, 0, 0.09);
        addBox(model, 4.4, 0.22, 5.2, 2.28, 0.18, 0, std(0xf2e9d6, 0.88), 0, 0, -0.09);
        addBox(model, 0.35, 0.16, 5.35, 0, 0.1, 0, std(0x7c3b2c, 0.75));
        // Left page dial & levers
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.12, 24), std(0xece4d3, 0.85));
        dial.position.set(-2.2, 0.42, 0);
        model.add(dial);
        addBox(model, 0.12, 0.08, 1.0, -2.2, 0.52, -0.2, std(0x9e2a22, 0.5), 0, 0.5, 0);
        // Right page popped-up geometric structures
        const mainPeak = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.35, 4), std(0xdc6245, 0.6));
        mainPeak.position.set(1.6, 1.48, -0.35);
        mainPeak.rotation.y = Math.PI / 4;
        mainPeak.castShadow = true;
        model.add(mainPeak);
        const subPeak = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.5, 4), std(0x2b7e70, 0.62));
        subPeak.position.set(3.0, 1.05, 0.85);
        subPeak.rotation.y = Math.PI / 5;
        subPeak.castShadow = true;
        model.add(subPeak);
        // Red bookmark ribbon
        addBox(model, 0.32, 0.04, 1.4, 0, 0.14, 2.7, std(0x9e2a22, 0.65));
        break;
      }
      case 'papercraft-diorama': {
        // Multi-tiered cardstock diorama filling the board
        addBox(model, 9.2, 0.26, 5.4, 0, 0.13, 0, std(0xede3d2, 0.88));
        addBox(model, 6.2, 0.28, 3.8, -0.8, 0.4, -0.3, std(0xdfd2bc, 0.88));
        addBox(model, 3.4, 0.3, 2.5, -1.6, 0.68, -0.6, std(0xd2c2a8, 0.88));
        // Cardstock cottages & hinged trees
        addBox(model, 1.8, 1.25, 1.45, -1.6, 1.45, -0.6, std(0xfdf8ef, 0.85));
        const r1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.05, 4), std(0xe27748, 0.62));
        r1.position.set(-1.6, 2.58, -0.6);
        r1.rotation.y = Math.PI / 4;
        r1.castShadow = true;
        model.add(r1);
        addBox(model, 1.35, 0.92, 1.15, 1.2, 1.0, 0.3, std(0xfaf4e8, 0.85));
        const r2 = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.82, 4), std(0xc9633c, 0.62));
        r2.position.set(1.2, 1.85, 0.3);
        r2.rotation.y = Math.PI / 4;
        r2.castShadow = true;
        model.add(r2);
        for (const [tx, tz, h] of [[3.2, -1.1, 1.75], [3.6, 0.6, 1.4], [2.5, 1.5, 1.2], [-3.5, 1.2, 1.5]]) {
          const pine = new THREE.Mesh(new THREE.ConeGeometry(0.55, h, 5), std(0x4b8b68, 0.72));
          pine.position.set(tx, 0.26 + h / 2, tz);
          pine.castShadow = true;
          model.add(pine);
        }
        break;
      }
      case 'map-sandbox': {
        // Full topographic contour relief + campaign trajectories
        addBox(model, 9.4, 0.24, 5.5, 0, 0.12, 0, std(0xd9caa9, 0.88));
        addBox(model, 5.8, 0.34, 3.6, -1.4, 0.41, -0.5, std(0xc4b38d, 0.86));
        addBox(model, 3.4, 0.42, 2.3, -2.1, 0.78, -0.8, std(0xae9c74, 0.86));
        addBox(model, 1.8, 0.48, 1.3, -2.5, 1.2, -0.9, std(0x96835c, 0.86));
        addBox(model, 3.0, 0.32, 2.6, 2.6, 0.4, 0.7, std(0xc2b18c, 0.86));
        // River ribbon
        addBox(model, 0.75, 0.08, 5.2, 0.6, 0.26, 0, std(0x4f93a8, 0.35), 0, 0.28, 0);
        // 3D campaign trajectory arc + flags
        const arc1 = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-2.5, 1.5, -0.9),
          new THREE.Vector3(0.2, 2.65, -0.1),
          new THREE.Vector3(2.8, 0.9, 0.8)
        );
        model.add(new THREE.Mesh(new THREE.TubeGeometry(arc1, 24, 0.08, 8, false), basic(0xc93b2b)));
        for (const [fx, fy, fz, col] of [[-2.5, 1.45, -0.9, 0x9e2a22], [2.8, 0.56, 0.8, 0x1d7a6e]]) {
          addBox(model, 0.08, 1.25, 0.08, fx, fy + 0.62, fz, std(0x3a2e22, 0.6));
          addBox(model, 0.55, 0.34, 0.06, fx + 0.28, fy + 1.05, fz, std(col, 0.5));
        }
        break;
      }
      case 'isometric-scroll': {
        // Full-width scroll rollers + classical city roof cluster
        const rollerMat = std(0x5b3a22, 0.52, 0.16);
        for (const sx of [-1, 1]) {
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, board.depth - 0.5, 16), rollerMat);
          roller.rotation.x = Math.PI / 2;
          roller.position.set(sx * 4.85, 0.26, 0);
          roller.castShadow = true;
          model.add(roller);
        }
        addBox(model, 9.2, 0.16, 5.2, 0, 0.08, 0, std(0xdfe5d5, 0.88));
        // Canal
        addBox(model, 9.0, 0.06, 1.15, 0, 0.18, 1.45, std(0x6da69e, 0.35));
        // Classical buildings along the street
        for (const [bx, bz, bw, bh, bd] of [[-2.6, -0.6, 2.1, 1.05, 1.6], [0.2, -0.8, 2.4, 1.35, 1.8], [2.9, -0.4, 1.9, 0.95, 1.5]]) {
          addBox(model, bw, bh, bd, bx, 0.16 + bh / 2, bz, std(0xf8f3e6, 0.84));
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.78, 0.85, 4), std(0x2d5e57, 0.62));
          roof.position.set(bx, 0.16 + bh + 0.42, bz);
          roof.rotation.y = Math.PI / 4;
          roof.castShadow = true;
          model.add(roof);
        }
        break;
      }
      case 'gongbi-glb-sandbox': {
        // Jiangnan garden 5-zone 3D miniature filling the board
        addBox(model, 9.3, 0.18, 5.4, 0, 0.09, 0, std(0xebe6d6, 0.85));
        // Lotus pond
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.1, 28), std(0x4a9b8d, 0.25, 0.1));
        pond.position.set(-1.3, 0.18, 0.55);
        model.add(pond);
        // Zigzag bridge
        addBox(model, 2.4, 0.12, 0.42, -1.3, 0.28, 0.55, std(0xdccdb3, 0.8), 0, 0.22, 0);
        // Main pavilion & gatehouse
        addBox(model, 2.1, 1.15, 1.8, 2.1, 0.75, -0.7, std(0xfbf6ea, 0.82));
        const pRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.95, 4), std(0x1c695d, 0.58));
        pRoof.position.set(2.1, 1.8, -0.7);
        pRoof.rotation.y = Math.PI / 4;
        pRoof.castShadow = true;
        model.add(pRoof);
        // Courtyard wall
        addBox(model, 8.2, 0.75, 0.18, 0, 0.55, -2.3, std(0xf4efe2, 0.85));
        // Ancient tree + rockery
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), std(0x7c8e86, 0.86));
        rock.position.set(-3.4, 0.72, -1.2);
        rock.castShadow = true;
        model.add(rock);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), std(0x4b9468, 0.75));
        foliage.position.set(3.5, 1.75, 0.9);
        foliage.castShadow = true;
        model.add(foliage);
        addBox(model, 0.28, 1.2, 0.28, 3.5, 0.75, 0.9, std(0x6b4b35, 0.85));
        break;
      }
      case 'hd2d-pixel-courseware': {
        // Full-board HD-2D warm-lit voxel miniature theater
        addBox(model, 9.3, 0.26, 5.4, 0, 0.13, 0, std(0x221b18, 0.85));
        // Raised voxel stage & watchtower
        addBox(model, 2.2, 2.3, 2.0, 2.2, 1.4, -0.7, std(0x6e5443, 0.78));
        const tRoof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.95, 4), std(0x8e4232, 0.72));
        tRoof.position.set(2.2, 3.0, -0.7);
        tRoof.rotation.y = Math.PI / 4;
        model.add(tRoof);
        addBox(model, 0.65, 0.55, 0.65, 2.2, 2.1, 0.35, basic(0xffd275));
        // Left cottage
        addBox(model, 2.3, 1.25, 1.9, -2.2, 0.88, -0.3, std(0x574439, 0.8));
        const cRoof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.85, 4), std(0x7c3e2e, 0.72));
        cRoof.position.set(-2.2, 1.92, -0.3);
        cRoof.rotation.y = Math.PI / 4;
        model.add(cRoof);
        // Pixel characters & lantern posts
        addBox(model, 0.42, 0.95, 0.32, -0.3, 0.74, 0.9, std(0x52b6cc, 0.55));
        addBox(model, 0.42, 0.95, 0.32, 0.8, 0.74, 1.1, std(0xd99b52, 0.55));
        addBox(model, 0.28, 0.28, 0.28, -3.6, 1.4, 1.2, basic(0xffb84d));
        addBox(model, 0.14, 1.1, 0.14, -3.6, 0.8, 1.2, std(0x46352c, 0.8));
        break;
      }
      default: {
        // pixel2d-lit-courseware: multi-layer 2D parallax lit diorama
        addBox(model, 9.3, 0.22, 5.4, 0, 0.11, 0, std(0x0b1c29, 0.8));
        // 3 depth parallax pixel planes
        addBox(model, 8.6, 2.2, 0.14, 0, 1.32, -1.7, std(0x14334a, 0.55));
        addBox(model, 7.2, 1.65, 0.14, -0.4, 1.04, -0.2, std(0x1d4e6e, 0.48));
        addBox(model, 5.6, 1.15, 0.14, 0.5, 0.78, 1.25, std(0x286b91, 0.42));
        // Glowing pixel light sources
        addBox(model, 0.46, 0.46, 0.46, -2.2, 1.85, 0.35, basic(0x66e3ff));
        addBox(model, 0.46, 0.46, 0.46, 2.1, 1.55, 0.95, basic(0xffc966));
        addBox(model, 0.36, 0.85, 0.28, 0, 0.65, 1.85, std(0xe8f8ff, 0.4));
        break;
      }
    }

    // Slide-to-2D state: 0 = 3D Glass-Case Instance active; 1 = 3D lifted/faded out & 2D flat ground card slid in
    let to2DProgress = 0;

    return {
      group,
      showcase3D,
      update(mode, isFocused, elapsed, reducedMotion, screenMesh) {
        const isFront = mode === 'front';
        // In Bird view or when Focused on a board -> transition to 2D flat ground plane!
        const target2D = (mode === 'bird' || isFocused) ? 1 : 0;
        if (reducedMotion) to2DProgress = target2D;
        else to2DProgress += (target2D - to2DProgress) * 0.14;

        if (isFront) {
          showcase3D.visible = false;
          return;
        }

        // 1) Glass-case + 3D internal instance smoothly lifts upward and fades out when transitioning to 2D
        const show3D = to2DProgress < 0.96;
        showcase3D.visible = show3D;
        if (show3D) {
          const ease = to2DProgress * to2DProgress;
          showcase3D.position.set(0, 0.26 + ease * 2.8, -ease * 1.4);
          const s = THREE.MathUtils.lerp(1, 0.82, ease);
          showcase3D.scale.set(s, Math.max(0.02, 1 - ease * 0.85), s);
          glassMat.opacity = 0.08 * (1 - to2DProgress);
          caseEdgeMat.opacity = 0.58 * (1 - to2DProgress);
        }

        // 2) Underlying 2D flat ground card smoothly slides in cleanly along Z when transitioning to 2D
        if (screenMesh) {
          screenMesh.visible = true;
          const slide = 1 - to2DProgress;
          screenMesh.position.set(0, 0.25, slide * 0.35);
          screenMesh.rotation.set(-Math.PI / 2, 0, 0);
          screenMesh.scale.setScalar(1);
          if (screenMesh.material) {
            screenMesh.material.transparent = true;
            screenMesh.material.opacity = THREE.MathUtils.lerp(0.28, 1.0, to2DProgress);
          }
        }
      }
    };
  }

  global.buildTemplateBoardDiorama = buildTemplateBoardDiorama;
})(window);
