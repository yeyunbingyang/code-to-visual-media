/* 3D Sculpted Song-Dynasty Characters — Round 2 High-Fidelity Gongbi Anatomy & Costumes */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  // Soft painterly 4-step Gongbi watercolor gradient map
  function createGongbiGradientMap(T) {
    const data = new Uint8Array([
      152, 152, 152, 255,
      196, 196, 196, 255,
      230, 230, 230, 255,
      250, 250, 250, 255
    ]);
    const tex = new T.DataTexture(data, 4, 1, T.RGBAFormat);
    tex.minFilter = T.LinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // 1a. Pure Indigo-blue Song diamond-floral damask (for upper torso & sleeves — NO bottom red stripe!)
  function createIndigoUpperTex(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#506e8a');
    g.addColorStop(1, '#3b5670');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(150, 182, 210, 0.36)';
    for (let y = 14; y < 256; y += 26) {
      for (let x = 14; x < 256; x += 26) {
        const ox = x + ((Math.floor(y / 26) % 2) * 13);
        ctx.beginPath();
        ctx.moveTo(ox, y - 6); ctx.lineTo(ox + 6, y); ctx.lineTo(ox, y + 6); ctx.lineTo(ox - 6, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(24, 34, 46, 0.20)';
    ctx.lineWidth = 2;
    for (let x = 14; x < 256; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 2, 256); ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return tex;
  }

  // 1b. Lower Indigo-blue Song robe with brick-red bottom hem trim
  function createIndigoRobeTex(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#4c6882');
    g.addColorStop(0.84, '#3d5872');
    g.addColorStop(0.855, '#9b4a38'); // Brick-red bottom hem border
    g.addColorStop(1.0, '#7d392a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle pale-blue Song diamond-cloud damask motifs
    ctx.fillStyle = 'rgba(146, 178, 206, 0.34)';
    for (let y = 14; y < 212; y += 26) {
      for (let x = 14; x < 256; x += 26) {
        const ox = x + ((Math.floor(y / 26) % 2) * 13);
        ctx.beginPath();
        ctx.moveTo(ox, y - 6); ctx.lineTo(ox + 6, y); ctx.lineTo(ox, y + 6); ctx.lineTo(ox - 6, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(34, 26, 20, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(0, 218); ctx.lineTo(256, 218); ctx.stroke();
    ctx.strokeStyle = 'rgba(26, 36, 48, 0.22)';
    ctx.lineWidth = 1.8;
    for (let x = 14; x < 256; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 2, 216); ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    return tex;
  }

  // 2. Soft muted Gongbi Jade-Green Song robe with delicate pale-mint floral diamonds
  function createJadeRobeTex(T) {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#629870');
    g.addColorStop(0.70, '#538962');
    g.addColorStop(1.0, '#417150');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Delicate scattered pale-mint diamond medallions
    for (let y = 18; y < 245; y += 36) {
      for (let x = 18; x < 256; x += 36) {
        const ox = x + ((Math.floor(y / 36) % 2) * 18);
        ctx.fillStyle = 'rgba(176, 222, 184, 0.44)';
        ctx.beginPath();
        ctx.moveTo(ox, y - 7.5); ctx.lineTo(ox + 7.5, y); ctx.lineTo(ox, y + 7.5); ctx.lineTo(ox - 7.5, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Soft vertical Gongbi drapery fold shading
    ctx.strokeStyle = 'rgba(30, 58, 38, 0.20)';
    ctx.lineWidth = 2.6;
    for (let x = 20; x < 256; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 3, 256); ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    return tex;
  }

  // 3. Song Guard Armor: Painterly silver-grey vertical lamellar scales + terracotta chevron yoke & trim
  function createGuardArmorTex(T) {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#4e4a47';
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 26; y < 230; y += 22) {
      for (let x = 0; x < 256; x += 11) {
        const shade = ((x * 7 + y * 3) % 24) - 12;
        ctx.fillStyle = `rgb(${176 + shade},${172 + shade},${164 + shade})`;
        ctx.fillRect(x + 1.5, y + 1.5, 7.5, 16);
        ctx.fillStyle = '#5a5652';
        ctx.fillRect(x + 1.5, y + 13, 7.5, 4.5);
        ctx.strokeStyle = 'rgba(38,32,26,0.82)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x + 1.2, y + 1.2, 8.2, 17);
      }
      ctx.fillStyle = '#8b4334';
      ctx.fillRect(0, y + 18, 256, 3.0);
    }

    ctx.fillStyle = '#8d4436';
    ctx.fillRect(0, 0, 256, 26);
    ctx.fillRect(0, 230, 256, 26);
    ctx.strokeStyle = '#9c4c3c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 28); ctx.quadraticCurveTo(128, 72, 256, 28);
    ctx.stroke();
    ctx.strokeStyle = '#2c1c16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 26); ctx.lineTo(256, 26);
    ctx.moveTo(0, 230); ctx.lineTo(256, 230);
    ctx.stroke();

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    return tex;
  }

  // 4. Painted Gongbi Face Texture (crisp eyes, brows, mustache & chin goatee positioned clearly below cap)
  function createFaceTex(T, withBeard = true) {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#ddb68c';
    ctx.fillRect(0, 0, 128, 128);
    const g = ctx.createRadialGradient(64, 66, 10, 64, 68, 56);
    g.addColorStop(0, 'rgba(255,234,208,0.22)');
    g.addColorStop(1, 'rgba(132,88,54,0.24)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);

    // Features placed cleanly in middle-lower hemisphere (y=60..102) so cap never hides them!
    ctx.strokeStyle = '#261e18';
    ctx.fillStyle = '#201914';
    ctx.lineCap = 'round';
    // Brows
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(46, 60); ctx.quadraticCurveTo(53, 57, 59, 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(69, 60); ctx.quadraticCurveTo(75, 57, 82, 60); ctx.stroke();
    // Eyes
    ctx.beginPath(); ctx.ellipse(53, 67, 3.3, 2.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(75, 67, 3.3, 2.1, 0, 0, Math.PI * 2); ctx.fill();
    // Nose
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(72,48,32,0.58)';
    ctx.beginPath(); ctx.moveTo(64, 65); ctx.lineTo(63, 78); ctx.lineTo(66, 79); ctx.stroke();
    // Mouth
    ctx.strokeStyle = '#6c3e2e';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(58, 86); ctx.quadraticCurveTo(64, 88, 70, 86); ctx.stroke();

    if (withBeard) {
      // Neat Song mustache + chin beard clearly visible from isometric angle
      ctx.strokeStyle = '#261e18';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(51, 84); ctx.quadraticCurveTo(64, 79, 77, 84); ctx.stroke();
      ctx.fillStyle = 'rgba(36,28,22,0.82)';
      ctx.beginPath(); ctx.ellipse(64, 98, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    }

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function createCitizenTex(T, topHex, botHex) {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, topHex);
    g.addColorStop(1, botHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(28,22,18,0.20)';
    ctx.lineWidth = 2;
    for (let x = 16; x < 128; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 2, 128); ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function createSongCharacterFactory(T) {
    const gradMap = createGongbiGradientMap(T);
    // Fine 0.3mm warm charcoal-ink Gongbi outline
    const matOutline = new T.MeshBasicMaterial({ color: 0x2e241d, side: T.BackSide });

    function toonMat(opts) {
      return new T.MeshToonMaterial(Object.assign({ gradientMap: gradMap }, opts));
    }

    function addInkHull(mesh, scale = 1.036) {
      const hull = new T.Mesh(mesh.geometry, matOutline);
      hull.scale.setScalar(scale);
      mesh.add(hull);
      return mesh;
    }

    function makePleatedRobeGeo(rTop, rMid, rBot, height, segs = 20) {
      const pts = [
        new T.Vector2(rBot, 0),
        new T.Vector2(rBot * 0.94, height * 0.28),
        new T.Vector2(rMid, height * 0.62),
        new T.Vector2(rTop * 1.02, height * 0.88),
        new T.Vector2(rTop, height)
      ];
      const geo = new T.LatheGeometry(pts, segs);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const t = 1 - y / height;
        if (t > 0.18) {
          const x = pos.getX(i), z = pos.getZ(i);
          const ang = Math.atan2(z, x);
          const ripple = 1 + Math.sin(ang * 5) * 0.038 * t;
          pos.setX(i, x * ripple);
          pos.setZ(i, z * ripple);
        }
      }
      geo.computeVertexNormals();
      return geo;
    }

    const matSkin = toonMat({ color: 0xddb68c });
    const matFaceBeard = toonMat({ map: createFaceTex(T, true) });
    const matFaceClean = toonMat({ map: createFaceTex(T, false) });
    const matHair = toonMat({ color: 0x24211f });
    const matWhiteSilk = toonMat({ color: 0xede6d5 });
    const matCreamPants = toonMat({ color: 0xe6d6b8 });
    const matShoe = toonMat({ color: 0x24211e });
    const matSole = toonMat({ color: 0xf2ebdc });
    const matBrickRed = toonMat({ color: 0x8f4436 });
    const matSageSash = toonMat({ color: 0x91a68a });
    const matDarkGreenSash = toonMat({ color: 0x2c3e32 });
    const matBeltLeather = toonMat({ color: 0x543526 });
    const matSlatePants = toonMat({ color: 0x62676d });
    const matShadow = new T.MeshBasicMaterial({ color: 0x282018, transparent: true, opacity: 0.24, depthWrite: false });

    const matIndigoRobe = toonMat({ map: createIndigoRobeTex(T) });
    const matIndigoUpper = toonMat({ map: createIndigoUpperTex(T) });
    const matJadeRobe = toonMat({ map: createJadeRobeTex(T) });
    const matGuardArmor = toonMat({ map: createGuardArmorTex(T) });
    const matGuardCap = toonMat({ color: 0x3b3c3f });

    const citizenMats = {
      'citizen-cream': toonMat({ map: createCitizenTex(T, '#e5dcc6', '#c5b89c') }),
      'citizen-ochre': toonMat({ map: createCitizenTex(T, '#c88c42', '#9c6828') }),
      'citizen-rose': toonMat({ map: createCitizenTex(T, '#c68382', '#985c5b') }),
      'citizen-indigo': toonMat({ map: createCitizenTex(T, '#496886', '#314961') })
    };

    function addGroundShadow(g, rx = 0.30, rz = 0.22) {
      const s = new T.Mesh(new T.CircleGeometry(1, 18), matShadow);
      s.rotation.x = -Math.PI / 2;
      s.scale.set(rx, rz, 1);
      s.position.y = 0.015;
      g.add(s);
    }

    // =========================================================================
    // 1. BOWING INDIGO OFFICIAL (slender 1:7 proportions, graceful ~38° bow, high raised cupped sleeves)
    // =========================================================================
    function buildOfficialBow() {
      const root = new T.Group();
      addGroundShadow(root, 0.32, 0.24);

      // Sleek black cloth shoes with crisp white soles
      for (const sx of [-0.072, 0.072]) {
        const sole = addInkHull(new T.Mesh(new T.BoxGeometry(0.078, 0.032, 0.19), matSole), 1.045);
        sole.position.set(sx, 0.018, 0.03);
        const shoe = addInkHull(new T.Mesh(new T.BoxGeometry(0.075, 0.072, 0.175), matShoe), 1.045);
        shoe.position.set(sx, 0.068, 0.02);
        root.add(sole, shoe);

        // Tall wide cream Song trousers clearly visible below brick-red hem
        const pant = addInkHull(new T.Mesh(new T.CylinderGeometry(0.082, 0.078, 0.44, 12), matCreamPants), 1.038);
        pant.position.set(sx, 0.30, 0.0);
        pant.castShadow = true;
        root.add(pant);
      }

      // Slender knee-length draped indigo robe with brick-red bottom trim
      const lowerRobe = addInkHull(new T.Mesh(makePleatedRobeGeo(0.155, 0.172, 0.185, 0.68, 18), matIndigoRobe), 1.035);
      lowerRobe.position.set(0, 0.36, -0.01);
      lowerRobe.rotation.x = 0.06;
      lowerRobe.castShadow = lowerRobe.receiveShadow = true;
      root.add(lowerRobe);

      // Graceful ~32° forward bow pivot at waist (seamless indigo upper torso — NO red waist band!)
      const waist = new T.Group();
      waist.position.set(0, 1.00, 0.01);
      waist.rotation.x = 0.56;
      root.add(waist);

      // Thin sage-green waist sash
      const sash = addInkHull(new T.Mesh(new T.CylinderGeometry(0.158, 0.162, 0.044, 16), matSageSash), 1.038);
      sash.position.y = 0.01;
      waist.add(sash);

      // Slender upper indigo damask torso (pure indigo without bottom red stripe!)
      const torso = addInkHull(new T.Mesh(new T.CylinderGeometry(0.146, 0.156, 0.56, 16), matIndigoUpper), 1.035);
      torso.scale.set(1.06, 1.0, 0.80);
      torso.position.y = 0.29;
      torso.castShadow = true;
      waist.add(torso);

      // Subtle flat brick-red inner lapel peeking at collar
      const lapel = new T.Mesh(new T.CylinderGeometry(0.080, 0.092, 0.05, 12), matBrickRed);
      lapel.position.set(0, 0.57, 0.02);
      waist.add(lapel);

      // Graceful high-raised bowing sleeves cupped right in front of forehead (高揖至眉)
      for (const sx of [-1, 1]) {
        const shoulder = addInkHull(new T.Mesh(new T.SphereGeometry(0.080, 10, 8), matIndigoUpper), 1.04);
        shoulder.position.set(sx * 0.152, 0.50, 0.02);
        waist.add(shoulder);

        const upperArm = addInkHull(new T.Mesh(new T.CylinderGeometry(0.068, 0.078, 0.30, 10), matIndigoUpper), 1.04);
        upperArm.position.set(sx * 0.155, 0.57, 0.15);
        upperArm.rotation.x = 1.24;
        upperArm.rotation.z = sx * 0.18;
        upperArm.castShadow = true;
        waist.add(upperArm);

        const foreArm = addInkHull(new T.Mesh(new T.CylinderGeometry(0.064, 0.080, 0.26, 10), matIndigoUpper), 1.04);
        foreArm.position.set(sx * 0.088, 0.69, 0.28);
        foreArm.rotation.z = -sx * 0.85;
        foreArm.rotation.x = 0.48;
        waist.add(foreArm);

        const cuff = new T.Mesh(new T.CylinderGeometry(0.052, 0.055, 0.04, 10), matBrickRed);
        cuff.position.set(sx * 0.038, 0.72, 0.31);
        cuff.rotation.z = -sx * 0.85;
        waist.add(cuff);
      }
      const hands = addInkHull(new T.Mesh(new T.SphereGeometry(0.052, 10, 8), matSkin), 1.05);
      hands.position.set(0, 0.72, 0.33);
      waist.add(hands);

      // Bowed Head with Black Hair & Small Neat White Silk Topknot Cap
      const headGroup = new T.Group();
      headGroup.position.set(0, 0.69, 0.05);
      headGroup.rotation.x = -0.14;
      waist.add(headGroup);

      const skull = addInkHull(new T.Mesh(new T.SphereGeometry(0.104, 14, 12), matFaceClean), 1.045);
      skull.scale.set(0.92, 1.08, 0.96);
      skull.rotation.y = -Math.PI / 2;
      skull.castShadow = true;
      headGroup.add(skull);

      const hair = addInkHull(new T.Mesh(new T.SphereGeometry(0.110, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), matHair), 1.04);
      hair.position.set(0, 0.015, -0.015);
      hair.rotation.x = -0.34;
      headGroup.add(hair);

      const whiteCap = addInkHull(new T.Mesh(new T.CylinderGeometry(0.035, 0.042, 0.060, 12), matWhiteSilk), 1.06);
      whiteCap.position.set(0, 0.122, -0.04);
      whiteCap.rotation.x = -0.28;
      headGroup.add(whiteCap);

      root.userData.animPivot = waist;
      root.userData.baseRotX = 0.56;
      return root;
    }

    // =========================================================================
    // 2. JADE-GREEN STANDING OFFICIAL (tall 1:7 slender Gongbi proportion, muted jade, bearded face)
    // =========================================================================
    function buildOfficialGreen() {
      const root = new T.Group();
      addGroundShadow(root, 0.32, 0.24);

      for (const sx of [-0.095, 0.095]) {
        const boot = addInkHull(new T.Mesh(new T.BoxGeometry(0.082, 0.085, 0.19), matShoe), 1.045);
        boot.position.set(sx, 0.045, 0.04);
        boot.rotation.y = sx > 0 ? -0.18 : 0.18;
        root.add(boot);
      }

      // Tall slender A-line pleated muted jade-green robe
      const robe = addInkHull(new T.Mesh(makePleatedRobeGeo(0.135, 0.162, 0.235, 1.44, 20), matJadeRobe), 1.032);
      robe.scale.set(1.04, 1.0, 0.84);
      robe.position.y = 0.08;
      robe.castShadow = robe.receiveShadow = true;
      root.add(robe);

      // Subtle delicate cream inner collar line at throat (NO giant white V!)
      const innerCollar = new T.Mesh(new T.TorusGeometry(0.068, 0.016, 8, 14, Math.PI), matWhiteSilk);
      innerCollar.position.set(0, 1.50, 0.085);
      innerCollar.rotation.x = 0.55;
      innerCollar.rotation.z = Math.PI;
      root.add(innerCollar);

      // Dark charcoal-green waist sash + knot + two graceful hanging sash tails
      const sash = addInkHull(new T.Mesh(new T.CylinderGeometry(0.164, 0.168, 0.048, 16), matDarkGreenSash), 1.035);
      sash.scale.set(1.04, 1.0, 0.86);
      sash.position.y = 1.12;
      root.add(sash);
      const knot = addInkHull(new T.Mesh(new T.SphereGeometry(0.036, 8, 8), matDarkGreenSash), 1.05);
      knot.position.set(0, 1.11, 0.152);
      root.add(knot);
      for (const [sx, len, rotZ] of [[-0.026, 0.40, 0.06], [0.030, 0.32, -0.08]]) {
        const tail = addInkHull(new T.Mesh(new T.BoxGeometry(0.034, len, 0.014), matDarkGreenSash), 1.05);
        tail.position.set(sx, 1.10 - len * 0.5, 0.160);
        tail.rotation.z = rotZ;
        root.add(tail);
      }

      // Sloped natural shoulders & wide draped jade damask sleeves hanging smoothly at sides
      for (const sx of [-1, 1]) {
        const shoulder = addInkHull(new T.Mesh(new T.SphereGeometry(0.078, 10, 8), matJadeRobe), 1.038);
        shoulder.scale.set(0.95, 1.15, 0.90);
        shoulder.position.set(sx * 0.155, 1.44, 0);
        const sleeve = addInkHull(new T.Mesh(new T.CylinderGeometry(0.068, 0.084, 0.60, 12), matJadeRobe), 1.036);
        sleeve.position.set(sx * 0.18, 1.15, 0.02);
        sleeve.rotation.z = sx * 0.07;
        sleeve.castShadow = true;
        const hand = addInkHull(new T.Mesh(new T.SphereGeometry(0.040, 8, 8), matSkin), 1.06);
        hand.position.set(sx * 0.195, 0.83, 0.03);
        root.add(shoulder, sleeve, hand);
      }

      // Slender neck & bearded head tilted slightly up so face is clearly readable
      const neck = new T.Mesh(new T.CylinderGeometry(0.052, 0.060, 0.09, 10), matSkin);
      neck.position.y = 1.54;
      root.add(neck);

      const headGroup = new T.Group();
      headGroup.position.set(0, 1.66, 0.01);
      headGroup.rotation.x = -0.10; // Slight lift to show Gongbi eyes & goatee clearly
      root.add(headGroup);

      const skull = addInkHull(new T.Mesh(new T.SphereGeometry(0.104, 14, 12), matFaceBeard), 1.045);
      skull.scale.set(0.92, 1.12, 0.94);
      skull.rotation.y = -Math.PI / 2;
      skull.castShadow = true;
      headGroup.add(skull);

      // Tall rounded wingless black Song cap seated cleanly ABOVE the brow
      const capBase = addInkHull(new T.Mesh(new T.CylinderGeometry(0.094, 0.106, 0.11, 14), matHair), 1.04);
      capBase.position.set(0, 0.105, -0.015);
      const capTop = addInkHull(new T.Mesh(new T.SphereGeometry(0.094, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matHair), 1.04);
      capTop.position.set(0, 0.155, -0.015);
      headGroup.add(capBase, capTop);

      root.userData.animPivot = headGroup;
      return root;
    }

    // =========================================================================
    // 3. IMPERIAL GUARD (slender realistic proportions, sloped lamellar shoulders, tapered split skirt)
    // =========================================================================
    function buildGuardRed() {
      const root = new T.Group();
      addGroundShadow(root, 0.30, 0.22);

      // Slim slate-grey trousers & tall black leather boots
      for (const sx of [-0.080, 0.080]) {
        const boot = addInkHull(new T.Mesh(new T.CylinderGeometry(0.054, 0.048, 0.36, 10), matShoe), 1.045);
        boot.position.set(sx, 0.18, 0);
        const foot = addInkHull(new T.Mesh(new T.BoxGeometry(0.082, 0.068, 0.17), matShoe), 1.045);
        foot.position.set(sx, 0.036, 0.035);
        const thigh = addInkHull(new T.Mesh(new T.CylinderGeometry(0.070, 0.058, 0.38, 10), matSlatePants), 1.04);
        thigh.position.set(sx, 0.52, 0);
        root.add(boot, foot, thigh);
      }

      // Tapered, softly flared split lamellar war skirt (NO chunky box!)
      const skirt = addInkHull(new T.Mesh(makePleatedRobeGeo(0.162, 0.178, 0.202, 0.44, 18), matGuardArmor), 1.035);
      skirt.scale.set(1.06, 1.0, 0.84);
      skirt.position.y = 0.52;
      skirt.castShadow = true;
      root.add(skirt);
      // Dark front center slit shadow line on war skirt
      const slit = new T.Mesh(new T.BoxGeometry(0.022, 0.36, 0.02), matShoe);
      slit.position.set(0, 0.70, 0.162);
      root.add(slit);

      // Slender upper lamellar cuirass (dense silver-grey scales + terracotta-brick border)
      const cuirass = addInkHull(new T.Mesh(new T.CylinderGeometry(0.168, 0.160, 0.58, 16), matGuardArmor), 1.035);
      cuirass.scale.set(1.08, 1.0, 0.82);
      cuirass.position.y = 1.22;
      cuirass.castShadow = true;
      root.add(cuirass);

      // Leather waist belt + rectangular dark-leather front-hip pouch (腰间皮囊)
      const belt = addInkHull(new T.Mesh(new T.CylinderGeometry(0.170, 0.170, 0.055, 16), matBeltLeather), 1.04);
      belt.scale.set(1.08, 1.0, 0.86);
      belt.position.y = 0.96;
      const pouch = addInkHull(new T.Mesh(new T.BoxGeometry(0.11, 0.11, 0.045), matBeltLeather), 1.06);
      pouch.position.set(0.065, 0.89, 0.155);
      root.add(belt, pouch);

      // Sloped natural armored arms with banded lamellar upper sleeves & brick-red cuff trim
      for (const sx of [-1, 1]) {
        const capSleeve = addInkHull(new T.Mesh(new T.CylinderGeometry(0.064, 0.074, 0.18, 10), matGuardArmor), 1.04);
        capSleeve.position.set(sx * 0.185, 1.38, 0);
        capSleeve.rotation.z = sx * 0.20;
        const midArm = addInkHull(new T.Mesh(new T.CylinderGeometry(0.062, 0.056, 0.28, 10), matGuardArmor), 1.04);
        midArm.position.set(sx * 0.202, 1.18, 0.01);
        const cuff = addInkHull(new T.Mesh(new T.CylinderGeometry(0.054, 0.048, 0.14, 10), matBrickRed), 1.04);
        cuff.position.set(sx * 0.208, 0.98, 0.02);
        const hand = addInkHull(new T.Mesh(new T.SphereGeometry(0.044, 8, 8), matSkin), 1.06);
        hand.position.set(sx * 0.208, 0.87, 0.025);
        root.add(capSleeve, midArm, cuff, hand);
      }

      // Slender neck & Bearded Guard Head wearing Tapered Dark Song Military Cap
      const neck = new T.Mesh(new T.CylinderGeometry(0.054, 0.062, 0.08, 10), matSkin);
      neck.position.y = 1.54;
      root.add(neck);

      const headGroup = new T.Group();
      headGroup.position.set(0, 1.65, 0.01);
      headGroup.rotation.x = -0.10; // Clearly show bearded face!
      root.add(headGroup);

      const skull = addInkHull(new T.Mesh(new T.SphereGeometry(0.104, 14, 12), matFaceBeard), 1.045);
      skull.scale.set(0.94, 1.10, 0.94);
      skull.rotation.y = -Math.PI / 2;
      skull.castShadow = true;
      headGroup.add(skull);

      // Tapered domed dark-charcoal Song guard cap seated cleanly above eyes
      const dome = addInkHull(new T.Mesh(new T.CylinderGeometry(0.072, 0.112, 0.115, 14), matGuardCap), 1.045);
      dome.position.set(0, 0.095, -0.01);
      const rim = addInkHull(new T.Mesh(new T.CylinderGeometry(0.114, 0.120, 0.032, 14), matHair), 1.045);
      rim.position.set(0, 0.048, -0.01);
      headGroup.add(dome, rim);

      return root;
    }

    // =========================================================================
    // 4. WALKING SONG CITIZEN (Slender 1:7 Gongbi proportion)
    // =========================================================================
    function buildCitizen(kind) {
      const root = new T.Group();
      addGroundShadow(root, 0.28, 0.22);
      const matRobe = citizenMats[kind] || citizenMats['citizen-ochre'];

      const legL = addInkHull(new T.Mesh(new T.CylinderGeometry(0.046, 0.042, 0.46, 8), matShoe), 1.045);
      legL.position.set(-0.068, 0.23, 0);
      const legR = addInkHull(new T.Mesh(new T.CylinderGeometry(0.046, 0.042, 0.46, 8), matShoe), 1.045);
      legR.position.set(0.068, 0.23, 0);
      root.add(legL, legR);

      const robe = addInkHull(new T.Mesh(makePleatedRobeGeo(0.125, 0.152, 0.205, 1.16, 14), matRobe), 1.035);
      robe.position.y = 0.26;
      robe.castShadow = robe.receiveShadow = true;
      root.add(robe);

      const sash = new T.Mesh(new T.CylinderGeometry(0.152, 0.154, 0.048, 12), matBeltLeather);
      sash.position.y = 0.98;
      root.add(sash);

      const armL = addInkHull(new T.Mesh(new T.CylinderGeometry(0.048, 0.064, 0.48, 8), matRobe), 1.04);
      armL.position.set(-0.155, 1.12, 0);
      const armR = addInkHull(new T.Mesh(new T.CylinderGeometry(0.048, 0.064, 0.48, 8), matRobe), 1.04);
      armR.position.set(0.155, 1.12, 0);
      root.add(armL, armR);

      const head = new T.Group();
      head.position.set(0, 1.54, 0);
      const skull = addInkHull(new T.Mesh(new T.SphereGeometry(0.098, 12, 10), matFaceClean), 1.045);
      skull.rotation.y = -Math.PI / 2;
      const hair = new T.Mesh(new T.SphereGeometry(0.104, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matHair);
      hair.position.y = 0.015;
      const bun = new T.Mesh(new T.SphereGeometry(0.042, 8, 8), matHair);
      bun.position.set(0, 0.125, -0.02);
      head.add(skull, hair, bun);
      root.add(head);

      root.userData.legs = [legL, legR];
      root.userData.arms = [armL, armR];
      return root;
    }

    function create(kind) {
      if (kind === 'official-bow') return buildOfficialBow();
      if (kind === 'official-green') return buildOfficialGreen();
      if (kind === 'guard-red') return buildGuardRed();
      return buildCitizen(kind);
    }

    return { create };
  }

  global.createSongCharacterFactory = createSongCharacterFactory;
})(window);
