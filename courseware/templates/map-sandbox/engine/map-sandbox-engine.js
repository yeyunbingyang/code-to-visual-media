/* Spatial Canvas Engine · Liberation War (1945-1948) 3D China Puzzle Map Engine */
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
  onFocusNodeCamera
}) {
  const DATA = data || global.LIBERATION_WAR_DATA;
  if (!DATA) return null;

  const T = THREE;
  const { bounds, lonLatToWorld, nodes, labels } = DATA;
  const ROOT_ASSET = assetBase;

  const root = new T.Group();
  root.name = '解放战争三维中国拼图沙盘';
  scene.add(root);

  const loader = new T.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);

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
  root.add(oceanSkirt);

  // ---------- 2. FULL CHINA + EAST ASIA 3D JIGSAW RELIEF MAP ----------
  const baseTex = loadTex('maps/east_asia_base.webp');
  const chinaMaskTex = loadTex('maps/china_land_mask.png', { linear: true });
  const overlayTex = loadTex('maps/rivers_railways_overlay.png');
  const jigsawAoTex = loadTex('textures/jigsaw_ao.png', { linear: true, repeat: [11, 7.6] });
  const jigsawNormTex = loadTex('textures/jigsaw_normal.png', { linear: true, repeat: [11, 7.6] });
  const macroHeightTex = loadTex('dem/china_height.png', { linear: true });

  const territoryTextures = [];
  for (let i = 0; i < 8; i++) {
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
      uniform vec3 uOceanColor;
      varying vec2 vUv;
      varying float vElev;

      void main() {
        vec3 baseCol = texture2D(uBaseMap, vUv).rgb;
        float china = texture2D(uChinaMask, vUv).r;
        vec3 tA = texture2D(uTerrA, vUv).rgb;
        vec3 tB = texture2D(uTerrB, vUv).rgb;
        vec3 terr = mix(tA, tB, uTerrMix);

        // Authentic @Redinho vintage war-map palette multiplied over SRTM hillshade
        vec3 colRed = vec3(0.84, 0.24, 0.17);
        vec3 colNeutral = vec3(0.70, 0.61, 0.48);
        vec3 colBlue = vec3(0.16, 0.39, 0.68);

        float sumT = max(0.0001, terr.r + terr.g + terr.b);
        vec3 tint = (terr.r * colRed + terr.g * colNeutral + terr.b * colBlue) / sumT;
        float shadeLuma = dot(baseCol, vec3(0.299, 0.587, 0.114));
        // Preserve SRTM mountain hillshade richness beneath red/blue ink
        vec3 chinaColored = tint * (0.54 + 0.68 * shadeLuma);

        // Subtle darkened ink frontline border where Red territory meets Blue/Neutral
        float frontEdge = smoothstep(0.18, 0.48, terr.r * (1.0 - terr.r) * 4.0);
        chinaColored = mix(chinaColored, chinaColored * 0.62, frontEdge * 0.48);

        vec3 color = mix(baseCol, chinaColored, smoothstep(0.15, 0.72, china));

        // Curved interlocking jigsaw puzzle bevel seams across China
        vec2 jUv = fract(vUv * uJigsawRepeat);
        float ao = texture2D(uJigsawAO, jUv).r;
        vec3 jNorm = texture2D(uJigsawNorm, jUv).rgb * 2.0 - 1.0;
        vec3 lightDir = normalize(vec3(-0.55, 0.65, 0.52));
        float bevel = clamp(dot(normalize(jNorm), lightDir), 0.66, 1.28);
        float jigsawFactor = mix(1.0, ao * bevel, china * 0.88);
        color *= jigsawFactor;

        // Subtle continental ridge sunlit boost
        color *= (0.97 + vElev * 0.12);

        // Crisp rivers, lakes & alternating black/cream 1945-1948 railways
        vec4 over = texture2D(uOverlay, vUv);
        color = mix(color, over.rgb, over.a * 0.94);

        // Smooth edge feather into surrounding infinite vintage ocean (zero hard box crop!)
        float edgeX = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.955, vUv.x);
        float edgeY = smoothstep(0.0, 0.055, vUv.y) * smoothstep(1.0, 0.945, vUv.y);
        float edgeBlend = edgeX * edgeY;
        vec3 finalOcean = mix(uOceanColor, uOceanColor * 0.55, uDarkMode);
        color = mix(color, color * 0.78, uDarkMode * 0.45);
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

  // ---------- 3. TRUE-3D MICRO-SCALE DEM & FORTRESS OVERLAYS ----------
  function rectSpanWorld(lon0, lat0, lon1, lat1) {
    const p0 = lonLatToWorld(lon0, lat1, 0); // NW
    const p1 = lonLatToWorld(lon1, lat0, 0); // SE
    return {
      cx: (p0[0] + p1[0]) * 0.5,
      cz: (p0[2] + p1[2]) * 0.5,
      w: Math.abs(p1[0] - p0[0]),
      d: Math.abs(p1[2] - p0[2])
    };
  }

  // 3A. Shaanbei Loess Plateau SRTM Gullies (108.4-111.4E, 35.9-37.5N)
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

  // 3B. Menglianggu True SRTM 3D Multi-Peak Granite Mountain (118.14-118.35E, 35.47-35.64N)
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

  // Encirclement rings (inner tight red ring + outer dashed blocking arc)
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
  const mlgInnerRing = makeRingLine(1.22, 0.98, 0.36, 0xc83226, false);
  const mlgOuterRing = makeRingLine(1.95, 1.58, 0.22, 0xd84c3d, true);
  mengliangguGroup.add(mlgInnerRing, mlgOuterRing);

  // 3C. Shijiazhuang Concentric Double-Trench 3D Fortress (114.51E, 38.04N)
  const sjzCenter = lonLatToWorld(114.51, 38.04, 0);
  const sjzGroup = new T.Group();
  sjzGroup.position.set(sjzCenter[0], 0.19, sjzCenter[2]);
  root.add(sjzGroup);

  const sjzGroundMat = new T.MeshStandardMaterial({
    map: loadTex('dem/shijiazhuang_siege.webp'),
    roughness: 0.9,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const sjzGround = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), sjzGroundMat);
  sjzGround.rotation.x = -Math.PI / 2;
  sjzGroup.add(sjzGround);

  // 3D Outer & Inner Trench Rim Toruses + Ring of Concrete Bunkers + Station & Stone Bridge Standees
  const trenchMat = new T.MeshStandardMaterial({ color: 0x2c221d, roughness: 0.92, transparent: true, opacity: 0.0 });
  const outerTrench = new T.Mesh(new T.TorusGeometry(1.48, 0.045, 8, 56), trenchMat);
  outerTrench.rotation.x = Math.PI / 2;
  outerTrench.position.y = 0.03;
  const innerTrench = new T.Mesh(new T.TorusGeometry(0.86, 0.04, 8, 48), trenchMat);
  innerTrench.rotation.x = Math.PI / 2;
  innerTrench.position.y = 0.035;
  sjzGroup.add(outerTrench, innerTrench);

  const bunkerGeo = new T.CylinderGeometry(0.085, 0.125, 0.11, 8);
  const bunkerSlitGeo = new T.CylinderGeometry(0.088, 0.088, 0.025, 8);
  const bunkerCapGeo = new T.CylinderGeometry(0.06, 0.095, 0.04, 8);
  const bunkerMat = new T.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.82, transparent: true, opacity: 0.0 });
  const bunkerSlitMat = new T.MeshStandardMaterial({ color: 0x26201b, roughness: 0.9, transparent: true, opacity: 0.0 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bx = Math.cos(a) * 1.18;
    const bz = Math.sin(a) * 1.18;
    const b = new T.Mesh(bunkerGeo, bunkerMat);
    b.position.set(bx, 0.055, bz);
    const slit = new T.Mesh(bunkerSlitGeo, bunkerSlitMat);
    slit.position.set(bx, 0.095, bz);
    const cap = new T.Mesh(bunkerCapGeo, bunkerMat);
    cap.position.set(bx, 0.125, bz);
    sjzGroup.add(b, slit, cap);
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
  const sjzStation = makeFlatStandee('landmark_shijiazhuang_station', 1.18, 0.78, -0.05, 0.05, -0.22);
  const sjzBridge = makeFlatStandee('landmark_shijiazhuang_bridge', 1.04, 0.68, 0.08, 0.05, 0.30);
  sjzGroup.add(sjzStation, sjzBridge);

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
    // Add tiny capital/city marker dot on ground for cities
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

  // ---------- 5. DYNAMIC PER-NODE 3D ACTORS (STANDEES, ARROWS, BARS, TOKENS) ----------
  const actorGroup = new T.Group();
  actorGroup.name = '战局三维棋子与锋矢';
  root.add(actorGroup);

  const spriteCache = new Map();
  function getSpriteTexture(name) {
    if (!spriteCache.has(name)) {
      spriteCache.set(name, loadTex(`sprites/${name}.webp`));
    }
    return spriteCache.get(name);
  }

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
      // Warm antique archival card with faction border & subtle inner rule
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
        if (portraitImg) {
          ctx.drawImage(portraitImg, px, py, pSize, pSize);
        } else {
          ctx.fillStyle = '#ece2cc';
          ctx.fillRect(px, py, pSize, pSize);
        }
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
      loadPortraitImage(spriteName, img => {
        drawPlaque(img);
        tex.needsUpdate = true;
      });
    }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.userData.hasPortrait = hasPortrait;
    sp.scale.set(hasPortrait ? 2.75 : 2.35, hasPortrait ? 0.59 : 0.44, 1);
    sp.renderOrder = 14;
    return sp;
  }

  let animatedStandees = [];
  let animatedArrows = [];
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
  }

  function buildNodeActors(node) {
    clearActorGroup();
    nodeEnterTime = performance.now();

    // 5A. Upright 2.5D Sticker Standees with Contact Shadow Discs
    (node.standees || []).forEach((s, idx) => {
      const worldPos = lonLatToWorld(s.lon, s.lat, 0.16 + (s.yOffset || 0));
      const g = new T.Group();
      g.position.set(worldPos[0], worldPos[1], worldPos[2]);

      const isLandmark = s.sprite.startsWith('landmark_');
      const isUnit = s.sprite.startsWith('unit_');
      const aspect = isLandmark ? 1.42 : (isUnit ? 1.31 : 0.824);
      const h = (s.scale || 1.85) * (isLandmark ? 0.80 : (isUnit ? 0.82 : 1.08));
      const w = h * aspect;

      // Ground contact shadow + faction ring base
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

      // Upright standee card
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

    // 5B. 3D Arched Strategic Arrows (TubeGeometry + 3D Cone Arrowhead)
    (node.arrows || []).forEach((a, idx) => {
      const p0 = new T.Vector3(...lonLatToWorld(a.from[0], a.from[1], 0.28));
      const p2 = new T.Vector3(...lonLatToWorld(a.to[0], a.to[1], 0.28));
      const mid = p0.clone().lerp(p2, 0.5);
      mid.y += a.arch || 1.1;
      const curve = new T.QuadraticBezierCurve3(p0, mid, p2);
      const colorHex = a.faction === 'red' ? 0xc43025 : 0x265996;

      if (a.dashed) {
        const pts = curve.getPoints(44);
        const geo = new T.BufferGeometry().setFromPoints(pts);
        const line = new T.Line(
          geo,
          new T.LineDashedMaterial({ color: colorHex, dashSize: 0.35, gapSize: 0.22 })
        );
        line.computeLineDistances();
        actorGroup.add(line);
        animatedArrows.push({ type: 'line', line, curve, totalCount: pts.length, delay: idx * 180 });
      } else {
        const tubeGeo = new T.TubeGeometry(curve, 36, 0.085, 8, false);
        const tubeMat = new T.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.22,
          roughness: 0.45
        });
        const tube = new T.Mesh(tubeGeo, tubeMat);
        tube.castShadow = true;
        actorGroup.add(tube);

        const head = new T.Mesh(new T.ConeGeometry(0.24, 0.56, 12), tubeMat);
        const endTan = curve.getTangent(1).normalize();
        head.position.copy(p2);
        head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), endTan);
        actorGroup.add(head);

        const totalIndices = tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count;
        animatedArrows.push({ type: 'tube', tube, tubeGeo, head, curve, totalIndices, delay: idx * 180 });
      }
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

    // 5D. Numbered Battle Tokens (e.g. Central Jiangsu 1-7)
    (node.battleTokens || []).forEach(tok => {
      const pos = lonLatToWorld(tok.lon, tok.lat, 0.26);
      const c = document.createElement('canvas');
      c.width = 160; c.height = 160;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#b42b22';
      ctx.strokeStyle = '#fcf8ee';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(80, 80, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 72px Georgia,serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tok.n, 80, 84);

      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(0.68, 0.68, 1);
      sp.position.set(pos[0], pos[1] + 0.35, pos[2]);
      sp.renderOrder = 15;
      actorGroup.add(sp);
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
    <div class="war-quote-bar" id="warQuoteBar" hidden>
      <p class="war-quote-cn" id="warQuoteCn"></p>
      <p class="war-quote-en" id="warQuoteEn"></p>
      <span class="war-quote-author" id="warQuoteAuthor"></span>
    </div>
    <div class="war-dock" id="warDock" role="region" aria-label="解放战争时间轴推演控制">
      <div class="war-dock-subtitles">
        <div class="war-dock-badge" id="warStatBadge"></div>
        <div class="war-sub-cn" id="warSubCn"></div>
        <div class="war-sub-en" id="warSubEn"></div>
      </div>
      <div class="war-dock-controls">
        <button type="button" class="war-btn" id="warPrevBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter"><path d="M10 3.5 5.5 8 10 12.5"/></svg></span><span class="btn-label">上一步</span></button>
        <button type="button" class="war-btn primary" id="warPlayBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.5 3.2 12.5 8l-8 4.8Z"/></svg></span><span class="btn-label">播放推演</span></button>
        <button type="button" class="war-btn" id="warNextBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter"><path d="M6 3.5 10.5 8 6 12.5"/></svg></span><span class="btn-label">下一步</span></button>
        <button type="button" class="war-btn" id="warReplayBtn"><span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="square" stroke-linejoin="miter"><path d="M3.2 7.5A4.8 4.8 0 1 1 4.6 11"/><path d="M3.2 3.8v3.7h3.7"/></svg></span><span class="btn-label">重播</span></button>
        <span class="war-progress-text" id="warProgressText">01 / 16</span>
        <div class="war-timeline-dots" id="warTimelineDots" role="group" aria-label="16 个历史节点"></div>
      </div>
    </div>
  `;
  document.body.appendChild(hudRoot);

  const calYear = hudRoot.querySelector('#warCalYear');
  const calCn = hudRoot.querySelector('#warCalCn');
  const calEn = hudRoot.querySelector('#warCalEn');
  const ribbonEl = hudRoot.querySelector('#warRibbon');
  const quoteBar = hudRoot.querySelector('#warQuoteBar');
  const quoteCn = hudRoot.querySelector('#warQuoteCn');
  const quoteEn = hudRoot.querySelector('#warQuoteEn');
  const quoteAuthor = hudRoot.querySelector('#warQuoteAuthor');
  const statBadge = hudRoot.querySelector('#warStatBadge');
  const subCn = hudRoot.querySelector('#warSubCn');
  const subEn = hudRoot.querySelector('#warSubEn');
  const progressText = hudRoot.querySelector('#warProgressText');
  const dotsWrap = hudRoot.querySelector('#warTimelineDots');
  const prevBtn = hudRoot.querySelector('#warPrevBtn');
  const playBtn = hudRoot.querySelector('#warPlayBtn');
  const nextBtn = hudRoot.querySelector('#warNextBtn');
  const replayBtn = hudRoot.querySelector('#warReplayBtn');

  const dotButtons = nodes.map((node, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'war-dot';
    b.title = `${node.year} ${node.dateCn} · ${node.label}`;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => {
      stopAutoplay();
      goToNode(idx, true);
    });
    dotsWrap.appendChild(b);
    return b;
  });

  // ---------- 7. STATE, TERRITORY BLEND & AUTOPLAY ----------
  let currentIndex = 0;
  let currentTerrIdx = 0;
  let targetTerrIdx = 0;
  let terrBlend = 1.0;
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

    dotButtons.forEach((btn, i) => {
      btn.classList.toggle('is-active', i === node.index);
      btn.classList.toggle('is-passed', i < node.index);
    });
    prevBtn.disabled = node.index === 0;
    nextBtn.disabled = node.index === nodes.length - 1;
  }

  function goToNode(index, moveCameraToNode = true, silent = false) {
    const clamped = Math.max(0, Math.min(nodes.length - 1, index));
    const node = nodes[clamped];
    currentIndex = clamped;

    // Trigger smooth territory transition in GPU shader
    if (node.territoryIndex !== targetTerrIdx) {
      mapUniforms.uTerrA.value = territoryTextures[targetTerrIdx];
      mapUniforms.uTerrB.value = territoryTextures[node.territoryIndex];
      currentTerrIdx = targetTerrIdx;
      targetTerrIdx = node.territoryIndex;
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
      onFocusNodeCamera(targetPos, node.distance, node.microFocus);
    }
  }

  function setPlayBtnLabel(text) {
    const lbl = playBtn.querySelector('.btn-label');
    if (lbl) lbl.textContent = text;
    else playBtn.textContent = text;
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    setPlayBtnLabel('播放推演');
    playBtn.setAttribute('aria-pressed', 'false');
  }

  function toggleAutoplay() {
    if (autoplayTimer) {
      stopAutoplay();
      return;
    }
    if (currentIndex >= nodes.length - 1) {
      goToNode(0, true);
    }
    setPlayBtnLabel('暂停推演');
    playBtn.setAttribute('aria-pressed', 'true');
    autoplayTimer = setInterval(() => {
      if (currentIndex >= nodes.length - 1) {
        stopAutoplay();
        return;
      }
      goToNode(currentIndex + 1, true);
    }, 3600);
  }

  prevBtn.addEventListener('click', () => { stopAutoplay(); goToNode(currentIndex - 1, true); });
  nextBtn.addEventListener('click', () => { stopAutoplay(); goToNode(currentIndex + 1, true); });
  playBtn.addEventListener('click', toggleAutoplay);
  replayBtn.addEventListener('click', () => { stopAutoplay(); goToNode(currentIndex, true); });

  // ---------- 8. PER-FRAME 3D ANIMATION & THEME / LAYOUT SYNC ----------
  let sbOpacity = 0;
  let mlgOpacity = 0;
  let sjzOpacity = 0;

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

    // Territory shader smooth crossfade
    if (terrBlend < 1.0) {
      terrBlend = reduce ? 1.0 : Math.min(1.0, terrBlend + dt * 1.45);
      mapUniforms.uTerrMix.value = terrBlend * terrBlend * (3 - 2 * terrBlend);
    }

    // Smoothly elevate & reveal micro-scale SRTM DEM / Fortress layers for their active battles
    const activeNode = nodes[currentIndex];
    const targetSb = activeNode.microFocus === 'shaanbei' ? 0.94 : 0.0;
    const targetMlg = activeNode.microFocus === 'menglianggu' ? 0.98 : 0.0;
    const targetSjz = activeNode.microFocus === 'shijiazhuang' ? 0.96 : 0.0;
    const lerpRate = reduce ? 1.0 : Math.min(1.0, dt * 4.2);

    sbOpacity += (targetSb - sbOpacity) * lerpRate;
    mlgOpacity += (targetMlg - mlgOpacity) * lerpRate;
    sjzOpacity += (targetSjz - sjzOpacity) * lerpRate;

    shaanbeiMat.opacity = sbOpacity;
    shaanbeiMesh.visible = sbOpacity > 0.02;

    mlgMat.opacity = mlgOpacity;
    mlgMat.displacementScale = 0.25 + mlgOpacity * 0.62;
    mengliangguGroup.visible = mlgOpacity > 0.02;
    mlgInnerRing.material.opacity = mlgOpacity;
    mlgOuterRing.material.opacity = mlgOpacity * 0.88;

    sjzGroundMat.opacity = sjzOpacity;
    trenchMat.opacity = sjzOpacity;
    bunkerMat.opacity = sjzOpacity;
    bunkerSlitMat.opacity = sjzOpacity;
    sjzStation.material.opacity = sjzOpacity;
    sjzBridge.material.opacity = sjzOpacity;
    sjzGroup.visible = sjzOpacity > 0.02;

    // Standees face camera horizontally & callout plates scale cleanly by camera distance so close-ups never overlap
    const tSec = now * 0.001;
    animatedStandees.forEach(item => {
      if (item.card) {
        const lookYaw = Math.atan2(camera.position.x - item.group.position.x, camera.position.z - item.group.position.z);
        item.card.rotation.y = lookYaw;
        if (!reduce) {
          item.group.position.y = item.baseY + Math.sin(tSec * 2.4 + item.phase) * 0.025;
        } else {
          item.group.position.y = item.baseY;
        }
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

    // Dynamic 3D arrow growth along curved trajectories
    const elapsed = now - nodeEnterTime;
    animatedArrows.forEach(item => {
      const prog = reduce ? 1.0 : Math.max(0.0, Math.min(1.0, (elapsed - item.delay) / 850));
      const eased = 1 - Math.pow(1 - prog, 3);
      if (item.type === 'tube') {
        item.tubeGeo.setDrawRange(0, Math.max(6, Math.floor(item.totalIndices * eased)));
        const pt = item.curve.getPoint(Math.max(0.02, eased));
        const tan = item.curve.getTangent(Math.max(0.02, eased)).normalize();
        item.head.position.copy(pt);
        item.head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tan);
        item.head.visible = eased > 0.08;
      } else if (item.type === 'line') {
        item.line.geometry.setDrawRange(0, Math.max(2, Math.floor(item.totalCount * eased)));
      }
    });

    // Gentle distance-aware scaling for map labels so close-ups stay crisp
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
    // Ensure ribbon never collides with calendar on narrower desktop windows
    if (!ribbonEl.hidden) {
      const calWidth = hudRoot.querySelector('.war-calendar')?.offsetWidth || 132;
      const minCenter = calLeft + calWidth + 16 + ribbonEl.offsetWidth / 2;
      const availRight = global.innerWidth - Math.max(rightInset + 16, 18) - ribbonEl.offsetWidth / 2;
      const idealCenter = global.innerWidth / 2;
      const safeCenter = Math.min(availRight, Math.max(idealCenter, minCenter));
      ribbonEl.style.left = `${Math.round(safeCenter)}px`;
    }
  }

  // Initialize node 0 (1945.08.15) silently during construction
  goToNode(0, false, true);

  return {
    root,
    nodes,
    getCurrentNode: () => nodes[currentIndex],
    getCurrentIndex: () => currentIndex,
    goToNode,
    goToNodeById(id, moveCam = true) {
      const idx = nodes.findIndex(n => n.id === id);
      if (idx >= 0) {
        stopAutoplay();
        goToNode(idx, moveCam);
      }
    },
    goToStage(stageId, moveCam = true) {
      const idx = nodes.findIndex(n => n.stageId === stageId);
      if (idx >= 0) {
        stopAutoplay();
        goToNode(idx, moveCam);
      }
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
