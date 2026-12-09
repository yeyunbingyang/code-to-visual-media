/* Jiangnan Celadon Courtyard Sandbox · Real 3D Procedural Gongbi Scene */
(function (global) {
  'use strict';

  function createCanvasTex(T, w, h, draw, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  }

  function createJiangnanTextures(T) {
    // 1. Celadon-ink roof tiles (黛青小青瓦)
    const roof = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#3a4b47');
      grad.addColorStop(0.55, '#485d57');
      grad.addColorStop(1, '#31413d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const cols = 12;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        const x = i * cw;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 232, 224, 0.12)' : 'rgba(20, 30, 28, 0.14)';
        ctx.fillRect(x, 0, cw * 0.45, h);
        ctx.strokeStyle = 'rgba(22, 30, 28, 0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 26) {
        ctx.strokeStyle = 'rgba(24, 34, 31, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(210, 228, 218, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, y + 2);
        ctx.lineTo(w, y + 2);
        ctx.stroke();
      }
    }, 3, 2);

    // 2. Warm cream plaster wall with soft moss base (米白粉墙 + 墙脚淡苔)
    const plaster = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f5efdf');
      g.addColorStop(0.75, '#eee6d2');
      g.addColorStop(1, '#d3dbc6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 1 + Math.random() * 5;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(182, 166, 134, 0.08)' : 'rgba(128, 152, 126, 0.06)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 2, 1);

    // 3. Watercolor celadon garden lawn (青绿淡彩草坪)
    const lawn = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#b9d4a6';
      ctx.fillRect(0, 0, w, h);
      const blobs = ['#a5c795', '#c8dca8', '#98be94', '#d6e2b4', '#8eb68c'];
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = blobs[i % blobs.length];
        ctx.globalAlpha = 0.34;
        ctx.beginPath();
        ctx.ellipse(
          Math.random() * w, Math.random() * h,
          12 + Math.random() * 34, 8 + Math.random() * 24,
          Math.random() * Math.PI, 0, Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#5f845e';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 110; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 2, y - 6);
        ctx.moveTo(x, y);
        ctx.lineTo(x + 3, y - 5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }, 3, 3);

    // 4. Mossy courtyard stone pavers (青石板汀步与地砖)
    const stoneFloor = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#aebf9d';
      ctx.fillRect(0, 0, w, h);
      const rows = 6, cols = 6;
      const rw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = (r % 2) * (rw * 0.45);
          const x = ((c * rw + ox) % w);
          const y = r * rh;
          const tones = ['#d7d5c2', '#cfd2be', '#ddd8c4', '#c5ccb8'];
          ctx.fillStyle = tones[(r * 7 + c * 3) % tones.length];
          ctx.fillRect(x + 3, y + 3, rw - 6, rh - 6);
          ctx.strokeStyle = 'rgba(72, 86, 68, 0.36)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 3, y + 3, rw - 6, rh - 6);
        }
      }
    }, 3, 3);

    // 5. Qinglv Shanshui Rock (石青/石绿叠石假山皴法)
    const rock = createCanvasTex(T, 256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#78a596');
      g.addColorStop(0.45, '#54847a');
      g.addColorStop(1, '#375a58');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 65; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(180, 214, 198, 0.28)' : 'rgba(26, 46, 48, 0.28)';
        ctx.lineWidth = 2 + Math.random() * 3;
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - 0.5) * 32, y + 18 + Math.random() * 28);
        ctx.stroke();
      }
    }, 1, 1);

    return { roof, plaster, lawn, stoneFloor, rock };
  }

  function buildJiangnanGardenScene(ctx) {
    const {
      THREE: T,
      scene,
      roofMeshes,
      lanternLights,
      lanternMats,
      waterUniforms,
      hemiLight,
      sunLight
    } = ctx;

    const tex = createJiangnanTextures(T);

    // Soft ink-brown hand-drawn outline material (国风柔墨褐描边，非纯黑)
    const matInk = new T.LineBasicMaterial({ color: 0x38322a, transparent: true, opacity: 0.42 });
    const matInkSoft = new T.LineBasicMaterial({ color: 0x454036, transparent: true, opacity: 0.24 });

    function ink(mesh, soft = false, threshold = 24) {
      const e = new T.EdgesGeometry(mesh.geometry, threshold);
      const l = new T.LineSegments(e, soft ? matInkSoft : matInk);
      mesh.add(l);
      return l;
    }

    // Curated Qinglv Gongbi Palette Materials
    const matRoof = new T.MeshStandardMaterial({ map: tex.roof, roughness: 0.92, metalness: 0.02 });
    const matRidge = new T.MeshStandardMaterial({ color: 0x2c3b38, roughness: 0.9, metalness: 0.03 });
    const matPlaster = new T.MeshStandardMaterial({ map: tex.plaster, roughness: 0.95, metalness: 0.0 });
    const matLawn = new T.MeshStandardMaterial({ map: tex.lawn, roughness: 0.96, metalness: 0.0 });
    const matFloor = new T.MeshStandardMaterial({ map: tex.stoneFloor, roughness: 0.94, metalness: 0.01 });
    const matRock = new T.MeshStandardMaterial({ map: tex.rock, roughness: 0.93, metalness: 0.02, flatShading: true });
    const matRockLight = new T.MeshStandardMaterial({ color: 0x77a394, roughness: 0.92, flatShading: true });
    const matRockPale = new T.MeshStandardMaterial({ color: 0xc2cbc0, roughness: 0.92, flatShading: true });
    const matStone = new T.MeshStandardMaterial({ color: 0xe2dec9, roughness: 0.93, metalness: 0.01 });
    const matStep = new T.MeshStandardMaterial({ color: 0xd4d6c2, roughness: 0.93, metalness: 0.01 });
    const matWood = new T.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.88, metalness: 0.02 });
    const matDarkWood = new T.MeshStandardMaterial({ color: 0x6b4730, roughness: 0.90, metalness: 0.02 });
    const matWarmBamboo = new T.MeshStandardMaterial({ color: 0xc5a86b, roughness: 0.88 });
    const matRedWood = new T.MeshStandardMaterial({ color: 0xa44a38, roughness: 0.86 });
    const matBamboo = new T.MeshStandardMaterial({ color: 0x5ca487, roughness: 0.86 });
    const matBambooLeaf = new T.MeshStandardMaterial({ color: 0x60b095, roughness: 0.9 });
    const matTreeTrunk = new T.MeshStandardMaterial({ color: 0x6c3e2b, roughness: 0.94 });
    const matCanopyA = new T.MeshStandardMaterial({ color: 0x5f9d63, roughness: 0.92 });
    const matCanopyB = new T.MeshStandardMaterial({ color: 0x82b772, roughness: 0.92 });
    const matWillow = new T.MeshStandardMaterial({ color: 0xa7c968, roughness: 0.90 });
    const matRibbon = new T.MeshStandardMaterial({ color: 0xd65347, roughness: 0.82, side: T.DoubleSide });
    const matUmbrella = new T.MeshStandardMaterial({ color: 0xe6c15c, roughness: 0.84, side: T.DoubleSide });
    const matLotusLeaf = new T.MeshStandardMaterial({ color: 0x6ea66e, roughness: 0.88, side: T.DoubleSide });
    const matLotusPink = new T.MeshStandardMaterial({ color: 0xf6b8ba, roughness: 0.78 });
    const matWhiteFlower = new T.MeshStandardMaterial({ color: 0xf8f6eb, roughness: 0.85 });
    const matBlueFlower = new T.MeshStandardMaterial({ color: 0x99b3d6, roughness: 0.85 });
    const matRedFlower = new T.MeshStandardMaterial({ color: 0xd95848, roughness: 0.85 });
    const matGold = new T.MeshStandardMaterial({ color: 0xdcb45c, roughness: 0.55, metalness: 0.25 });

    const swayers = []; // Leaves, ribbons, willow branches
    const animatedCallbacks = [];

    function box(mat, x, y, z, w, h, d, parent = scene, cast = true, withInk = true) {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      if (withInk) ink(m, w > 8 || d > 8);
      parent.add(m);
      return m;
    }

    // Small warm paper lantern (红/黄灯笼)
    function addGardenLantern(x, y, z, colorHex = 0xd94b38, emissiveHex = 0xff6e30, scale = 1.0, parent = scene) {
      const g = new T.Group();
      g.position.set(x, y, z);
      g.scale.setScalar(scale);
      const lMat = new T.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: 0.24,
        roughness: 0.72
      });
      lanternMats.push(lMat);
      const cord = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.28, 6), matDarkWood);
      cord.position.y = 0.24;
      const body = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), lMat);
      body.scale.set(0.95, 1.15, 0.95);
      body.castShadow = true;
      const cap1 = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 0.05, 10), matDarkWood);
      cap1.position.y = 0.22;
      const cap2 = new T.Mesh(new T.CylinderGeometry(0.11, 0.09, 0.05, 10), matDarkWood);
      cap2.position.y = -0.22;
      g.add(cord, body, cap1, cap2);

      const pt = new T.PointLight(emissiveHex, 0.0, 7.5, 1.6);
      pt.position.set(0, -0.05, 0);
      g.add(pt);
      lanternLights.push(pt);
      parent.add(g);
      return g;
    }

    // Curved Jiangnan Pavilion Roof (江南飞檐黛瓦屋顶)
    function addJiangnanRoof(x, y, z, w, d, h, parent = scene, isPyramidal = false) {
      const g = new T.Group();
      g.position.set(x, y, z);
      if (isPyramidal) {
        const cone = new T.Mesh(new T.ConeGeometry(Math.max(w, d) * 0.76, h, 4), matRoof);
        cone.rotation.y = Math.PI * 0.25;
        cone.position.y = h * 0.5;
        cone.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
        cone.castShadow = cone.receiveShadow = true;
        ink(cone, false, 20);
        g.add(cone);
        // Upturned corner eave tips (四角飞檐)
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const tip = new T.Mesh(new T.BoxGeometry(0.45, 0.08, 0.45), matRidge);
            tip.position.set(sx * (w * 0.52), 0.12, sz * (d * 0.52));
            tip.rotation.z = sx * 0.26;
            tip.rotation.x = -sz * 0.26;
            ink(tip);
            g.add(tip);
          }
        }
        const finial = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), matRidge);
        finial.position.y = h + 0.10;
        g.add(finial);
      } else {
        const slopeLen = Math.hypot(d * 0.54, h);
        const ang = Math.atan2(h, d * 0.5);
        for (const side of [-1, 1]) {
          const slab = new T.Mesh(new T.BoxGeometry(w + 0.42, 0.13, slopeLen + 0.34), matRoof);
          slab.position.set(0, h * 0.5, side * d * 0.26);
          slab.rotation.x = side * ang;
          slab.castShadow = slab.receiveShadow = true;
          ink(slab);
          g.add(slab);
        }
        const ridge = new T.Mesh(new T.BoxGeometry(w + 0.56, 0.20, 0.22), matRidge);
        ridge.position.set(0, h + 0.06, 0);
        ridge.castShadow = true;
        ink(ridge);
        g.add(ridge);
        // Gable walls (马头山墙)
        const shape = new T.Shape();
        shape.moveTo(-d * 0.48, 0);
        shape.lineTo(d * 0.48, 0);
        shape.lineTo(0, h);
        shape.closePath();
        const gGeo = new T.ShapeGeometry(shape);
        for (const sx of [-1, 1]) {
          const gm = new T.Mesh(gGeo, matPlaster);
          gm.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
          gm.position.set(sx * (w * 0.49), 0, 0);
          ink(gm, true);
          g.add(gm);
          // Horse-head wall cap (翘角吻饰)
          const cap = new T.Mesh(new T.BoxGeometry(0.22, 0.36, 0.22), matRidge);
          cap.position.set(sx * (w * 0.5 + 0.18), h + 0.20, 0);
          ink(cap);
          g.add(cap);
        }
      }
      parent.add(g);
      roofMeshes.push(g);
      return g;
    }

    // White Plaster Garden Wall with Grey Tile Coping (白墙黛瓦院墙)
    function addGardenWall(x1, z1, x2, z2, baseY, height = 2.0, withArch = false) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const g = new T.Group();
      g.position.set((x1 + x2) * 0.5, baseY, (z1 + z2) * 0.5);
      g.rotation.y = ang;

      if (withArch && len >= 2.2) {
        const doorW = 1.15;
        const sideW = (len - doorW) * 0.5;
        const doorH = Math.min(height * 0.72, 1.55);
        box(matPlaster, 0, height * 0.5, -(doorW * 0.5 + sideW * 0.5), 0.32, height, sideW, g);
        box(matPlaster, 0, height * 0.5, +(doorW * 0.5 + sideW * 0.5), 0.32, height, sideW, g);
        box(matPlaster, 0, doorH + (height - doorH) * 0.5, 0, 0.32, height - doorH, doorW, g);
        // Arch trim (青石门框)
        box(matStone, 0, doorH * 0.5, -doorW * 0.5, 0.36, doorH, 0.10, g);
        box(matStone, 0, doorH * 0.5, +doorW * 0.5, 0.36, doorH, 0.10, g);
        box(matStone, 0, doorH, 0, 0.38, 0.12, doorW + 0.16, g);
      } else {
        box(matPlaster, 0, height * 0.5, 0, 0.32, height, len, g);
      }

      // Tile coping roof on top of wall (黛瓦墙帽)
      const cap = new T.Mesh(new T.BoxGeometry(0.62, 0.16, len + 0.24), matRoof);
      cap.position.set(0, height + 0.08, 0);
      cap.castShadow = cap.receiveShadow = true;
      ink(cap);
      g.add(cap);
      const ridge = new T.Mesh(new T.BoxGeometry(0.16, 0.14, len + 0.32), matRidge);
      ridge.position.set(0, height + 0.20, 0);
      ink(ridge);
      g.add(ridge);

      scene.add(g);
      return g;
    }

    // Carved White Stone Balustrade (汉白玉石栏杆)
    function addStoneRailing(x1, z1, x2, z2, y) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const g = new T.Group();
      g.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
      g.rotation.y = ang;

      box(matStone, 0, 0.08, 0, 0.22, 0.16, len, g, true, false);
      box(matStone, 0, 0.54, 0, 0.16, 0.09, len, g, true, true);
      box(matStone, 0, 0.32, 0, 0.09, 0.32, len - 0.1, g, false, false);

      const posts = Math.max(2, Math.round(len / 1.35) + 1);
      for (let i = 0; i < posts; i++) {
        const pz = -len * 0.5 + (len / (posts - 1)) * i;
        box(matStone, 0, 0.36, pz, 0.20, 0.72, 0.20, g, true, true);
        const knob = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), matStone);
        knob.position.set(0, 0.78, pz);
        g.add(knob);
      }
      scene.add(g);
      return g;
    }

    // Stone Stairs connecting terraces (青石阶梯)
    function addStoneStairs(x, yBottom, yTop, z, width, depth, steps, rotY = 0) {
      const g = new T.Group();
      g.position.set(x, yBottom, z);
      g.rotation.y = rotY;
      const totalH = yTop - yBottom;
      const sh = totalH / steps;
      const sd = depth / steps;
      for (let i = 0; i < steps; i++) {
        const h = sh * (i + 1);
        box(matStep, 0, h * 0.5, -depth * 0.5 + sd * (i + 0.5), width, h, sd * 1.04, g, true, true);
      }
      scene.add(g);
      return g;
    }

    // Qinglv Rockery Cluster (青绿叠石假山)
    function addRockCluster(x, y, z, scale = 1.0, count = 4, pale = false) {
      const g = new T.Group();
      g.position.set(x, y, z);
      for (let i = 0; i < count; i++) {
        const r = (0.55 + (i === 0 ? 0.45 : (i % 3) * 0.2)) * scale;
        const geo = new T.DodecahedronGeometry(r, 0);
        const mat = pale ? matRockPale : (i % 2 === 0 ? matRock : matRockLight);
        const m = new T.Mesh(geo, mat);
        const a = (i / count) * Math.PI * 2 + 0.4;
        const dist = i === 0 ? 0 : r * 0.85;
        m.position.set(Math.cos(a) * dist, r * (i === 0 ? 0.68 : 0.46), Math.sin(a) * dist);
        m.scale.set(0.9 + (i % 2) * 0.28, 1.15 + (i === 0 ? 0.35 : 0), 0.85 + ((i + 1) % 2) * 0.25);
        m.rotation.set(i * 0.4, i * 1.1, i * 0.25);
        m.castShadow = m.receiveShadow = true;
        ink(m, true, 18);
        g.add(m);
      }
      scene.add(g);
      return g;
    }

    // Bamboo Grove (翠竹林，带微风摇曳)
    function addBambooGrove(x, y, z, stalks = 9, radius = 1.2) {
      const g = new T.Group();
      g.position.set(x, y, z);
      for (let i = 0; i < stalks; i++) {
        const a = (i / stalks) * Math.PI * 2 + (i % 3) * 0.3;
        const d = (0.25 + ((i * 37) % 100) / 100 * 0.75) * radius;
        const h = 2.2 + ((i * 53) % 100) / 100 * 1.5;
        const stalk = new T.Group();
        stalk.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
        const stem = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, h, 6), matBamboo);
        stem.position.y = h * 0.5;
        stem.castShadow = true;
        stalk.add(stem);

        for (let k = 0; k < 3; k++) {
          const leaf = new T.Mesh(new T.DodecahedronGeometry(0.42 - k * 0.06, 0), matBambooLeaf);
          leaf.scale.set(1.2, 0.65, 1.2);
          leaf.position.set((k - 1) * 0.18, h * (0.68 + k * 0.13), (k % 2 ? 0.14 : -0.14));
          leaf.castShadow = true;
          ink(leaf, true, 28);
          stalk.add(leaf);
        }
        swayers.push({ obj: stalk, amp: 0.032, phase: i * 0.7 + x });
        g.add(stalk);
      }
      scene.add(g);
      return g;
    }

    // Flower Tufts (白/蓝/红花丛)
    function addFlowerTuft(x, y, z, mat, count = 6, spread = 0.7) {
      const g = new T.Group();
      g.position.set(x, y, z);
      const bush = new T.Mesh(new T.DodecahedronGeometry(spread * 0.55, 0), matCanopyA);
      bush.scale.set(1.2, 0.52, 1.2);
      bush.position.y = 0.18;
      g.add(bush);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const r = spread * (0.25 + (i % 3) * 0.24);
        const fl = new T.Mesh(new T.SphereGeometry(0.11, 7, 6), mat);
        fl.position.set(Math.cos(a) * r, 0.32 + (i % 2) * 0.1, Math.sin(a) * r);
        g.add(fl);
      }
      scene.add(g);
      return g;
    }

    // =========================================================================
    // 1. MULTI-TIERED SAND-TABLE BASE & EMERALD LOTUS POND (三级台地 + 曲水莲池)
    // =========================================================================
    // Outer celadon-slate pond basin floor (池底)
    box(new T.MeshStandardMaterial({ color: 0x457975, roughness: 0.95 }), 0, -0.58, 0, 23.0, 0.35, 23.0, scene, false, false);
    // Wooden display plinth rim framing the diorama (沙盘木质底座边框)
    box(matDarkWood, 0, -0.82, 0, 23.8, 0.45, 23.8, scene, false, true);

    // Custom Emerald Celadon Water Shader (翡翠青绿曲水)
    waterUniforms.uShallow.value.setHex(0xb4e8d6);
    waterUniforms.uDeep.value.setHex(0x69bcb0);
    const pondMat = new T.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        varying vec2 vUv;
        void main() {
          float w1 = sin(vUv.x * 38.0 + uTime * 1.2 + cos(vUv.y * 20.0)) * 0.5 + 0.5;
          float w2 = cos(vUv.y * 34.0 - uTime * 0.95 + vUv.x * 16.0) * 0.5 + 0.5;
          float radial = length(vUv - vec2(0.55, 0.48));
          vec3 col = mix(uDeep, uShallow, smoothstep(0.08, 0.58, radial));
          float glint = smoothstep(0.74, 0.95, w1 * w2);
          col += vec3(0.14, 0.16, 0.13) * glint;
          // Delicate concentric pond ripple
          float rip = sin(length(vUv - vec2(0.62, 0.52)) * 68.0 - uTime * 2.2) * 0.5 + 0.5;
          col += vec3(0.06, 0.08, 0.07) * smoothstep(0.86, 0.99, rip) * (1.0 - smoothstep(0.0, 0.25, length(vUv - vec2(0.62, 0.52))));
          gl_FragColor = vec4(col, 0.92);
        }
      `
    });
    const pondMesh = new T.Mesh(new T.PlaneGeometry(22.6, 22.6), pondMat);
    pondMesh.rotation.x = -Math.PI / 2;
    pondMesh.position.set(0, -0.04, 0);
    scene.add(pondMesh);

    // Tier 3: Upper Courtyard Terrace (左上高台院落 y = 2.0)
    box(matFloor, -3.8, 0.95, -6.4, 13.4, 2.1, 8.6, scene, false, true);
    box(matLawn, -7.8, 1.98, -7.8, 5.2, 0.14, 5.4, scene, false, false);
    // Stone retaining wall trim under upper terrace
    box(matStone, -3.8, 1.98, -2.06, 13.5, 0.18, 0.26, scene, false, true);
    box(matStone, 2.94, 1.98, -6.4, 0.26, 0.18, 8.7, scene, false, true);

    // Tier 2: Mid Ancient-Tree Courtyard (中层古树茶席台地 y = 1.0)
    box(matLawn, -5.6, 0.45, 1.6, 10.6, 1.1, 8.0, scene, false, true);
    box(matFloor, -1.6, 0.97, 1.4, 2.8, 0.10, 7.2, scene, false, false);
    // Stepping stone path on mid lawn
    for (let i = 0; i < 6; i++) {
      box(matStep, -6.2 + i * 0.92, 1.02, 3.8 - (i % 2) * 0.22, 0.68, 0.08, 0.56, scene, false, true);
    }

    // Tier 1: Front Courtyard & Waterside Pavilion Terrace (前院低台 y = 0.45)
    box(matLawn, -5.2, 0.18, 8.2, 11.4, 0.54, 5.4, scene, false, true);
    box(matFloor, 3.6, 0.18, 8.3, 9.2, 0.54, 5.2, scene, false, true);
    // Carved recess for Duck Pond in bottom-left front courtyard (左下鸭池浅塘)
    const duckPool = new T.Mesh(new T.CircleGeometry(2.0, 20), pondMat);
    duckPool.rotation.x = -Math.PI / 2;
    duckPool.position.set(-6.4, 0.47, 8.8);
    scene.add(duckPool);
    // Small round spring basin in front of pavilion (廊前圆泉水潭)
    const springRim = new T.Mesh(new T.TorusGeometry(0.95, 0.16, 8, 18), matStone);
    springRim.rotation.x = Math.PI / 2;
    springRim.position.set(-1.2, 0.52, 6.2);
    ink(springRim, true);
    scene.add(springRim);
    const springWater = new T.Mesh(new T.CircleGeometry(0.88, 16), pondMat);
    springWater.rotation.x = -Math.PI / 2;
    springWater.position.set(-1.2, 0.50, 6.2);
    scene.add(springWater);

    // East rocky shore island (右侧叠石花岸)
    box(matLawn, 8.8, 0.18, -5.8, 4.6, 0.54, 7.6, scene, false, true);
    box(matLawn, 9.4, 0.18, 3.8, 3.4, 0.54, 7.2, scene, false, true);

    // =========================================================================
    // 2. HERO ARCHITECTURE (重檐观景门楼 + 月洞院墙 + 临水双进画榭 + 三折曲桥)
    // =========================================================================
    // 2A. Hero Double-Eave Gatehouse Pavilion (高台重檐歇山观景楼)
    const pavX = -0.6, pavZ = -6.8, pavY = 2.0;
    const pavGroup = new T.Group();
    pavGroup.position.set(pavX, pavY, pavZ);
    // Lower white-plaster gatehouse body with arched passage & celadon lattice window
    box(matPlaster, -1.65, 1.35, 0, 1.35, 2.7, 3.2, pavGroup);
    box(matPlaster, +1.65, 1.35, 0, 1.35, 2.7, 3.2, pavGroup);
    box(matPlaster, 0, 2.25, 0, 1.95, 0.9, 3.2, pavGroup);
    // Dark inner gate shadow + warm stone threshold
    box(matDarkWood, 0, 0.90, -0.6, 1.85, 1.8, 1.4, pavGroup, false, false);
    box(matStep, 0, 0.06, 0.2, 2.0, 0.12, 3.5, pavGroup);
    // Lattice window on left wall
    box(matBamboo, -2.35, 1.45, 0.2, 0.08, 0.95, 1.35, pavGroup);
    box(matStone, -2.36, 1.45, 0.2, 0.10, 1.05, 1.45, pavGroup, false, true);
    // First-tier flying eave roof skirt (一层重檐)
    addJiangnanRoof(0, 2.68, 0, 5.2, 4.0, 0.95, pavGroup, true);
    // Upper wooden viewing pavilion deck & railing (二层木构观景台)
    box(matWarmBamboo, 0, 3.18, 0, 3.5, 0.18, 2.8, pavGroup);
    for (const sx of [-1.55, 1.55]) {
      for (const sz of [-1.2, 1.2]) {
        const col = new T.Mesh(new T.CylinderGeometry(0.10, 0.11, 2.05, 10), matRedWood);
        col.position.set(sx, 4.22, sz);
        col.castShadow = true;
        pavGroup.add(col);
      }
    }
    // Upper pavilion wooden railings
    box(matRedWood, 0, 3.58, 1.22, 3.2, 0.55, 0.08, pavGroup);
    box(matRedWood, 0, 3.58, -1.22, 3.2, 0.55, 0.08, pavGroup);
    box(matRedWood, -1.56, 3.58, 0, 0.08, 0.55, 2.5, pavGroup);
    box(matRedWood, +1.56, 3.58, 0, 0.08, 0.55, 2.5, pavGroup);
    // Upper grand pyramidal roof (二层黛瓦攒尖顶)
    addJiangnanRoof(0, 5.22, 0, 4.3, 3.6, 1.65, pavGroup, true);
    // 4 Red lanterns hanging from upper pavilion eaves
    addGardenLantern(-1.95, 4.72, 1.55, 0xd94b38, 0xff6e30, 0.96, pavGroup);
    addGardenLantern(+1.95, 4.72, 1.55, 0xd94b38, 0xff6e30, 0.96, pavGroup);
    addGardenLantern(-1.95, 4.72, -1.55, 0xd94b38, 0xff6e30, 0.96, pavGroup);
    addGardenLantern(+1.95, 4.72, -1.55, 0xd94b38, 0xff6e30, 0.96, pavGroup);
    scene.add(pavGroup);

    // 2B. White-Wall Grey-Tile Courtyard Walls with Archways (白墙黛瓦月洞院墙)
    addGardenWall(-9.8, -4.6, -5.2, -4.6, 2.0, 2.1, true);   // Upper left arched wall
    addGardenWall(-5.2, -4.6, -3.1, -6.2, 2.0, 2.1, false);  // Connecting wall to gatehouse
    addGardenWall(-9.8, -4.6, -9.8, -1.8, 2.0, 2.0, false);  // Far-left outer wall
    addGardenWall(-9.6, 5.2, -5.2, 5.2, 1.0, 1.85, true);    // Mid-courtyard arched divider wall
    addGardenWall(7.0, -7.8, 10.6, -5.2, 0.45, 2.0, true);   // Far-right waterside moon-gate wall

    // 2C. Stone Balustrades & Three Flights of Stone Steps (石栏杆与三段石阶)
    addStoneRailing(-9.2, -2.05, -1.4, -2.05, 2.0);          // Upper terrace front railing
    addStoneRailing(1.4, -2.05, 2.9, -2.05, 2.0);
    addStoneRailing(-4.8, 5.45, -1.2, 5.45, 1.0);            // Mid terrace front railing
    addStoneRailing(-4.1, 10.4, -0.6, 10.4, 0.45);           // Front courtyard southern rim railing

    addStoneStairs(0.0, 1.0, 2.0, -1.25, 2.1, 1.65, 5, Math.PI);     // Stairs 1: Upper -> Mid
    addStoneStairs(0.4, 0.0, 1.0, 1.8, 1.9, 1.6, 5, -Math.PI * 0.5); // Stairs 2: Mid -> Pond
    addStoneStairs(-6.4, 0.45, 1.0, 6.1, 1.7, 1.25, 4, Math.PI);     // Stairs 3: Mid -> Front duck pond

    // 2D. Zigzag Wooden Bridge across Emerald Pond (三折贴水木曲桥)
    const bridgeGroup = new T.Group();
    function addBridgeSeg(x1, z1, x2, z2) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const ang = Math.atan2(x2 - x1, z2 - z1);
      const seg = new T.Mesh(new T.BoxGeometry(1.18, 0.14, len + 0.12), matWarmBamboo);
      seg.position.set((x1 + x2) * 0.5, 0.22, (z1 + z2) * 0.5);
      seg.rotation.y = ang;
      seg.castShadow = seg.receiveShadow = true;
      ink(seg);
      bridgeGroup.add(seg);
      // Support pilings
      for (const t of [0.2, 0.8]) {
        const px = x1 + (x2 - x1) * t;
        const pz = z1 + (z2 - z1) * t;
        const pile = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 0.55, 6), matDarkWood);
        pile.position.set(px, -0.05, pz);
        bridgeGroup.add(pile);
      }
    }
    addBridgeSeg(1.3, 1.6, 4.2, 2.6);
    addBridgeSeg(4.2, 2.6, 6.6, 2.1);
    addBridgeSeg(6.6, 2.1, 8.8, 3.2);
    scene.add(bridgeGroup);

    // 2E. Waterside Twin-Hall Gallery & Studio (前院临水双进画榭，支持屋顶透视看室内陈设)
    const galX = 2.6, galZ = 7.8, galY = 0.45;
    const galGroup = new T.Group();
    galGroup.position.set(galX, galY, galZ);
    // West wing: waterside veranda over small creek (西翼临水红栏廊)
    box(matPlaster, -3.4, 1.15, 0, 0.28, 2.3, 3.2, galGroup);
    box(matPlaster, -1.6, 1.15, -1.5, 3.4, 2.3, 0.28, galGroup);
    box(matRedWood, -1.6, 0.52, 1.45, 3.4, 0.65, 0.10, galGroup);
    box(matWarmBamboo, -1.6, 0.18, 0, 3.4, 0.16, 3.0, galGroup);
    addJiangnanRoof(-1.6, 2.32, 0, 3.8, 3.7, 1.15, galGroup, false);
    addGardenLantern(-3.0, 1.85, 1.52, 0xd94b38, 0xff6e30, 0.82, galGroup);
    addGardenLantern(-0.2, 1.85, 1.52, 0xd94b38, 0xff6e30, 0.82, galGroup);

    // East wing: open calligraphy & painting studio (东翼书画室，室内案几/立轴/坐榻)
    box(matPlaster, 0.35, 1.25, 0.3, 0.28, 2.5, 3.4, galGroup);
    box(matPlaster, 4.25, 1.25, 0.3, 0.28, 2.5, 3.4, galGroup);
    box(matPlaster, 2.3, 1.25, -1.3, 4.0, 2.5, 0.28, galGroup);
    // Studio interior furniture (visible normally & clearly when Roof X-Ray is on)
    box(matRedWood, 1.6, 0.42, -0.35, 1.5, 0.38, 0.95, galGroup); // Daybed / luohan couch
    box(matUmbrella, 1.6, 0.64, -0.35, 1.35, 0.08, 0.82, galGroup, false, false); // Warm cushion
    box(matDarkWood, 2.6, 0.50, 0.95, 1.45, 0.56, 0.65, galGroup); // Painting desk
    box(matPlaster, 2.5, 0.80, 0.95, 0.85, 0.03, 0.44, galGroup, false, false); // Unrolled scroll paper
    // Hanging landscape scroll on right gable wall (壁挂山水立轴)
    box(matWarmBamboo, 4.05, 1.45, 0.4, 0.06, 1.25, 0.72, galGroup);
    box(matPlaster, 4.02, 1.45, 0.4, 0.04, 0.96, 0.56, galGroup, false, false);
    addGardenLantern(2.2, 1.92, 0.45, 0xf2d16b, 0xffb84d, 0.76, galGroup);
    addJiangnanRoof(2.3, 2.52, 0.3, 4.4, 3.9, 1.28, galGroup, false);
    scene.add(galGroup);

    // =========================================================================
    // 3. PROPS, VEGETATION & WATERFALL (油纸阳伞西瓜桌 / 祈福古树 / 叠石瀑布 / 垂柳竹林)
    // =========================================================================
    // 3A. Yellow Oil-Paper Umbrella + Watermelon Bamboo Table (高台黄伞西瓜竹桌)
    const umbGroup = new T.Group();
    umbGroup.position.set(-4.6, 2.0, -3.5);
    const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 2.25, 8), matWarmBamboo);
    pole.position.y = 1.12;
    pole.castShadow = true;
    const canopy = new T.Mesh(new T.ConeGeometry(1.48, 0.58, 12), matUmbrella);
    canopy.position.y = 2.22;
    canopy.castShadow = true;
    ink(canopy, true, 16);
    umbGroup.add(pole, canopy);
    // Bamboo table & stools
    box(matWarmBamboo, 0.35, 0.58, 0.35, 1.15, 0.09, 0.85, umbGroup);
    for (const lx of [-0.45, 0.45]) {
      for (const lz of [-0.32, 0.32]) {
        box(matWarmBamboo, 0.35 + lx, 0.28, 0.35 + lz, 0.07, 0.56, 0.07, umbGroup, true, false);
      }
    }
    box(matWarmBamboo, -0.55, 0.32, 0.45, 0.46, 0.38, 0.46, umbGroup);
    box(matWarmBamboo, 1.18, 0.32, 0.35, 0.46, 0.38, 0.46, umbGroup);
    // Watermelon on the bamboo table! (绿皮红瓤西瓜)
    const melonRind = new T.Mesh(new T.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52), new T.MeshStandardMaterial({ color: 0x428c54, roughness: 0.78 }));
    melonRind.position.set(0.32, 0.82, 0.32);
    const melonFlesh = new T.Mesh(new T.CircleGeometry(0.22, 12), new T.MeshStandardMaterial({ color: 0xe65b54, roughness: 0.75 }));
    melonFlesh.rotation.x = -Math.PI / 2;
    melonFlesh.position.set(0.32, 0.83, 0.32);
    umbGroup.add(melonRind, melonFlesh);
    // Bamboo lantern post next to table
    box(matWarmBamboo, 1.42, 0.95, -0.25, 0.08, 1.9, 0.08, umbGroup);
    box(matWarmBamboo, 1.62, 1.85, -0.25, 0.48, 0.06, 0.06, umbGroup);
    addGardenLantern(1.82, 1.56, -0.25, 0xf2d16b, 0xffb84d, 0.72, umbGroup);
    scene.add(umbGroup);

    // High-terrace stone tea table + tatami cushions (高台石茶席)
    const teaG = new T.Group();
    teaG.position.set(-1.3, 2.0, -3.1);
    const stoneTop = new T.Mesh(new T.CylinderGeometry(0.68, 0.62, 0.14, 12), matStep);
    stoneTop.position.y = 0.36;
    ink(stoneTop, true);
    const stoneBase = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 0.34, 8), matStone);
    stoneBase.position.y = 0.17;
    const pot = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), matDarkWood);
    pot.position.set(0, 0.52, 0);
    const matCushion = new T.MeshStandardMaterial({ color: 0xe2c786, roughness: 0.9 });
    const cush1 = new T.Mesh(new T.CylinderGeometry(0.38, 0.40, 0.08, 12), matCushion);
    cush1.position.set(0.92, 0.06, -0.15);
    const cush2 = new T.Mesh(new T.CylinderGeometry(0.36, 0.38, 0.08, 12), matCushion);
    cush2.position.set(-0.85, 0.06, 0.35);
    teaG.add(stoneTop, stoneBase, pot, cush1, cush2);
    scene.add(teaG);

    // 3B. Ancient Wishing Tree with Hanging Red Ribbons (中庭祈福红绸古树)
    const treeGroup = new T.Group();
    treeGroup.position.set(-4.2, 1.0, 1.3);
    // Square stone planter
    box(matStone, 0, 0.24, 0, 2.3, 0.48, 2.3, treeGroup);
    box(matLawn, 0, 0.46, 0, 1.9, 0.10, 1.9, treeGroup, false, false);
    // Gnarled trunk & branches
    const trunk1 = new T.Mesh(new T.CylinderGeometry(0.24, 0.36, 1.75, 8), matTreeTrunk);
    trunk1.position.set(0, 1.25, 0);
    trunk1.rotation.z = 0.16;
    trunk1.castShadow = true;
    const branchL = new T.Mesh(new T.CylinderGeometry(0.12, 0.20, 1.45, 7), matTreeTrunk);
    branchL.position.set(-0.62, 2.15, 0.12);
    branchL.rotation.z = 0.68;
    const branchR = new T.Mesh(new T.CylinderGeometry(0.13, 0.21, 1.55, 7), matTreeTrunk);
    branchR.position.set(0.58, 2.25, -0.18);
    branchR.rotation.z = -0.58;
    treeGroup.add(trunk1, branchL, branchR);
    // Layered rounded gongbi foliage canopy
    const canopySpecs = [
      [0.0, 3.05, 0.0, 1.42, 0.92, matCanopyA],
      [-1.05, 2.72, 0.32, 1.02, 0.72, matCanopyB],
      [1.08, 2.82, -0.22, 1.08, 0.78, matCanopyA],
      [0.25, 3.48, -0.45, 0.96, 0.68, matCanopyB],
      [-0.45, 2.95, 0.95, 0.86, 0.62, matCanopyB],
      [0.62, 2.58, 0.82, 0.82, 0.58, matCanopyA]
    ];
    canopySpecs.forEach(([cx, cy, cz, r, sy, m]) => {
      const puff = new T.Mesh(new T.DodecahedronGeometry(r, 1), m);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.08, sy, 1.04);
      puff.castShadow = puff.receiveShadow = true;
      ink(puff, true, 28);
      treeGroup.add(puff);
    });
    // Hanging red wishing ribbons (垂挂红绸祈福带)
    const ribbonCoords = [
      [-1.35, 2.35, 0.55], [-0.82, 2.42, 1.05], [0.95, 2.38, 0.75],
      [1.45, 2.45, -0.05], [0.22, 2.52, 1.18], [-0.32, 2.32, -0.82],
      [0.72, 2.46, -0.92], [-1.12, 2.40, -0.42]
    ];
    ribbonCoords.forEach(([rx, ry, rz], idx) => {
      const piv = new T.Group();
      piv.position.set(rx, ry, rz);
      const rib = new T.Mesh(new T.PlaneGeometry(0.11, 0.68), matRibbon);
      rib.position.y = -0.34;
      piv.add(rib);
      swayers.push({ obj: piv, amp: 0.14, phase: idx * 0.9 });
      treeGroup.add(piv);
    });
    scene.add(treeGroup);

    // Mid-courtyard tea tables & bamboo water jars (中庭茶桌与竹泉双陶缸)
    for (const tz of [0.8, 3.2]) {
      box(matDarkWood, -8.2, 1.48, tz, 1.25, 0.10, 0.88);
      box(matDarkWood, -8.2, 1.22, tz, 0.92, 0.48, 0.64, scene, true, false);
      box(matWarmBamboo, -8.2, 1.24, tz + 0.72, 0.95, 0.34, 0.28);
    }
    // Dual ceramic water jars with bamboo spout
    for (const jz of [1.75, 2.35]) {
      const jar = new T.Mesh(new T.CylinderGeometry(0.32, 0.24, 0.62, 10), matWarmBamboo);
      jar.position.set(-9.4, 1.32, jz);
      ink(jar, true);
      scene.add(jar);
    }

    // 3C. Cascading Waterfall & Rockery (右上青绿叠石瀑布)
    addRockCluster(4.6, 0.0, -5.8, 1.45, 5, false);
    addRockCluster(6.5, 0.0, -4.6, 1.25, 4, false);
    addRockCluster(2.2, 0.0, -0.4, 1.15, 5, false);
    addRockCluster(8.8, 0.0, 5.2, 1.35, 5, true);
    addRockCluster(-8.8, 0.45, 6.8, 1.05, 4, false);
    addRockCluster(8.2, 0.45, 8.8, 1.15, 4, false);

    // Animated GLSL Waterfall Stream (动态白练瀑布)
    const wfMat = new T.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      side: T.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float s = sin(vUv.x * 22.0) * 0.5 + 0.5;
          float flow = fract(vUv.y * 3.0 + uTime * 1.45 + s * 0.25);
          float foam = smoothstep(0.55, 0.95, flow) + smoothstep(0.18, 0.0, vUv.y);
          vec3 col = mix(vec3(0.68, 0.89, 0.86), vec3(0.96, 0.99, 0.98), clamp(foam * 0.72, 0.0, 1.0));
          float alpha = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * 0.88;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const wfMesh = new T.Mesh(new T.PlaneGeometry(1.35, 2.35), wfMat);
    wfMesh.position.set(5.4, 1.12, -4.45);
    wfMesh.rotation.y = Math.PI * 0.18;
    wfMesh.rotation.x = -0.18;
    scene.add(wfMesh);
    // Waterfall splash mist ring
    const splash = new T.Mesh(new T.CircleGeometry(0.95, 14), new T.MeshBasicMaterial({ color: 0xeef9f6, transparent: true, opacity: 0.55 }));
    splash.rotation.x = -Math.PI / 2;
    splash.position.set(5.6, 0.02, -3.95);
    scene.add(splash);

    // Waterside Bamboo Lounger (临水竹榻)
    const lounger = new T.Group();
    lounger.position.set(5.2, 0.32, -2.0);
    lounger.rotation.y = -0.45;
    box(matWarmBamboo, 0, 0.12, 0, 1.65, 0.10, 0.78, lounger);
    const back = box(matWarmBamboo, -0.78, 0.34, 0, 0.52, 0.09, 0.76, lounger);
    back.rotation.z = -0.58;
    scene.add(lounger);

    // 3D. Bamboo Groves, Weeping Willow & Pond Lotus (翠竹林、垂柳与荷塘睡莲)
    addBambooGrove(-6.6, 2.0, -3.8, 10, 1.25);
    addBambooGrove(-8.0, 1.0, -0.6, 8, 1.1);
    addBambooGrove(-2.4, 0.45, 5.2, 11, 1.35);

    // Golden Weeping Willow beside Duck Pond (左下金黄垂柳 + 暖黄灯笼)
    const willowG = new T.Group();
    willowG.position.set(-7.6, 0.45, 7.6);
    const wTrunk = new T.Mesh(new T.CylinderGeometry(0.18, 0.28, 1.65, 8), matTreeTrunk);
    wTrunk.position.y = 0.82;
    wTrunk.rotation.z = -0.22;
    willowG.add(wTrunk);
    const wCrown = new T.Mesh(new T.DodecahedronGeometry(1.15, 1), matWillow);
    wCrown.position.set(0.35, 1.95, 0.1);
    wCrown.scale.set(1.25, 0.72, 1.15);
    ink(wCrown, true, 28);
    willowG.add(wCrown);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const piv = new T.Group();
      piv.position.set(0.35 + Math.cos(a) * 0.95, 1.72, 0.1 + Math.sin(a) * 0.85);
      const strand = new T.Mesh(new T.CylinderGeometry(0.05, 0.02, 1.15, 5), matWillow);
      strand.position.y = -0.58;
      piv.add(strand);
      swayers.push({ obj: piv, amp: 0.09, phase: i * 0.8 + 2.0 });
      willowG.add(piv);
    }
    addGardenLantern(0.85, 1.32, 0.45, 0xf2d16b, 0xffb84d, 0.68, willowG);
    addGardenLantern(-0.22, 1.38, 0.75, 0xf2d16b, 0xffb84d, 0.62, willowG);
    scene.add(willowG);

    // Floating Lotus Pads & Blooming Pink Water Lilies (荷叶与粉白睡莲)
    const lotusCoords = [
      [3.2, 0.2], [5.8, 0.6], [6.9, 1.4], [4.5, 4.2], [6.4, 5.2],
      [7.8, 4.4], [2.4, 4.6], [3.6, -1.6], [7.2, -1.2], [8.2, 0.4]
    ];
    lotusCoords.forEach(([lx, lz], i) => {
      const r = 0.36 + (i % 3) * 0.14;
      const pad = new T.Mesh(new T.CircleGeometry(r, 14, 0, Math.PI * 1.84), matLotusLeaf);
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = i * 1.2;
      pad.position.set(lx, 0.015, lz);
      scene.add(pad);
      if (i % 2 === 0) {
        const flower = new T.Group();
        flower.position.set(lx, 0.05, lz);
        for (let p = 0; p < 6; p++) {
          const pet = new T.Mesh(new T.ConeGeometry(0.09, 0.24, 5), matLotusPink);
          const pa = (p / 6) * Math.PI * 2;
          pet.position.set(Math.cos(pa) * 0.09, 0.08, Math.sin(pa) * 0.09);
          pet.rotation.z = -Math.cos(pa) * 0.55;
          pet.rotation.x = Math.sin(pa) * 0.55;
          flower.add(pet);
        }
        const core = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), matGold);
        core.position.y = 0.09;
        flower.add(core);
        scene.add(flower);
      }
    });

    // Flower tufts along paths & pond edges
    addFlowerTuft(1.6, 2.0, -3.0, matBlueFlower, 6, 0.65);
    addFlowerTuft(7.2, 0.45, -1.6, matWhiteFlower, 8, 0.85);
    addFlowerTuft(8.2, 0.45, 2.2, matWhiteFlower, 7, 0.78);
    addFlowerTuft(-4.6, 0.45, 9.5, matRedFlower, 6, 0.65);
    addFlowerTuft(-3.2, 0.45, 9.6, matWhiteFlower, 7, 0.72);
    addFlowerTuft(-7.8, 0.45, 9.8, matBlueFlower, 6, 0.65);

    // =========================================================================
    // 4. LIVING GARDEN CREATURES (小白兔 / 游动大锦鲤 / 池中小白鸭 / 青石蛙)
    // =========================================================================
    // 4A. Cute White Garden Bunny on upper lawn (左上草坪小白兔)
    const bunny = new T.Group();
    bunny.position.set(-7.2, 2.08, -7.2);
    const matWhite = new T.MeshStandardMaterial({ color: 0xfbfaf5, roughness: 0.88 });
    const matEye = new T.MeshBasicMaterial({ color: 0x26221e });
    const bBody = new T.Mesh(new T.CapsuleGeometry(0.22, 0.34, 6, 10), matWhite);
    bBody.position.y = 0.34;
    bBody.castShadow = true;
    const earL = new T.Mesh(new T.CapsuleGeometry(0.055, 0.26, 4, 8), matWhite);
    earL.position.set(-0.09, 0.74, 0);
    earL.rotation.z = 0.12;
    const earR = new T.Mesh(new T.CapsuleGeometry(0.055, 0.26, 4, 8), matWhite);
    earR.position.set(0.09, 0.74, 0);
    earR.rotation.z = -0.12;
    const eyeL = new T.Mesh(new T.SphereGeometry(0.025, 6, 6), matEye);
    eyeL.position.set(-0.07, 0.44, 0.20);
    const eyeR = new T.Mesh(new T.SphereGeometry(0.025, 6, 6), matEye);
    eyeR.position.set(0.07, 0.44, 0.20);
    bunny.add(bBody, earL, earR, eyeL, eyeR);
    scene.add(bunny);

    // 4B. Giant Stylized Koi Fish swimming in Emerald Pond (池中游动锦鲤)
    const koi = new T.Group();
    const koiBody = new T.Mesh(new T.SphereGeometry(0.32, 12, 10), new T.MeshStandardMaterial({ color: 0x3f6478, roughness: 0.65 }));
    koiBody.scale.set(0.72, 0.65, 1.55);
    const koiPatch = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: 0xe25947, roughness: 0.65 }));
    koiPatch.position.set(0, 0.08, 0.16);
    koiPatch.scale.set(0.9, 0.6, 1.1);
    const koiTail = new T.Mesh(new T.ConeGeometry(0.24, 0.48, 4), new T.MeshStandardMaterial({ color: 0xdf614e, roughness: 0.7 }));
    koiTail.rotation.x = Math.PI / 2;
    koiTail.position.set(0, 0, -0.58);
    koi.add(koiBody, koiPatch, koiTail);
    koi.position.set(3.2, 0.02, 3.6);
    scene.add(koi);

    // 4C. Floating White Duck in bottom-left Duck Pond (左下池塘小白鸭)
    const duck = new T.Group();
    const dBody = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), matWhite);
    dBody.scale.set(0.85, 0.72, 1.2);
    const dHead = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), matWhite);
    dHead.position.set(0, 0.20, 0.18);
    const dBeak = new T.Mesh(new T.ConeGeometry(0.05, 0.14, 6), new T.MeshStandardMaterial({ color: 0xe89c3e, roughness: 0.75 }));
    dBeak.rotation.x = Math.PI / 2;
    dBeak.position.set(0, 0.18, 0.34);
    duck.add(dBody, dHead, dBeak);
    duck.position.set(-6.4, 0.56, 8.8);
    scene.add(duck);

    // 4D. Stone Pond Frog on eastern rock (池石青蛙)
    const frog = new T.Mesh(new T.DodecahedronGeometry(0.28, 1), new T.MeshStandardMaterial({ color: 0x6f8c82, roughness: 0.88 }));
    frog.scale.set(1.1, 0.8, 1.2);
    frog.position.set(6.5, 0.58, -0.6);
    ink(frog, true);
    scene.add(frog);

    // Gentle living animation loop (respects reduced-motion)
    animatedCallbacks.push((t, _dt, reduce) => {
      if (reduce) return;
      swayers.forEach(s => {
        s.obj.rotation.z = Math.sin(t * 1.65 + s.phase) * s.amp;
      });
      // Bunny subtle happy hop
      const hop = Math.max(0, Math.sin(t * 2.4));
      bunny.position.y = 2.08 + hop * hop * 0.24;
      bunny.rotation.y = 0.55 + Math.sin(t * 0.7) * 0.25;
      // Koi gliding around the lotus pond
      const ka = t * 0.42;
      const kx = 4.6 + Math.cos(ka) * 1.9;
      const kz = 3.9 + Math.sin(ka) * 1.3;
      const dx = -Math.sin(ka) * 1.9;
      const dz = Math.cos(ka) * 1.3;
      koi.position.set(kx, 0.02 + Math.sin(t * 2.2) * 0.03, kz);
      koi.rotation.y = Math.atan2(dx, dz);
      koiTail.rotation.y = Math.sin(t * 7.5) * 0.35;
      // Duck gentle bob & figure-8 drift
      const da = t * 0.55;
      duck.position.set(-6.4 + Math.cos(da) * 0.65, 0.55 + Math.sin(t * 3.0) * 0.025, 8.8 + Math.sin(da) * 0.42);
      duck.rotation.y = Math.atan2(-Math.sin(da) * 0.65, Math.cos(da) * 0.42);
    });

    // Custom Qinglv Time-of-Day presets (青绿午阳 / 清晨烟岚 / 暮色点灯)
    function onTimeOfDay(tod) {
      if (tod === 'dusk') {
        scene.background.setHex(0x213038);
        scene.fog.color.setHex(0x213038);
        hemiLight.color.setHex(0x6d93a8);
        hemiLight.groundColor.setHex(0x22302d);
        hemiLight.intensity = 0.62;
        sunLight.color.setHex(0xffb470);
        sunLight.intensity = 0.62;
        sunLight.position.set(-22, 16, 14);
        lanternLights.forEach(l => { l.intensity = 2.8; });
        lanternMats.forEach(m => { m.emissiveIntensity = 1.75; });
      } else if (tod === 'morning') {
        scene.background.setHex(0xd6eae3);
        scene.fog.color.setHex(0xd6eae3);
        hemiLight.color.setHex(0xf2fffb);
        hemiLight.groundColor.setHex(0x9ab5a8);
        hemiLight.intensity = 0.90;
        sunLight.color.setHex(0xfffbe8);
        sunLight.intensity = 1.05;
        sunLight.position.set(20, 24, 14);
        lanternLights.forEach(l => { l.intensity = 0.0; });
        lanternMats.forEach(m => { m.emissiveIntensity = 0.16; });
      } else {
        scene.background.setHex(0xdfe8d8);
        scene.fog.color.setHex(0xdfe8d8);
        hemiLight.color.setHex(0xfffaf0);
        hemiLight.groundColor.setHex(0x88a88e);
        hemiLight.intensity = 0.86;
        sunLight.color.setHex(0xfff4d8);
        sunLight.intensity = 1.22;
        sunLight.position.set(-16, 28, 16);
        lanternLights.forEach(l => { l.intensity = 0.0; });
        lanternMats.forEach(m => { m.emissiveIntensity = 0.24; });
      }
    }

    return {
      onTimeOfDay,
      onUpdate(t, dt, reduce) {
        animatedCallbacks.forEach(fn => fn(t, dt, reduce));
      }
    };
  }

  global.buildJiangnanGardenScene = buildJiangnanGardenScene;
})(window);
