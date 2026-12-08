/* Map Sandbox Starter · Real Three.js 3D Relief Terrain & Tactical Sandbox Engine */
(function (global) {
  'use strict';

  const T = global.THREE;
  const DATA = global.MAP_SANDBOX_DATA;
  const MATERIALS = global.COURSEWARE_MATERIALS;
  if (!T || !DATA) return;

  global.COURSEWARE_PORTAL?.mountReturnButton(document.getElementById('topLeftPlaque'));

  const stage = document.getElementById('stage');
  const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
  renderer.setSize(global.innerWidth, global.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  stage.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(0x334843);
  scene.fog = new T.FogExp2(0x334843, 0.016);

  const camera = new T.PerspectiveCamera(40, global.innerWidth / global.innerHeight, 0.1, 180);
  const camTarget = new T.Vector3(0, 0.4, 0);
  let camSpherical = { theta: 0.0, phi: 0.68, radius: 17.5 };
  let goalSpherical = { ...camSpherical };

  const hemi = new T.HemisphereLight(0xfff7e6, 0x3b4a44, 0.82);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff4dc, 1.15);
  sun.position.set(10, 16, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Elevation function (multi-ridge mountain + diagonal river valley)
  function sampleElevation(x, z) {
    const ridge1 = 1.65 * Math.exp(-((x + 3.4) * (x + 3.4) * 0.12 + (z + 2.6) * (z + 2.6) * 0.16));
    const ridge2 = 1.25 * Math.exp(-((x - 4.2) * (x - 4.2) * 0.14 + (z + 0.6) * (z + 0.6) * 0.18));
    const ridge3 = 0.95 * Math.exp(-((x + 1.8) * (x + 1.8) * 0.18 + (z - 3.2) * (z - 3.2) * 0.20));
    const riverDist = Math.abs(z - 0.35 * x - 0.4);
    const riverCut = -0.32 * Math.exp(-riverDist * riverDist * 2.2);
    const detail = 0.09 * Math.sin(x * 1.4) * Math.cos(z * 1.3);
    return Math.max(-0.18, ridge1 + ridge2 + ridge3 + riverCut + detail + 0.22);
  }

  // 3D Displaced Relief Terrain Mesh
  const geo = new T.PlaneGeometry(DATA.bounds.worldW, DATA.bounds.worldD, 88, 60);
  geo.rotateX(-Math.PI / 2);
  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpCol = new T.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = sampleElevation(x, z);
    posAttr.setY(i, h);
    if (h < 0.02) tmpCol.setHex(0x3a6472); // river channel
    else if (h < 0.45) tmpCol.setHex(0xd6c8a8); // valley plain
    else if (h < 1.05) tmpCol.setHex(0xc4ab82); // foothill
    else tmpCol.setHex(0xa89274); // rocky ridge
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03
  });
  const terrainMesh = new T.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  scene.add(terrainMesh);

  // Wooden sandbox plinth frame around terrain
  const plinthMat = new T.MeshStandardMaterial({ color: 0x2a241e, roughness: 0.82 });
  const plinth = new T.Mesh(new T.BoxGeometry(DATA.bounds.worldW + 0.5, 0.55, DATA.bounds.worldD + 0.5), plinthMat);
  plinth.position.y = -0.30;
  scene.add(plinth);

  // Bilingual landmark sprites
  function makeLabelSprite(title, sub, accent) {
    const c = document.createElement('canvas');
    c.width = 360; c.height = 104;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(252, 249, 242, 0.94)';
    ctx.strokeStyle = accent || '#181a19';
    ctx.lineWidth = 5;
    ctx.fillRect(8, 8, c.width - 16, c.height - 16);
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = '#181a19';
    ctx.font = '700 30px "Songti SC","Noto Serif CJK SC",Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, c.width / 2, sub ? 40 : 54);
    if (sub) {
      ctx.fillStyle = '#565a57';
      ctx.font = 'italic 600 20px Georgia,serif';
      ctx.fillText(sub, c.width / 2, 74);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(2.3, 0.66, 1);
    sp.renderOrder = 10;
    return sp;
  }

  DATA.landmarks.forEach(lm => {
    const p = DATA.lonLatToWorld(lm.lon, lm.lat, 0);
    const y = sampleElevation(p[0], p[2]) + 0.65;
    const sp = makeLabelSprite(lm.name, lm.en, 'rgba(24,26,25,0.55)');
    sp.position.set(p[0], y, p[2]);
    scene.add(sp);
  });

  // Dynamic per-node tactical actors
  const actorGroup = new T.Group();
  scene.add(actorGroup);
  let animatedArrows = [];
  let nodeEnterTime = performance.now();

  function renderNode(idx) {
    while (actorGroup.children.length) {
      const o = actorGroup.children[0];
      actorGroup.remove(o);
      o.traverse(c => { if (c.geometry) c.geometry.dispose(); });
    }
    animatedArrows = [];
    nodeEnterTime = performance.now();

    const node = DATA.nodes[idx];
    document.getElementById('nodeTitle').textContent = node.title;
    document.getElementById('nodeMeta').textContent = node.meta;
    document.getElementById('nodeDesc').textContent = node.desc;
    document.getElementById('nodeIndicator').textContent = `${String(idx + 1).padStart(2, '0')} / ${String(DATA.nodes.length).padStart(2, '0')}`;
    document.getElementById('btnPrevNode').disabled = idx === 0;
    document.getElementById('btnNextNode').disabled = idx === DATA.nodes.length - 1;

    // 3D Tactical Pins + Plaques
    node.markers.forEach(m => {
      const p = DATA.lonLatToWorld(m.lon, m.lat, 0);
      const y = sampleElevation(p[0], p[2]);
      const col = m.faction === 'red' ? 0x9e2a22 : 0x24548f;
      const pin = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 0.85, 12), new T.MeshStandardMaterial({ color: col, roughness: 0.45 }));
      pin.position.set(p[0], y + 0.42, p[2]);
      pin.castShadow = true;
      const ring = new T.Mesh(new T.RingGeometry(0.32, 0.44, 24), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p[0], y + 0.04, p[2]);
      const plate = makeLabelSprite(m.label, '', m.faction === 'red' ? '#9e2a22' : '#24548f');
      plate.position.set(p[0], y + 1.32, p[2]);
      actorGroup.add(pin, ring, plate);
    });

    // 3D Arched Arrows
    node.arrows.forEach((a, i) => {
      const p0w = DATA.lonLatToWorld(a.from[0], a.from[1], 0);
      const p2w = DATA.lonLatToWorld(a.to[0], a.to[1], 0);
      const p0 = new T.Vector3(p0w[0], sampleElevation(p0w[0], p0w[2]) + 0.28, p0w[2]);
      const p2 = new T.Vector3(p2w[0], sampleElevation(p2w[0], p2w[2]) + 0.28, p2w[2]);
      const mid = p0.clone().lerp(p2, 0.5);
      mid.y += a.arch || 1.2;
      const curve = new T.QuadraticBezierCurve3(p0, mid, p2);
      const col = a.faction === 'red' ? 0xb53025 : 0x24548f;
      const tubeGeo = new T.TubeGeometry(curve, 36, 0.085, 8, false);
      const mat = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18, roughness: 0.42 });
      const tube = new T.Mesh(tubeGeo, mat);
      const head = new T.Mesh(new T.ConeGeometry(0.24, 0.52, 12), mat);
      actorGroup.add(tube, head);
      animatedArrows.push({
        tubeGeo,
        head,
        curve,
        totalIndices: tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count,
        delay: i * 180
      });
    });
  }

  let currentIdx = 0;
  let playTimer = null;

  function stopPlay() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    document.querySelector('#btnPlayNodes .btn-label').textContent = '播放推演';
  }

  document.getElementById('btnPrevNode').addEventListener('click', () => { stopPlay(); currentIdx = Math.max(0, currentIdx - 1); renderNode(currentIdx); });
  document.getElementById('btnNextNode').addEventListener('click', () => { stopPlay(); currentIdx = Math.min(DATA.nodes.length - 1, currentIdx + 1); renderNode(currentIdx); });
  document.getElementById('btnPlayNodes').addEventListener('click', () => {
    if (playTimer) { stopPlay(); return; }
    document.querySelector('#btnPlayNodes .btn-label').textContent = '暂停推演';
    playTimer = setInterval(() => {
      currentIdx = (currentIdx + 1) % DATA.nodes.length;
      renderNode(currentIdx);
    }, 3200);
  });

  function applyMaterialSkin(skinId) {
    const preset = MATERIALS ? MATERIALS.get(skinId) : null;
    if (!preset) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    const bgHex = isDark ? 0x101417 : preset.bgHex;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    terrainMat.roughness = preset.roughness;
    terrainMat.metalness = preset.metalness;
    sun.color.setHex(preset.keyLightHex);
    sun.intensity = preset.keyLightIntensity;
    hemi.intensity = preset.ambientIntensity;
  }

  const VIEW_PRESETS = {
    bird: { theta: 0.0, phi: 0.58, radius: 17.8 },
    ground: { theta: 0.25, phi: 1.04, radius: 14.8 },
    front: { theta: 0.0, phi: 1.28, radius: 15.2 }
  };
  function setView(mode) {
    goalSpherical = { ...(VIEW_PRESETS[mode] || VIEW_PRESETS.bird) };
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
  }

  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  document.getElementById('btnOverview').addEventListener('click', () => setView('bird'));
  document.getElementById('skinSelect').addEventListener('change', e => applyMaterialSkin(e.target.value));
  document.getElementById('btnTheme').addEventListener('click', e => {
    const dark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = dark ? '' : 'dark';
    e.currentTarget.textContent = dark ? '暗色' : '浅色';
    applyMaterialSkin(document.getElementById('skinSelect').value);
  });

  let dragging = false, lastX = 0, lastY = 0;
  renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  global.addEventListener('pointerup', () => { dragging = false; });
  global.addEventListener('pointermove', e => {
    if (!dragging) return;
    goalSpherical.theta -= (e.clientX - lastX) * 0.007;
    goalSpherical.phi = T.MathUtils.clamp(goalSpherical.phi - (e.clientY - lastY) * 0.006, 0.32, 1.42);
    lastX = e.clientX; lastY = e.clientY;
  });
  renderer.domElement.addEventListener('wheel', e => {
    e.preventDefault();
    goalSpherical.radius = T.MathUtils.clamp(goalSpherical.radius + e.deltaY * 0.01, 8.5, 26);
  }, { passive: false });

  global.addEventListener('keydown', e => {
    if (e.key === '3' || e.key === '0') setView('bird');
    else if (e.key === '2') setView('ground');
    else if (e.key === '1') setView('front');
  });

  global.addEventListener('resize', () => {
    camera.aspect = global.innerWidth / global.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(global.innerWidth, global.innerHeight);
  });

  renderNode(0);
  applyMaterialSkin('vintage-map');
  setView('bird');

  function animate(now) {
    requestAnimationFrame(animate);
    const k = reducedMotion.matches ? 1.0 : 0.12;
    camSpherical.theta += (goalSpherical.theta - camSpherical.theta) * k;
    camSpherical.phi += (goalSpherical.phi - camSpherical.phi) * k;
    camSpherical.radius += (goalSpherical.radius - camSpherical.radius) * k;

    camera.position.set(
      camTarget.x + camSpherical.radius * Math.sin(camSpherical.phi) * Math.sin(camSpherical.theta),
      camTarget.y + camSpherical.radius * Math.cos(camSpherical.phi),
      camTarget.z + camSpherical.radius * Math.sin(camSpherical.phi) * Math.cos(camSpherical.theta)
    );
    camera.lookAt(camTarget);

    const elapsed = now - nodeEnterTime;
    animatedArrows.forEach(item => {
      const p = reducedMotion.matches ? 1.0 : Math.max(0, Math.min(1, (elapsed - item.delay) / 850));
      const eased = 1 - Math.pow(1 - p, 3);
      item.tubeGeo.setDrawRange(0, Math.max(6, Math.floor(item.totalIndices * eased)));
      const pt = item.curve.getPoint(Math.max(0.02, eased));
      const tan = item.curve.getTangent(Math.max(0.02, eased)).normalize();
      item.head.position.copy(pt);
      item.head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tan);
      item.head.visible = eased > 0.08;
    });

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  global.MapSandboxEngine = { renderNode, applyMaterialSkin, setView };
})(window);
