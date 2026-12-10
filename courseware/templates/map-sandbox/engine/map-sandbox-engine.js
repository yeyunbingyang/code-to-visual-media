/* Spatial Canvas Engine · Liberation War (1945-1951) 3D China Puzzle Map & Battle VFX Engine */
(function(global){
'use strict';

function createLiberationWarSpace({
  THREE,
  scene,
  renderer,
  camera,
  reducedMotion,
  data,
  assetBase = './instances/liberation-war/assets',
  onNodeChange,
  onFocusNodeCamera,
  embedded = false
}) {
  const DATA = data || global.LIBERATION_WAR_DATA;
  if (!DATA) return null;

  const T = THREE;
  const { bounds, lonLatToWorld, nodes, stages = [], labels } = DATA;
  const ROOT_ASSET = assetBase;

  const root = new T.Group();
  root.name = '解放战争三维中国拼图沙盘';
  if (scene) scene.add(root);

  const loader = new T.TextureLoader();
  const maxAniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);

  function loadTex(relPath, opts = {}) {
    const inlineMap = global.LIBERATION_WAR_INLINE_ASSETS;
    const src = (inlineMap && inlineMap[relPath]) ? inlineMap[relPath] : `${ROOT_ASSET}/${relPath}`;
    const tex = loader.load(src);
    tex.colorSpace = opts.linear ? T.NoColorSpace : T.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    if (opts.repeat) {
      tex.wrapS = T.RepeatWrapping;
      tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(opts.repeat[0], opts.repeat[1]);
    }
    return tex;
  }

  // ---------- 1. SEAMLESS INFINITE OCEAN SKIRT ----------
  const oceanSkirtMat = new T.MeshBasicMaterial({ color: 0x334843 });
  const oceanSkirt = new T.Mesh(new T.PlaneGeometry(520, 520), oceanSkirtMat);
  oceanSkirt.rotation.x = -Math.PI / 2;
  oceanSkirt.position.y = -0.06;
  if (!embedded) root.add(oceanSkirt);

  // ---------- 2. FULL CHINA + EAST ASIA 3D JIGSAW RELIEF MAP (16 TERRITORY STAGES) ----------
  const baseTex = loadTex('maps/east_asia_base.webp');
  const chinaMaskTex = loadTex('maps/china_land_mask.png', { linear: true });
  const overlayTex = loadTex('maps/rivers_railways_overlay.png');
  const jigsawAoTex = loadTex('textures/jigsaw_ao.png', { linear: true, repeat: [11, 7.6] });
  const jigsawNormTex = loadTex('textures/jigsaw_normal.png', { linear: true, repeat: [11, 7.6] });
  const macroHeightTex = loadTex('dem/china_height.png', { linear: true });

  const TERRITORY_COUNT = 16;
  const territoryTextures = [];
  for (let i = 0; i < TERRITORY_COUNT; i++) {
    territoryTextures.push(loadTex(`maps/territory_${i}.webp`, { linear: true }));
  }

  const mapUniforms = {
    uBaseMap: { value: baseTex },
    uChinaMask: { value: chinaMaskTex },
    uOverlay: { value: overlayTex },
    uJigsawAO: { value: jigsawAoTex },
    uJigsawNorm: { value: jigsawNormTex },
    uMacroHeight: { value: macroHeightTex },
    uTerrA: { value: territoryTextures[0] },
    uTerrB: { value: territoryTextures[0] },
    uTerrMix: { value: 1.0 },
    uHeightScale: { value: 0.92 },
    uJigsawRepeat: { value: new T.Vector2(11.0, 7.6) },
    uDarkMode: { value: 0.0 },
    uMemorialDim: { value: 0.0 },
    uOceanColor: { value: new T.Color(0x334843) }
  };

  const mapMaterial = new T.ShaderMaterial({
    uniforms: mapUniforms,
    vertexShader: `
      uniform sampler2D uMacroHeight;
      uniform float uHeightScale;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        vUv = uv;
        float h = texture2D(uMacroHeight, uv).r;
        vElev = h;
        vec3 pos = position;
        pos.z += h * uHeightScale;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uBaseMap;
      uniform sampler2D uChinaMask;
      uniform sampler2D uOverlay;
      uniform sampler2D uJigsawAO;
      uniform sampler2D uJigsawNorm;
      uniform sampler2D uTerrA;
      uniform sampler2D uTerrB;
      uniform float uTerrMix;
      uniform vec2 uJigsawRepeat;
      uniform float uDarkMode;
      uniform float uMemorialDim;
      uniform vec3 uOceanColor;
      varying vec2 vUv;
      varying float vElev;

      void main() {
        vec3 baseCol = texture2D(uBaseMap, vUv).rgb;
        float china = texture2D(uChinaMask, vUv).r;
        vec3 tA = texture2D(uTerrA, vUv).rgb;
        vec3 tB = texture2D(uTerrB, vUv).rgb;
        vec3 terr = mix(tA, tB, uTerrMix);

        vec3 colRed = vec3(0.84, 0.24, 0.17);
        vec3 colNeutral = vec3(0.70, 0.61, 0.48);
        vec3 colBlue = vec3(0.16, 0.39, 0.68);

        float sumT = max(0.0001, terr.r + terr.g + terr.b);
        vec3 tint = (terr.r * colRed + terr.g * colNeutral + terr.b * colBlue) / sumT;
        float shadeLuma = dot(baseCol, vec3(0.299, 0.587, 0.114));
        vec3 chinaColored = tint * (0.54 + 0.68 * shadeLuma);

        float frontEdge = smoothstep(0.18, 0.48, terr.r * (1.0 - terr.r) * 4.0);
        chinaColored = mix(chinaColored, chinaColored * 0.62, frontEdge * 0.48);

        vec3 color = mix(baseCol, chinaColored, smoothstep(0.15, 0.72, china));

        vec2 jUv = fract(vUv * uJigsawRepeat);
        float ao = texture2D(uJigsawAO, jUv).r;
        vec3 jNorm = texture2D(uJigsawNorm, jUv).rgb * 2.0 - 1.0;
        vec3 lightDir = normalize(vec3(-0.55, 0.65, 0.52));
        float bevel = clamp(dot(normalize(jNorm), lightDir), 0.66, 1.28);
        float jigsawFactor = mix(1.0, ao * bevel, china * 0.88);
        color *= jigsawFactor;
        color *= (0.97 + vElev * 0.12);

        vec4 over = texture2D(uOverlay, vUv);
        color = mix(color, over.rgb, over.a * 0.94);

        float edgeX = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.955, vUv.x);
        float edgeY = smoothstep(0.0, 0.055, vUv.y) * smoothstep(1.0, 0.945, vUv.y);
        float edgeBlend = edgeX * edgeY;
        vec3 finalOcean = mix(uOceanColor, uOceanColor * 0.55, uDarkMode);
        color = mix(color, color * 0.78, uDarkMode * 0.45);
        color = mix(color, color * 0.36, uMemorialDim * 0.85);
        color = mix(finalOcean, color, edgeBlend);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const mapMesh = new T.Mesh(new T.PlaneGeometry(bounds.worldW, bounds.worldD, 160, 110), mapMaterial);
  mapMesh.rotation.x = -Math.PI / 2;
  mapMesh.position.y = 0.0;
  mapMesh.name = '中国完整三维拼图地图';
  root.add(mapMesh);

  // ---------- 3. TRUE-3D MICRO-SCALE DIORAMAS (10 BATTLEFIELDS) ----------
  function rectSpanWorld(lon0, lat0, lon1, lat1) {
    const p0 = lonLatToWorld(lon0, lat1, 0);
    const p1 = lonLatToWorld(lon1, lat0, 0);
    return {
      cx: (p0[0] + p1[0]) * 0.5,
      cz: (p0[2] + p1[2]) * 0.5,
      w: Math.abs(p1[0] - p0[0]),
      d: Math.abs(p1[2] - p0[2])
    };
  }

  function makeRingLine(rx, rz, y, color, dashed = false) {
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new T.Vector3(Math.cos(a) * rx, y, Math.sin(a) * rz));
    }
    const geo = new T.BufferGeometry().setFromPoints(pts);
    const mat = dashed
      ? new T.LineDashedMaterial({ color, dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: 0.92 })
      : new T.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const line = new T.Line(geo, mat);
    if (dashed) line.computeLineDistances();
    return line;
  }

  function makeFlatStandee(spriteName, w, h, x, y, z) {
    const mat = new T.MeshBasicMaterial({
      map: loadTex(`sprites/${spriteName}.webp`),
      transparent: true,
      alphaTest: 0.15,
      side: T.DoubleSide,
      opacity: 0.0
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y + h * 0.46, z);
    mesh.rotation.x = -0.22;
    return mesh;
  }

  function setGroupOpacity(grp, op) {
    grp.visible = op > 0.02;
    if (!grp.visible) return;
    grp.traverse(child => {
      if (child.material) {
        const base = child.userData.baseOpacity ?? 1.0;
        child.material.opacity = base * op;
      }
    });
  }

  function buildRectWalls(grp, w, d, h, thick, colorHex, yBase = 0.02) {
    const wallMat = new T.MeshStandardMaterial({ color: colorHex, roughness: 0.84, transparent: true, opacity: 0.0 });
    const north = new T.Mesh(new T.BoxGeometry(w, h, thick), wallMat);
    north.position.set(0, yBase + h * 0.5, -d * 0.5);
    const south = new T.Mesh(new T.BoxGeometry(w, h, thick), wallMat);
    south.position.set(0, yBase + h * 0.5, d * 0.5);
    const west = new T.Mesh(new T.BoxGeometry(thick, h, d), wallMat);
    west.position.set(-w * 0.5, yBase + h * 0.5, 0);
    const east = new T.Mesh(new T.BoxGeometry(thick, h, d), wallMat);
    east.position.set(w * 0.5, yBase + h * 0.5, 0);
    grp.add(north, south, west, east);
    // Corner bastions
    const towerGeo = new T.BoxGeometry(thick * 2.1, h * 1.45, thick * 2.1);
    const roofMat = new T.MeshStandardMaterial({ color: 0x3b332d, roughness: 0.78, transparent: true, opacity: 0.0 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const t = new T.Mesh(towerGeo, wallMat);
      t.position.set(sx * w * 0.5, yBase + h * 0.72, sz * d * 0.5);
      const r = new T.Mesh(new T.ConeGeometry(thick * 1.7, h * 0.7, 4), roofMat);
      r.rotation.y = Math.PI / 4;
      r.position.set(sx * w * 0.5, yBase + h * 1.65, sz * d * 0.5);
      grp.add(t, r);
    });
  }

  // 3A. Shaanbei Loess Plateau
  const sbRect = rectSpanWorld(108.4, 35.9, 111.4, 37.5);
  const shaanbeiMat = new T.MeshStandardMaterial({
    map: loadTex('dem/shaanbei_loess.webp'),
    displacementMap: loadTex('dem/shaanbei_height.png', { linear: true }),
    displacementScale: 0.42,
    roughness: 0.92,
    metalness: 0.02,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const shaanbeiMesh = new T.Mesh(new T.PlaneGeometry(sbRect.w * 1.45, sbRect.d * 1.45, 72, 72), shaanbeiMat);
  shaanbeiMesh.rotation.x = -Math.PI / 2;
  shaanbeiMesh.position.set(sbRect.cx, 0.24, sbRect.cz);
  shaanbeiMesh.renderOrder = 2;
  root.add(shaanbeiMesh);

  // 3B. Menglianggu 3D Mountain
  const mlgCenter = lonLatToWorld(118.245, 35.555, 0);
  const mengliangguGroup = new T.Group();
  mengliangguGroup.position.set(mlgCenter[0], 0.16, mlgCenter[2]);
  root.add(mengliangguGroup);

  const mlgMat = new T.MeshStandardMaterial({
    map: loadTex('dem/menglianggu_albedo.webp'),
    displacementMap: loadTex('dem/menglianggu_height.png', { linear: true }),
    displacementScale: 1.75,
    roughness: 0.86,
    metalness: 0.05,
    transparent: true,
    opacity: 0.0,
    depthWrite: true
  });
  const mlgMesh = new T.Mesh(new T.PlaneGeometry(4.4, 3.6, 96, 96), mlgMat);
  mlgMesh.rotation.x = -Math.PI / 2;
  mlgMesh.receiveShadow = true;
  mlgMesh.castShadow = true;
  mengliangguGroup.add(mlgMesh);
  const mlgInnerRing = makeRingLine(1.22, 0.98, 0.36, 0xc83226, false);
  const mlgOuterRing = makeRingLine(1.95, 1.58, 0.22, 0xd84c3d, true);
  mengliangguGroup.add(mlgInnerRing, mlgOuterRing);

  // 3C. Shijiazhuang Double-Trench Fortress
  const sjzCenter = lonLatToWorld(114.51, 38.04, 0);
  const sjzGroup = new T.Group();
  sjzGroup.position.set(sjzCenter[0], 0.19, sjzCenter[2]);
  root.add(sjzGroup);

  const sjzGround = new T.Mesh(
    new T.PlaneGeometry(4.4, 4.4),
    new T.MeshStandardMaterial({ map: loadTex('dem/shijiazhuang_siege.webp'), roughness: 0.9, transparent: true, opacity: 0.0, depthWrite: false })
  );
  sjzGround.rotation.x = -Math.PI / 2;
  sjzGroup.add(sjzGround);

  const trenchMat = new T.MeshStandardMaterial({ color: 0x2c221d, roughness: 0.92, transparent: true, opacity: 0.0 });
  const outerTrench = new T.Mesh(new T.TorusGeometry(1.48, 0.045, 8, 56), trenchMat);
  outerTrench.rotation.x = Math.PI / 2; outerTrench.position.y = 0.03;
  const innerTrench = new T.Mesh(new T.TorusGeometry(0.86, 0.04, 8, 48), trenchMat);
  innerTrench.rotation.x = Math.PI / 2; innerTrench.position.y = 0.035;
  sjzGroup.add(outerTrench, innerTrench);

  const bunkerGeo = new T.CylinderGeometry(0.085, 0.125, 0.11, 8);
  const bunkerCapGeo = new T.CylinderGeometry(0.06, 0.095, 0.04, 8);
  const bunkerMat = new T.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.82, transparent: true, opacity: 0.0 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const b = new T.Mesh(bunkerGeo, bunkerMat);
    b.position.set(Math.cos(a) * 1.18, 0.055, Math.sin(a) * 1.18);
    const cap = new T.Mesh(bunkerCapGeo, bunkerMat);
    cap.position.set(Math.cos(a) * 1.18, 0.125, Math.sin(a) * 1.18);
    sjzGroup.add(b, cap);
  }
  sjzGroup.add(
    makeFlatStandee('landmark_shijiazhuang_station', 1.18, 0.78, -0.05, 0.05, -0.22),
    makeFlatStandee('landmark_shijiazhuang_bridge', 1.04, 0.68, 0.08, 0.05, 0.30)
  );

  // 3D. Jinan Outer Commercial & Inner Stone City Walls (117.00, 36.65)
  const jinanPos = lonLatToWorld(117.0, 36.65, 0);
  const jinanGroup = new T.Group();
  jinanGroup.position.set(jinanPos[0], 0.19, jinanPos[2]);
  root.add(jinanGroup);
  const jinanBase = new T.Mesh(
    new T.CircleGeometry(2.15, 36),
    new T.MeshStandardMaterial({ color: 0x385c88, roughness: 0.9, transparent: true, opacity: 0.0, depthWrite: false })
  );
  jinanBase.rotation.x = -Math.PI / 2;
  jinanBase.userData.baseOpacity = 0.62;
  jinanGroup.add(jinanBase);
  buildRectWalls(jinanGroup, 2.6, 1.8, 0.20, 0.09, 0x9c8b74);
  buildRectWalls(jinanGroup, 1.35, 0.98, 0.28, 0.10, 0xcab89d);
  // Western airfield strip
  const airfield = new T.Mesh(
    new T.BoxGeometry(0.9, 0.03, 0.26),
    new T.MeshStandardMaterial({ color: 0x5c534a, roughness: 0.9, transparent: true, opacity: 0.0 })
  );
  airfield.position.set(-1.95, 0.02, 0.08);
  jinanGroup.add(airfield, makeRingLine(2.18, 1.72, 0.12, 0xc83226, true));

  // 3E. Jinzhou 10m Old Wall, Pillboxes & Railway Underpass (121.13, 41.11)
  const jzPos = lonLatToWorld(121.13, 41.11, 0);
  const jinzhouGroup = new T.Group();
  jinzhouGroup.position.set(jzPos[0], 0.19, jzPos[2]);
  root.add(jinzhouGroup);
  const jzGround = new T.Mesh(
    new T.CircleGeometry(2.05, 36),
    new T.MeshStandardMaterial({ color: 0x8e7256, roughness: 0.92, transparent: true, opacity: 0.0, depthWrite: false })
  );
  jzGround.rotation.x = -Math.PI / 2;
  jzGround.userData.baseOpacity = 0.78;
  jinzhouGroup.add(jzGround);
  buildRectWalls(jinzhouGroup, 1.9, 1.6, 0.34, 0.12, 0xc9b596);
  // Elevated railway embankment on north/east side
  const railMat = new T.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.88, transparent: true, opacity: 0.0 });
  const railL = new T.Mesh(new T.BoxGeometry(1.5, 0.16, 0.18), railMat);
  railL.position.set(-0.95, 0.08, -1.18);
  const railR = new T.Mesh(new T.BoxGeometry(1.5, 0.16, 0.18), railMat);
  railR.position.set(0.95, 0.08, -1.18);
  const railArch = new T.Mesh(new T.BoxGeometry(0.42, 0.06, 0.22), railMat);
  railArch.position.set(0, 0.15, -1.18);
  jinzhouGroup.add(railL, railR, railArch);
  // Central pagoda in old town
  const jzPagoda = new T.Mesh(
    new T.ConeGeometry(0.18, 0.62, 8),
    new T.MeshStandardMaterial({ color: 0xd8c7ab, roughness: 0.75, transparent: true, opacity: 0.0 })
  );
  jzPagoda.position.set(0, 0.32, 0);
  jinzhouGroup.add(jzPagoda);

  // 3F. Huaihai Winter Siege Ring & Village Earthworks (repositions dynamically to active battle)
  const huaihaiGroup = new T.Group();
  const hhDefault = lonLatToWorld(116.72, 33.48, 0);
  huaihaiGroup.position.set(hhDefault[0], 0.19, hhDefault[2]);
  root.add(huaihaiGroup);
  const hhGround = new T.Mesh(
    new T.CircleGeometry(2.1, 32),
    new T.MeshStandardMaterial({ color: 0xa49482, roughness: 0.94, transparent: true, opacity: 0.0, depthWrite: false })
  );
  hhGround.rotation.x = -Math.PI / 2;
  hhGround.userData.baseOpacity = 0.72;
  huaihaiGroup.add(hhGround);
  const hhBlueCore = new T.Mesh(
    new T.CircleGeometry(1.02, 24),
    new T.MeshStandardMaterial({ color: 0x2a578d, roughness: 0.88, transparent: true, opacity: 0.0, depthWrite: false })
  );
  hhBlueCore.rotation.x = -Math.PI / 2;
  hhBlueCore.position.y = 0.015;
  hhBlueCore.userData.baseOpacity = 0.85;
  huaihaiGroup.add(hhBlueCore);
  const hhHouseMat = new T.MeshStandardMaterial({ color: 0xdcccb2, roughness: 0.86, transparent: true, opacity: 0.0 });
  const hhRoofMat = new T.MeshStandardMaterial({ color: 0x6b5642, roughness: 0.9, transparent: true, opacity: 0.0 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
    const rad = 0.25 + (i % 3) * 0.26;
    const hMesh = new T.Mesh(new T.BoxGeometry(0.20, 0.12, 0.14), hhHouseMat);
    hMesh.position.set(Math.cos(a) * rad, 0.07, Math.sin(a) * rad);
    const rMesh = new T.Mesh(new T.ConeGeometry(0.15, 0.08, 4), hhRoofMat);
    rMesh.rotation.y = Math.PI / 4;
    rMesh.position.set(Math.cos(a) * rad, 0.17, Math.sin(a) * rad);
    huaihaiGroup.add(hMesh, rMesh);
  }
  huaihaiGroup.add(makeRingLine(1.15, 1.02, 0.09, 0xc83226, false), makeRingLine(1.88, 1.68, 0.06, 0xd84c3d, true));

  // 3G. Tianjin Icy Moat, Breached Walls & Jintang Bridge (117.20, 39.13)
  const tjPos = lonLatToWorld(117.20, 39.13, 0);
  const tianjinGroup = new T.Group();
  tianjinGroup.position.set(tjPos[0], 0.19, tjPos[2]);
  root.add(tianjinGroup);
  const tjMoat = new T.Mesh(
    new T.RingGeometry(1.38, 1.68, 40),
    new T.MeshStandardMaterial({ color: 0x7cb6c4, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.0, side: T.DoubleSide })
  );
  tjMoat.rotation.x = -Math.PI / 2;
  tjMoat.position.y = 0.02;
  const tjRiver = new T.Mesh(
    new T.PlaneGeometry(0.28, 3.6),
    new T.MeshStandardMaterial({ color: 0x5c96ab, roughness: 0.35, transparent: true, opacity: 0.0, side: T.DoubleSide })
  );
  tjRiver.rotation.x = -Math.PI / 2;
  tjRiver.rotation.z = 0.22;
  tjRiver.position.y = 0.025;
  const jintangBridge = new T.Mesh(
    new T.BoxGeometry(0.56, 0.10, 0.18),
    new T.MeshStandardMaterial({ color: 0xe6b450, emissive: 0x8a5210, emissiveIntensity: 0.35, roughness: 0.5, transparent: true, opacity: 0.0 })
  );
  jintangBridge.position.set(0, 0.08, 0);
  tianjinGroup.add(tjMoat, tjRiver, jintangBridge);
  buildRectWalls(tianjinGroup, 2.25, 1.95, 0.22, 0.09, 0xa8947d);

  // 3H. Beiping Ancient Walled Capital & Yongdingmen (116.40, 39.90)
  const bpPos = lonLatToWorld(116.40, 39.90, 0);
  const beipingGroup = new T.Group();
  beipingGroup.position.set(bpPos[0], 0.19, bpPos[2]);
  root.add(beipingGroup);
  const bpGround = new T.Mesh(
    new T.PlaneGeometry(3.2, 3.2),
    new T.MeshStandardMaterial({ color: 0xc2b294, roughness: 0.9, transparent: true, opacity: 0.0, depthWrite: false })
  );
  bpGround.rotation.x = -Math.PI / 2;
  bpGround.userData.baseOpacity = 0.82;
  beipingGroup.add(bpGround);
  buildRectWalls(beipingGroup, 2.45, 2.2, 0.20, 0.09, 0x8c7f70);
  const forbiddenCity = new T.Mesh(
    new T.BoxGeometry(0.72, 0.16, 0.92),
    new T.MeshStandardMaterial({ color: 0xd6a03c, roughness: 0.62, transparent: true, opacity: 0.0 })
  );
  forbiddenCity.position.set(0, 0.09, -0.18);
  const bpAxis = new T.Mesh(
    new T.BoxGeometry(0.14, 0.03, 2.55),
    new T.MeshStandardMaterial({ color: 0xebd7b0, roughness: 0.8, transparent: true, opacity: 0.0 })
  );
  bpAxis.position.set(0, 0.02, 0.18);
  beipingGroup.add(forbiddenCity, bpAxis);

  // 3I. Yangtze River Crossing Channel & Beachhead Bunkers (119.82, 32.22)
  const yzPos = lonLatToWorld(119.82, 32.22, 0);
  const yangtzeGroup = new T.Group();
  yangtzeGroup.position.set(yzPos[0], 0.18, yzPos[2]);
  root.add(yangtzeGroup);
  const yzWater = new T.Mesh(
    new T.PlaneGeometry(5.2, 1.75),
    new T.MeshStandardMaterial({ color: 0x3b687e, roughness: 0.32, metalness: 0.12, transparent: true, opacity: 0.0, side: T.DoubleSide })
  );
  yzWater.rotation.x = -Math.PI / 2;
  yzWater.position.y = 0.02;
  yzWater.userData.baseOpacity = 0.88;
  const yzSouthBank = new T.Mesh(
    new T.BoxGeometry(5.0, 0.10, 0.35),
    new T.MeshStandardMaterial({ color: 0x6f604e, roughness: 0.92, transparent: true, opacity: 0.0 })
  );
  yzSouthBank.position.set(0, 0.05, 0.92);
  yangtzeGroup.add(yzWater, yzSouthBank);
  const yzBunkerMat = new T.MeshStandardMaterial({ color: 0xc8bca8, roughness: 0.85, transparent: true, opacity: 0.0 });
  for (let i = -3; i <= 3; i++) {
    const bk = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 0.12, 8), yzBunkerMat);
    bk.position.set(i * 0.68, 0.12, 0.92);
    yangtzeGroup.add(bk);
  }

  // 3J. Tiananmen Founding Ceremony Diorama + Animated 22.5m Flagpole (116.40, 39.90)
  const tamPos = lonLatToWorld(116.40, 39.90, 0);
  const tiananmenGroup = new T.Group();
  tiananmenGroup.position.set(tamPos[0], 0.19, tamPos[2]);
  root.add(tiananmenGroup);
  const tamPlaza = new T.Mesh(
    new T.PlaneGeometry(3.6, 3.6),
    new T.MeshStandardMaterial({ color: 0xd2c09d, roughness: 0.88, transparent: true, opacity: 0.0, depthWrite: false })
  );
  tamPlaza.rotation.x = -Math.PI / 2;
  tamPlaza.userData.baseOpacity = 0.92;
  const changanAve = new T.Mesh(
    new T.BoxGeometry(3.8, 0.03, 0.42),
    new T.MeshStandardMaterial({ color: 0x5c5852, roughness: 0.85, transparent: true, opacity: 0.0 })
  );
  changanAve.position.set(0, 0.02, -0.18);
  const tamRostrum = makeFlatStandee('landmark_tiananmen', 2.15, 1.46, 0, 0.05, -0.78);
  // 22.5m Flagpole & animated Five-Star Red Flag
  const poleMat = new T.MeshStandardMaterial({ color: 0xe8e2d4, metalness: 0.45, roughness: 0.35, transparent: true, opacity: 0.0 });
  const flagPole = new T.Mesh(new T.CylinderGeometry(0.024, 0.032, 1.68, 12), poleMat);
  flagPole.position.set(0, 0.84, 0.42);
  const flagBase = new T.Mesh(
    new T.BoxGeometry(0.32, 0.12, 0.32),
    new T.MeshStandardMaterial({ color: 0xefe9dc, roughness: 0.7, transparent: true, opacity: 0.0 })
  );
  flagBase.position.set(0, 0.06, 0.42);
  const prcFlagMat = new T.MeshBasicMaterial({
    map: loadTex('sprites/flag_prc.webp'),
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.0
  });
  const prcFlagMesh = new T.Mesh(new T.PlaneGeometry(0.66, 0.44), prcFlagMat);
  prcFlagMesh.position.set(0.34, 0.38, 0.42);
  // Cheering crowd blocks in red festive tone
  const crowdMat = new T.MeshStandardMaterial({ color: 0xb83226, roughness: 0.8, transparent: true, opacity: 0.0 });
  const crowdL = new T.Mesh(new T.BoxGeometry(1.15, 0.09, 1.05), crowdMat);
  crowdL.position.set(-0.88, 0.05, 0.72);
  const crowdR = new T.Mesh(new T.BoxGeometry(1.15, 0.09, 1.05), crowdMat);
  crowdR.position.set(0.88, 0.05, 0.72);
  tiananmenGroup.add(tamPlaza, changanAve, tamRostrum, flagPole, flagBase, prcFlagMesh, crowdL, crowdR);

  const microOpacities = {
    shaanbei: 0, menglianggu: 0, shijiazhuang: 0,
    jinan: 0, jinzhou: 0, huaihai: 0, tianjin: 0, beiping: 0, yangtze: 0, tiananmen: 0
  };

  // ---------- 4. BILINGUAL HISTORICAL CITY & REGION MAP LABELS ----------
  const labelGroup = new T.Group();
  labelGroup.name = '历史地名标注';
  root.add(labelGroup);

  function createCityLabelSprite(item) {
    const c = document.createElement('canvas');
    const isCountry = item.tier === 'country';
    const isMajor = item.tier === 'capital' || item.tier === 'major' || item.tier === 'landmark';
    c.width = isCountry ? 512 : 420;
    c.height = isCountry ? 190 : 140;
    const ctx = c.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cnSize = isCountry ? 74 : (isMajor ? 48 : 36);
    const enSize = isCountry ? 42 : (isMajor ? 28 : 22);
    const fillCn = item.tier === 'sea' ? '#c8dcd5'
      : (item.tier === 'neighbor' ? '#2c2924' : '#181614');
    const strokeCol = item.tier === 'sea' ? 'rgba(20,34,32,0.8)' : 'rgba(248,243,230,0.88)';

    ctx.font = `700 ${cnSize}px "Songti SC","Noto Serif CJK SC","STSong","SimSun",Georgia,serif`;
    ctx.lineWidth = isCountry ? 8 : 6;
    ctx.strokeStyle = strokeCol;
    ctx.lineJoin = 'round';
    ctx.strokeText(item.cn, c.width / 2, c.height * 0.40);
    ctx.fillStyle = fillCn;
    ctx.fillText(item.cn, c.width / 2, c.height * 0.40);

    ctx.font = `italic 600 ${enSize}px Georgia,"Times New Roman",serif`;
    ctx.lineWidth = 4;
    ctx.strokeText(item.en, c.width / 2, c.height * 0.76);
    ctx.fillStyle = item.tier === 'sea' ? '#b3ccc4' : '#2d2925';
    ctx.fillText(item.en, c.width / 2, c.height * 0.76);

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0.94 });
    const sp = new T.Sprite(mat);
    const worldScale = isCountry ? [4.6, 1.7] : (isMajor ? [2.35, 0.78] : [1.85, 0.62]);
    sp.scale.set(worldScale[0], worldScale[1], 1);
    const pos = lonLatToWorld(item.lon, item.lat, item.tier === 'country' ? 0.55 : 0.34);
    sp.position.set(pos[0], pos[1], pos[2]);
    sp.renderOrder = 6;
    sp.userData.tier = item.tier;
    return sp;
  }

  const labelSprites = labels.map(item => {
    const sp = createCityLabelSprite(item);
    labelGroup.add(sp);
    if (['capital', 'major', 'city'].includes(item.tier)) {
      const dotPos = lonLatToWorld(item.lon, item.lat, 0.14);
      const dot = new T.Mesh(
        new T.RingGeometry(0.06, 0.13, 16),
        new T.MeshBasicMaterial({ color: item.tier === 'capital' ? 0x9e2a22 : 0x26211c, side: T.DoubleSide })
      );
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(dotPos[0], dotPos[1], dotPos[2]);
      labelGroup.add(dot);
    }
    return sp;
  });

  // ---------- 5. DYNAMIC PER-NODE 3D ACTORS, SWARMS & BATTLE VFX ----------
  const actorGroup = new T.Group();
  actorGroup.name = '战局三维棋子与战斗特效';
  root.add(actorGroup);

  const spriteCache = new Map();
  function getSpriteTexture(name) {
    if (!spriteCache.has(name)) {
      spriteCache.set(name, loadTex(`sprites/${name}.webp`));
    }
    return spriteCache.get(name);
  }

  // Procedural radial glow texture for explosions, gunfire, torches & memorial stars
  function makeGlowTexture(innerRgba, midRgba, outerRgba) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.42, midRgba);
    g.addColorStop(1, outerRgba);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  const fireGlowTex = makeGlowTexture('rgba(255,250,210,1)', 'rgba(255,126,28,0.88)', 'rgba(220,40,12,0)');
  const smokeGlowTex = makeGlowTexture('rgba(72,68,64,0.82)', 'rgba(110,104,98,0.45)', 'rgba(120,115,110,0)');
  const starGlowTex = makeGlowTexture('rgba(255,248,200,1)', 'rgba(255,196,76,0.85)', 'rgba(255,140,20,0)');

  const portraitImgCache = new Map();
  function loadPortraitImage(spriteName, onReady) {
    const relPath = `portraits/${spriteName}.webp`;
    if (portraitImgCache.has(spriteName)) {
      const cached = portraitImgCache.get(spriteName);
      if (cached.complete && cached.naturalWidth > 0) onReady(cached);
      else cached.addEventListener('load', () => onReady(cached), { once: true });
      return;
    }
    const inlineMap = global.LIBERATION_WAR_INLINE_ASSETS;
    const src = (inlineMap && inlineMap[relPath]) ? inlineMap[relPath] : `${ROOT_ASSET}/${relPath}`;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.addEventListener('load', () => onReady(img), { once: true });
    img.src = src;
    portraitImgCache.set(spriteName, img);
  }

  function createCalloutPlate(text, faction, spriteName) {
    const hasPortrait = Boolean(spriteName && spriteName.startsWith('cmd_'));
    const c = document.createElement('canvas');
    c.width = hasPortrait ? 580 : 512;
    c.height = hasPortrait ? 124 : 96;
    const ctx = c.getContext('2d');
    const pad = 10;
    const borderCol = faction === 'red' ? '#a62a21' : '#24548f';

    function drawPlaque(portraitImg) {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(252, 248, 238, 0.97)';
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(pad, pad, c.width - pad * 2, c.height - pad * 2, 14);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(130, 108, 78, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad + 6, pad + 6, c.width - (pad + 6) * 2, c.height - (pad + 6) * 2, 10);
      ctx.stroke();

      if (hasPortrait) {
        const px = pad + 12;
        const py = pad + 10;
        const pSize = c.height - (pad + 10) * 2;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(px, py, pSize, pSize, 8);
        ctx.clip();
        if (portraitImg) ctx.drawImage(portraitImg, px, py, pSize, pSize);
        else { ctx.fillStyle = '#ece2cc'; ctx.fillRect(px, py, pSize, pSize); }
        ctx.restore();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(px, py, pSize, pSize, 8);
        ctx.stroke();

        const txCenter = px + pSize + (c.width - pad - (px + pSize)) * 0.5;
        const maxTw = c.width - pad - (px + pSize) - 24;
        const parts = text.split('·');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (parts.length >= 2) {
          ctx.fillStyle = borderCol;
          ctx.font = '800 38px "Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
          ctx.fillText(parts[0].trim(), txCenter, c.height * 0.36, maxTw);
          ctx.fillStyle = '#191613';
          ctx.font = '700 29px "Songti SC","Microsoft YaHei",serif';
          ctx.fillText(parts.slice(1).join('·').trim(), txCenter, c.height * 0.72, maxTw);
        } else {
          ctx.fillStyle = '#1b1d1c';
          ctx.font = '800 38px "Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
          ctx.fillText(text, txCenter, c.height * 0.52, maxTw);
        }
      } else {
        ctx.fillStyle = '#1b1d1c';
        ctx.font = '700 32px "Songti SC","Microsoft YaHei",serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, c.width / 2, c.height / 2 + 1, c.width - 42);
      }
    }

    drawPlaque(null);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    if (hasPortrait) {
      loadPortraitImage(spriteName, img => { drawPlaque(img); tex.needsUpdate = true; });
    }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.userData.hasPortrait = hasPortrait;
    sp.scale.set(hasPortrait ? 2.75 : 2.35, hasPortrait ? 0.59 : 0.44, 1);
    sp.renderOrder = 14;
    return sp;
  }

  function createStampSprite(text, faction = 'red') {
    const c = document.createElement('canvas');
    c.width = 480; c.height = 112;
    const ctx = c.getContext('2d');
    const col = faction === 'red' ? '#b4261e' : '#24548f';
    ctx.fillStyle = 'rgba(255, 250, 240, 0.96)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(10, 10, 460, 92, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.font = '800 38px "Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 240, 58, 430);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.renderOrder = 18;
    return sp;
  }

  let animatedStandees = [];
  let animatedArrows = [];
  let animatedSwarms = [];
  let animatedVfx = [];
  let animatedStamps = [];
  let nodeEnterTime = performance.now();

  function clearActorGroup() {
    while (actorGroup.children.length) {
      const obj = actorGroup.children[0];
      actorGroup.remove(obj);
      obj.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material && !child.userData?.sharedMat) {
          if (child.material.map && !child.userData?.cachedTex) child.material.map.dispose();
          child.material.dispose();
        }
      });
    }
    animatedStandees = [];
    animatedArrows = [];
    animatedSwarms = [];
    animatedVfx = [];
    animatedStamps = [];
  }

  function samplePolyline(pts, t) {
    if (pts.length === 1) return pts[0].clone();
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(scaled));
    const localT = scaled - idx;
    return pts[idx].clone().lerp(pts[idx + 1], localT);
  }

  function buildNodeActors(node) {
    clearActorGroup();
    nodeEnterTime = performance.now();

    // Reposition dynamic Huaihai diorama to active Huaihai battle coordinates
    if (node.microFocus === 'huaihai' && node.focusLonLat) {
      const hp = lonLatToWorld(node.focusLonLat[0], node.focusLonLat[1], 0);
      huaihaiGroup.position.set(hp[0], 0.19, hp[2]);
    }

    // 5A. Upright 2.5D Sticker Standees
    (node.standees || []).forEach((s, idx) => {
      const worldPos = lonLatToWorld(s.lon, s.lat, 0.16 + (s.yOffset || 0));
      const g = new T.Group();
      g.position.set(worldPos[0], worldPos[1], worldPos[2]);

      const isLandmark = s.sprite.startsWith('landmark_');
      const isUnit = s.sprite.startsWith('unit_');
      const aspect = isLandmark ? 1.42 : (isUnit ? 1.31 : 0.824);
      const h = (s.scale || 1.85) * (isLandmark ? 0.80 : (isUnit ? 0.82 : 1.08));
      const w = h * aspect;

      const shadowDisc = new T.Mesh(
        new T.CircleGeometry(w * 0.46, 20),
        new T.MeshBasicMaterial({
          color: s.faction === 'red' ? 0x6b1610 : 0x132c4d,
          transparent: true,
          opacity: 0.34,
          depthWrite: false
        })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.02;
      g.add(shadowDisc);

      const cardMat = new T.MeshBasicMaterial({
        map: getSpriteTexture(s.sprite),
        transparent: true,
        alphaTest: 0.15,
        side: T.DoubleSide
      });
      const card = new T.Mesh(new T.PlaneGeometry(w, h), cardMat);
      card.userData.cachedTex = true;
      card.position.y = h * 0.50;
      card.renderOrder = 10;
      g.add(card);

      if (s.label) {
        const plate = createCalloutPlate(s.label, s.faction, s.sprite);
        plate.position.y = h + 0.34;
        plate.userData.baseH = h;
        g.add(plate);
        animatedStandees.push({ group: g, card, plate, baseY: worldPos[1], baseScale: 1.0, phase: idx * 1.15 });
      } else {
        animatedStandees.push({ group: g, card, plate: null, baseY: worldPos[1], baseScale: 1.0, phase: idx * 1.15 });
      }
      actorGroup.add(g);
    });

    // 5B. Vintage Cartographic Tapered 3D Ribbon Arrows (Terrain-Hugging + Cream Halo + Swept Swallowtail Head)
    function createDashRibbonTexture(hexColor, dashed) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 64);
      if (dashed) {
        ctx.fillStyle = hexColor;
        ctx.beginPath();
        ctx.roundRect(14, 10, 152, 44, 16);
        ctx.fill();
      } else {
        // Rich matte military ink with subtle darker edges for crisp cartographic weight
        const grad = ctx.createLinearGradient(0, 0, 0, 64);
        grad.addColorStop(0, 'rgba(32, 22, 18, 0.28)');
        grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.08)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
        grad.addColorStop(0.82, 'rgba(255, 255, 255, 0.05)');
        grad.addColorStop(1, 'rgba(32, 22, 18, 0.28)');
        ctx.fillStyle = hexColor;
        ctx.fillRect(0, 0, 256, 64);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 64);
        // Subtle forward directional chevrons inside the ribbon
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.28)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let cx = 44; cx < 240; cx += 64) {
          ctx.beginPath();
          ctx.moveTo(cx - 12, 16);
          ctx.lineTo(cx + 6, 32);
          ctx.lineTo(cx - 12, 48);
          ctx.stroke();
        }
      }
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.wrapS = T.RepeatWrapping;
      tex.wrapT = T.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      return tex;
    }

    function buildTaperedRibbonGeo(curve, segs, wTail, wHead, yBias, uvRepeatX) {
      const positions = new Float32Array((segs + 1) * 2 * 3);
      const uvs = new Float32Array((segs + 1) * 2 * 2);
      const indices = [];
      const up = new T.Vector3(0, 1, 0);
      const side = new T.Vector3();

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPoint(t);
        const tan = curve.getTangent(t).normalize();
        side.crossVectors(tan, up);
        if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
        else side.normalize();

        const hw = wTail + (wHead - wTail) * Math.pow(t, 0.72);
        const lx = pt.x - side.x * hw;
        const ly = pt.y + yBias;
        const lz = pt.z - side.z * hw;
        const rx = pt.x + side.x * hw;
        const ry = pt.y + yBias;
        const rz = pt.z + side.z * hw;

        const vIdx = i * 2;
        positions[vIdx * 3] = lx;
        positions[vIdx * 3 + 1] = ly;
        positions[vIdx * 3 + 2] = lz;
        positions[(vIdx + 1) * 3] = rx;
        positions[(vIdx + 1) * 3 + 1] = ry;
        positions[(vIdx + 1) * 3 + 2] = rz;

        uvs[vIdx * 2] = t * uvRepeatX;
        uvs[vIdx * 2 + 1] = 0;
        uvs[(vIdx + 1) * 2] = t * uvRepeatX;
        uvs[(vIdx + 1) * 2 + 1] = 1;

        if (i < segs) {
          const a = vIdx, b = vIdx + 1, c = vIdx + 2, d = vIdx + 3;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    function buildSwallowtailHead(headLen, headHalfW, colorHex) {
      const g = new T.Group();
      function makeArrowShape(len, hw) {
        const s = new T.Shape();
        // Shape lies in XY, rotated -PI/2 around X so +Y -> -Z; we align +Z as forward
        s.moveTo(0, len * 0.72);          // sharp tip
        s.lineTo(hw, -len * 0.34);        // right swept wing
        s.lineTo(0, -len * 0.08);         // swallowtail notch
        s.lineTo(-hw, -len * 0.34);       // left swept wing
        s.closePath();
        const geo = new T.ShapeGeometry(s);
        geo.rotateX(-Math.PI / 2);
        return geo;
      }
      const shadowMesh = new T.Mesh(
        makeArrowShape(headLen * 1.15, headHalfW * 1.15),
        new T.MeshBasicMaterial({ color: 0x1a1510, transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide })
      );
      shadowMesh.position.y = -0.055;
      shadowMesh.renderOrder = 6;

      const haloMesh = new T.Mesh(
        makeArrowShape(headLen * 1.24, headHalfW * 1.26),
        new T.MeshBasicMaterial({ color: 0xfaf3e2, transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide })
      );
      haloMesh.position.y = 0.004;
      haloMesh.renderOrder = 8;

      const fillMesh = new T.Mesh(
        makeArrowShape(headLen, headHalfW),
        new T.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.97, depthWrite: false, side: T.DoubleSide })
      );
      fillMesh.position.y = 0.012;
      fillMesh.renderOrder = 9;

      g.add(shadowMesh, haloMesh, fillMesh);
      return g;
    }

    (node.arrows || []).forEach((a, idx) => {
      const p0 = new T.Vector3(...lonLatToWorld(a.from[0], a.from[1], 0.25));
      const p2 = new T.Vector3(...lonLatToWorld(a.to[0], a.to[1], 0.25));
      const chord = p2.clone().sub(p0);
      const len = Math.max(0.5, chord.length());

      // Gentle cartographic sideways bow + low terrain-hugging lift (no towering plastic hoops!)
      const perp = new T.Vector3(-chord.z, 0, chord.x).normalize();
      const bowSign = (idx % 2 === 0 ? 1 : -1);
      const bowAmp = Math.min(1.05, len * 0.12) * bowSign;
      const liftY = Math.min(0.32, 0.08 + len * 0.025);
      const mid = p0.clone().lerp(p2, 0.5).addScaledVector(perp, bowAmp);
      mid.y += liftY;

      const curve = new T.QuadraticBezierCurve3(p0, mid, p2);
      const isRed = a.faction === 'red';
      const colorHex = isRed ? 0xc42d22 : 0x225594;
      const cssColor = isRed ? '#c42d22' : '#225594';

      // Proportional ribbon width so close-ups stay delicate and macro arrows stay bold
      const baseW = T.MathUtils.clamp(len * 0.036, 0.068, 0.145);
      const wTail = baseW * 0.38;
      const wHead = baseW * 0.96;
      const haloPad = Math.max(0.026, baseW * 0.34);
      const segs = 40;
      const uvRepeatX = Math.max(1.5, len * (a.dashed ? 1.35 : 0.72));

      const shadowGeo = buildTaperedRibbonGeo(curve, segs, wTail + haloPad, wHead + haloPad, -0.06, 1);
      const shadowMat = new T.MeshBasicMaterial({ color: 0x1a1510, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
      const shadowMesh = new T.Mesh(shadowGeo, shadowMat);
      shadowMesh.renderOrder = 6;

      const haloGeo = buildTaperedRibbonGeo(curve, segs, wTail + haloPad, wHead + haloPad, 0.0, uvRepeatX);
      const haloMat = new T.MeshBasicMaterial({
        color: 0xfaf3e2,
        map: a.dashed ? createDashRibbonTexture('#faf3e2', true) : null,
        transparent: true,
        opacity: a.dashed ? 0.88 : 0.94,
        depthWrite: false,
        side: T.DoubleSide
      });
      const haloMesh = new T.Mesh(haloGeo, haloMat);
      haloMesh.renderOrder = 7;

      const fillTex = createDashRibbonTexture(cssColor, Boolean(a.dashed));
      const fillGeo = buildTaperedRibbonGeo(curve, segs, wTail, wHead, 0.008, uvRepeatX);
      const fillMat = new T.MeshBasicMaterial({
        map: fillTex,
        transparent: true,
        opacity: a.dashed ? 0.92 : 0.96,
        depthWrite: false,
        side: T.DoubleSide
      });
      const fillMesh = new T.Mesh(fillGeo, fillMat);
      fillMesh.renderOrder = 8;

      const headLen = T.MathUtils.clamp(baseW * 3.1, 0.24, 0.44);
      const headHalfW = T.MathUtils.clamp(baseW * 2.15, 0.16, 0.30);
      const headGroup = buildSwallowtailHead(headLen, headHalfW, colorHex);

      actorGroup.add(shadowMesh, haloMesh, fillMesh, headGroup);

      const totalIndices = fillGeo.index ? fillGeo.index.count : fillGeo.attributes.position.count;
      animatedArrows.push({
        type: 'ribbon',
        shadowGeo, haloGeo, fillGeo, fillTex,
        headGroup, curve, totalIndices,
        dashed: Boolean(a.dashed),
        delay: idx * 150
      });
    });

    // 5C. 3D Troop-Strength Comparison Columns
    (node.bars || []).forEach(bar => {
      const pos = lonLatToWorld(bar.lon, bar.lat, 0.18);
      const colHex = bar.faction === 'red' ? 0xc43025 : 0x265996;
      const g = new T.Group();
      g.position.set(pos[0], pos[1], pos[2]);

      const prism = new T.Mesh(
        new T.BoxGeometry(0.76, bar.height, 0.76),
        new T.MeshStandardMaterial({ color: colHex, roughness: 0.42, metalness: 0.08 })
      );
      prism.position.y = bar.height * 0.5;
      prism.castShadow = true;
      g.add(prism);

      const plate = createCalloutPlate(bar.label, bar.faction);
      plate.position.y = bar.height + 0.35;
      plate.userData.isBarPlate = true;
      g.add(plate);
      actorGroup.add(g);
      animatedStandees.push({ group: g, card: null, plate, baseY: pos[1], baseScale: 0.92, phase: 0 });
    });

    // 5D. Numbered Battle Tokens
    (node.battleTokens || []).forEach(tok => {
      const pos = lonLatToWorld(tok.lon, tok.lat, 0.26);
      const c = document.createElement('canvas');
      c.width = 160; c.height = 160;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#b42b22';
      ctx.strokeStyle = '#fcf8ee';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(80, 80, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 72px Georgia,serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tok.n, 80, 84);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(0.68, 0.68, 1);
      sp.position.set(pos[0], pos[1] + 0.35, pos[2]);
      sp.renderOrder = 15;
      actorGroup.add(sp);
    });

    // 5E. Animated Troop Swarms (March / Encircle / Clash / Defect)
    (node.swarms || []).forEach((sw, swIdx) => {
      const count = sw.count || 16;
      const sc = sw.scale || 0.5;
      const alt = sw.altitude || 0.22;

      function createUnitSprite(spriteName) {
        const mat = new T.SpriteMaterial({
          map: getSpriteTexture(spriteName),
          transparent: true,
          alphaTest: 0.12
        });
        const sp = new T.Sprite(mat);
        sp.userData.cachedTex = true;
        sp.scale.set(sc * 1.25, sc, 1);
        sp.renderOrder = 11;
        actorGroup.add(sp);
        return sp;
      }

      if (sw.type === 'encircle') {
        const cPos = new T.Vector3(...lonLatToWorld(sw.center[0], sw.center[1], alt));
        const units = [];
        for (let i = 0; i < count; i++) {
          const sp = createUnitSprite(sw.sprite || (sw.faction === 'red' ? 'unit_red_infantry' : 'unit_blue_infantry'));
          const angle = (i / count) * Math.PI * 2 + (swIdx * 0.3);
          const jitter = ((i * 73) % 100) / 100 - 0.5;
          units.push({ sp, angle, jitter, phase: i * 0.7 });
        }
        animatedSwarms.push({
          type: 'encircle', center: cPos,
          rFrom: sw.radiusFrom || 1.8, rTo: sw.radiusTo || 0.65,
          units, alt
        });
      } else if (sw.type === 'march') {
        const pts = sw.path.map(p => new T.Vector3(...lonLatToWorld(p[0], p[1], alt)));
        const units = [];
        for (let i = 0; i < count; i++) {
          const sp = createUnitSprite(sw.sprite || (sw.faction === 'red' ? 'unit_red_infantry' : 'unit_blue_infantry'));
          const lateral = (((i * 37) % 100) / 100 - 0.5) * (sw.spread || 0.24);
          let torch = null;
          if (sw.torches && i % 2 === 0) {
            torch = new T.Sprite(new T.SpriteMaterial({ map: fireGlowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
            torch.userData.cachedTex = true;
            torch.scale.set(sc * 0.75, sc * 0.75, 1);
            torch.renderOrder = 12;
            actorGroup.add(torch);
          }
          units.push({ sp, torch, offset: i / count, lateral, phase: i * 0.9 });
        }
        animatedSwarms.push({ type: 'march', pts, units, alt });
      } else if (sw.type === 'clash') {
        const rStart = new T.Vector3(...lonLatToWorld(sw.redFrom[0], sw.redFrom[1], alt));
        const bStart = new T.Vector3(...lonLatToWorld(sw.blueFrom[0], sw.blueFrom[1], alt));
        const mid = new T.Vector3(...lonLatToWorld(sw.center[0], sw.center[1], alt));
        const half = Math.max(4, Math.floor(count / 2));
        const units = [];
        for (let i = 0; i < half; i++) {
          const lat = (i / Math.max(1, half - 1) - 0.5) * 1.1;
          units.push({ sp: createUnitSprite('unit_red_infantry'), side: 'red', lat, phase: i * 0.8 });
          units.push({ sp: createUnitSprite('unit_blue_infantry'), side: 'blue', lat, phase: i * 0.8 + 1.5 });
        }
        animatedSwarms.push({ type: 'clash', rStart, bStart, mid, units, alt });
      } else if (sw.type === 'defect') {
        const pFrom = new T.Vector3(...lonLatToWorld(sw.from[0], sw.from[1], alt));
        const pTo = new T.Vector3(...lonLatToWorld(sw.to[0], sw.to[1], alt));
        const units = [];
        for (let i = 0; i < count; i++) {
          const sp = createUnitSprite('unit_blue_infantry');
          units.push({ sp, offset: i / count, lateral: (((i * 53) % 100) / 100 - 0.5) * 0.25, flipped: false });
        }
        animatedSwarms.push({ type: 'defect', pFrom, pTo, switchAt: sw.switchAt || 0.45, units, alt });
      }
    });

    // 5F. 3D Battle VFX (Artillery Arcs + Explosions + Smoke + Fires + Gunfire + Memorial Stars)
    (node.battleFx || []).forEach(fx => {
      if (fx.type === 'artillery') {
        const p0 = new T.Vector3(...lonLatToWorld(fx.from[0], fx.from[1], 0.32));
        const p2 = new T.Vector3(...lonLatToWorld(fx.to[0], fx.to[1], 0.26));
        const cnt = fx.count || 4;
        for (let i = 0; i < cnt; i++) {
          const jitterX = (((i * 67) % 100) / 100 - 0.5) * 0.55;
          const jitterZ = (((i * 43) % 100) / 100 - 0.5) * 0.55;
          const target = p2.clone().add(new T.Vector3(jitterX, 0, jitterZ));
          const mid = p0.clone().lerp(target, 0.5);
          mid.y += (fx.arch || 1.0) + (i % 3) * 0.22;
          const curve = new T.QuadraticBezierCurve3(p0, mid, target);

          const shell = new T.Sprite(new T.SpriteMaterial({
            map: fireGlowTex, color: fx.faction === 'red' ? 0xffbb55 : 0x88ccff,
            transparent: true, blending: T.AdditiveBlending, depthWrite: false
          }));
          shell.userData.cachedTex = true;
          shell.scale.set(0.32, 0.32, 1);
          shell.renderOrder = 16;

          const blast = new T.Sprite(new T.SpriteMaterial({
            map: fireGlowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0
          }));
          blast.userData.cachedTex = true;
          blast.position.copy(target);
          blast.renderOrder = 16;

          const smoke = new T.Sprite(new T.SpriteMaterial({
            map: smokeGlowTex, transparent: true, depthWrite: false, opacity: 0
          }));
          smoke.userData.cachedTex = true;
          smoke.position.copy(target);
          smoke.renderOrder = 15;

          actorGroup.add(shell, blast, smoke);
          animatedVfx.push({
            type: 'artillery', curve, target, shell, blast, smoke,
            cycleSec: 1.55 + (i % 3) * 0.28,
            phaseOffset: i * 0.42
          });
        }
      } else if (fx.type === 'fire') {
        const pos = new T.Vector3(...lonLatToWorld(fx.lon, fx.lat, 0.28));
        const sc = fx.scale || 0.85;
        const flame = new T.Sprite(new T.SpriteMaterial({
          map: fireGlowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false
        }));
        flame.userData.cachedTex = true;
        flame.position.copy(pos);
        flame.renderOrder = 15;
        const smoke = new T.Sprite(new T.SpriteMaterial({
          map: smokeGlowTex, transparent: true, depthWrite: false
        }));
        smoke.userData.cachedTex = true;
        smoke.position.copy(pos);
        smoke.renderOrder = 14;
        actorGroup.add(flame, smoke);
        animatedVfx.push({ type: 'fire', basePos: pos, flame, smoke, sc, phase: fx.lon * 3.1 });
      } else if (fx.type === 'gunfire') {
        const center = new T.Vector3(...lonLatToWorld(fx.lon, fx.lat, 0.30));
        const rad = fx.radius || 0.8;
        const sparks = [];
        for (let i = 0; i < 8; i++) {
          const sp = new T.Sprite(new T.SpriteMaterial({
            map: fireGlowTex, color: 0xffe49c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0
          }));
          sp.userData.cachedTex = true;
          const a = (i / 8) * Math.PI * 2;
          const r = (0.3 + ((i * 29) % 70) / 100) * rad;
          sp.position.set(center.x + Math.cos(a) * r, center.y + 0.08, center.z + Math.sin(a) * r);
          sp.scale.set(0.26, 0.26, 1);
          sp.renderOrder = 16;
          actorGroup.add(sp);
          sparks.push({ sp, phase: i * 0.37 });
        }
        animatedVfx.push({ type: 'gunfire', sparks });
      } else if (fx.type === 'memorial') {
        const stars = (fx.points || []).map((pt, i) => {
          const p = lonLatToWorld(pt[0], pt[1], 0.42);
          const sp = new T.Sprite(new T.SpriteMaterial({
            map: starGlowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0
          }));
          sp.userData.cachedTex = true;
          sp.position.set(p[0], p[1], p[2]);
          sp.scale.set(1.1, 1.1, 1);
          sp.renderOrder = 17;
          actorGroup.add(sp);
          return { sp, delayMs: i * 160, phase: i * 0.7 };
        });
        animatedVfx.push({ type: 'memorial', stars });
      }
    });

    // 5G. Pop-up Archival Stamps (起义 / 和平解放 / 解放)
    (node.stamps || []).forEach(st => {
      const pos = lonLatToWorld(st.lon, st.lat, 0.78);
      const sp = createStampSprite(st.text, st.faction);
      sp.position.set(pos[0], pos[1], pos[2]);
      sp.scale.set(0.01, 0.01, 1);
      actorGroup.add(sp);
      animatedStamps.push({ sp, delayMs: st.delayMs || 600 });
    });
  }

  // ---------- 6. VIDEO-MATCHED CHRONICLE HUD ----------
  const hudRoot = document.createElement('div');
  hudRoot.id = 'warChronicleHud';
  hudRoot.className = 'war-chronicle-hud';
  hudRoot.innerHTML = `
    <div class="war-calendar" aria-live="polite">
      <div class="war-calendar-year" id="warCalYear">1945</div>
      <div class="war-calendar-body">
        <strong class="war-calendar-cn" id="warCalCn">8月15日</strong>
        <span class="war-calendar-en" id="warCalEn">August 15</span>
      </div>
    </div>
    <div class="war-ribbon" id="warRibbon" hidden></div>
    <aside class="war-campaign-card" id="warCampaignCard" hidden aria-live="polite">
      <div class="war-cc-head">
        <strong id="warCcTitle"></strong>
        <span id="warCcPeriod"></span>
      </div>
      <div class="war-cc-grid">
        <div class="war-cc-col is-red">
          <span class="war-cc-side">人民解放军</span>
          <strong id="warCcPlaStr"></strong>
          <small id="warCcPlaLoss"></small>
        </div>
        <div class="war-cc-col is-blue">
          <span class="war-cc-side">国民党军</span>
          <strong id="warCcKmtStr"></strong>
          <small id="warCcKmtLoss"></small>
        </div>
      </div>
    </aside>
    <div class="war-quote-bar" id="warQuoteBar" hidden>
      <p class="war-quote-cn" id="warQuoteCn"></p>
      <p class="war-quote-en" id="warQuoteEn"></p>
      <span class="war-quote-author" id="warQuoteAuthor"></span>
    </div>
    <div class="war-dock" id="warDock" role="region" aria-label="解放战争时间轴推演控制">
      <div class="war-stage-pills" id="warStagePills" role="group" aria-label="八大战役阶段快捷切换"></div>
      <div class="war-dock-subtitles">
        <div class="war-dock-badge" id="warStatBadge"></div>
        <div class="war-sub-cn" id="warSubCn"></div>
        <div class="war-sub-en" id="warSubEn"></div>
      </div>
      <div class="war-dock-controls">
        <button type="button" class="war-btn" id="warPrevBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter"><path d="M10 3.5 5.5 8 10 12.5"/></svg></span><span class="btn-label">上一步</span></button>
        <button type="button" class="war-btn primary" id="warPlayBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.5 3.2 12.5 8l-8 4.8Z"/></svg></span><span class="btn-label">播放推演</span></button>
        <button type="button" class="war-btn" id="warNextBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter"><path d="M6 3.5 10.5 8 6 12.5"/></svg></span><span class="btn-label">下一步</span></button>
        <button type="button" class="war-btn" id="warReplayBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="square" stroke-linejoin="miter"><path d="M3.2 7.5A4.8 4.8 0 1 1 4.6 11"/><path d="M3.2 3.8v3.7h3.7"/></svg></span><span class="btn-label">重播镜头</span></button>
        <span class="war-progress-text" id="warProgressText">01 / ${nodes.length}</span>
        <div class="war-timeline-dots" id="warTimelineDots" role="group" aria-label="${nodes.length} 个历史节点"></div>
      </div>
    </div>
  `;
  if (embedded) {
    // Showcase a rich iconic campaign node with real 3D arrows, plaques, and unit standees inside the board
    const showcaseIdx = Math.min(nodes.length - 1, Math.max(0, nodes.findIndex(n => (n.arrows || []).length >= 2)));
    try { buildNodeActors(nodes[showcaseIdx]); } catch {}
    return {
      root,
      advance(now, dt) {
        if (reducedMotion?.matches) return;
        const sec = now * 0.001;
        animatedArrows.forEach(item => {
          if (item.tex) item.tex.offset.x = -(sec * 0.55) % 1;
        });
      },
      dispose() {}
    };
  }

  document.body.appendChild(hudRoot);

  const calYear = hudRoot.querySelector('#warCalYear');
  const calCn = hudRoot.querySelector('#warCalCn');
  const calEn = hudRoot.querySelector('#warCalEn');
  const ribbonEl = hudRoot.querySelector('#warRibbon');
  const ccCard = hudRoot.querySelector('#warCampaignCard');
  const ccTitle = hudRoot.querySelector('#warCcTitle');
  const ccPeriod = hudRoot.querySelector('#warCcPeriod');
  const ccPlaStr = hudRoot.querySelector('#warCcPlaStr');
  const ccPlaLoss = hudRoot.querySelector('#warCcPlaLoss');
  const ccKmtStr = hudRoot.querySelector('#warCcKmtStr');
  const ccKmtLoss = hudRoot.querySelector('#warCcKmtLoss');
  const quoteBar = hudRoot.querySelector('#warQuoteBar');
  const quoteCn = hudRoot.querySelector('#warQuoteCn');
  const quoteEn = hudRoot.querySelector('#warQuoteEn');
  const quoteAuthor = hudRoot.querySelector('#warQuoteAuthor');
  const statBadge = hudRoot.querySelector('#warStatBadge');
  const subCn = hudRoot.querySelector('#warSubCn');
  const subEn = hudRoot.querySelector('#warSubEn');
  const progressText = hudRoot.querySelector('#warProgressText');
  const stagePillsWrap = hudRoot.querySelector('#warStagePills');
  const dotsWrap = hudRoot.querySelector('#warTimelineDots');
  const prevBtn = hudRoot.querySelector('#warPrevBtn');
  const playBtn = hudRoot.querySelector('#warPlayBtn');
  const nextBtn = hudRoot.querySelector('#warNextBtn');
  const replayBtn = hudRoot.querySelector('#warReplayBtn');

  const stageButtons = stages.map((st, sIdx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'war-stage-pill';
    b.textContent = `${st.icon} ${st.shortLabel || st.label}`;
    b.title = `${st.label}（${st.meta}）`;
    b.addEventListener('click', () => {
      stopAutoplay();
      const firstIdx = nodes.findIndex(n => n.stageId === st.id);
      if (firstIdx >= 0) goToNode(firstIdx, true);
    });
    stagePillsWrap.appendChild(b);
    return { btn: b, stageId: st.id, stageIndex: sIdx };
  });

  const dotButtons = nodes.map((node, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'war-dot';
    if (node.microFocus) b.classList.add('has-diorama');
    b.title = `${node.year} ${node.dateCn} · ${node.label}`;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => {
      stopAutoplay();
      goToNode(idx, true);
    });
    dotsWrap.appendChild(b);
    return b;
  });

  // ---------- 7. STATE, TERRITORY BLEND & ADAPTIVE AUTOPLAY ----------
  let currentIndex = 0;
  let currentTerrIdx = 0;
  let targetTerrIdx = 0;
  let terrBlend = 1.0;
  let memorialDim = 0.0;
  let isAutoplaying = false;
  let autoplayTimer = null;

  function updateHud(node) {
    calYear.textContent = node.year;
    calCn.textContent = node.dateCn;
    calEn.textContent = node.dateEn;

    if (node.ribbon) {
      ribbonEl.textContent = node.ribbon.text;
      ribbonEl.dataset.faction = node.ribbon.faction;
      ribbonEl.hidden = false;
    } else {
      ribbonEl.hidden = true;
    }

    if (node.campaignCard) {
      ccTitle.textContent = node.campaignCard.title;
      ccPeriod.textContent = node.campaignCard.period;
      ccPlaStr.textContent = `兵力 ${node.campaignCard.plaStrength}`;
      ccPlaLoss.textContent = node.campaignCard.plaLoss;
      ccKmtStr.textContent = `兵力 ${node.campaignCard.kmtStrength}`;
      ccKmtLoss.textContent = node.campaignCard.kmtLoss;
      ccCard.hidden = false;
    } else {
      ccCard.hidden = true;
    }

    if (node.quote) {
      quoteCn.textContent = node.quote.cn;
      quoteEn.textContent = node.quote.en;
      quoteAuthor.textContent = node.quote.author;
      quoteBar.hidden = false;
    } else {
      quoteBar.hidden = true;
    }

    statBadge.textContent = node.statBadge || '';
    statBadge.hidden = !node.statBadge;
    subCn.textContent = node.subtitleCn;
    subEn.textContent = node.subtitleEn;
    progressText.textContent = `${String(node.index + 1).padStart(2, '0')} / ${nodes.length}`;

    stageButtons.forEach(s => {
      s.btn.classList.toggle('is-active', s.stageId === node.stageId);
    });
    dotButtons.forEach((btn, i) => {
      btn.classList.toggle('is-active', i === node.index);
      btn.classList.toggle('is-passed', i < node.index);
    });
    prevBtn.disabled = node.index === 0;
    nextBtn.disabled = node.index === nodes.length - 1;
    // Dynamically lift quote bar above dock so they never collide at any viewport or subtitle length
    requestAnimationFrame(updateQuoteOffset);
  }

  function updateQuoteOffset() {
    const dockEl = hudRoot.querySelector('#warDock');
    if (dockEl) {
      const h = dockEl.getBoundingClientRect().height || 170;
      hudRoot.style.setProperty('--war-quote-bottom', `${Math.round(h + 26)}px`);
    }
  }

  function goToNode(index, moveCameraToNode = true, silent = false) {
    const clamped = Math.max(0, Math.min(nodes.length - 1, index));
    const node = nodes[clamped];
    currentIndex = clamped;

    const safeTerr = Math.max(0, Math.min(territoryTextures.length - 1, node.territoryIndex || 0));
    if (safeTerr !== targetTerrIdx) {
      mapUniforms.uTerrA.value = territoryTextures[targetTerrIdx];
      mapUniforms.uTerrB.value = territoryTextures[safeTerr];
      currentTerrIdx = targetTerrIdx;
      targetTerrIdx = safeTerr;
      terrBlend = reducedMotion.matches ? 1.0 : 0.0;
      mapUniforms.uTerrMix.value = terrBlend;
    }

    buildNodeActors(node);
    updateHud(node);

    global.SPATIAL_SPACE_REGISTRY?.saveSpaceProgress('liberation-war', {
      nodeIndex: clamped,
      label: `${node.year} ${node.dateCn}`
    });

    if (!silent) onNodeChange?.(node);
    if (moveCameraToNode && onFocusNodeCamera) {
      const targetPos = lonLatToWorld(node.focusLonLat[0], node.focusLonLat[1], 0.25);
      onFocusNodeCamera({
        node,
        target: targetPos,
        distance: node.distance || 24,
        microFocus: node.microFocus || null,
        cameraPhases: node.cameraPhases || null
      });
    }
  }

  function setPlayBtnLabel(text) {
    const lbl = playBtn.querySelector('.btn-label');
    if (lbl) lbl.textContent = text;
    else playBtn.textContent = text;
  }

  function stopAutoplay() {
    isAutoplaying = false;
    if (autoplayTimer) {
      clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }
    setPlayBtnLabel('播放推演');
    playBtn.setAttribute('aria-pressed', 'false');
  }

  function scheduleNextAutoplay() {
    if (!isAutoplaying) return;
    const node = nodes[currentIndex];
    const waitMs = (node && node.durationMs) ? node.durationMs : 4600;
    autoplayTimer = setTimeout(() => {
      if (!isAutoplaying) return;
      if (currentIndex >= nodes.length - 1) {
        stopAutoplay();
        return;
      }
      goToNode(currentIndex + 1, true);
      scheduleNextAutoplay();
    }, waitMs);
  }

  function toggleAutoplay() {
    if (isAutoplaying) {
      stopAutoplay();
      return;
    }
    if (currentIndex >= nodes.length - 1) {
      goToNode(0, true);
    } else {
      // Immediately focus camera on current node if user hits play from overview
      goToNode(currentIndex, true);
    }
    isAutoplaying = true;
    setPlayBtnLabel('暂停推演');
    playBtn.setAttribute('aria-pressed', 'true');
    scheduleNextAutoplay();
  }

  prevBtn.addEventListener('click', () => { stopAutoplay(); goToNode(currentIndex - 1, true); });
  nextBtn.addEventListener('click', () => { stopAutoplay(); goToNode(currentIndex + 1, true); });
  playBtn.addEventListener('click', toggleAutoplay);
  replayBtn.addEventListener('click', () => { stopAutoplay(); goToNode(currentIndex, true); });

  // ---------- 8. PER-FRAME 3D ANIMATION & THEME / LAYOUT SYNC ----------
  function applyTheme(styleName) {
    const isDark = styleName === 'dark' || styleName === 'neon';
    mapUniforms.uDarkMode.value = isDark ? 1.0 : 0.0;
    const oceanHex = isDark ? 0x1b2b29 : 0x334843;
    oceanSkirtMat.color.setHex(oceanHex);
    scene.background.setHex(oceanHex);
    scene.fog.color.setHex(oceanHex);
  }

  function advance(now, dt) {
    const reduce = reducedMotion.matches;
    const tSec = now * 0.001;
    const elapsed = now - nodeEnterTime;
    const activeNode = nodes[currentIndex];

    // Territory shader smooth crossfade
    if (terrBlend < 1.0) {
      terrBlend = reduce ? 1.0 : Math.min(1.0, terrBlend + dt * 1.45);
      mapUniforms.uTerrMix.value = terrBlend * terrBlend * (3 - 2 * terrBlend);
    }

    // Memorial dim transition for node 34 (1949.09.30)
    const isMemorial = Boolean(activeNode.battleFx && activeNode.battleFx.some(f => f.type === 'memorial'));
    const targetMem = isMemorial ? 1.0 : 0.0;
    memorialDim += (targetMem - memorialDim) * (reduce ? 1.0 : Math.min(1.0, dt * 3.0));
    mapUniforms.uMemorialDim.value = memorialDim;

    // Micro-scale 3D dioramas smooth opacity fade
    const lerpRate = reduce ? 1.0 : Math.min(1.0, dt * 4.4);
    Object.keys(microOpacities).forEach(key => {
      const tgt = activeNode.microFocus === key ? 1.0 : 0.0;
      microOpacities[key] += (tgt - microOpacities[key]) * lerpRate;
    });

    shaanbeiMat.opacity = microOpacities.shaanbei * 0.94;
    shaanbeiMesh.visible = microOpacities.shaanbei > 0.02;

    mlgMat.opacity = microOpacities.menglianggu * 0.98;
    mlgMat.displacementScale = 0.25 + microOpacities.menglianggu * 0.65;
    mengliangguGroup.visible = microOpacities.menglianggu > 0.02;
    mlgInnerRing.material.opacity = microOpacities.menglianggu;
    mlgOuterRing.material.opacity = microOpacities.menglianggu * 0.88;

    setGroupOpacity(sjzGroup, microOpacities.shijiazhuang);
    setGroupOpacity(jinanGroup, microOpacities.jinan);
    setGroupOpacity(jinzhouGroup, microOpacities.jinzhou);
    setGroupOpacity(huaihaiGroup, microOpacities.huaihai);
    setGroupOpacity(tianjinGroup, microOpacities.tianjin);
    setGroupOpacity(beipingGroup, microOpacities.beiping);
    setGroupOpacity(yangtzeGroup, microOpacities.yangtze);
    setGroupOpacity(tiananmenGroup, microOpacities.tiananmen);

    // Tiananmen 22.5m flagpole hoisting animation!
    if (tiananmenGroup.visible) {
      const hoistProg = reduce ? 1.0 : Math.min(1.0, Math.max(0.0, (elapsed - 600) / 3600));
      const easedHoist = 1 - Math.pow(1 - hoistProg, 2.5);
      prcFlagMesh.position.y = 0.34 + easedHoist * 1.12;
      prcFlagMesh.rotation.y = reduce ? 0 : Math.sin(tSec * 4.2) * 0.14;
    }

    // Standees face camera & scale callout plates cleanly
    animatedStandees.forEach(item => {
      if (item.card) {
        const lookYaw = Math.atan2(camera.position.x - item.group.position.x, camera.position.z - item.group.position.z);
        item.card.rotation.y = lookYaw;
        item.group.position.y = reduce ? item.baseY : item.baseY + Math.sin(tSec * 2.4 + item.phase) * 0.025;
      }
      if (item.plate) {
        const dToCam = camera.position.distanceTo(item.group.position);
        const sFactor = T.MathUtils.clamp(dToCam / 31.0, 0.28, 1.05) * (item.baseScale || 1.0);
        if (item.plate.userData.hasPortrait) {
          item.plate.scale.set(2.75 * sFactor, 0.59 * sFactor, 1);
        } else {
          item.plate.scale.set(2.35 * sFactor, 0.44 * sFactor, 1);
        }
      }
    });

    // Dynamic 3D cartographic ribbon arrow growth & subtle chevron flow
    animatedArrows.forEach(item => {
      const prog = reduce ? 1.0 : Math.max(0.0, Math.min(1.0, (elapsed - item.delay) / 880));
      const eased = 1 - Math.pow(1 - prog, 3);
      if (item.type === 'ribbon') {
        const drawCount = Math.max(6, Math.floor((item.totalIndices * eased) / 6) * 6);
        item.shadowGeo.setDrawRange(0, drawCount);
        item.haloGeo.setDrawRange(0, drawCount);
        item.fillGeo.setDrawRange(0, drawCount);
        if (!reduce && item.fillTex) {
          item.fillTex.offset.x = -(tSec * (item.dashed ? 0.55 : 0.35)) % 1.0;
        }
        const tipT = Math.max(0.03, eased);
        const pt = item.curve.getPoint(tipT);
        const tan = item.curve.getTangent(tipT);
        const yaw = Math.atan2(-tan.x, -tan.z);
        item.headGroup.position.copy(pt);
        item.headGroup.rotation.set(0, yaw, 0);
        item.headGroup.visible = eased > 0.08;
      }
    });

    // Animated Troop Swarms
    animatedSwarms.forEach(sw => {
      if (sw.type === 'encircle') {
        const contract = reduce ? 0.72 : Math.min(1.0, elapsed / 4600);
        const eased = 1 - Math.pow(1 - contract, 2.2);
        const rNow = sw.rFrom + (sw.rTo - sw.rFrom) * eased;
        sw.units.forEach(u => {
          const ang = u.angle + (reduce ? 0 : Math.sin(tSec * 0.9 + u.phase) * 0.06);
          const rad = rNow + u.jitter * 0.22;
          const bob = reduce ? 0 : Math.abs(Math.sin(tSec * 6.5 + u.phase)) * 0.045;
          u.sp.position.set(
            sw.center.x + Math.cos(ang) * rad,
            sw.alt + bob,
            sw.center.z + Math.sin(ang) * rad * 0.85
          );
        });
      } else if (sw.type === 'march') {
        const speed = 0.16;
        sw.units.forEach(u => {
          const prog = reduce ? u.offset : ((u.offset + tSec * speed) % 1.0);
          const pos = samplePolyline(sw.pts, prog);
          const bob = reduce ? 0 : Math.abs(Math.sin(tSec * 7.2 + u.phase)) * 0.04;
          u.sp.position.set(pos.x + u.lateral, sw.alt + bob, pos.z + u.lateral * 0.6);
          if (u.torch) {
            const flick = reduce ? 0.85 : 0.72 + Math.sin(tSec * 14 + u.phase) * 0.25;
            u.torch.position.set(u.sp.position.x, u.sp.position.y + 0.16, u.sp.position.z);
            u.torch.material.opacity = flick;
          }
        });
      } else if (sw.type === 'clash') {
        sw.units.forEach(u => {
          const surge = reduce ? 0.55 : 0.55 + Math.sin(tSec * 3.4 + u.phase) * 0.28;
          const base = u.side === 'red' ? sw.rStart : sw.bStart;
          const pos = base.clone().lerp(sw.mid, surge);
          const bob = reduce ? 0 : Math.abs(Math.sin(tSec * 8 + u.phase)) * 0.04;
          u.sp.position.set(pos.x + u.lat * 0.42, sw.alt + bob, pos.z + u.lat * 0.55);
        });
      } else if (sw.type === 'defect') {
        const globalProg = reduce ? 0.85 : Math.min(1.0, elapsed / 3800);
        sw.units.forEach(u => {
          const p = Math.min(1.0, globalProg * 0.7 + u.offset * 0.35);
          const pos = sw.pFrom.clone().lerp(sw.pTo, p);
          u.sp.position.set(pos.x + u.lateral, sw.alt + (reduce ? 0 : Math.abs(Math.sin(tSec * 7 + u.offset * 10)) * 0.04), pos.z);
          if (!u.flipped && p >= sw.switchAt) {
            u.flipped = true;
            u.sp.material.map = getSpriteTexture('unit_red_infantry');
            u.sp.material.needsUpdate = true;
          }
        });
      }
    });

    // Animated Combat VFX (Artillery + Fire + Gunfire + Memorial Stars)
    animatedVfx.forEach(fx => {
      if (fx.type === 'artillery') {
        if (reduce) {
          fx.shell.visible = false;
          fx.blast.material.opacity = 0;
          fx.smoke.material.opacity = 0.32;
          fx.smoke.position.set(fx.target.x, fx.target.y + 0.25, fx.target.z);
          fx.smoke.scale.set(0.65, 0.65, 1);
          return;
        }
        const phase = ((tSec + fx.phaseOffset) % fx.cycleSec) / fx.cycleSec;
        if (phase < 0.62) {
          const flightT = phase / 0.62;
          const pt = fx.curve.getPoint(flightT);
          fx.shell.visible = true;
          fx.shell.position.copy(pt);
          fx.blast.material.opacity = 0;
          fx.smoke.material.opacity = Math.max(0, 0.45 * (1 - flightT * 1.6));
          fx.smoke.position.y = fx.target.y + 0.35 + flightT * 0.5;
        } else {
          const impactT = (phase - 0.62) / 0.38;
          fx.shell.visible = false;
          const flash = Math.sin(impactT * Math.PI);
          fx.blast.material.opacity = flash * 0.95;
          const bScale = 0.25 + impactT * 0.95;
          fx.blast.scale.set(bScale, bScale, 1);
          fx.smoke.material.opacity = Math.sin(impactT * Math.PI) * 0.72;
          const sScale = 0.35 + impactT * 0.9;
          fx.smoke.scale.set(sScale, sScale, 1);
          fx.smoke.position.set(fx.target.x, fx.target.y + 0.1 + impactT * 0.55, fx.target.z);
        }
      } else if (fx.type === 'fire') {
        const flick = reduce ? 0.85 : 0.72 + Math.sin(tSec * 12 + fx.phase) * 0.24;
        fx.flame.material.opacity = flick;
        fx.flame.scale.set(fx.sc * flick, fx.sc * (0.9 + flick * 0.25), 1);
        const rise = reduce ? 0.4 : (tSec * 0.45 + fx.phase) % 1.0;
        fx.smoke.position.set(fx.basePos.x, fx.basePos.y + 0.15 + rise * 0.85, fx.basePos.z);
        fx.smoke.scale.set(fx.sc * (0.55 + rise * 0.7), fx.sc * (0.55 + rise * 0.7), 1);
        fx.smoke.material.opacity = (1 - rise) * 0.52;
      } else if (fx.type === 'gunfire') {
        fx.sparks.forEach(s => {
          if (reduce) { s.sp.material.opacity = 0; return; }
          const v = Math.sin(tSec * 19 + s.phase * 11);
          s.sp.material.opacity = v > 0.65 ? (v - 0.65) * 2.8 : 0;
        });
      } else if (fx.type === 'memorial') {
        fx.stars.forEach(s => {
          const prog = reduce ? 1.0 : Math.min(1.0, Math.max(0.0, (elapsed - s.delayMs) / 700));
          const pulse = reduce ? 1.0 : 0.88 + Math.sin(tSec * 2.8 + s.phase) * 0.16;
          s.sp.material.opacity = prog * 0.96;
          const sc = (0.75 + prog * 0.65) * pulse;
          s.sp.scale.set(sc, sc, 1);
        });
      }
    });

    // Pop-up Archival Stamps
    animatedStamps.forEach(st => {
      const prog = reduce ? 1.0 : Math.min(1.0, Math.max(0.0, (elapsed - st.delayMs) / 360));
      const bounce = prog < 1.0 ? (1 - Math.pow(1 - prog, 3)) * 1.08 : 1.0;
      const dToCam = camera.position.distanceTo(st.sp.position);
      const sFactor = T.MathUtils.clamp(dToCam / 28.0, 0.34, 1.05);
      st.sp.scale.set(2.35 * sFactor * bounce, 0.55 * sFactor * bounce, 1);
      st.sp.visible = prog > 0.02;
    });

    // Distance-aware city labels
    const camDist = camera.position.distanceTo(new T.Vector3(0, 0, 0));
    const scaleBias = T.MathUtils.clamp(camDist / 48, 0.42, 1.15);
    labelSprites.forEach(sp => {
      const isMinor = sp.userData.tier === 'minor' || sp.userData.tier === 'city';
      sp.visible = !isMinor || camDist < 54;
      if (sp.userData.tier === 'country') {
        sp.scale.set(4.6 * scaleBias, 1.7 * scaleBias, 1);
      }
    });
  }

  function syncLayout(leftInset, rightInset, mode) {
    const immersive = mode === 'immersive';
    const toolbarEl = document.getElementById('courseToolbar');
    const viewToolsEl = document.getElementById('courseViewTools');
    const topClear = Math.max(
      immersive ? 16 : (toolbarEl ? toolbarEl.getBoundingClientRect().bottom : 62),
      viewToolsEl ? viewToolsEl.getBoundingClientRect().bottom : 62
    ) + 12;
    const calLeft = Math.max(leftInset + 14, 16);
    hudRoot.style.setProperty('--war-top-clear', `${Math.round(topClear)}px`);
    hudRoot.style.setProperty('--war-cal-left', `${Math.round(calLeft)}px`);
    hudRoot.style.setProperty('--war-dock-left', `${Math.round(calLeft)}px`);
    hudRoot.style.setProperty('--war-dock-right', `${Math.round(Math.max(rightInset + 14, 18))}px`);
    if (!ribbonEl.hidden) {
      const calWidth = hudRoot.querySelector('.war-calendar')?.offsetWidth || 132;
      const minCenter = calLeft + calWidth + 16 + ribbonEl.offsetWidth / 2;
      const availRight = global.innerWidth - Math.max(rightInset + 16, 18) - ribbonEl.offsetWidth / 2;
      const idealCenter = global.innerWidth / 2;
      const safeCenter = Math.min(availRight, Math.max(idealCenter, minCenter));
      ribbonEl.style.left = `${Math.round(safeCenter)}px`;
    }
    updateQuoteOffset();
  }

  // Initialize node 0 silently during construction
  goToNode(0, false, true);

  return {
    root,
    nodes,
    getCurrentNode: () => nodes[currentIndex],
    getCurrentIndex: () => currentIndex,
    goToNode,
    goToNodeById(id, moveCam = true) {
      const idx = nodes.findIndex(n => n.id === id);
      if (idx >= 0) { stopAutoplay(); goToNode(idx, moveCam); }
    },
    goToStage(stageId, moveCam = true) {
      const idx = nodes.findIndex(n => n.stageId === stageId);
      if (idx >= 0) { stopAutoplay(); goToNode(idx, moveCam); }
    },
    applyTheme,
    advance,
    syncLayout,
    stopAutoplay
  };
}

global.createLiberationWarSpace = createLiberationWarSpace;
global.createMapSandboxEngine = createLiberationWarSpace;
})(window);
