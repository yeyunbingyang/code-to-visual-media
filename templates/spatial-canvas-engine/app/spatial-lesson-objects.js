function createSpatialLessonObjects(host, surface, layout, config, options) {
  const { type, effect, board, makeSprite, view, pause, report, samples } = options;
  const objects = config.objects;
  const byId = new Map(objects.map(item => [item.id, item]));
  const instance = new THREE.Group();
  instance.name = '课件空间组件';
  instance.visible = false;
  const plateHeight = layout.center[1] + .035;
  const guides = new THREE.Group();
  instance.add(guides);
  const placements = new Map();
  const links = new Set();
  const features = new Map();
  const animated = !!effect;
  const bounds = { x: 0, z: 0, width: 1, depth: 1 };
  const raster = [1000, 420];
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const mix = (a, b, t) => a.map((value, i) => THREE.MathUtils.lerp(value, b[i], t));
  let selected = objects.find(item => item.axis).id;
  let active = false;
  let drag = null;
  let note = '';
  let lastFrameKey;
  let frame = { mode: 'bird', rise: 0, stage: 0, progress: 0, stepProgress: 0 };
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0));

  const panel = document.createElement('div');
  panel.className = 'lesson-object-stage';
  const viewport = document.createElement('div');
  viewport.className = 'lesson-object-viewport';
  const flat = svg('svg', { viewBox: '0 0 1000 420', preserveAspectRatio: 'none', 'aria-label': '组件平面图' });
  viewport.append(flat);
  const controls = document.createElement('div');
  controls.className = 'lesson-object-controls';
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', '选择空间组件');
  for (const item of objects) picker.add(new Option(item.label, item.id));
  const place = button('放到槽位', () => placeSelected());
  const reset = button('复位', () => resetSelected());
  const status = document.createElement('output');
  status.setAttribute('aria-live', 'polite');
  controls.append(picker, place, reset, status);
  const controlSlot = document.createElement('div');
  controlSlot.append(controls);
  panel.append(viewport, controlSlot);
  host.append(panel);

  function svg(name, attributes = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    return el;
  }

  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.onclick = action;
    return el;
  }

  function mesh(color) {
    const value = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({
      color, roughness: .67, metalness: .04
    }));
    value.castShadow = true;
    value.receiveShadow = true;
    return value;
  }

  function label(text, width, height) {
    return makeSprite(text, [0, 0, 0], {
      w: width, h: height, texW: 384, texH: 96, fontSize: 61, color: '#17342d'
    });
  }

  function line(color, shape = new THREE.Line()) {
    shape.geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    shape.material = new THREE.LineBasicMaterial({ color, transparent: true });
    shape.frustumCulled = false;
    return shape;
  }

  function updateLine(shape, a, b) {
    const vertices = shape.geometry.attributes.position;
    vertices.setXYZ(0, a.x, a.y, a.z);
    vertices.setXYZ(1, b.x, b.y, b.z);
    vertices.needsUpdate = true;
  }

  const routeLayer = svg('g');
  const slotLayer = svg('g');
  const objectLayer = svg('g');
  const annotationLayer = svg('g');
  flat.append(routeLayer, slotLayer, objectLayer, annotationLayer);
  for (const item of objects) {
    const field = svg('g', { 'data-object': item.id, role: 'button', 'aria-label': item.label, tabindex: 0 });
    const outline = svg('rect', { rx: 10, fill: item.color });
    const text = svg('text', { 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    text.textContent = item.label;
    const cells = type === 'structure' && item.id === 'layer-2' ? Array.from({ length: 4 }, () => svg('rect', { rx: 3, class: 'lesson-section-cell' })) : [];
    field.append(outline, ...cells, text);
    objectLayer.append(field);

    const group = new THREE.Group();
    group.name = item.label;
    group.userData.pick = { type: 'lesson-object', id: item.id, title: item.label, owner: panel };
    const solid = mesh(item.color);
    const inset = mesh(item.port ? '#f8e5c6' : type === 'device' ? '#53766d' : '#d4e6dd');
    group.add(solid, inset, label(item.label, item.port ? 1.10 : 1.50, .30));
    const parts = cells.map(() => mesh('#497e70'));
    parts.forEach(part => group.add(part));
    const reading = type === 'device' ? label(samples.at(-1) + '%', .85, .27) : null;
    if (reading) group.add(reading);
    instance.add(group);

    let slot, guide, rail, flatGuide;
    if (item.slot) {
      slot = svg('rect', { rx: 9, class: 'lesson-slot', 'data-slot': item.id });
      flatGuide = svg('line', { class: 'lesson-rail' });
      slotLayer.append(flatGuide, slot);
      guide = mesh(item.port ? '#468272' : '#8ab2a2');
      guide.name = item.id + ' 槽位';
      guide.castShadow = false;
      guide.material.transparent = true;
      guide.material.opacity = .55;
      rail = line('#6d9c8e');
      guides.add(guide, rail);
    }
    features.set(item.id, { field, outline, text, cells, group, solid, inset, parts, reading, slot, guide, rail, flatGuide });
  }

  function makeRoute(ids) {
    return ids.slice(1).map((id, index) => {
      const segment = svg('line', { class: 'lesson-route' });
      const dot = svg('circle', { class: 'lesson-particle', r: 7 });
      const pointer = svg('polygon', { points: '-11,-8 12,0 -11,8', class: 'lesson-particle' });
      const payload = effect === 'stream' ? svg('text') : null;
      const wire = line('#508479');
      const particle = new THREE.Mesh(new THREE.SphereGeometry(.089, 12, 8), new THREE.MeshBasicMaterial({ color: '#a94926' }));
      const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), .31, 0x994524, .19, .12);
      routeLayer.append(segment, dot, pointer);
      instance.add(wire, particle, arrow);
      let dataLabel;
      if (payload) {
        const value = samples[Number(ids[1].slice(-1))] + ' 单位';
        payload.textContent = value;
        routeLayer.append(payload);
        dataLabel = label(value, .94, .24);
        instance.add(dataLabel);
      }
      return { from: ids[index], to: id, segment, dot, pointer, payload, dataLabel, wire, particle, arrow };
    });
  }

  if (effect === 'loop') byId.set('return-rail', { id: 'return-rail', start: [.54, .96, .18] });
  const routes = config.paths?.map((ids, index) =>
    makeRoute(effect === 'loop' && index === 0 ? [...ids, 'return-rail', 'source'] : ids)) || [];
  const pulse = effect === 'node-pulse' ? {
    outline: svg('ellipse', { class: 'lesson-pulse' }),
    ring: new THREE.Mesh(new THREE.RingGeometry(.88, 1, 32),
      new THREE.MeshBasicMaterial({ color: '#ad4f25', side: THREE.DoubleSide, transparent: true, depthWrite: false }))
  } : null;
  if (pulse) {
    pulse.ring.rotation.x = -Math.PI / 2;
    annotationLayer.append(pulse.outline);
    instance.add(pulse.ring);
  }
  const orbit = effect === 'orbit' ? Array.from({ length: 3 }, () => {
    const dot = svg('circle', { class: 'lesson-particle', r: 10 });
    annotationLayer.append(dot);
    const solid = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshStandardMaterial({ color: '#ad4f25' }));
    instance.add(solid);
    return { dot, solid };
  }) : [];
  const dimension = effect === 'dimensions' ? {
    flat: svg('path', { class: 'lesson-dimension' }),
    text: svg('text', { 'text-anchor': 'middle' }),
    lines: Array.from({ length: 3 }, () => line('#276456')),
    labels: new Map(objects.map(item => [item.id, label(item.widthMm + ' mm', 1.18, .27)]))
  } : null;
  if (dimension) {
    annotationLayer.append(dimension.flat, dimension.text);
    instance.add(...dimension.lines, ...dimension.labels.values());
  }

  function measure() {
    let x = 0, z = 0;
    for (let node = viewport; node && node !== surface; node = node.offsetParent) {
      x += node.offsetLeft;
      z += node.offsetTop;
    }
    if (!viewport.offsetWidth || !viewport.offsetHeight) return;
    bounds.x = (x / surface.offsetWidth - .5) * layout.width;
    bounds.z = (z / surface.offsetHeight - .5) * layout.depth;
    bounds.width = viewport.offsetWidth / surface.offsetWidth * layout.width;
    bounds.depth = viewport.offsetHeight / surface.offsetHeight * layout.depth;
  }

  // 鸟瞰用纵向错位表达高度，地面和平视保留相同的板面坐标与真实高度。
  function flatPoint(point) {
    return [point[0] * raster[0], (point[1] - (type === 'structure' ? point[2] * .27 : 0)) * raster[1]];
  }

  function local(point, rise = frame.rise) {
    return new THREE.Vector3(bounds.x + point[0] * bounds.width, plateHeight + point[2] * rise,
      bounds.z + point[1] * bounds.depth);
  }

  function world(point, rise) {
    return local(point, rise).add(board.position);
  }

  function pose(item, i) {
    const { stage, progress, stepProgress } = frame;
    if (!animated) return item.start;
    if (type === 'stack') {
      const order = i - 1;
      const stacked = [.5 + order * .055, .29 - order * .025, .14 + i * .22];
      if (effect === 'layers') {
        if (stage < 2) return mix(stacked, item.start, stage === 0 ? 0 : stepProgress);
        return mix(item.start, item.slot, stage === 2 ? stepProgress : 1);
      }
      if (effect === 'parallax') return [item.start[0] + (progress - .5) * (.08 + i * .05), .38, item.start[2] + i * .24];
      if (effect === 'layered-scene') return mix(stacked, item.slot, clamp(progress * 2.3 - .33 * i));
    }
    if (type === 'structure') {
      if (effect === 'assembly') {
        const separated = [0, stepProgress, 1, 1 - stepProgress][stage];
        return mix(item.slot, item.start, separated);
      }
      if (effect === 'explode') return mix(item.slot, item.start, 1 - Math.abs(progress * 2 - 1));
      if (effect === 'assemble') return mix(item.start, item.slot, clamp(progress * 3 - i));
      if (effect === 'separate') return mix(item.slot, item.start, progress);
      return item.slot;
    }
    return item.start;
  }

  function position(item, i = objects.indexOf(item)) {
    return drag && drag.id === item.id ? drag.preview : placements.get(item.id) || pose(item, i);
  }

  function rect(element, item, point) {
    const [x, z] = flatPoint(point);
    const w = item.size[0] * raster[0], d = item.size[1] * raster[1];
    element.setAttribute('x', x - w / 2);
    element.setAttribute('y', z - d / 2);
    element.setAttribute('width', w);
    element.setAttribute('height', d);
  }

  function svgLine(element, a, b) {
    const [x1, y1] = flatPoint(a), [x2, y2] = flatPoint(b);
    for (const [key, value] of Object.entries({ x1, y1, x2, y2 })) element.setAttribute(key, value);
  }

  function updateObject(item, i) {
    const model = features.get(item.id);
    const point = position(item, i);
    const [x, y] = flatPoint(point);
    const section = effect === 'section' && frame.progress >= .5 && model.parts.length;
    const turning = effect === 'rotate' ? frame.progress * Math.PI * 2 : 0;
    const width = effect === 'transform' ? 1 + Math.sin(frame.progress * Math.PI) * .35 : 1;
    const inFocus = (effect === 'flow' && frame.stage === 3 && item.id === 'result') ||
      (effect === 'layers' && frame.stage === 3 && i === 1);
    const pulse = effect === 'node-pulse' && item.id === 'node-0' ?
      Math.max(0, 1 - Math.abs(frame.progress - .81) * 8) : 0;
    const picked = item.id === selected;
    model.field.setAttribute('aria-pressed', String(picked));
    model.field.classList.toggle('is-active', picked || inFocus);
    model.field.classList.toggle('is-section', !!section);
    model.field.style.opacity = effect === 'depth-blur' && i !== 1 ? 1 - frame.progress * .55 : 1;
    rect(model.outline, item, point);
    model.text.setAttribute('x', x);
    model.text.setAttribute('y', y);
    if (type === 'structure') model.text.setAttribute('x', x - item.size[0] * raster[0] / 2 - 65);
    model.field.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' +
      turning * 180 / Math.PI + ') scale(' + (width + pulse * .12) + ' ' + (1 + pulse * .12) + ') translate(' + -x + ' ' + -y + ')');
    model.group.position.copy(local(point));
    model.group.rotation.y = turning;
    const [w, d, h] = item.size;
    const thickness = h * Math.max(.02, frame.rise);
    model.solid.scale.set(w * bounds.width * width * (1 + pulse * .15), thickness, d * bounds.depth * (1 + pulse * .15));
    model.solid.position.y = thickness * .5;
    model.solid.material.color.set(picked || inFocus ? '#e6aa6f' : item.color);
    model.solid.material.transparent = !!section || effect === 'depth-blur' && i !== 1;
    model.solid.material.opacity = section ? .26 : Number(model.field.style.opacity);
    const { scale } = model.solid;
    model.inset.scale.set(scale.x * .68, Math.max(thickness * .1, .008), scale.z * .48);
    model.inset.position.y = thickness + .012;
    model.inset.visible = !section;
    model.group.children[2].position.set(0, thickness + .20 * frame.rise, scale.z * .25);
    if (model.reading) {
      model.reading.position.set(0, thickness * .56, scale.z * .51 + .018);
      model.reading.visible = placements.has(item.id);
    }
    model.parts.forEach((part, index) => {
      part.visible = !!section;
      part.scale.set(scale.x * .14, thickness * .85, scale.z * .48);
      part.position.set((index - 1.5) * scale.x * .20, thickness * .55, 0);
      const cell = model.cells[index];
      cell.style.display = section ? '' : 'none';
      cell.setAttribute('x', x + (index - 1.85) * w * raster[0] * .20);
      cell.setAttribute('y', y - d * raster[1] * .25);
      cell.setAttribute('width', w * raster[0] * .14);
      cell.setAttribute('height', d * raster[1] * .50);
    });
    if (!item.slot) return;
    const close = drag?.id === item.id && validSlot(item, point);
    rect(model.slot, item, item.slot);
    model.slot.classList.toggle('is-valid', close || placements.has(item.id));
    svgLine(model.flatGuide, point, item.slot);
    model.guide.position.copy(local(item.slot, item.axis === 'vertical' ? frame.rise : 0));
    model.guide.scale.set(w * bounds.width * 1.02, .028, d * bounds.depth * 1.06);
    model.guide.material.color.set(close ? '#c2783e' : '#8ab2a2');
    updateLine(model.rail, local(point), local(item.slot));
  }

  function updateRoutes() {
    const { stage, stepProgress, progress } = frame;
    const loop = effect === 'loop';
    routes.forEach((segments, row) => segments.forEach((item, index) => {
      const from = byId.get(item.from), to = byId.get(item.to);
      const start = position(from), end = position(to);
      // 未接入时，连线停在当前接头，接入后显示完整路径。
      const plugged = links.has('plug-' + row);
      const playbackPath = animated && (effect !== 'flow' || stage >= 1);
      const complete = plugged || playbackPath;
      const visible = !(effect === 'flow' && stage === 0) && (index === 0 || complete);
      const length = effect === 'flow' && stage === 1 ? stepProgress : 1;
      const target = mix(start, end, length);
      svgLine(item.segment, start, target);
      item.segment.style.display = visible ? '' : 'none';
      item.segment.classList.toggle('is-linked', plugged || effect === 'flow' && stage === 3);
      const origin = local(start), endpoint = local(target);
      origin.y += .24 * frame.rise;
      endpoint.y += .24 * frame.rise;
      updateLine(item.wire, origin, endpoint);
      item.wire.visible = visible;
      item.wire.material.color.set(plugged || effect === 'flow' && stage === 3 ? '#267158' : '#7a9e93');
      const phase = effect === 'flow' ? (stepProgress - row * .1) * 3 :
        effect === 'node-pulse' ? Math.min(2, progress * 2.6) : progress * segments.length;
      const leg = Math.floor(phase);
      const moving = visible && (effect === 'flow' ? stage === 2 : animated) && leg === index &&
        (!(loop || effect === 'node-pulse') || row === 0) && (index === 0 || complete);
      const travel = phase - leg;
      const location = origin.clone().lerp(endpoint, travel);
      const [x, z] = flatPoint(mix(start, target, travel));
      item.dot.setAttribute('cx', x);
      item.dot.setAttribute('cy', z);
      const isArrow = effect === 'direction-flow' || loop;
      item.dot.style.display = moving && !isArrow ? '' : 'none';
      item.pointer.style.display = moving && isArrow ? '' : 'none';
      if (moving && isArrow) {
        const [startX, startZ] = flatPoint(start), [endX, endZ] = flatPoint(target);
        const angle = Math.atan2(endZ - startZ, endX - startX) * 180 / Math.PI;
        item.pointer.setAttribute('transform', 'translate(' + x + ' ' + z + ') rotate(' + angle + ')');
      }
      if (item.payload) {
        item.payload.style.display = moving ? '' : 'none';
        item.payload.setAttribute('x', x + 12);
        item.payload.setAttribute('y', z - 11);
        item.dataLabel.visible = moving;
        item.dataLabel.position.copy(location).y += .26;
      }
      item.particle.position.copy(location);
      item.particle.visible = moving && !isArrow;
      item.arrow.visible = moving && isArrow;
      if (item.arrow.visible && origin.distanceToSquared(endpoint) > .0001) {
        item.arrow.position.copy(location);
        item.arrow.setDirection(endpoint.clone().sub(origin).normalize());
      }
    }));
  }

  function updateDetails() {
    if (pulse) {
      const node = byId.get('node-0');
      const point = position(node);
      const phase = clamp((frame.progress - .75) * 4);
      const growth = .62 + phase * .43;
      const [x, y] = flatPoint(point);
      pulse.outline.setAttribute('cx', x);
      pulse.outline.setAttribute('cy', y);
      pulse.outline.setAttribute('rx', node.size[0] * raster[0] * growth);
      pulse.outline.setAttribute('ry', node.size[1] * raster[1] * growth);
      const opacity = frame.progress > .75 ? 1 - phase : 0;
      pulse.outline.style.opacity = opacity;
      pulse.ring.material.opacity = opacity;
      pulse.ring.position.copy(local(point)).y += .04;
      pulse.ring.scale.set(node.size[0] * bounds.width * growth, node.size[1] * bounds.depth * growth, 1);
    }
    for (const [i, entry] of orbit.entries()) {
      const angle = frame.progress * Math.PI * 2 + i * Math.PI * 2 / orbit.length;
      const center = position(objects[1]);
      const point = [center[0] + Math.cos(angle) * .25, center[1] + Math.sin(angle) * .26, center[2] + .32];
      entry.solid.position.copy(local(point));
      const [x, y] = flatPoint(point);
      entry.dot.setAttribute('cx', x);
      entry.dot.setAttribute('cy', y);
    }
    if (!dimension) return;
    const item = byId.get(selected);
    const center = position(item);
    const a = [center[0] - item.size[0] * .5, center[1] + item.size[1] * .5, center[2]];
    const b = [center[0] + item.size[0] * .5, a[1], a[2]];
    const aEnd = [a[0], a[1] + .10, a[2]], bEnd = [b[0], b[1] + .10, b[2]];
    updateLine(dimension.lines[0], local(a), local(aEnd));
    updateLine(dimension.lines[1], local(b), local(bEnd));
    updateLine(dimension.lines[2], local(aEnd), local(bEnd));
    for (const [id, entry] of dimension.labels) {
      entry.visible = id === selected;
      if (entry.visible) entry.position.copy(local(mix(aEnd, bEnd, .5))).y += .13;
    }
    dimension.text.textContent = item.widthMm + ' mm';
    const [ax, ay] = flatPoint(a), [bx, by] = flatPoint(b), [, endY] = flatPoint(aEnd);
    dimension.flat.setAttribute('d', 'M' + ax + ' ' + ay + 'V' + endY + 'H' + bx + 'V' + by);
    dimension.text.setAttribute('x', (ax + bx) / 2);
    dimension.text.setAttribute('y', endY + 30);
    const opacity = clamp(frame.progress * 2);
    dimension.flat.style.opacity = opacity;
    dimension.text.style.opacity = opacity;
    dimension.lines.forEach(entry => { entry.material.opacity = opacity; });
    dimension.labels.get(selected).material.opacity = opacity;
  }

  function syncControls() {
    const item = byId.get(selected);
    picker.value = selected;
    place.disabled = !item.slot;
    reset.disabled = !item.slot;
    const label = item.port ? '接入端口' : item.axis === 'vertical' ? '装入导轨' : '放到槽位';
    if (place.textContent !== label) place.textContent = label;
    const reading = type === 'device' && placements.has(item.id) ? ' · 当前读数 ' + samples.at(-1) + '%' : '';
    const message = item.label + ' · ' + (note || (links.has(selected) ? '已接入 ' + byId.get(item.port).label :
      placements.has(selected) ? '已归位' : item.slot ? '可拖动，也可用放置按钮' : '已选中')) + reading;
    if (status.textContent !== message) status.textContent = message;
    if (active) report(message);
  }

  function draw(next) {
    if (next) frame = next;
    if (!active) return;
    measure();
    const key = [frame.mode, frame.stage, ...Object.values(bounds), ...[frame.progress, frame.stepProgress, frame.rise].map(value => Math.round(value * 500))].join();
    if (next && key === lastFrameKey) return;
    lastFrameKey = key;
    panel.dataset.mode = frame.mode;
    instance.visible = frame.mode !== 'bird' && frame.rise > 0;
    objects.forEach(updateObject);
    updateRoutes();
    updateDetails();
    syncControls();
  }

  function choose(id) {
    if (!active || !byId.has(id)) return;
    if (selected !== id) note = '';
    selected = id;
    draw();
  }

  function validSlot(item, point) {
    if (!item.slot) return false;
    if (item.axis === 'vertical') return Math.abs(point[2] - item.slot[2]) < .27;
    const [x, z] = item.slot;
    return Math.abs(point[0] - x) < (item.port ? .061 : .095) &&
      Math.abs(point[1] - z) < (item.port ? .085 : .14);
  }

  function commit(item) {
    placements.set(item.id, item.slot);
    if (item.port) links.add(item.id);
    note = item.port ? '已接入 ' + byId.get(item.port).label : '已吸附到槽位';
    draw();
  }

  function placeSelected() {
    const item = byId.get(selected);
    if (!item.slot) return;
    pause();
    commit(item);
  }

  function resetSelected() {
    pause();
    placements.delete(selected);
    links.delete(selected);
    note = '已复位';
    draw();
  }

  function pointOnPlane(event, height) {
    const { camera, canvas } = view();
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((event.clientX - rect.left) * 2 / rect.width - 1,
      1 - (event.clientY - rect.top) * 2 / rect.height), camera);
    plane.constant = -height;
    return ray.ray.intersectPlane(plane, hit)?.clone();
  }

  function screen(point, rise) {
    const { camera, canvas } = view();
    const screenPoint = world(point, rise).project(camera);
    const rect = canvas.getBoundingClientRect();
    return new THREE.Vector2(rect.left + (screenPoint.x + 1) * rect.width / 2,
      rect.top + (1 - screenPoint.y) * rect.height / 2);
  }

  function begin(id, event) {
    if (!active || !byId.has(id)) return false;
    choose(id);
    const item = byId.get(id);
    // 只读的节点仍可命中与选择，拖动不会启动相机平移。
    if (!item.axis) return true;
    const start = position(item);
    const rise = frame.mode === 'bird' ? 0 : Math.max(frame.rise, .3);
    const pointer = new THREE.Vector2(event.clientX, event.clientY);
    const level = world(start, rise).y;
    const axis = item.axis === 'vertical' ? screen([start[0], start[1] - (rise ? 0 : .27), start[2] + 1], rise)
      .sub(screen(start, rise)) : null;
    const anchor = axis ? null : pointOnPlane(event, level);
    drag = { id, pointerId: event.pointerId, start, preview: start, pointer, axis, anchor, level, moved: false };
    return true;
  }

  function move(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const delta = new THREE.Vector2(event.clientX, event.clientY).sub(drag.pointer);
    if (!drag.moved) {
      if (delta.lengthSq() < 16) return;
      pause();
      drag.moved = true;
    }
    const item = byId.get(drag.id);
    if (drag.axis) {
      if (drag.axis.lengthSq() < 4) return;
      drag.preview = [drag.start[0], drag.start[1], clamp(drag.start[2] + delta.dot(drag.axis) / drag.axis.lengthSq(), .15, 2.16)];
    } else {
      const point = pointOnPlane(event, drag.level);
      if (!point || !drag.anchor) return;
      drag.preview = [
        clamp(drag.start[0] + (point.x - drag.anchor.x) / bounds.width, item.size[0] / 2, 1 - item.size[0] / 2),
        clamp(drag.start[1] + (point.z - drag.anchor.z) / bounds.depth, item.size[1] / 2, 1 - item.size[1] / 2),
        drag.start[2]
      ];
    }
    note = validSlot(item, drag.preview) ? '松开即可吸附' : '拖向标记的槽位';
    draw();
  }

  function finish(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    // pointerup 也取样，避免快速拖动的最后一个位置漏掉。
    if (drag.moved) move(event);
    const { id, preview, moved } = drag;
    drag = null;
    const item = byId.get(id);
    if (moved && validSlot(item, preview)) commit(item);
    else {
      if (moved) note = '未进入槽位，已回到原位';
      draw();
    }
  }

  function cancel() {
    if (!drag) return false;
    const { moved } = drag;
    drag = null;
    if (moved) note = '已取消拖动';
    draw();
    return true;
  }

  flat.addEventListener('pointerdown', event => {
    const target = event.target.closest('[data-object]');
    if (event.button !== 0 || !target || frame.mode !== 'bird') return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    if (begin(target.dataset.object, event)) flat.setPointerCapture(event.pointerId);
  });
  flat.addEventListener('pointermove', move);
  flat.addEventListener('pointerup', finish);
  flat.addEventListener('pointercancel', cancel);
  flat.addEventListener('lostpointercapture', cancel);
  flat.addEventListener('keydown', event => {
    const item = event.target.closest('[data-object]');
    if (!item || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    choose(item.dataset.object);
    if (event.key === ' ') placeSelected();
  });
  picker.onchange = () => choose(picker.value);

  return {
    owner: panel,
    draw,
    dockControls(dock) {
      if (dock) {
        controlSlot.style.minHeight = controls.offsetHeight + 'px';
        dock.append(controls);
      } else {
        controlSlot.append(controls);
        controlSlot.style.minHeight = '';
      }
    },
    begin,
    move,
    finish,
    cancel,
    setActive(value) {
      if (!value) cancel();
      active = value;
      if (value) {
        board.add(instance);
        draw();
      } else {
        instance.visible = false;
        instance.removeFromParent();
      }
    },
    replay() {
      cancel();
      placements.clear();
      links.clear();
      note = '';
    }
  };
}
