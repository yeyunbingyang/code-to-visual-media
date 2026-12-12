function createHolographicArc({ width, height, radius, screenY, screenZ }, group, texture) {
  const frameMaterial = new THREE.MeshStandardMaterial({color:0x17384d, metalness:0.48, roughness:0.42});
  const railMaterial = new THREE.MeshBasicMaterial({color:0x237f9f, toneMapped:false});
  const screenMaterial = new THREE.MeshBasicMaterial({map:texture, toneMapped:false});
  const arc = new THREE.Group();
  arc.name = '全息弧形屏';
  arc.position.set(0, screenY, screenZ);
  group.add(arc);
  const halfAngle = width / (2 * radius);
  const segments = 48;
  const point = (fraction, y, inset = 0) => {
    const angle = (2 * fraction - 1) * halfAngle;
    return new THREE.Vector3(radius * Math.sin(angle), y, radius * (1 - Math.cos(angle)) + inset);
  };
  // 屏幕顶点在同一圆弧上，全宽纹理按弧长连续映射。
  const surfaceGeometry = new THREE.PlaneGeometry(width, height, segments, 1);
  const positions = surfaceGeometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const p = point(i % (segments + 1) / segments, positions.getY(i));
    positions.setXYZ(i, p.x, p.y, p.z);
  }
  surfaceGeometry.computeVertexNormals();
  const curvedScreen = new THREE.Mesh(surfaceGeometry, screenMaterial);
  curvedScreen.name = '连续曲面';
  arc.add(curvedScreen);
  const shell = new THREE.Mesh(surfaceGeometry, new THREE.MeshBasicMaterial({color:0x203f56, side:THREE.DoubleSide}));
  shell.position.z = -0.14;
  arc.add(shell);

  function box(parent, w, h, d, x, y, z, material = frameMaterial) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const seams = [];
  for (let i = 1; i < 31; i++) {
    seams.push(point(i / 31, -height / 2, .012), point(i / 31, height / 2, .012));
  }
  arc.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seams),
    new THREE.LineBasicMaterial({color:0x83dfff, opacity:.12, transparent:true, depthWrite:false, toneMapped:false})));
  for (const y of [-height / 2, height / 2]) {
    const rail = Array.from({length:segments + 1}, (_, i) => point(i / segments, y, -0.045));
    const path = new THREE.CatmullRomCurve3(rail);
    arc.add(new THREE.Mesh(new THREE.TubeGeometry(path, segments, 0.018, 6, false), railMaterial));
  }
  for (const fraction of [0, 1]) {
    const edge = point(fraction, 0, -0.06);
    box(arc, 0.04, height, 0.16, edge.x, edge.y, edge.z, railMaterial);
  }
  for (const fraction of [0.19, 0.81]) {
    const foot = point(fraction, 0, -0.22);
    const top = screenY - height / 2;
    box(arc, 0.21, top - 0.18, 0.32, foot.x, (top + 0.18) / 2 - screenY, foot.z);
    box(arc, 1.05, 0.08, 1.25, foot.x, 0.23 - screenY, foot.z);
  }

  return { arc, curvedScreen, box };
}

function createHolographicBelt(texture, count, visibleItems) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = visibleItems / count;
  return {
    index: position => THREE.MathUtils.euclideanModulo(Math.round(position), count),
    itemAt: (position, u) => position + (u - .5) * visibleItems,
    seek(position) {
      texture.offset.x = THREE.MathUtils.euclideanModulo((position + .5 - visibleItems / 2) / count, 1);
    }
  };
}

function createHolographicPanel(layout, group, canvas, reducedMotion, resetCamera, orbitCamera, onSegment) {
  const {width, screenY, screenZ} = layout;
  const items = [
   ['01','SPATIAL INTERFACE','空间展示系统','将数字内容置于沉浸式三维空间，以空间化界面呈现信息。','SPATIAL DISPLAY'],
   ['02','LIVE WEB CONTENT','实时网页内容','使用原生 HTML 页面承载内容，保留文字、图片、链接与交互。','LIVE CONTENT'],
   ['03','HOLOGRAPHIC PANEL','蓝色全息面板','透明玻璃、冷色边缘辉光、扫描线与分层光学结构。','HOLOGRAM'],
   ['04','CURVED DISPLAY','带鱼屏内弧','连续超宽曲面，中心平缓、两侧向观众环抱。','CONCAVE WALL'],
   ['05','INFINITE NAVIGATION','无限循环浏览','拖动、滚轮、触控和方向按钮均可连续浏览。','INFINITE LOOP'],
   ['06','CAMERA CONTROL','自由空间镜头','旋转、缩放与平移由独立空间模式控制。','ORBIT CONTROL'],
   ['07','REALTIME LIGHTING','动态光影系统','粒子、地面光环、边缘光轨与全息辉光共同营造深度。','LIGHT SYSTEM'],
   ['08','LOCAL DEPLOYMENT','本地部署运行','替换 public 目录中的 HTML 即可更换主屏内容。','LOCAL FIRST']
  ];
  const belt = document.createElement('canvas');
  const tileWidth = 480;
  belt.width = 4096;
  belt.height = 512;
  const ctx = belt.getContext('2d');
  ctx.scale(belt.width / (tileWidth * items.length), belt.height / 430);
  const backdrop = ctx.createLinearGradient(0, 0, 0, 430);
  backdrop.addColorStop(0, '#0a253b');
  backdrop.addColorStop(0.5, '#061725');
  backdrop.addColorStop(1, '#092033');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, tileWidth * items.length, 430);

  // 按原稿保留每段的信息层级、轨道图和双色测量条。
  items.forEach(([number, category, title, description, caption], index) => {
    ctx.save();
    ctx.translate(index * tileWidth, 0);
    ctx.strokeStyle = '#23516a';
    ctx.beginPath();
    ctx.moveTo(.5, 58);
    ctx.lineTo(.5, 370);
    ctx.moveTo(42, 374);
    ctx.lineTo(438, 374);
    ctx.stroke();
    ctx.font = '12px Consolas, monospace';
    ctx.fillStyle = '#90e0f7';
    ctx.fillText('FIELD / ' + number, 42, 53);
    ctx.fillStyle = '#78aac1';
    ctx.textAlign = 'right';
    ctx.fillText(category, 438, 53);
    ctx.fillText(number + ' / 08', 438, 400);
    ctx.textAlign = 'left';
    ctx.fillText(caption, 42, 400);
    ctx.fillStyle = '#19465d';
    ctx.fillRect(198, 395, 72, 2);
    ctx.fillStyle = '#6de5ff';
    ctx.fillRect(198, 395, 32, 2);

    ctx.strokeStyle = '#377b99';
    for (const [ry, angle] of [[39, 0], [27, .84], [27, -.84]]) {
      ctx.beginPath();
      ctx.ellipse(82, 215, 39, ry, angle, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.shadowColor = '#20bfff';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#a4efff';
    ctx.beginPath();
    ctx.arc(82, 215, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#65cbed';
    ctx.fillText('HOLOGRAPHIC INFORMATION STREAM', 146, 190);
    ctx.font = '600 32px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#e5faff';
    ctx.fillText(title, 146, 227, 292);
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#a2c6d7';
    ctx.fillText(description, 146, 250, 292);
    ctx.restore();
  });
  const texture = new THREE.CanvasTexture(belt);
  texture.colorSpace = THREE.SRGBColorSpace;
  const visibleItems = 2.5;
  const beltScroll = createHolographicBelt(texture, items.length, visibleItems);

  const { arc, curvedScreen, box } = createHolographicArc(layout, group, texture);
  const edgeMaterial = new THREE.MeshBasicMaterial({color:0x8ae8ff, toneMapped:false});

  const flat = new THREE.Group();
  flat.name = '全息平面屏';
  flat.position.copy(arc.position);
  const flatRestY = flat.position.y + 1.08;
  flat.position.y = flatRestY;
  group.add(flat);
  const flatWidth = width * 0.77;
  const flatHeight = flatWidth * 9 / 16;
  const glassWidth = flatWidth + 0.96, glassHeight = flatHeight + 0.96;
  const back = box(flat, glassWidth, glassHeight, 0.16, 0, 0, -.16,
    new THREE.MeshBasicMaterial({color:0x0c3850, transparent:true, opacity:.76, toneMapped:false}));
  const glassEdge = new THREE.LineSegments(new THREE.EdgesGeometry(back.geometry),
    new THREE.LineBasicMaterial({color:0x277eac, transparent:true, opacity:.78, toneMapped:false}));
  glassEdge.position.copy(back.position);
  flat.add(glassEdge);
  box(flat, flatWidth + 0.056, flatHeight + 0.056, 0.03, 0, 0, -0.001, edgeMaterial);
  box(flat, flatWidth, flatHeight, 0.026, 0, 0, 0.004, new THREE.MeshBasicMaterial({color:0x081e30}));
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const x = sx * (glassWidth / 2 + .06), y = sy * (glassHeight / 2 + .06);
      box(flat, .57, .026, .035, x - sx * .28, y, -.035, edgeMaterial);
      box(flat, .026, .57, .035, x, y - sy * .28, -.035, edgeMaterial);
    }
  }
  // 支架固定在底板上，展屏沿 Y 轴轻微浮动。
  const mountHeight = flatRestY - flatHeight / 2 - .18;
  const flatFeet = [-flatWidth * .32, flatWidth * .32].map(x =>
    box(group, .21, mountHeight, .32, x, .18 + mountHeight / 2, screenZ - .21));

  function glowTexture() {
    const image = document.createElement('canvas');
    image.width = image.height = 128;
    const paint = image.getContext('2d');
    const wash = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
    wash.addColorStop(0, '#229eddad');
    wash.addColorStop(.38, '#087acb56');
    wash.addColorStop(1, '#087acb00');
    paint.fillStyle = wash;
    paint.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  const glowMaterial = new THREE.MeshBasicMaterial({
    map:glowTexture(), transparent:true, depthWrite:false, side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending, opacity:.62, toneMapped:false
  });
  const environment = new THREE.Group();
  environment.name = '全息星点与光环';
  group.add(environment);
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), glowMaterial);
  haze.position.set(0, 3.5, -8);
  environment.add(haze);
  haze.visible = false;
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(13, 7), glowMaterial);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.set(0, .226, 1.06);
  environment.add(floorGlow);
  const orbitMaterial = new THREE.LineBasicMaterial({color:0x4bc9fa, transparent:true, opacity:.48, toneMapped:false});
  for (const scale of [1, .78, .55]) {
    const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({length:80}, (_, i) => {
        const angle = Math.PI * 2 * i / 80;
        return new THREE.Vector3(Math.cos(angle) * 4.55 * scale, .245, 1.2 + Math.sin(angle) * 1.55 * scale);
      })), orbitMaterial);
    environment.add(orbit);
  }
  const stars = new THREE.BufferGeometry().setFromPoints(Array.from({length:112}, (_, i) =>
    new THREE.Vector3(((i * 71) % 127) / 127 * 52 - 26, ((i * 53) % 113) / 113 * 20 - 1, -5 - (i % 13) * 1.5)));
  const starField = new THREE.Points(stars, new THREE.PointsMaterial({
    color:0x94dcfb, size:.035, transparent:true, opacity:.7, toneMapped:false
  }));
  starField.visible = false;
  environment.add(starField);
  const frame = document.createElement('div');
  frame.className = 'holographic-page';
  frame.hidden = true;
  const iframe = document.createElement('iframe');
  iframe.title = '全息平面屏交互示例';
  iframe.src = './examples/holographic-space/display.html';
  iframe.loading = 'lazy';
  frame.append(iframe);
  const identity = document.createElement('div');
  identity.className = 'holographic-identity';
  identity.hidden = true;
  identity.innerHTML = `
    <strong>HOLOGRAPHIC SPACE</strong>
    <span>IMMERSIVE DISPLAY ENVIRONMENT / 03</span>
    <h2></h2>
    <p></p>
    <p class="holographic-current"></p>`;
  const controls = document.createElement('div');
  controls.className = 'holographic-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', '全息空间控制');
  controls.hidden = true;
  controls.innerHTML = `
    <strong class="holographic-console-title">展示控制台 / CONTROL</strong>
    <div class="holographic-control-row">
      <button type="button" data-screen="arc" aria-pressed="true">带鱼屏内弧</button>
      <button type="button" data-screen="flat" aria-pressed="false">平面全息屏</button>
    </div>
    <div class="holographic-control-row">
      <button type="button" data-interaction="content" aria-pressed="true">弧形滑动</button>
      <button type="button" data-interaction="space" aria-pressed="false">空间控制</button>
    </div>
    <div class="holographic-control-row" data-arc-controls>
      <button type="button" data-step="-1">上一段</button>
      <button type="button" data-step="1">下一段</button>
      <button type="button" data-center>居中定位</button>
      <button type="button" data-flow aria-pressed="false">自动流动</button>
    </div>
    <div class="holographic-control-row holographic-camera-controls">
      <button type="button" data-reset>重置</button>
      <button type="button" data-orbit aria-pressed="false">自动环绕</button>
      <button type="button" data-fullscreen>全屏</button>
    </div>
    <span class="holographic-status" role="status"></span>`;
  document.body.append(frame, identity, controls);
  const currentText = identity.querySelector('.holographic-current');
  const arcControls = controls.querySelector('[data-arc-controls]');
  const flow = controls.querySelector('[data-flow]');
  const orbitButton = controls.querySelector('[data-orbit]');
  const status = controls.querySelector('[role="status"]');
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const transform = new THREE.Matrix4();
  const projected = new THREE.Vector3();
  let active = false;
  let camera;
  let mode = 'bird';
  let selectedScreen = 'arc';
  let layoutView = null;
  let lift = 0;
  let liftStart = 0;
  let liftElapsed = 1;
  let gathering = false;
  let offset = 0;
  let destination = 0;
  let flowing = false;
  let orbiting = false;
  let interaction = 'content';
  let orbitTime = 0;
  let scanTime = 0;
  let floatTime = 0;
  let drag = null;

  const choreography = createHolographicChoreography(layout, group, items, glowMaterial.map, texture, index => {
    setScreen('arc');
    setInteraction('content');
    toggleFlow(false);
    moveTo(index, true);
    canvas.focus({preventScroll:true});
    resetCamera(true);
  });

  function currentIndex() {
    return beltScroll.index(destination);
  }

  function showPosition() {
    beltScroll.seek(offset);
  }
  function announce() {
    const index = currentIndex();
    choreography.select(index);
    onSegment(index,items[index][2]);
    currentText.hidden = selectedScreen !== 'arc' || mode === 'bird';
    if (!currentText.hidden) {
      const description = items[index][2] + ' · ' + items[index][3];
      if (currentText.textContent !== description) currentText.textContent = description;
    }
    status.textContent = interaction === 'space' ? '拖动查看空间 · 滚轮缩放' : selectedScreen === 'arc' ? `${index + 1} / ${items.length} · ${items[index][2]}` : '平视时可直接点击、滚动网页';
  }
  function toggleFlow(next) {
    flowing = next && !reducedMotion.matches;
    flow.setAttribute('aria-pressed', String(flowing));
    flow.textContent = flowing ? '停止流动' : '自动流动';
  }
  function toggleOrbit(next) {
    orbiting = next && !reducedMotion.matches;
    orbitTime = 0;
    orbitButton.setAttribute('aria-pressed', String(orbiting));
    orbitButton.textContent = orbiting ? '停止环绕' : '自动环绕';
  }
  function setInteraction(next) {
    interaction = next;
    frame.classList.toggle('is-space', next === 'space');
    iframe.inert = next === 'space';
    if (next === 'space') {
      toggleFlow(false);
      if (mode !== 'front') resetCamera();
    } else toggleOrbit(false);
    for (const button of controls.querySelectorAll('[data-interaction]')) {
      button.setAttribute('aria-pressed', String(button.dataset.interaction === next));
    }
    announce();
  }
  function moveTo(next, immediate = false) {
    destination = next;
    if (immediate || reducedMotion.matches) {
      offset = destination;
      showPosition();
    }
    announce();
  }
  function describeView() {
    const isArc = selectedScreen === 'arc';
    const title = mode === 'bird' ? '全息内容总览' : isArc ? '带鱼屏式内凹全息屏' : '空间全息展示';
    const description = mode === 'bird' ? '从底板选择一段内容，进入平视弧屏。'
      : mode === 'ground' ? '从斜侧观察内容升起、粒子汇入和两翼曲率。'
      : isArc ? '连续超宽弧形屏带，中心平缓、两侧向观众环抱。'
      : '真实网页置于三维空间，可直接点击和滚动。';
    identity.querySelector('h2').textContent = title;
    identity.querySelector('p').textContent = description;
  }

  function setScreen(screen) {
    selectedScreen = screen;
    const isArc = screen === 'arc';
    if (isArc) frame.hidden = true;
    describeView();
    controls.querySelector('[data-interaction="content"]').textContent = isArc ? '弧形滑动' : '网页交互';
    arcControls.hidden = !isArc;
    if (!isArc) toggleFlow(false);
    for (const button of controls.querySelectorAll('[data-screen]')) {
      button.setAttribute('aria-pressed', String(button.dataset.screen === screen));
    }
    announce();
  }

  controls.addEventListener('click', event => {
    const {screen, step, interaction:nextInteraction} = event.target.dataset;
    if (screen) { setScreen(screen); setInteraction('content'); }
    if (nextInteraction) setInteraction(nextInteraction);
    if (step) {
      if (interaction === 'space') setInteraction('content');
      toggleFlow(false);
      moveTo(Math.round(destination) + Number(step));
    }
    if (event.target === flow) {
      if (interaction === 'space') setInteraction('content');
      toggleFlow(!flowing);
    }
    if (event.target === orbitButton) {
      setInteraction('space');
      toggleOrbit(!orbiting);
    }
    if (event.target.hasAttribute('data-center')) {
      if (interaction === 'space') setInteraction('content');
      toggleFlow(false);
      moveTo(Math.round(destination));
    }
    if (event.target.hasAttribute('data-reset')) {
      setInteraction('content');
      toggleFlow(false);
      moveTo(0, true);
      resetCamera();
    }
    if (event.target.hasAttribute('data-fullscreen')) {
      const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      change?.catch(() => { status.textContent = '当前无法切换全屏'; });
    }
  });
  function stepWithKey(event) {
    if (!active || interaction !== 'content' || !arc.visible || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    toggleFlow(false);
    moveTo(Math.round(destination) + (event.key === 'ArrowLeft' ? -1 : 1));
  }
  controls.addEventListener('keydown', stepWithKey);
  canvas.addEventListener('keydown', stepWithKey);
  function syncMotionPreference() {
    flow.disabled = orbitButton.disabled = reducedMotion.matches;
    frame.classList.toggle('no-motion', reducedMotion.matches);
    if (reducedMotion.matches) {
      toggleFlow(false);
      toggleOrbit(false);
      moveTo(destination, true);
    }
  }
  reducedMotion.addEventListener('change', syncMotionPreference);
  syncMotionPreference();
  setScreen('arc');
  showPosition();

  function hitScreen(event) {
    if (!active || !camera || !arc.visible || mode !== 'front') return null;
    const rect = canvas.getBoundingClientRect();
    ndc.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(curvedScreen, false)[0];
  }
  // 只接管命中曲面时的手势，屏幕以外继续沿用引擎镜头控制。
  canvas.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !active || mode !== 'front') return;
    const space = interaction === 'space';
    const hit = space ? null : hitScreen(event);
    if (!space && !hit) return;
    event.stopImmediatePropagation();
    toggleFlow(false);
    if (space) toggleOrbit(false);
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, start:offset, lastX:event.clientX,
      space, item:hit ? beltScroll.itemAt(offset, hit.uv.x) : null};
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  }, true);
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    event.stopImmediatePropagation();
    if (drag.space) {
      orbitCamera((event.clientX - drag.lastX) * -.17, (event.clientY - drag.y) * .13);
      drag.lastX = event.clientX;
      drag.y = event.clientY;
    } else {
      moveTo(drag.start + (drag.x - event.clientX) * visibleItems / Math.max(280, canvas.clientWidth * 0.6), true);
    }
  }, true);
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    event.stopImmediatePropagation();
    const finished = drag;
    drag = null;
    canvas.style.cursor = 'grab';
    if (!finished.space) {
      const clicked = event.type === 'pointerup' && Math.abs(finished.x - event.clientX) < 5;
      moveTo(Math.round(clicked ? finished.item : destination));
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, endDrag, true);
  canvas.addEventListener('wheel', event => {
    if (interaction !== 'content' || !hitScreen(event) || event.ctrlKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleFlow(false);
    const delta = event.deltaX || event.deltaY;
    if (delta) moveTo(reducedMotion.matches ? Math.round(destination) + Math.sign(delta) : destination + delta / 420);
  }, {capture:true, passive:false});

  function projectPage() {
    transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(flat.matrixWorld);
    const corner = new THREE.Vector4(-flatWidth / 2, flatHeight / 2, 0.025, 1).applyMatrix4(transform);
    const horizontal = new THREE.Vector4(flatWidth / frame.offsetWidth, 0, 0, 0).applyMatrix4(transform);
    const vertical = new THREE.Vector4(0, -flatHeight / frame.offsetHeight, 0, 0).applyMatrix4(transform);
    const column = vector => [
      canvas.clientWidth * (vector.x + vector.w) / (2 * corner.w),
      canvas.clientHeight * (vector.w - vector.y) / (2 * corner.w),
      0, vector.w / corner.w
    ];
    frame.style.transform = 'matrix3d(' + [...column(horizontal), ...column(vertical), 0, 0, 1, 0, ...column(corner)].join(',') + ')';
  }
  return {
    setActive(next) {
      if (active === next) return;
      active = next;
      layoutView = null;
      haze.visible = starField.visible = active;
      if (!active) {
        toggleFlow(false);
        toggleOrbit(false);
        choreography.hideLabels();
        controls.hidden = identity.hidden = frame.hidden = true;
      }
    },
    advance(view, transitioning, dt) {
      if (active && flow.disabled !== reducedMotion.matches) syncMotionPreference();
      const target = view === 'bird' ? 0 : 1;
      if (layoutView !== view) {
        const wasBird = layoutView === 'bird' || (layoutView === null && lift < .97);
        if (wasBird && target) {
          choreography.beginLift(currentIndex());
          if (active) setScreen('arc');
          moveTo(Math.round(destination), true);
        }
        if (target === 0) {
          if (lift >= .97) choreography.beginLift(currentIndex());
          toggleFlow(false);
        }
        // 地面和平视共用竖立状态。反向切换直接从当前进度返回。
        if (wasBird || target === 0 || layoutView === null) {
          liftStart = lift;
          liftElapsed = 0;
          gathering = active && target === 1 && lift < .97;
        }
        layoutView = view;
      }
      if (!active || reducedMotion.matches) {
        liftElapsed = 1;
        gathering = false;
      } else {
        liftElapsed = Math.min(1, liftElapsed + dt / .85);
      }
      lift = THREE.MathUtils.lerp(liftStart, target, THREE.MathUtils.smoothstep(liftElapsed, 0, 1));
      choreography.setLayout(lift);
      choreography.setParticles(liftElapsed, gathering);
      const screenHeight = THREE.MathUtils.smoothstep(lift, .6, .96);
      const screenOffset = (1 - screenHeight) * 1.45;
      arc.visible = selectedScreen === 'arc' && lift > .63;
      flat.visible = selectedScreen === 'flat' && lift > .63;
      flatFeet.forEach(foot => { foot.visible = flat.visible && lift >= .96; });
      arc.position.y = screenY - screenOffset;
      arc.rotation.x = -.12 * (1 - screenHeight);
      if (flat.visible) {
        if (!reducedMotion.matches && view === 'front') floatTime = (floatTime + dt) % 6;
        const float = reducedMotion.matches || view !== 'front' ? 0 : .095 * (1 - Math.cos(floatTime * Math.PI / 3));
        flat.position.y = flatRestY - screenOffset + float;
      }
      if (!active || !orbiting || view !== 'front' || transitioning) return;
      const current = orbitTime;
      orbitTime += dt;
      const delta = Math.sin(orbitTime * .65) - Math.sin(current * .65);
      orbitCamera(delta * 23, delta * 5);
    },
    render(viewCamera, view, transitioning, left, right, bottom, dt) {
      if (!active) return;
      camera = viewCamera;
      if (mode !== view) {
        mode = view;
        if (view !== 'front' && interaction === 'space') setInteraction('content');
        describeView();
        announce();
      }
      if (arc.visible && lift >= .97) {
        if (flowing && !drag) {
          destination += dt * 0.34;
          if (Math.round(destination) !== Math.round(offset)) announce();
          offset = destination;
        } else if (offset !== destination) {
          offset = THREE.MathUtils.damp(offset, destination, 13, dt);
          if (Math.abs(offset - destination) < 0.0001) offset = destination;
        }
        showPosition();
      }
      const bird = view === 'bird';
      projected.set(layout.x, bird ? .26 : screenY, layout.z + (bird ? 0 : screenZ)).project(camera);
      const visible = projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
      identity.hidden = !visible || transitioning;
      controls.hidden = identity.hidden || bird || lift < .97;
      frame.hidden = controls.hidden || !flat.visible || view !== 'front';
      choreography.project(camera, canvas, bird && visible && !transitioning && lift < .035, left, right, bottom);
      if (identity.hidden) return;
      identity.style.left = left + 20 + 'px';
      controls.style.bottom = bottom + 'px';
      if (!frame.hidden) {
        projectPage();
        if (!reducedMotion.matches) scanTime = (scanTime + dt) % 6;
        frame.style.setProperty('--scan-top', (scanTime / 6 * 100) + '%');
      }
    }
  };
}
