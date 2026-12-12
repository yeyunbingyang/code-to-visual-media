/* Isometric Scroll Engine · Real 3D Orthographic Gongbi Ancient Architecture & Living Citizens Engine */
(function (global) {
  'use strict';

  function createIsometricScrollEngine({ THREE, stage, data, reducedMotion, onActChange, onHotspotSelect, embedded = false }) {
    const T = THREE;
    const A = global.GONGBI_ASSETS;
    if (!T || !A || !data) return null;

    let renderer = null;
    if (!embedded) {
      renderer = new T.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      renderer.setSize(global.innerWidth, global.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      stage.appendChild(renderer.domElement);
    }

    const scene = new T.Scene();
    scene.background = new T.Color(0xe6dfd0);
    scene.fog = new T.FogExp2(0xe6dfd0, 0.0085);

    // True Isometric Orthographic Camera (2:1 classical Song scroll projection)
    let frustumSize = 22;
    let aspect = global.innerWidth / global.innerHeight;
    const camera = new T.OrthographicCamera(
      (-frustumSize * aspect) / 2, (frustumSize * aspect) / 2,
      frustumSize / 2, -frustumSize / 2,
      -35, 95
    );
    const camTarget = new T.Vector3(0, 0.4, 0);
    const goalTarget = camTarget.clone();
    let camYaw = Math.PI * 0.25;
    let goalYaw = camYaw;
    let camPitch = 0.615; // ~35.26° true isometric
    let goalPitch = camPitch;
    let camZoom = 1.0;
    let goalZoom = 1.0;

    // Lighting rig (supports Afternoon / Morning / Dusk Lanterns)
    const hemiLight = new T.HemisphereLight(0xfff7e6, 0x9c8e78, 0.78);
    scene.add(hemiLight);
    const sunLight = new T.DirectionalLight(0xfff2d6, 1.28);
    sunLight.position.set(-18, 28, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -26;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 85;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Shared matte rice-paper Gongbi Materials (zero plastic sheen + ink contour lines)
    const matRoof = new T.MeshStandardMaterial({ map: A.createRoofTileTexture(T, 5, 3), roughness: 0.94, metalness: 0.02 });
    const matRoofSmall = new T.MeshStandardMaterial({ map: A.createRoofTileTexture(T, 3, 2), roughness: 0.94, metalness: 0.02 });
    const matBrick = new T.MeshStandardMaterial({ map: A.createBrickWallTexture(T, 9, 3.6), roughness: 0.95, metalness: 0.01 });
    const matBrickSmall = new T.MeshStandardMaterial({ map: A.createBrickWallTexture(T, 4.2, 2.2), roughness: 0.95, metalness: 0.01 });
    const matFlagstone = new T.MeshStandardMaterial({ map: A.createFlagstoneTexture(T, 9, 9), roughness: 0.94, metalness: 0.01 });
    const matRoad = new T.MeshStandardMaterial({ map: A.createEarthRoadTexture(T, 6, 6), roughness: 0.96, metalness: 0.0 });
    const matLattice = new T.MeshStandardMaterial({ map: A.createLatticeDoorTexture(T, 4, 1), roughness: 0.88, metalness: 0.03 });
    const matThatch = new T.MeshStandardMaterial({ map: A.createThatchTexture(T, 3, 2), roughness: 0.97, metalness: 0.0 });
    const matCrimson = new T.MeshStandardMaterial({ color: 0x913024, roughness: 0.86, metalness: 0.03 });
    const matDarkWood = new T.MeshStandardMaterial({ color: 0x5d432e, roughness: 0.92, metalness: 0.01 });
    const matWarmWood = new T.MeshStandardMaterial({ color: 0x9c764e, roughness: 0.90, metalness: 0.01 });
    const matStone = new T.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.93, metalness: 0.01 });
    const matWhiteWall = new T.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.95, metalness: 0.0 });
    const matGold = new T.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.52, metalness: 0.35 });
    const matDarkRidge = new T.MeshStandardMaterial({ color: 0x3b3e40, roughness: 0.92, metalness: 0.02 });
    const matInkEdge = new T.LineBasicMaterial({ color: 0x2b2119, transparent: true, opacity: 0.34 });
    const matInkEdgeSoft = new T.LineBasicMaterial({ color: 0x3a2e23, transparent: true, opacity: 0.20 });
    const matAO = new T.MeshBasicMaterial({ color: 0x2a2118, transparent: true, opacity: 0.16, depthWrite: false });
    const matDappled = new T.MeshBasicMaterial({ map: A.createDappledShadowTexture(T), transparent: true, opacity: 0.78, depthWrite: false });

    const roofMeshes = [];
    const lanternLights = [];
    const lanternMats = [];

    function addInkEdges(mesh, soft = false, threshold = 24) {
      const edges = new T.EdgesGeometry(mesh.geometry, threshold);
      const line = new T.LineSegments(edges, soft ? matInkEdgeSoft : matInkEdge);
      mesh.add(line);
      return line;
    }

    function addBox(mat, x, y, z, w, h, d, parent = scene, cast = true, withInk = true) {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      if (withInk) addInkEdges(m, w > 12 || d > 12);
      parent.add(m);
      return m;
    }

    function addPitchedRoof(x, y, z, w, d, h, mat, parent = scene, grand = false) {
      const g = new T.Group();
      g.position.set(x, y, z);
      const slopeLen = Math.hypot(d * 0.52, h);
      const angle = Math.atan2(h, d * 0.5);
      for (const side of [-1, 1]) {
        const slab = new T.Mesh(new T.BoxGeometry(w + 0.45, 0.14, slopeLen + 0.38), mat);
        slab.position.set(0, h * 0.5, side * d * 0.25);
        slab.rotation.x = side * angle;
        slab.castShadow = slab.receiveShadow = true;
        addInkEdges(slab);
        g.add(slab);
      }
      // Roof ridge beam (正脊)
      const ridge = new T.Mesh(new T.BoxGeometry(w + 0.62, 0.24, 0.26), matDarkRidge);
      ridge.position.set(0, h + 0.08, 0);
      ridge.castShadow = true;
      addInkEdges(ridge);
      g.add(ridge);
      // Gable end triangles (山花)
      const gableShape = new T.Shape();
      gableShape.moveTo(-d * 0.48, 0);
      gableShape.lineTo(d * 0.48, 0);
      gableShape.lineTo(0, h);
      gableShape.closePath();
      const gableGeo = new T.ShapeGeometry(gableShape);
      for (const sx of [-1, 1]) {
        const gm = new T.Mesh(gableGeo, matCrimson);
        gm.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        gm.position.set(sx * (w * 0.49), 0, 0);
        addInkEdges(gm, true);
        g.add(gm);
      }
      // Grand Song-dynasty Xieshan ornaments: upturned flying eave wings (飞檐翼角) & Chiwen finials (吻兽)
      if (grand) {
        for (const sx of [-1, 1]) {
          const chiwen = new T.Mesh(new T.BoxGeometry(0.26, 0.46, 0.26), matDarkRidge);
          chiwen.position.set(sx * (w * 0.5 + 0.22), h + 0.28, 0);
          addInkEdges(chiwen);
          g.add(chiwen);
          for (const sz of [-1, 1]) {
            const wing = new T.Mesh(new T.BoxGeometry(0.42, 0.09, 0.36), matDarkRidge);
            wing.position.set(sx * (w * 0.5 + 0.14), 0.06, sz * (d * 0.5 + 0.12));
            wing.rotation.z = sx * 0.26;
            wing.rotation.x = -sz * 0.18;
            addInkEdges(wing);
            g.add(wing);
          }
        }
      }
      parent.add(g);
      roofMeshes.push(g);
      return g;
    }

    const lanternTex = A.createLanternTexture(T);
    function addLantern(x, y, z, parent = scene) {
      const g = new T.Group();
      g.position.set(x, y, z);
      const bodyMat = new T.MeshStandardMaterial({
        map: lanternTex,
        emissive: 0xff6a24,
        emissiveIntensity: 0.18,
        roughness: 0.65
      });
      lanternMats.push(bodyMat);
      const cord = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.35, 6), matDarkWood);
      cord.position.y = 0.35;
      const body = new T.Mesh(new T.SphereGeometry(0.32, 16, 12), bodyMat);
      body.scale.set(1.12, 0.84, 1.12);
      body.castShadow = true;
      const capTop = new T.Mesh(new T.CylinderGeometry(0.16, 0.21, 0.08, 12), matGold);
      capTop.position.y = 0.25;
      const capBot = new T.Mesh(new T.CylinderGeometry(0.17, 0.14, 0.08, 12), matGold);
      capBot.position.y = -0.25;
      const tassel = new T.Mesh(new T.CylinderGeometry(0.07, 0.10, 0.32, 8), matGold);
      tassel.position.y = -0.45;
      g.add(cord, body, capTop, capBot, tassel);

      const pt = new T.PointLight(0xff9c42, 0.0, 9.5, 1.6);
      pt.position.set(0, -0.1, 0);
      g.add(pt);
      lanternLights.push(pt);
      parent.add(g);
      return g;
    }

    function addBillboard(tex, w, h, x, y, z, parent = scene) {
      const mat = new T.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.35,
        side: T.DoubleSide,
        roughness: 0.88
      });
      const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      m.position.set(x, y + h * 0.48, z);
      m.castShadow = true;
      m.receiveShadow = false;
      parent.add(m);
      return m;
    }

    const waterUniforms = {
      uTime: { value: 0 },
      uShallow: { value: new T.Color(0xa6b8b5) },
      uDeep: { value: new T.Color(0x7c9392) }
    };
    const billboards = [];
    const actors = [];
    let customHooks = null;

    if (typeof data.buildScene === 'function') {
      customHooks = data.buildScene({
        THREE: T,
        scene,
        assets: A,
        addInkEdges,
        addBox,
        addPitchedRoof,
        addLantern,
        addBillboard,
        roofMeshes,
        lanternLights,
        lanternMats,
        billboards,
        actors,
        waterUniforms,
        hemiLight,
        sunLight
      }) || null;
    } else {
    // =========================================================================
    // 1. CONTINUOUS GROUND & ANIMATED CANAL RIVER
    // =========================================================================
    // West market earth ground (图 2 宣平门市井)
    addBox(matRoad, -10.0, -0.25, 1.0, 20.0, 0.5, 24.0, scene, false);
    // East government courtyard flagstone plaza (图 1 官署广场)
    addBox(matFlagstone, 11.2, -0.25, 1.0, 17.5, 0.5, 24.0, scene, false);

    // Canal bed & GLSL animated celadon-mist Song canal water (图 2 清浅灰青河道)
    addBox(new T.MeshStandardMaterial({ color: 0x5c6d6a, roughness: 0.95 }), 1.2, -0.72, 1.0, 5.2, 0.2, 25.0, scene, false, false);
    const waterMat = new T.ShaderMaterial({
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
          float w1 = sin(vUv.y * 42.0 + uTime * 1.4 + sin(vUv.x * 16.0)) * 0.5 + 0.5;
          float w2 = cos(vUv.x * 28.0 - uTime * 1.1 + vUv.y * 18.0) * 0.5 + 0.5;
          float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          vec3 col = mix(uShallow, uDeep, edge * 0.72);
          col += vec3(0.08, 0.09, 0.08) * smoothstep(0.76, 0.96, w1 * w2);
          gl_FragColor = vec4(col, 0.90);
        }
      `
    });
    const waterMesh = new T.Mesh(new T.PlaneGeometry(4.4, 24.5), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(1.2, -0.26, 1.0);
    scene.add(waterMesh);

    // Stone canal embankments & wooden pier docks
    addBox(matStone, -1.1, -0.18, 1.0, 0.36, 0.76, 24.2);
    addBox(matStone, 3.5, -0.18, 1.0, 0.36, 0.76, 24.2);
    addBox(matWarmWood, -0.35, -0.05, -2.4, 1.4, 0.12, 2.2);
    addBox(matWarmWood, 2.75, -0.05, 1.2, 1.3, 0.12, 2.4);

    // Wupeng wooden canal boat (乌篷船) + floating lotus pads
    const boatGroup = new T.Group();
    boatGroup.position.set(0.85, -0.18, -3.2);
    boatGroup.rotation.y = 0.24;
    addBox(matDarkWood, 0, 0, 0, 1.1, 0.24, 3.4, boatGroup);
    const canopy = new T.Mesh(new T.CylinderGeometry(0.54, 0.54, 1.55, 14, 1, false, 0, Math.PI), matThatch);
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.set(0, 0.14, -0.15);
    canopy.castShadow = true;
    boatGroup.add(canopy);
    scene.add(boatGroup);

    // Hand-painted autumn withered lotus clusters (图 2 秋日枯荷残莲) + white-plume canal reeds
    const matWitheredLotus = new T.MeshBasicMaterial({ map: A.createWitheredLotusTexture(T), transparent: true, opacity: 0.92, depthWrite: false });
    for (const [lx, lz, sz] of [[0.5, 1.2, 1.7], [1.7, 2.3, 1.9], [0.8, 3.6, 1.6], [2.1, -0.5, 1.8], [0.4, 4.9, 1.5]]) {
      const lp = new T.Mesh(new T.PlaneGeometry(sz, sz), matWitheredLotus);
      lp.rotation.x = -Math.PI / 2;
      lp.rotation.z = lx * 1.3;
      lp.position.set(lx, -0.22, lz);
      scene.add(lp);
    }
    const reedTex = A.createAutumnReedSprite(T);
    const reedPositions = [[-0.65, 2.2], [-0.72, 3.6], [-0.68, 4.8], [-0.60, 8.2], [3.05, 3.4], [3.08, 4.8], [3.02, 8.1]];

    // =========================================================================
    // 2. WEST ZONE (图 2 复原 · 宣平门城防 + 茅草茶棚 + 朱栏木桥 + 民居)
    // =========================================================================
    // Xuanping City Wall + Battlements + TRUE Semicircular Arched Gate Tunnel + Plaque "宣平门"
    const wallZ = -6.2;
    addBox(matBrick, -15.4, 2.2, wallZ, 4.2, 4.4, 2.8);
    addBox(matBrick, -5.8, 2.2, wallZ, 5.4, 4.4, 2.8);
    // Center Gate Wall with True Semicircular Arch Cutout (ExtrudeGeometry)
    const gateW = 5.0, gateH = 4.4, archR = 1.32;
    const gateShape = new T.Shape();
    gateShape.moveTo(-gateW * 0.5, 0);
    gateShape.lineTo(-archR, 0);
    gateShape.lineTo(-archR, 1.35);
    gateShape.absarc(0, 1.35, archR, Math.PI, 0, true);
    gateShape.lineTo(archR, 0);
    gateShape.lineTo(gateW * 0.5, 0);
    gateShape.lineTo(gateW * 0.5, gateH);
    gateShape.lineTo(-gateW * 0.5, gateH);
    gateShape.closePath();
    const gateGeo = new T.ExtrudeGeometry(gateShape, { depth: 2.8, bevelEnabled: false });
    gateGeo.translate(0, 0, -1.4);
    const gateMesh = new T.Mesh(gateGeo, matBrickSmall);
    gateMesh.position.set(-10.8, 0, wallZ);
    gateMesh.castShadow = gateMesh.receiveShadow = true;
    addInkEdges(gateMesh, false, 30);
    scene.add(gateMesh);
    // Deep shaded tunnel interior & half-open crimson studded wooden gates
    addBox(new T.MeshStandardMaterial({ color: 0x261d17, roughness: 0.98 }), -10.8, 1.35, wallZ - 1.1, 2.55, 2.65, 0.22, scene, false, false);
    addBox(matLattice, -11.65, 1.32, wallZ + 0.12, 0.95, 2.55, 0.14);
    addBox(matLattice, -9.95, 1.32, wallZ - 0.12, 0.95, 2.55, 0.14);
    // Left-side stone city ramparts staircase (图 2 左侧马道石阶)
    for (let s = 0; s < 7; s++) {
      addBox(matStone, -14.8 - s * 0.34, 0.30 + s * 0.30, wallZ + 1.82, 0.38, 0.32, 0.96);
    }
    // Carved stone plaque "宣平门"
    const plaqueTex = A.createSignTexture(T, '宣平门', { bg: '#ece4d3', border: '#6c6252', ink: '#1e1b18', fontSize: 50 });
    const gatePlaque = new T.Mesh(new T.BoxGeometry(1.78, 0.72, 0.14), new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.88 }));
    gatePlaque.position.set(-10.8, 3.55, wallZ + 1.46);
    addInkEdges(gatePlaque);
    scene.add(gatePlaque);

    // Crenellated battlements with pierced embrasure loopholes (图 2 射孔女墙垛口)
    const matEmbrasure = new T.MeshStandardMaterial({ color: 0x3b352e, roughness: 0.96 });
    for (let bx = -17.0; bx <= -3.5; bx += 1.45) {
      addBox(matStone, bx, 4.72, wallZ + 1.24, 0.88, 0.68, 0.34);
      addBox(matEmbrasure, bx, 4.72, wallZ + 1.42, 0.22, 0.24, 0.04, scene, false, false);
    }
    // Blue-and-white striped fabric awning market stall left of Xuanping Gate (图 2 左侧蓝白布篷小摊)
    const matAwning = new T.MeshStandardMaterial({ map: A.createAwningStripeTexture(T), roughness: 0.92, side: T.DoubleSide });
    const stallX = -15.6, stallZ = -2.2;
    for (const [px, pz] of [[-1.0, -0.8], [1.0, -0.8], [-1.0, 0.8], [1.0, 0.8]]) {
      addBox(matDarkWood, stallX + px, 0.95, stallZ + pz, 0.08, 1.9, 0.08);
    }
    const awningRoof = new T.Mesh(new T.PlaneGeometry(2.5, 2.1), matAwning);
    awningRoof.position.set(stallX, 1.92, stallZ + 0.15);
    awningRoof.rotation.x = -Math.PI * 0.36;
    awningRoof.castShadow = true;
    scene.add(awningRoof);
    addBox(matWarmWood, stallX, 0.55, stallZ, 1.8, 0.55, 0.9);
    // Red-lacquered Gatehouse Tower on top of Xuanping Gate (歇山飞檐城楼)
    addBox(matCrimson, -10.8, 5.45, wallZ, 5.4, 2.1, 2.4);
    addBox(matLattice, -10.8, 5.42, wallZ + 1.22, 4.2, 1.55, 0.08);
    addPitchedRoof(-10.8, 6.45, wallZ, 6.2, 3.2, 1.48, matRoof, scene, true);

    // Weapon racks beside Xuanping Gate (长戟架)
    for (const rx of [-12.6, -9.0]) {
      addBox(matDarkWood, rx, 0.45, wallZ + 1.65, 1.0, 0.08, 0.18);
      for (let hi = -0.35; hi <= 0.35; hi += 0.22) {
        const spear = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 2.2, 6), matDarkWood);
        spear.position.set(rx + hi, 1.12, wallZ + 1.65);
        scene.add(spear);
      }
    }

    // Golden Thatched Teahouse Pavilion (茅草茶棚) + "茶" Banner Pole
    const teaX = -4.6, teaZ = 1.6;
    for (const [px, pz] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 2.15, 10), matDarkWood);
      post.position.set(teaX + px, 1.07, teaZ + pz);
      post.castShadow = true;
      scene.add(post);
    }
    addPitchedRoof(teaX, 2.08, teaZ, 3.9, 3.1, 1.12, matThatch);
    // Tea tables & stools inside pavilion
    addBox(matWarmWood, teaX - 0.55, 0.55, teaZ, 0.9, 0.08, 0.7);
    addBox(matWarmWood, teaX + 0.75, 0.55, teaZ + 0.1, 0.9, 0.08, 0.7);
    // Tall Tea Banner Flag ("茶")
    const pole = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 3.2, 8), matDarkWood);
    pole.position.set(teaX - 2.35, 1.6, teaZ + 1.5);
    pole.castShadow = true;
    scene.add(pole);
    addBox(matDarkWood, teaX - 2.0, 2.85, teaZ + 1.5, 0.85, 0.05, 0.05);
    const teaSignTex = A.createSignTexture(T, '茶', { w: 128, h: 192, bg: '#5a7852', border: '#dfd2ae', ink: '#fbf4de', fontSize: 66 });
    const teaFlag = new T.Mesh(new T.PlaneGeometry(0.62, 0.92), new T.MeshStandardMaterial({ map: teaSignTex, side: T.DoubleSide, roughness: 0.88 }));
    teaFlag.position.set(teaX - 1.85, 2.35, teaZ + 1.5);
    scene.add(teaFlag);

    // Market & Riverside Song Townhouses (青瓦白墙临水民居)
    function addTownhouse(x, z, w, d, h, rotY = 0) {
      const g = new T.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      addBox(matWhiteWall, 0, h * 0.5, 0, w, h, d, g);
      addBox(matLattice, 0, h * 0.48, d * 0.505, w * 0.82, h * 0.72, 0.06, g);
      addPitchedRoof(0, h, 0, w + 0.3, d + 0.4, 1.05, matRoofSmall, g);
      scene.add(g);
    }
    addTownhouse(-5.2, -2.5, 4.4, 2.8, 2.2, 0);
    addTownhouse(-11.2, 4.8, 5.2, 2.9, 2.2, 0);
    addTownhouse(-12.2, 9.2, 4.8, 2.8, 2.1, 0);
    addTownhouse(5.4, -4.6, 3.8, 2.6, 2.1, 0);

    // Crimson-Railed Wooden Bridge spanning the canal (朱栏木桥)
    const brX = 1.2, brZ = 6.6;
    addBox(matWarmWood, brX, 0.14, brZ, 5.4, 0.22, 2.5);
    for (const rz of [-1.18, 1.18]) {
      addBox(matCrimson, brX, 0.82, brZ + rz, 5.5, 0.10, 0.10);
      addBox(matCrimson, brX, 0.48, brZ + rz, 5.5, 0.07, 0.08);
      for (let px = -2.5; px <= 2.5; px += 1.0) {
        addBox(matCrimson, brX + px, 0.58, brZ + rz, 0.11, 0.86, 0.11);
      }
    }

    // =========================================================================
    // 3. EAST ZONE (图 1 复原 · 官署大殿红柱长廊 + 台阶 + 石狮 + 宫灯 + 揖礼)
    // =========================================================================
    const hallX = 10.6, hallZ = -1.8;
    // Two-tier carved stone terrace podium (双层台基)
    addBox(matStone, hallX, 0.35, hallZ + 1.2, 12.6, 0.70, 8.2);
    addBox(matBrickSmall, hallX, 0.28, hallZ + 1.2, 12.2, 0.56, 7.8);
    // Wide ceremonial stone front steps (6 risers) + flush sloped stair cheek walls (图 1 踏道斜坡石栏)
    for (let s = 0; s < 6; s++) {
      addBox(matStone, hallX - 0.6, 0.06 + s * 0.11, hallZ + 5.45 - s * 0.24, 5.8, 0.11, 0.26);
    }
    for (const sx of [-3.62, 2.42]) {
      const cheek = new T.Mesh(new T.BoxGeometry(0.24, 0.24, 1.45), matStone);
      cheek.position.set(hallX + sx, 0.34, hallZ + 5.18);
      cheek.rotation.x = 0.42;
      cheek.castShadow = cheek.receiveShadow = true;
      addInkEdges(cheek);
      scene.add(cheek);
    }
    // Side stone stairs on left of podium
    for (let s = 0; s < 5; s++) {
      addBox(matStone, hallX - 6.5 - s * 0.22, 0.58 - s * 0.11, hallZ + 1.6, 0.24, 0.11, 2.2);
    }
    // Main Government Hall body: lower grey-brick wainscot (青砖槛墙) + crimson lattice doors & golden studs
    addBox(matCrimson, hallX, 2.55, hallZ - 0.5, 11.4, 3.7, 4.4);
    addBox(matBrickSmall, hallX, 1.15, hallZ + 1.74, 10.6, 0.92, 0.14);
    addBox(matLattice, hallX, 2.55, hallZ + 1.74, 10.2, 2.45, 0.10);
    // Connected Right-Side Wing Pavilion (图 1 右下角连廊偏殿与红栏)
    const wingX = hallX + 7.2, wingZ = hallZ + 2.2;
    addBox(matStone, wingX, 0.30, wingZ, 3.6, 0.60, 4.6);
    addBox(matBrickSmall, wingX, 1.05, wingZ + 2.15, 3.4, 0.85, 0.14);
    addBox(matCrimson, wingX, 2.15, wingZ - 0.6, 3.2, 3.0, 2.8);
    addBox(matLattice, wingX, 2.15, wingZ + 2.15, 3.2, 1.6, 0.10);
    addPitchedRoof(wingX, 3.65, wingZ + 0.1, 4.0, 4.8, 1.45, matRoofSmall, scene, false);
    // Delicate small warm lanterns under the side wing veranda (图 1 右下角偏殿小灯笼)
    const wl1 = addLantern(wingX - 0.8, 2.65, wingZ + 2.45);
    wl1.scale.setScalar(0.68);
    const wl2 = addLantern(wingX + 0.9, 2.65, wingZ + 2.45);
    wl2.scale.setScalar(0.68);
    // 6 Crimson Veranda Pillars on White Carved Lotus Plinths + Dougong Brackets + Hanging Fretwork Valance
    for (let pi = 0; pi < 6; pi++) {
      const px = hallX - 5.0 + pi * 2.0;
      const pz = hallZ + 3.85;
      const base = new T.Mesh(new T.CylinderGeometry(0.24, 0.32, 0.28, 16), matStone);
      base.position.set(px, 0.84, pz);
      addInkEdges(base, true, 30);
      scene.add(base);
      const col = new T.Mesh(new T.CylinderGeometry(0.16, 0.17, 3.55, 16), matCrimson);
      col.position.set(px, 2.68, pz);
      col.castShadow = col.receiveShadow = true;
      scene.add(col);
      // Dougong bracket cluster (斗拱) crowning each pillar
      addBox(matCrimson, px, 4.30, pz + 0.05, 0.44, 0.16, 0.46);
      addBox(matWarmWood, px, 4.42, pz + 0.08, 0.56, 0.12, 0.54);
      // Crimson hanging fretwork valance (挂落花格) spanning between pillars
      if (pi < 5) {
        addBox(matCrimson, px + 1.0, 4.14, pz, 1.72, 0.20, 0.08);
        addBox(matGold, px + 1.0, 4.02, pz, 1.66, 0.05, 0.06, scene, false, false);
      }
    }
    // Soft contact AO shadow strips along terrace base & veranda floor (积墨接触阴影)
    const aoStrip = new T.Mesh(new T.PlaneGeometry(12.8, 1.1), matAO);
    aoStrip.rotation.x = -Math.PI * 0.5;
    aoStrip.position.set(hallX, 0.02, hallZ + 5.75);
    scene.add(aoStrip);
    const verandaAO = new T.Mesh(new T.PlaneGeometry(10.8, 1.6), matAO);
    verandaAO.rotation.x = -Math.PI * 0.5;
    verandaAO.position.set(hallX, 0.72, hallZ + 2.45);
    scene.add(verandaAO);

    // Eaves beam & grand Song-dynasty Xieshan grey-tile hall roof (歇山飞檐大顶)
    addBox(matCrimson, hallX, 4.38, hallZ + 3.85, 11.6, 0.24, 0.26);
    addPitchedRoof(hallX, 4.42, hallZ + 0.85, 12.6, 7.6, 2.52, matRoof, scene, true);

    // 4 Hanging Crimson & Gold Palace Lanterns under the veranda eaves (图 1 宫灯)
    for (const lx of [hallX - 4.0, hallX - 2.0, hallX + 0.0, hallX + 4.0]) {
      const lan = addLantern(lx, 3.22, hallZ + 4.35);
      lan.scale.setScalar(1.18);
    }
    // Warm market lanterns at teahouse & bridge
    addLantern(teaX + 1.65, 1.92, teaZ + 1.25);
    addLantern(brX - 2.4, 1.35, brZ - 1.15);

    // =========================================================================
    // 4. 2.5D GONGBI SCULPTURES, AUTUMN TREES & LIVING CHARACTERS (8-12fps)
    // =========================================================================

    // Pair of HD Gongbi Carved Stone Guardian Lions flanking the Government Hall stairs (图 1 雕花石狮)
    const lionL = addBillboard(A.createStoneLionSprite(T, false), 2.35, 2.45, hallX - 4.45, 0.02, hallZ + 6.35);
    const lionR = addBillboard(A.createStoneLionSprite(T, true), 2.35, 2.45, hallX + 3.25, 0.02, hallZ + 6.35);
    billboards.push(lionL, lionR);

    // Autumn Maple & Osmanthus Courtyard Trees + Soft Dappled Leaf Shadow Decals (图 2 红枫桂花树与斑驳树影)
    const treeTexAutumn = A.createTreeSprite(T, 'autumn');
    const treeTexGreen = A.createTreeSprite(T, 'green');
    [
      [treeTexAutumn, 4.6, 4.8, -13.6, 0, 2.4],
      [treeTexGreen, 4.8, 5.0, -8.4, 0, -2.6],
      [treeTexGreen, 4.3, 4.6, -2.2, 0, -4.8],
      [treeTexAutumn, 4.0, 4.2, 5.2, 0, 8.6]
    ].forEach(([tx, w, h, x, y, z]) => {
      billboards.push(addBillboard(tx, w, h, x, y, z));
      const decal = new T.Mesh(new T.PlaneGeometry(w * 0.92, w * 0.82), matDappled);
      decal.rotation.x = -Math.PI * 0.5;
      decal.position.set(x + 0.55, 0.03, z + 0.45);
      scene.add(decal);
    });

    // Canal bank autumn reed tufts (图 2 岸边秋芦苇荡)
    reedPositions.forEach(([rx, rz]) => {
      billboards.push(addBillboard(reedTex, 1.35, 1.45, rx, -0.24, rz));
    });

    // Draped cream sun-awning cloth + slender bamboo support poles in front of thatched teahouse (图 2 茶棚遮阳帘)
    const matCreamCloth = new T.MeshStandardMaterial({ color: 0xebe2ce, roughness: 0.94, side: T.DoubleSide });
    const teaCloth = new T.Mesh(new T.PlaneGeometry(2.6, 1.35), matCreamCloth);
    teaCloth.position.set(teaX + 0.3, 1.38, teaZ + 1.52);
    teaCloth.rotation.x = -Math.PI * 0.30;
    teaCloth.castShadow = true;
    scene.add(teaCloth);
    for (const px of [-0.95, 1.55]) {
      const prop = new T.Mesh(new T.CylinderGeometry(0.032, 0.036, 1.25, 6), matDarkWood);
      prop.position.set(teaX + px, 0.62, teaZ + 2.02);
      prop.castShadow = true;
      scene.add(prop);
    }

    // HD-2D Normal-Mapped Hero Characters (原画高清抠图 + 3D 法线动态受光 + 精准人形阴影 + 网格呼吸微动)
    // + 3D Walking Citizens for ambient city life
    const charFactory = global.createSongCharacterFactory ? global.createSongCharacterFactory(T) : null;
    function spawnCharacter(kind, x, y, z, path = null, speed = 0.06, yaw = 0) {
      const hd2d = (!path && A.createHD2DCharacterTextures) ? A.createHD2DCharacterTextures(T, kind) : null;
      if (hd2d) {
        const w = kind === 'official-bow' ? 1.38 : 1.32;
        const h = 1.82;
        const geo = new T.PlaneGeometry(w, h, 8, 16);
        geo.translate(0, h * 0.5, 0); // Pivot at feet so ground contact stays 100% locked!
        const mat = new T.MeshStandardMaterial({
          map: hd2d.map,
          normalMap: hd2d.normalMap,
          normalScale: new T.Vector2(1.45, 1.45),
          transparent: true,
          alphaTest: 0.38,
          side: T.DoubleSide,
          roughness: 0.86,
          metalness: 0.02
        });
        const m = new T.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        m.customDepthMaterial = new T.MeshDepthMaterial({
          depthPacking: T.RGBADepthPacking,
          map: hd2d.map,
          alphaTest: 0.38
        });
        // Cache base vertex positions for gentle 2.5D breathing / bowing mesh sway
        m.userData.basePosAttr = geo.attributes.position.array.slice();
        scene.add(m);
        billboards.push(m);
        actors.push({ mesh: m, kind, path: null, speed: 0, t: Math.random() * 6, isHD2D: true, is3D: false, baseY: y });
        return;
      }

      let mesh;
      if (charFactory) {
        mesh = charFactory.create(kind);
        mesh.position.set(x, y, z);
        mesh.rotation.y = yaw;
        scene.add(mesh);
      } else {
        mesh = addBillboard(A.createCharacterSprite(T, kind, 0), 1.15, 1.72, x, y, z);
        billboards.push(mesh);
      }
      actors.push({ mesh, kind, path, speed, t: Math.random(), isHD2D: false, is3D: !!charFactory, baseY: y });
    }

    // Scene 1 (图 1 官署廊下): Bowing Blue Official + 3/4 Front-Facing Green Official cleanly in front of pillars
    spawnCharacter('official-bow', hallX - 1.62, 0.70, hallZ + 4.42, null, 0, Math.PI * 0.42);
    spawnCharacter('official-green', hallX - 0.18, 0.70, hallZ + 4.42, null, 0, -0.08);
    spawnCharacter('guard-red', hallX - 3.6, 0.0, hallZ + 7.2, null, 0, 0.25);
    spawnCharacter('guard-red', hallX + 2.2, 0.0, hallZ + 7.2, null, 0, 0.22);

    // Scene 2 (图 2 宣平门与水岸市井): Gate Guards + Walking 3D Citizens across Gate, Market & Bridge
    spawnCharacter('guard-red', -12.0, 0.0, wallZ + 2.2, null, 0, Math.PI * 0.24);
    spawnCharacter('guard-red', -9.4, 0.0, wallZ + 2.2, null, 0, Math.PI * 0.20);
    spawnCharacter('citizen-cream', -10.8, 0.0, -3.5, [[-10.8, 0, -4.6], [-8.8, 0, -0.5], [-6.4, 0, 2.2]], 0.045);
    spawnCharacter('citizen-ochre', -4.2, 0.0, 6.4, [[-5.6, 0, 6.4], [1.2, 0.25, 6.6], [6.4, 0, 6.6]], 0.055);
    spawnCharacter('citizen-rose', 3.4, 0.0, 6.8, [[6.8, 0, 6.8], [1.2, 0.25, 6.6], [-4.8, 0, 5.2]], 0.048);
    spawnCharacter('citizen-indigo', -6.8, 0.0, 2.4, [[-7.2, 0, 1.2], [-4.6, 0, 4.2], [-2.0, 0, 6.2]], 0.040);
    spawnCharacter('citizen-cream', teaX - 0.5, 0.0, teaZ + 0.7, null, 0, 0.6);
    spawnCharacter('citizen-indigo', teaX + 0.8, 0.0, teaZ + 0.6, null, 0, -0.7);
    }

    // =========================================================================
    // 5. COMPACT CURATORIAL ARCHITECTURAL HOTSPOTS (不遮挡古建主体)
    // =========================================================================
    const hotspotSprites = [];
    const uiScene = new T.Scene();
    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();

    (data.hotspots || []).forEach((hs) => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 60;
      const p = c.getContext('2d');
      p.fillStyle = 'rgba(252, 249, 242, 0.90)';
      p.strokeStyle = 'rgba(158, 42, 34, 0.72)';
      p.lineWidth = 3;
      p.fillRect(4, 4, 248, 52);
      p.strokeRect(4, 4, 248, 52);
      p.fillStyle = '#9e2a22';
      p.fillRect(12, 14, 7, 32);
      p.fillStyle = '#181a19';
      p.font = '700 22px "Songti SC","Noto Serif CJK SC",Georgia,serif';
      p.textAlign = 'left';
      p.textBaseline = 'middle';
      p.fillText(hs.title, 28, 31, 214);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);
      sp.scale.set(2.15, 0.52, 1);
      sp.renderOrder = 20;
      sp.userData.hotspot = hs;
      uiScene.add(sp);
      hotspotSprites.push(sp);
    });

    // In embedded host mode, return the constructed 3D Song-city scene & citizen tick directly!
    if (embedded) {
      return {
        scene,
        tick(dt) {
          actors.forEach(act => {
            if (act.path && act.path.length >= 2 && !reducedMotion?.matches) {
              act.t = (act.t + act.speed * dt) % 1;
              const seg = act.t * (act.path.length - 1);
              const idx = Math.floor(seg);
              const frac = seg - idx;
              const a = act.path[idx];
              const b = act.path[Math.min(idx + 1, act.path.length - 1)];
              const nx = a[0] + (b[0] - a[0]) * frac;
              const ny = a[1] + (b[1] - a[1]) * frac;
              const nz = a[2] + (b[2] - a[2]) * frac;
              if (act.is3D) {
                const dx = nx - act.mesh.position.x;
                const dz = nz - act.mesh.position.z;
                if (Math.hypot(dx, dz) > 0.0005) act.mesh.rotation.y = Math.atan2(dx, dz);
                act.mesh.position.set(nx, ny, nz);
              } else {
                act.mesh.position.set(nx, ny + 0.82, nz);
              }
            }
          });
        }
      };
    }

    // Optional Full-Screen Painterly Watercolor (Kuwahara) + Wobbly Sobel Ink Post-Processing
    let postFXEnabled = Boolean(customHooks && customHooks.postFX && customHooks.postFX.enabled !== false);
    let colorTarget = null, normalTarget = null, normalOverrideMat = null, postScene = null, postCam = null, postUniforms = null;
    if (customHooks && customHooks.postFX) {
      renderer.toneMapping = T.NoToneMapping;
      const rtW = Math.floor(global.innerWidth * renderer.getPixelRatio());
      const rtH = Math.floor(global.innerHeight * renderer.getPixelRatio());
      colorTarget = new T.WebGLRenderTarget(rtW, rtH, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat });
      normalTarget = new T.WebGLRenderTarget(rtW, rtH, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RGBAFormat });
      normalOverrideMat = new T.MeshNormalMaterial({ side: T.DoubleSide });
      const pfCfg = customHooks.postFX;
      postUniforms = {
        tColor: { value: colorTarget.texture },
        tNormal: { value: normalTarget.texture },
        uResolution: { value: new T.Vector2(rtW, rtH) },
        uInkStrength: { value: pfCfg.inkStrength ?? 0.90 },
        uWatercolor: { value: pfCfg.watercolor ?? 0.80 },
        uWobble: { value: pfCfg.wobble ?? 1.00 },
        uPaper: { value: pfCfg.paper ?? 0.50 },
        uDusk: { value: 0.0 }
      };
      postScene = new T.Scene();
      postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const postMat = new T.ShaderMaterial({
        uniforms: postUniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
        `,
        fragmentShader: `
          uniform sampler2D tColor;
          uniform sampler2D tNormal;
          uniform vec2 uResolution;
          uniform float uInkStrength;
          uniform float uWatercolor;
          uniform float uWobble;
          uniform float uPaper;
          uniform float uDusk;
          varying vec2 vUv;
          float hash(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }
          float vnoise(vec2 p) {
            vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            for (int i = 0; i < 3; i++) { v += a * vnoise(p); p *= 2.04; a *= 0.5; }
            return v;
          }
          float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
          vec3 kuwahara(vec2 uv, vec2 px) {
            vec3 m0=vec3(0.0),m1=vec3(0.0),m2=vec3(0.0),m3=vec3(0.0);
            vec3 s0=vec3(0.0),s1=vec3(0.0),s2=vec3(0.0),s3=vec3(0.0);
            for (int j=-2;j<=0;j++) for (int i=-2;i<=0;i++){ vec3 c=texture2D(tColor,uv+vec2(float(i),float(j))*px).rgb; m0+=c; s0+=c*c; }
            for (int j=-2;j<=0;j++) for (int i=0;i<=2;i++){ vec3 c=texture2D(tColor,uv+vec2(float(i),float(j))*px).rgb; m1+=c; s1+=c*c; }
            for (int j=0;j<=2;j++) for (int i=0;i<=2;i++){ vec3 c=texture2D(tColor,uv+vec2(float(i),float(j))*px).rgb; m2+=c; s2+=c*c; }
            for (int j=0;j<=2;j++) for (int i=-2;i<=0;i++){ vec3 c=texture2D(tColor,uv+vec2(float(i),float(j))*px).rgb; m3+=c; s3+=c*c; }
            float n=9.0; m0/=n; m1/=n; m2/=n; m3/=n;
            float v0=dot(abs(s0/n-m0*m0),vec3(1.0)), v1=dot(abs(s1/n-m1*m1),vec3(1.0));
            float v2=dot(abs(s2/n-m2*m2),vec3(1.0)), v3=dot(abs(s3/n-m3*m3),vec3(1.0));
            vec3 res=m0; float mv=v0;
            if(v1<mv){mv=v1;res=m1;} if(v2<mv){mv=v2;res=m2;} if(v3<mv){res=m3;}
            return res;
          }
          void main() {
            vec2 px = 1.0 / uResolution;
            vec2 nCoord = vUv * (uResolution / 42.0);
            vec2 wob = (vec2(fbm(nCoord), fbm(nCoord + vec2(17.3, 9.2))) - 0.5) * 2.0 * px * (0.85 * uWobble);
            vec2 wUv = clamp(vUv + wob, px * 2.0, 1.0 - px * 2.0);
            vec3 origCol = texture2D(tColor, wUv).rgb;
            vec3 col = mix(origCol, kuwahara(wUv, px * 0.85), uWatercolor);
            vec2 es = px * 0.78;
            vec3 gxN = -texture2D(tNormal,wUv+vec2(-es.x,es.y)).rgb - 2.0*texture2D(tNormal,wUv+vec2(-es.x,0.0)).rgb - texture2D(tNormal,wUv+vec2(-es.x,-es.y)).rgb
                       +texture2D(tNormal,wUv+vec2(es.x,es.y)).rgb + 2.0*texture2D(tNormal,wUv+vec2(es.x,0.0)).rgb + texture2D(tNormal,wUv+vec2(es.x,-es.y)).rgb;
            vec3 gyN = -texture2D(tNormal,wUv+vec2(-es.x,es.y)).rgb - 2.0*texture2D(tNormal,wUv+vec2(0.0,es.y)).rgb - texture2D(tNormal,wUv+vec2(es.x,es.y)).rgb
                       +texture2D(tNormal,wUv+vec2(-es.x,-es.y)).rgb + 2.0*texture2D(tNormal,wUv+vec2(0.0,-es.y)).rgb + texture2D(tNormal,wUv+vec2(es.x,-es.y)).rgb;
            float edgeN = length(gxN) + length(gyN);
            float gxC = -luma(texture2D(tColor,wUv+vec2(-es.x,es.y)).rgb) - 2.0*luma(texture2D(tColor,wUv+vec2(-es.x,0.0)).rgb) - luma(texture2D(tColor,wUv+vec2(-es.x,-es.y)).rgb)
                        +luma(texture2D(tColor,wUv+vec2(es.x,es.y)).rgb) + 2.0*luma(texture2D(tColor,wUv+vec2(es.x,0.0)).rgb) + luma(texture2D(tColor,wUv+vec2(es.x,-es.y)).rgb);
            float gyC = -luma(texture2D(tColor,wUv+vec2(-es.x,es.y)).rgb) - 2.0*luma(texture2D(tColor,wUv+vec2(0.0,es.y)).rgb) - luma(texture2D(tColor,wUv+vec2(es.x,es.y)).rgb)
                        +luma(texture2D(tColor,wUv+vec2(-es.x,-es.y)).rgb) + 2.0*luma(texture2D(tColor,wUv+vec2(0.0,-es.y)).rgb) + luma(texture2D(tColor,wUv+vec2(es.x,-es.y)).rgb);
            float edgeC = sqrt(gxC * gxC + gyC * gyC);
            float press = 0.76 + 0.36 * vnoise(vUv * (uResolution / 18.0));
            float lineN = smoothstep(0.62, 1.38, edgeN);
            float lineC = smoothstep(0.32, 0.85, edgeC) * 0.56;
            float ink = clamp(max(lineN, lineC) * press * uInkStrength, 0.0, 0.64);
            float halo = smoothstep(0.12, 0.38, edgeC) * (1.0 - lineC) * 0.08 * uPaper;
            col *= (1.0 - halo);
            float paperTex = (fbm(vUv * (uResolution / 7.2)) - 0.5) * 0.055 * uPaper;
            col += vec3(paperTex * 1.04, paperTex * 0.98, paperTex * 0.86);
            vec3 inkCol = uDusk > 0.5 ? vec3(0.11, 0.15, 0.19) : vec3(0.33, 0.31, 0.26);
            col = mix(col, inkCol, ink);
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      postScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), postMat));
    }

    // =========================================================================
    // 6. ACTS, TIME-OF-DAY LIGHTING, ROOF X-RAY & CAMERA CONTROLS
    // =========================================================================
    let currentAct = 0;

    function goToAct(idx) {
      currentAct = Math.max(0, Math.min(data.acts.length - 1, idx));
      const act = data.acts[currentAct];
      goalTarget.set(act.focus[0], act.focus[1], act.focus[2]);
      goalZoom = act.zoom || 1.0;
      goalYaw = Math.PI * 0.25;
      goalPitch = 0.615;
      onActChange?.(currentAct, act);
    }

    function setTimeOfDay(tod) {
      if (postUniforms) postUniforms.uDusk.value = tod === 'dusk' ? 1.0 : 0.0;
      if (customHooks && typeof customHooks.onTimeOfDay === 'function') {
        customHooks.onTimeOfDay(tod);
        return;
      }
      if (tod === 'dusk') {
        scene.background.setHex(0x283242);
        scene.fog.color.setHex(0x283242);
        hemiLight.color.setHex(0x6e85ad);
        hemiLight.groundColor.setHex(0x2d2a34);
        hemiLight.intensity = 0.56;
        sunLight.color.setHex(0xffb574);
        sunLight.intensity = 0.65;
        sunLight.position.set(-24, 14, 16);
        lanternLights.forEach(l => { l.intensity = 2.6; });
        lanternMats.forEach(m => { m.emissiveIntensity = 1.65; });
      } else if (tod === 'morning') {
        scene.background.setHex(0xdce5e2);
        scene.fog.color.setHex(0xdce5e2);
        hemiLight.color.setHex(0xf4fbff);
        hemiLight.groundColor.setHex(0xa8b0a8);
        hemiLight.intensity = 0.84;
        sunLight.color.setHex(0xfff8e6);
        sunLight.intensity = 1.02;
        sunLight.position.set(22, 20, 12);
        lanternLights.forEach(l => { l.intensity = 0.0; });
        lanternMats.forEach(m => { m.emissiveIntensity = 0.15; });
      } else {
        scene.background.setHex(0xe6dfd0);
        scene.fog.color.setHex(0xe6dfd0);
        hemiLight.color.setHex(0xfff7e6);
        hemiLight.groundColor.setHex(0x9c8e78);
        hemiLight.intensity = 0.78;
        sunLight.color.setHex(0xfff2d6);
        sunLight.intensity = 1.28;
        sunLight.position.set(-18, 28, 14);
        lanternLights.forEach(l => { l.intensity = 0.0; });
        lanternMats.forEach(m => { m.emissiveIntensity = 0.22; });
      }
    }

    function setRoofVisible(visible) {
      roofMeshes.forEach(r => { r.visible = visible; });
    }

    function setViewMode(mode) {
      if (mode === 'bird') { goalPitch = 0.88; goalZoom = 1.05; }
      else if (mode === 'ground') { goalPitch = 0.615; }
      else if (mode === 'front') { goalPitch = 0.30; }
    }

    // Pointer orbit (default: horizontal-only yaw at fixed pitch; free pitch requires setFreeOrbit(true))
    let dragMode = null, lx = 0, ly = 0, downX = 0, downY = 0;
    let autoRotate = false;
    let freeOrbit = false;
    renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
    renderer.domElement.addEventListener('pointerdown', e => {
      dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
      if (dragMode === 'orbit') autoRotate = false;
      lx = downX = e.clientX; ly = downY = e.clientY;
    });
    global.addEventListener('pointerup', e => {
      if (dragMode && Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
        pointer.x = (e.clientX / global.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / global.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hotspotSprites, false);
        if (hits.length) onHotspotSelect?.(hits[0].object.userData.hotspot);
      }
      dragMode = null;
    });
    global.addEventListener('pointermove', e => {
      if (!dragMode) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      if (dragMode === 'orbit') {
        goalYaw -= dx * 0.006;
        if (freeOrbit) {
          goalPitch = T.MathUtils.clamp(goalPitch - dy * 0.005, 0.24, 1.18);
        }
      } else {
        const s = 0.022 / Math.max(0.5, goalZoom);
        const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
        const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
        goalTarget.x = T.MathUtils.clamp(goalTarget.x - (dx * rightX + dy * fwdX) * s, -16, 16);
        goalTarget.z = T.MathUtils.clamp(goalTarget.z - (dx * rightZ + dy * fwdZ) * s, -10, 11);
      }
    });
    renderer.domElement.addEventListener('wheel', e => {
      e.preventDefault();
      goalZoom = T.MathUtils.clamp(goalZoom * (e.deltaY > 0 ? 0.92 : 1.09), 0.72, 2.8);
    }, { passive: false });

    global.addEventListener('resize', () => {
      aspect = global.innerWidth / global.innerHeight;
      camera.left = (-frustumSize * aspect) / 2;
      camera.right = (frustumSize * aspect) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(global.innerWidth, global.innerHeight);
      if (colorTarget && normalTarget && postUniforms) {
        const w = Math.floor(global.innerWidth * renderer.getPixelRatio());
        const h = Math.floor(global.innerHeight * renderer.getPixelRatio());
        colorTarget.setSize(w, h);
        normalTarget.setSize(h > 0 ? w : 1, h > 0 ? h : 1);
        postUniforms.uResolution.value.set(w, h);
      }
    });

    setTimeOfDay('afternoon');
    goToAct(0);

    let lastNow = performance.now();
    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;
      const reduce = reducedMotion.matches;

      waterUniforms.uTime.value = reduce ? 0 : now * 0.001;
      if (customHooks && typeof customHooks.onUpdate === 'function') {
        customHooks.onUpdate(now * 0.001, dt, reduce);
      }
      const k = reduce ? 1.0 : 0.10;
      if (autoRotate && !reduce) goalYaw += dt * 0.28;
      camTarget.lerp(goalTarget, k);
      camYaw += (goalYaw - camYaw) * k;
      camPitch += (goalPitch - camPitch) * k;
      camZoom += (goalZoom - camZoom) * k;
      camera.zoom = camZoom;
      camera.updateProjectionMatrix();

      const dist = 36;
      camera.position.set(
        camTarget.x + dist * Math.cos(camPitch) * Math.sin(camYaw),
        camTarget.y + dist * Math.sin(camPitch),
        camTarget.z + dist * Math.cos(camPitch) * Math.cos(camYaw)
      );
      camera.lookAt(camTarget);

      // Billboards face orthographic camera yaw cleanly
      billboards.forEach(b => { b.rotation.y = camYaw; });

      // 8fps stop-motion articulated animation + 2.5D subtle mesh breathing/bowing sway
      const stepPhase = reduce ? 0 : Math.floor(now / 125) * 0.75;
      actors.forEach(act => {
        if (!reduce && act.isHD2D && act.mesh.userData.basePosAttr) {
          const base = act.mesh.userData.basePosAttr;
          const pos = act.mesh.geometry.attributes.position;
          const phase = now * 0.0022 + act.t;
          const sway = act.kind === 'official-bow' ? Math.sin(phase) * 0.028 : Math.sin(phase) * 0.012;
          const breath = Math.sin(phase * 1.1) * 0.012;
          for (let i = 0; i < pos.count; i++) {
            const bx = base[i * 3];
            const by = base[i * 3 + 1];
            const bz = base[i * 3 + 2];
            const w = Math.max(0, (by - 0.55) / 1.25); // feet stay 100% planted
            pos.setXYZ(i, bx + sway * w * w, by + breath * w, bz);
          }
          pos.needsUpdate = true;
        }
        if (!reduce && act.is3D) {
          const ud = act.mesh.userData;
          if (act.kind === 'official-bow' && ud.animPivot) {
            ud.animPivot.rotation.x = ud.baseRotX + Math.sin(stepPhase * 0.45) * 0.08;
          } else if (act.kind === 'official-green' && ud.animPivot) {
            ud.animPivot.rotation.x = Math.sin(stepPhase * 0.45) * 0.05;
          } else if (act.path && ud.legs && ud.arms) {
            const swing = Math.sin(stepPhase * 1.4) * 0.34;
            ud.legs[0].rotation.x = swing;
            ud.legs[1].rotation.x = -swing;
            ud.arms[0].rotation.x = -swing * 0.7;
            ud.arms[1].rotation.x = swing * 0.7;
          }
        }
        if (act.path && !reduce) {
          const prevT = act.t;
          act.t = (act.t + dt * act.speed) % 2.0;
          const pingPong = act.t <= 1.0 ? act.t : 2.0 - act.t;
          const segs = act.path.length - 1;
          const sf = pingPong * segs;
          const i0 = Math.min(segs - 1, Math.floor(sf));
          const frac = sf - i0;
          const a = act.path[i0], b = act.path[i0 + 1];
          const nx = a[0] + (b[0] - a[0]) * frac;
          const ny = a[1] + (b[1] - a[1]) * frac;
          const nz = a[2] + (b[2] - a[2]) * frac;
          if (act.is3D) {
            const dx = nx - act.mesh.position.x;
            const dz = nz - act.mesh.position.z;
            if (Math.hypot(dx, dz) > 0.0005) {
              act.mesh.rotation.y = Math.atan2(dx, dz);
            }
            act.mesh.position.set(nx, ny, nz);
          } else {
            act.mesh.position.set(nx, ny + 0.82, nz);
          }
        }
      });

      if (postFXEnabled && colorTarget && normalTarget && postScene) {
        renderer.setRenderTarget(colorTarget);
        renderer.render(scene, camera);

        const prevBg = scene.background;
        scene.background = null;
        const hideList = customHooks.normalPassExclude || [];
        hideList.forEach(o => { o.visible = false; });
        scene.overrideMaterial = normalOverrideMat;
        renderer.setRenderTarget(normalTarget);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(scene, camera);
        scene.overrideMaterial = null;
        hideList.forEach(o => { o.visible = true; });
        scene.background = prevBg;

        renderer.setRenderTarget(null);
        renderer.render(postScene, postCam);
      } else {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
      }

      // Render crisp curatorial hotspot labels on top (never blurred by watercolor filter!)
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(uiScene, camera);
      renderer.autoClear = true;
    }
    requestAnimationFrame(animate);

    function focusCustom(x, y, z, zoom, yaw = Math.PI * 0.25, pitch = 0.615) {
      goalTarget.set(x, y, z);
      camTarget.set(x, y, z);
      goalZoom = camZoom = zoom;
      goalYaw = camYaw = yaw;
      goalPitch = camPitch = pitch;
    }

    function setPostFXEnabled(enabled) {
      if (postScene) postFXEnabled = Boolean(enabled);
    }

    function rotateBy(deltaYaw) {
      autoRotate = false;
      goalYaw += deltaYaw;
    }

    function setAutoRotate(enabled) {
      autoRotate = Boolean(enabled);
    }

    function setFreeOrbit(enabled) {
      freeOrbit = Boolean(enabled);
    }

    return { goToAct, setTimeOfDay, setRoofVisible, setViewMode, setPostFXEnabled, rotateBy, setAutoRotate, isAutoRotate: () => autoRotate, setFreeOrbit, isFreeOrbit: () => freeOrbit, hasPostFX: () => Boolean(postScene), isPostFXEnabled: () => postFXEnabled, focusCustom, getCurrentAct: () => currentAct };
  }

  global.createIsometricScrollEngine = createIsometricScrollEngine;
})(window);
