/* Popup Book Starter · Real Three.js 3D Hinged Pop-up Book Engine */
(function (global) {
  'use strict';

  const T = global.THREE;
  const DATA = global.POPUP_BOOK_DATA;
  const MATERIALS = global.COURSEWARE_MATERIALS;
  if (!T || !DATA) return;

  // Mount portal return button if drilled in from spatial-canvas-engine
  global.COURSEWARE_PORTAL?.mountReturnButton(document.getElementById('topLeftPlaque'));

  const stage = document.getElementById('stage');
  const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
  renderer.setSize(global.innerWidth, global.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  stage.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(0xf1ece0);

  const camera = new T.PerspectiveCamera(38, global.innerWidth / global.innerHeight, 0.1, 120);
  const camTarget = new T.Vector3(0, 0.55, 0);
  let camSpherical = { theta: 0.0, phi: 0.88, radius: 11.2 };
  let goalSpherical = { ...camSpherical };

  // Lighting
  const hemiLight = new T.HemisphereLight(0xfffaf0, 0xc9beaa, 0.78);
  scene.add(hemiLight);
  const keyLight = new T.DirectionalLight(0xfff7e6, 1.12);
  keyLight.position.set(6.5, 11.5, 7.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  scene.add(keyLight);
  const fillLight = new T.DirectionalLight(0xdbe8ec, 0.36);
  fillLight.position.set(-7, 5, -5);
  scene.add(fillLight);

  // Drafting table surface
  const tableMat = new T.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.94, metalness: 0.02 });
  const table = new T.Mesh(new T.PlaneGeometry(44, 44), tableMat);
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  // Subtle architectural grid on desk
  const grid = new T.GridHelper(28, 28, 0xb6a992, 0xd8cebc);
  grid.position.y = 0.004;
  scene.add(grid);

  // Book Root
  const bookRoot = new T.Group();
  bookRoot.position.y = 0.08;
  scene.add(bookRoot);

  // Hardcover base (left & right boards + spine)
  const coverMat = new T.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.78, metalness: 0.05 });
  const pageEdgeMat = new T.MeshStandardMaterial({ color: 0xede5d4, roughness: 0.92 });
  const coverLeft = new T.Mesh(new T.BoxGeometry(4.35, 0.12, 5.8), coverMat);
  coverLeft.position.set(-2.22, 0.06, 0);
  coverLeft.receiveShadow = true;
  coverLeft.castShadow = true;
  const coverRight = new T.Mesh(new T.BoxGeometry(4.35, 0.12, 5.8), coverMat);
  coverRight.position.set(2.22, 0.06, 0);
  coverRight.receiveShadow = true;
  coverRight.castShadow = true;
  const spine = new T.Mesh(new T.BoxGeometry(0.32, 0.14, 5.84), coverMat);
  spine.position.set(0, 0.05, 0);
  bookRoot.add(coverLeft, coverRight, spine);

  // Left & Right Page Blocks
  const blockLeft = new T.Mesh(new T.BoxGeometry(4.08, 0.16, 5.42), pageEdgeMat);
  blockLeft.position.set(-2.12, 0.20, 0);
  blockLeft.receiveShadow = true;
  const blockRight = new T.Mesh(new T.BoxGeometry(4.08, 0.16, 5.42), pageEdgeMat);
  blockRight.position.set(2.12, 0.20, 0);
  blockRight.receiveShadow = true;
  bookRoot.add(blockLeft, blockRight);

  // Dynamic printed page textures (CanvasTexture)
  function drawPageTexture(heading, lines, pageNum, isRight) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 680;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, c.width, c.height);
    // Double curatorial border
    ctx.strokeStyle = 'rgba(24,26,25,0.34)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, c.width - 48, c.height - 48);
    ctx.strokeStyle = 'rgba(24,26,25,0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, c.width - 64, c.height - 64);

    // Vermilion seal & heading
    ctx.fillStyle = '#9e2a22';
    ctx.fillRect(48, 56, 8, 34);
    ctx.fillStyle = '#181a19';
    ctx.font = '700 28px "Songti SC","Noto Serif CJK SC",Georgia,serif';
    ctx.fillText(heading, 68, 82);

    ctx.strokeStyle = 'rgba(24,26,25,0.22)';
    ctx.beginPath();
    ctx.moveTo(48, 108);
    ctx.lineTo(c.width - 48, 108);
    ctx.stroke();

    ctx.fillStyle = '#3a403d';
    ctx.font = '500 20px "PingFang SC","Microsoft YaHei UI",sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText('· ' + line, 50, 156 + i * 44, c.width - 100);
    });

    ctx.fillStyle = '#7b7468';
    ctx.font = '700 18px Georgia,serif';
    ctx.textAlign = isRight ? 'right' : 'left';
    ctx.fillText(`— ${pageNum} —`, isRight ? c.width - 48 : 48, c.height - 48);

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  const leftSheetMat = new T.MeshStandardMaterial({ roughness: 0.92 });
  const rightSheetMat = new T.MeshStandardMaterial({ roughness: 0.92 });
  const leftSheet = new T.Mesh(new T.PlaneGeometry(4.02, 5.36), leftSheetMat);
  leftSheet.rotation.x = -Math.PI / 2;
  leftSheet.position.set(-2.12, 0.286, 0);
  leftSheet.receiveShadow = true;
  const rightSheet = new T.Mesh(new T.PlaneGeometry(4.02, 5.36), rightSheetMat);
  rightSheet.rotation.x = -Math.PI / 2;
  rightSheet.position.set(2.12, 0.286, 0);
  rightSheet.receiveShadow = true;
  bookRoot.add(leftSheet, rightSheet);

  // Turning page leaf (animated around spine Z-axis)
  const turnPivot = new T.Group();
  turnPivot.position.set(0, 0.295, 0);
  const turnLeafMat = new T.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.9, side: T.DoubleSide });
  const turnLeaf = new T.Mesh(new T.PlaneGeometry(4.02, 5.36), turnLeafMat);
  turnLeaf.rotation.x = -Math.PI / 2;
  turnLeaf.position.x = 2.02;
  turnLeaf.castShadow = true;
  turnPivot.add(turnLeaf);
  turnPivot.visible = false;
  bookRoot.add(turnPivot);

  // Pop-up 3D Stage anchored on top of spread
  const popupStage = new T.Group();
  popupStage.position.set(0, 0.29, 0.35);
  bookRoot.add(popupStage);

  const skinMaterials = {
    primary: new T.MeshStandardMaterial({ color: 0x9e2a22, roughness: 0.86, metalness: 0.04 }),
    secondary: new T.MeshStandardMaterial({ color: 0x1c6b5a, roughness: 0.88, metalness: 0.03 }),
    card: new T.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.92, metalness: 0.02 })
  };

  let leverBeam = null;
  let popupOpenFactor = 1.0;

  function buildPopupStructure(type) {
    while (popupStage.children.length) {
      const ch = popupStage.children[0];
      popupStage.remove(ch);
      ch.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    leverBeam = null;

    if (type === 'lever') {
      // Fulcrum prism
      const fulcrum = new T.Mesh(new T.ConeGeometry(0.62, 1.15, 3), skinMaterials.secondary);
      fulcrum.position.set(0, 0.58, 0);
      fulcrum.rotation.y = Math.PI / 6;
      fulcrum.castShadow = true;
      popupStage.add(fulcrum);

      // Hinged balance beam with two distinct weights
      leverBeam = new T.Group();
      leverBeam.position.set(0, 1.18, 0);
      const bar = new T.Mesh(new T.BoxGeometry(4.4, 0.14, 0.38), skinMaterials.card);
      bar.castShadow = true;
      const wLeft = new T.Mesh(new T.BoxGeometry(0.76, 0.72, 0.56), skinMaterials.primary);
      wLeft.position.set(-1.55, 0.42, 0);
      wLeft.castShadow = true;
      const wRight = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 0.52, 16), skinMaterials.secondary);
      wRight.position.set(1.85, 0.32, 0);
      wRight.castShadow = true;
      leverBeam.add(bar, wLeft, wRight);
      popupStage.add(leverBeam);
    } else if (type === 'arch') {
      // 3 layered architectural pop-up arches with real depth & occlusion
      const specs = [
        { z: -0.95, r: 1.45, tube: 0.18, mat: skinMaterials.secondary },
        { z: 0.0, r: 1.25, tube: 0.20, mat: skinMaterials.card },
        { z: 0.92, r: 0.95, tube: 0.16, mat: skinMaterials.primary }
      ];
      specs.forEach(sp => {
        const arch = new T.Mesh(new T.TorusGeometry(sp.r, sp.tube, 12, 32, Math.PI), sp.mat);
        arch.position.set(0, 0.55, sp.z);
        arch.castShadow = true;
        const pierL = new T.Mesh(new T.BoxGeometry(0.36, 0.62, 0.42), sp.mat);
        pierL.position.set(-sp.r, 0.31, sp.z);
        pierL.castShadow = true;
        const pierR = pierL.clone();
        pierR.position.x = sp.r;
        popupStage.add(arch, pierL, pierR);
      });
    } else {
      // 3 layered mountain silhouettes + summit pavilion
      const layers = [
        { z: -1.05, h: 1.85, r: 1.5, x: -0.45, mat: skinMaterials.secondary },
        { z: -0.25, h: 1.45, r: 1.25, x: 0.75, mat: skinMaterials.card },
        { z: 0.65, h: 1.05, r: 1.1, x: -0.95, mat: skinMaterials.primary }
      ];
      layers.forEach(ly => {
        const peak = new T.Mesh(new T.ConeGeometry(ly.r, ly.h, 5), ly.mat);
        peak.position.set(ly.x, ly.h * 0.5, ly.z);
        peak.castShadow = true;
        popupStage.add(peak);
      });
      const pavilion = new T.Mesh(new T.ConeGeometry(0.32, 0.34, 6), skinMaterials.primary);
      pavilion.position.set(-0.45, 2.02, -1.05);
      pavilion.castShadow = true;
      popupStage.add(pavilion);
    }
  }

  let currentIdx = 0;
  let turnAnim = null;
  let autoTimer = null;

  const spreadTitle = document.getElementById('spreadTitle');
  const spreadMeta = document.getElementById('spreadMeta');
  const spreadDesc = document.getElementById('spreadDesc');
  const pageIndicator = document.getElementById('pageIndicator');
  const btnPrev = document.getElementById('btnPrevPage');
  const btnNext = document.getElementById('btnNextPage');
  const btnAuto = document.getElementById('btnAutoPlay');

  function applySpread(idx, animate = true) {
    const prevIdx = currentIdx;
    currentIdx = Math.max(0, Math.min(DATA.spreads.length - 1, idx));
    const sp = DATA.spreads[currentIdx];

    if (leftSheetMat.map) leftSheetMat.map.dispose();
    if (rightSheetMat.map) rightSheetMat.map.dispose();
    leftSheetMat.map = drawPageTexture(sp.leftHeading, sp.leftLines, currentIdx * 2 + 1, false);
    rightSheetMat.map = drawPageTexture(sp.rightHeading, sp.rightLines, currentIdx * 2 + 2, true);
    leftSheetMat.needsUpdate = true;
    rightSheetMat.needsUpdate = true;

    buildPopupStructure(sp.popupType);
    spreadTitle.textContent = sp.title;
    spreadMeta.textContent = sp.meta;
    spreadDesc.textContent = sp.desc;
    pageIndicator.textContent = `${String(currentIdx + 1).padStart(2, '0')} / ${String(DATA.spreads.length).padStart(2, '0')}`;
    btnPrev.disabled = currentIdx === 0;
    btnNext.disabled = currentIdx === DATA.spreads.length - 1;

    if (animate && !reducedMotion.matches && prevIdx !== currentIdx) {
      turnAnim = { start: performance.now(), dir: currentIdx > prevIdx ? 1 : -1, duration: 680 };
      turnPivot.visible = true;
      popupOpenFactor = 0.05;
    } else {
      turnPivot.visible = false;
      popupOpenFactor = 1.0;
    }
  }

  // Material Skin Switcher
  function applyMaterialSkin(skinId) {
    const preset = MATERIALS ? MATERIALS.get(skinId) : null;
    if (!preset) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    scene.background.setHex(isDark ? 0x101417 : preset.bgHex);
    tableMat.color.setHex(isDark ? 0x1b2228 : preset.groundHex);
    tableMat.roughness = preset.roughness;
    skinMaterials.primary.color.setHex(preset.accentHex);
    skinMaterials.primary.roughness = preset.roughness;
    skinMaterials.primary.metalness = preset.metalness;
    skinMaterials.secondary.color.setHex(preset.secondaryHex);
    skinMaterials.secondary.roughness = preset.roughness;
    skinMaterials.secondary.metalness = preset.metalness;
    skinMaterials.card.color.setHex(preset.paperHex);
    skinMaterials.card.roughness = Math.min(0.98, preset.roughness + 0.04);
    keyLight.color.setHex(preset.keyLightHex);
    keyLight.intensity = preset.keyLightIntensity;
    hemiLight.intensity = preset.ambientIntensity;
  }

  // View presets (Bird / Ground / Front)
  const VIEW_PRESETS = {
    bird: { theta: 0.0, phi: 0.62, radius: 11.4 },
    ground: { theta: 0.34, phi: 1.08, radius: 10.2 },
    front: { theta: 0.0, phi: 1.32, radius: 9.8 }
  };

  function setView(mode) {
    const p = VIEW_PRESETS[mode] || VIEW_PRESETS.bird;
    goalSpherical = { ...p };
    document.querySelectorAll('[data-view]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.view === mode));
    });
  }

  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });
  document.getElementById('btnOverview').addEventListener('click', () => setView('bird'));
  document.getElementById('skinSelect').addEventListener('change', e => applyMaterialSkin(e.target.value));
  document.getElementById('btnTheme').addEventListener('click', e => {
    const dark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = dark ? '' : 'dark';
    e.currentTarget.textContent = dark ? '暗色' : '浅色';
    applyMaterialSkin(document.getElementById('skinSelect').value);
  });

  btnPrev.addEventListener('click', () => { stopAuto(); applySpread(currentIdx - 1, true); });
  btnNext.addEventListener('click', () => { stopAuto(); applySpread(currentIdx + 1, true); });

  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    btnAuto.querySelector('.btn-label').textContent = '自动翻页';
  }
  btnAuto.addEventListener('click', () => {
    if (autoTimer) { stopAuto(); return; }
    btnAuto.querySelector('.btn-label').textContent = '暂停翻页';
    autoTimer = setInterval(() => {
      applySpread((currentIdx + 1) % DATA.spreads.length, true);
    }, 3200);
  });

  // Pointer drag orbit & wheel zoom
  let dragging = false, lastX = 0, lastY = 0;
  renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  global.addEventListener('pointerup', () => { dragging = false; });
  global.addEventListener('pointermove', e => {
    if (!dragging) return;
    goalSpherical.theta -= (e.clientX - lastX) * 0.007;
    goalSpherical.phi = T.MathUtils.clamp(goalSpherical.phi - (e.clientY - lastY) * 0.006, 0.35, 1.44);
    lastX = e.clientX; lastY = e.clientY;
  });
  renderer.domElement.addEventListener('wheel', e => {
    e.preventDefault();
    goalSpherical.radius = T.MathUtils.clamp(goalSpherical.radius + e.deltaY * 0.008, 6.2, 16.5);
  }, { passive: false });

  global.addEventListener('keydown', e => {
    if (e.key === '3' || e.key === '0') setView('bird');
    else if (e.key === '2') setView('ground');
    else if (e.key === '1') setView('front');
    else if (e.key === 'ArrowRight') { stopAuto(); applySpread(currentIdx + 1, true); }
    else if (e.key === 'ArrowLeft') { stopAuto(); applySpread(currentIdx - 1, true); }
  });

  global.addEventListener('resize', () => {
    camera.aspect = global.innerWidth / global.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(global.innerWidth, global.innerHeight);
  });

  applySpread(0, false);
  applyMaterialSkin('curatorial-paper');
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

    if (turnAnim) {
      const t = Math.min(1, (now - turnAnim.start) / turnAnim.duration);
      const eased = 1 - Math.pow(1 - t, 3);
      turnPivot.rotation.z = turnAnim.dir > 0 ? eased * Math.PI : (1 - eased) * Math.PI;
      popupOpenFactor = Math.max(0.05, eased);
      if (t >= 1) { turnAnim = null; turnPivot.visible = false; popupOpenFactor = 1.0; }
    }
    popupStage.scale.y = popupOpenFactor;
    if (leverBeam && !reducedMotion.matches) {
      leverBeam.rotation.z = Math.sin(now * 0.0018) * 0.08;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  global.PopupBookEngine = { applySpread, applyMaterialSkin, setView };
})(window);
