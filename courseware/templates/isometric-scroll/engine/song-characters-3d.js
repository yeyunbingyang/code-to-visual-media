/* 3D Articulated Song-Dynasty Sculpted Characters (官员揖礼 · 红甲甲士 · 宋代市民) */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  // Bespoke Song-dynasty Gongbi silk damask fabric texture (宋制团花纹公服料)
  function createRobeTexture(T, baseHex, darkHex, accentHex, pattern = 'damask') {
    const [c, ctx] = makeCanvas(256, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, baseHex);
    grad.addColorStop(0.75, baseHex);
    grad.addColorStop(1, darkHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    if (pattern === 'damask') {
      // Subtle Song circular cloud-floral damask medallions (宋团花暗纹)
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.6;
      for (let y = 24; y < 256; y += 44) {
        for (let x = 24; x < 256; x += 44) {
          const ox = x + ((Math.floor(y / 44) % 2) * 22);
          ctx.beginPath();
          ctx.arc(ox, y, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ox, y, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // Vertical Gongbi drapery fold shading lines
      ctx.strokeStyle = 'rgba(20,18,16,0.22)';
      ctx.lineWidth = 2;
      for (let x = 16; x < 256; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 4, 256); ctx.stroke();
      }
    } else if (pattern === 'armor') {
      // Song lamellar armor horizontal iron/vermilion scales (宋代扎甲甲片)
      for (let y = 0; y < 256; y += 22) {
        ctx.fillStyle = (Math.floor(y / 22) % 2 === 0) ? baseHex : darkHex;
        ctx.fillRect(0, y, 256, 20);
        ctx.strokeStyle = '#2b1814';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, y, 256, 20);
        for (let x = 10; x < 256; x += 20) {
          ctx.strokeStyle = 'rgba(35,20,16,0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 20); ctx.stroke();
          ctx.fillStyle = accentHex;
          ctx.beginPath(); ctx.arc(x + 10, y + 10, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return tex;
  }

  function createSongCharacterFactory(T) {
    const matSkin = new T.MeshStandardMaterial({ color: 0xe7c4a0, roughness: 0.88 });
    const matHair = new T.MeshStandardMaterial({ color: 0x221f1d, roughness: 0.90 });
    const matBoot = new T.MeshStandardMaterial({ color: 0x282522, roughness: 0.90 });
    const matSole = new T.MeshStandardMaterial({ color: 0xece3d0, roughness: 0.94 });
    const matBelt = new T.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.86 });
    const matJadeGold = new T.MeshStandardMaterial({ color: 0xd4ad52, roughness: 0.48, metalness: 0.35 });
    const matIron = new T.MeshStandardMaterial({ color: 0x45494e, roughness: 0.65, metalness: 0.35 });
    const matBlade = new T.MeshStandardMaterial({ color: 0xbcc4ca, roughness: 0.38, metalness: 0.68 });
    const matShaft = new T.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.88 });
    const matTassel = new T.MeshStandardMaterial({ color: 0xb0281e, roughness: 0.85 });
    const matUnderSkirt = new T.MeshStandardMaterial({ color: 0x484542, roughness: 0.92 });
    const matShadow = new T.MeshBasicMaterial({ color: 0x241d16, transparent: true, opacity: 0.28, depthWrite: false });

    const matIndigo = new T.MeshStandardMaterial({
      map: createRobeTexture(T, '#3f6282', '#2b445c', 'rgba(136,174,206,0.34)', 'damask'),
      roughness: 0.90
    });
    const matJade = new T.MeshStandardMaterial({
      map: createRobeTexture(T, '#468262', '#2d5c43', 'rgba(148,208,172,0.34)', 'damask'),
      roughness: 0.90
    });
    const matArmor = new T.MeshStandardMaterial({
      map: createRobeTexture(T, '#a43b2c', '#7c291e', '#d6b05c', 'armor'),
      roughness: 0.78,
      metalness: 0.14
    });

    const citizenMats = {
      'citizen-cream': new T.MeshStandardMaterial({ map: createRobeTexture(T, '#e5dcc6', '#c5b89c', 'rgba(255,250,240,0.28)', 'damask'), roughness: 0.92 }),
      'citizen-ochre': new T.MeshStandardMaterial({ map: createRobeTexture(T, '#c88c42', '#9c6828', 'rgba(246,210,140,0.28)', 'damask'), roughness: 0.92 }),
      'citizen-rose': new T.MeshStandardMaterial({ map: createRobeTexture(T, '#c68382', '#985c5b', 'rgba(245,200,200,0.28)', 'damask'), roughness: 0.92 }),
      'citizen-indigo': new T.MeshStandardMaterial({ map: createRobeTexture(T, '#496886', '#314961', 'rgba(150,180,210,0.28)', 'damask'), roughness: 0.92 })
    };

    function addGroundShadow(g, r = 0.34) {
      const s = new T.Mesh(new T.CircleGeometry(r, 16), matShadow);
      s.rotation.x = -Math.PI / 2;
      s.position.y = 0.02;
      g.add(s);
    }

    function buildFutouHat() {
      const hat = new T.Group();
      const crown = new T.Mesh(new T.CylinderGeometry(0.115, 0.125, 0.13, 12), matHair);
      crown.position.y = 0.08;
      const rearRidge = new T.Mesh(new T.BoxGeometry(0.16, 0.11, 0.11), matHair);
      rearRidge.position.set(0, 0.11, -0.04);
      // Iconic Song-dynasty long slender horizontal Futou wings (展脚幞头长翅)
      const wings = new T.Mesh(new T.BoxGeometry(0.76, 0.022, 0.042), matHair);
      wings.position.set(0, 0.08, -0.02);
      hat.add(crown, rearRidge, wings);
      return hat;
    }

    function buildHead(withFutou = false, withHelmet = false) {
      const head = new T.Group();
      const skull = new T.Mesh(new T.SphereGeometry(0.13, 14, 12), matSkin);
      skull.scale.set(0.95, 1.08, 0.95);
      skull.castShadow = true;
      head.add(skull);

      if (withFutou) {
        head.add(buildFutouHat());
      } else if (withHelmet) {
        const dome = new T.Mesh(new T.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matIron);
        dome.position.y = 0.02;
        const finial = new T.Mesh(new T.ConeGeometry(0.032, 0.09, 8), matJadeGold);
        finial.position.y = 0.19;
        const neckGuard = new T.Mesh(new T.CylinderGeometry(0.14, 0.165, 0.10, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9), matArmor);
        neckGuard.position.y = -0.03;
        head.add(dome, finial, neckGuard);
      } else {
        const hairCap = new T.Mesh(new T.SphereGeometry(0.136, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), matHair);
        hairCap.position.y = 0.02;
        const bun = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), matHair);
        bun.position.set(0, 0.16, -0.03);
        head.add(hairCap, bun);
      }
      return head;
    }

    function buildBoots(g) {
      for (const sx of [-0.09, 0.09]) {
        const boot = new T.Mesh(new T.BoxGeometry(0.10, 0.14, 0.18), matBoot);
        boot.position.set(sx, 0.09, 0.02);
        const sole = new T.Mesh(new T.BoxGeometry(0.105, 0.035, 0.19), matSole);
        sole.position.set(sx, 0.02, 0.02);
        g.add(boot, sole);
      }
    }

    // 1. Bowing Indigo-Blue Song Official (图 1 蓝袍拱手作揖官员)
    function buildOfficialBow() {
      const root = new T.Group();
      addGroundShadow(root, 0.36);
      buildBoots(root);

      // Lower standing indigo robe skirt
      const lowerSkirt = new T.Mesh(new T.CylinderGeometry(0.18, 0.25, 0.72, 14), matIndigo);
      lowerSkirt.position.y = 0.46;
      lowerSkirt.castShadow = lowerSkirt.receiveShadow = true;
      root.add(lowerSkirt);

      // Articulated bowing upper body pivot at waist (拱手鞠躬躯干)
      const waist = new T.Group();
      waist.position.set(0, 0.78, 0);
      waist.rotation.x = 0.56; // Graceful 32° forward Song bow!
      root.add(waist);

      const torso = new T.Mesh(new T.CylinderGeometry(0.165, 0.185, 0.54, 14), matIndigo);
      torso.position.y = 0.27;
      torso.castShadow = true;
      waist.add(torso);

      const belt = new T.Mesh(new T.CylinderGeometry(0.192, 0.192, 0.075, 14), matBelt);
      belt.position.y = 0.06;
      const clasp = new T.Mesh(new T.BoxGeometry(0.08, 0.06, 0.05), matJadeGold);
      clasp.position.set(0, 0.06, 0.185);
      waist.add(belt, clasp);

      // Wide bowing indigo sleeves clasped forward (拱手大袖)
      for (const sx of [-1, 1]) {
        const sleeve = new T.Mesh(new T.CylinderGeometry(0.08, 0.14, 0.44, 10), matIndigo);
        sleeve.position.set(sx * 0.14, 0.30, 0.22);
        sleeve.rotation.x = Math.PI * 0.38;
        sleeve.rotation.z = -sx * 0.36;
        sleeve.castShadow = true;
        waist.add(sleeve);
      }
      const claspedHands = new T.Mesh(new T.SphereGeometry(0.085, 10, 8), matIndigo);
      claspedHands.position.set(0, 0.26, 0.38);
      waist.add(claspedHands);

      const head = buildHead(true, false);
      head.position.set(0, 0.64, 0.03);
      head.rotation.x = 0.20;
      waist.add(head);

      root.userData.animPivot = waist;
      root.userData.baseRotX = 0.56;
      return root;
    }

    // 2. Greeting Jade-Green Song Official (图 1 绿袍迎客官员)
    function buildOfficialGreen() {
      const root = new T.Group();
      addGroundShadow(root, 0.34);
      buildBoots(root);

      const robe = new T.Mesh(new T.CylinderGeometry(0.16, 0.25, 1.24, 16), matJade);
      robe.position.y = 0.72;
      robe.castShadow = robe.receiveShadow = true;
      root.add(robe);

      const belt = new T.Mesh(new T.CylinderGeometry(0.205, 0.208, 0.08, 16), matBelt);
      belt.position.y = 0.84;
      const clasp = new T.Mesh(new T.BoxGeometry(0.08, 0.065, 0.05), matJadeGold);
      clasp.position.set(0, 0.84, 0.195);
      root.add(belt, clasp);

      // Folded wide sleeves at waist
      for (const sx of [-1, 1]) {
        const sleeve = new T.Mesh(new T.CylinderGeometry(0.075, 0.135, 0.46, 10), matJade);
        sleeve.position.set(sx * 0.16, 1.02, 0.12);
        sleeve.rotation.x = 0.55;
        sleeve.rotation.z = -sx * 0.35;
        sleeve.castShadow = true;
        root.add(sleeve);
      }

      const head = buildHead(true, false);
      head.position.set(0, 1.46, 0);
      root.add(head);
      root.userData.animPivot = head;
      return root;
    }

    // 3. Vermilion-Armored Imperial Guard with Tall Halberd (图 1 & 图 2 红甲持戟卫兵)
    function buildGuardRed() {
      const root = new T.Group();
      addGroundShadow(root, 0.36);

      // Boots & dark leggings
      for (const sx of [-0.095, 0.095]) {
        const leg = new T.Mesh(new T.CylinderGeometry(0.062, 0.055, 0.52, 10), matBoot);
        leg.position.set(sx, 0.27, 0);
        leg.castShadow = true;
        root.add(leg);
      }
      // Dark pleated war skirt (战裙)
      const skirt = new T.Mesh(new T.CylinderGeometry(0.18, 0.23, 0.36, 12), matUnderSkirt);
      skirt.position.y = 0.62;
      skirt.castShadow = true;
      root.add(skirt);

      // Vermilion lamellar armor cuirass + tassets (朱红扎甲)
      const cuirass = new T.Mesh(new T.CylinderGeometry(0.195, 0.185, 0.54, 14), matArmor);
      cuirass.position.y = 1.04;
      cuirass.castShadow = true;
      root.add(cuirass);

      // Armored shoulder pauldrons (披膊)
      for (const sx of [-1, 1]) {
        const pauldron = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), matArmor);
        pauldron.scale.set(1.0, 0.85, 1.15);
        pauldron.position.set(sx * 0.22, 1.24, 0);
        const arm = new T.Mesh(new T.CylinderGeometry(0.055, 0.05, 0.42, 8), matArmor);
        arm.position.set(sx * 0.23, 0.98, sx > 0 ? 0.08 : 0);
        arm.rotation.x = sx > 0 ? -0.35 : 0;
        root.add(pauldron, arm);
      }

      const belt = new T.Mesh(new T.CylinderGeometry(0.20, 0.20, 0.075, 14), matBelt);
      belt.position.y = 0.82;
      const buckle = new T.Mesh(new T.BoxGeometry(0.09, 0.07, 0.05), matJadeGold);
      buckle.position.set(0, 0.82, 0.195);
      root.add(belt, buckle);

      const head = buildHead(false, true);
      head.position.set(0, 1.44, 0);
      root.add(head);

      // Tall Song iron halberd / spear with crimson silk tassel (长戟)
      const halberd = new T.Group();
      halberd.position.set(0.28, 0, 0.14);
      const shaft = new T.Mesh(new T.CylinderGeometry(0.022, 0.024, 2.25, 8), matShaft);
      shaft.position.y = 1.12;
      shaft.castShadow = true;
      const spearTip = new T.Mesh(new T.ConeGeometry(0.045, 0.28, 6), matBlade);
      spearTip.position.y = 2.36;
      const sideBlade = new T.Mesh(new T.BoxGeometry(0.12, 0.14, 0.018), matBlade);
      sideBlade.position.set(0.06, 2.18, 0);
      sideBlade.rotation.z = -0.32;
      const tassel = new T.Mesh(new T.ConeGeometry(0.05, 0.18, 8), matTassel);
      tassel.position.y = 2.04;
      halberd.add(shaft, spearTip, sideBlade, tassel);
      root.add(halberd);

      return root;
    }

    // 4. Walking Song-Dynasty Citizen (图 2 巡游大宋市民)
    function buildCitizen(kind) {
      const root = new T.Group();
      addGroundShadow(root, 0.30);
      const matRobe = citizenMats[kind] || citizenMats['citizen-ochre'];

      const legL = new T.Mesh(new T.CylinderGeometry(0.052, 0.048, 0.44, 8), matBoot);
      legL.position.set(-0.08, 0.22, 0);
      const legR = new T.Mesh(new T.CylinderGeometry(0.052, 0.048, 0.44, 8), matBoot);
      legR.position.set(0.08, 0.22, 0);
      root.add(legL, legR);

      const robe = new T.Mesh(new T.CylinderGeometry(0.14, 0.22, 0.96, 12), matRobe);
      robe.position.y = 0.78;
      robe.castShadow = robe.receiveShadow = true;
      root.add(robe);

      const sash = new T.Mesh(new T.CylinderGeometry(0.176, 0.178, 0.065, 12), matBelt);
      sash.position.y = 0.84;
      root.add(sash);

      const armL = new T.Mesh(new T.CylinderGeometry(0.05, 0.075, 0.40, 8), matRobe);
      armL.position.set(-0.18, 0.98, 0);
      const armR = new T.Mesh(new T.CylinderGeometry(0.05, 0.075, 0.40, 8), matRobe);
      armR.position.set(0.18, 0.98, 0);
      root.add(armL, armR);

      const head = buildHead(false, false);
      head.position.set(0, 1.38, 0);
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
