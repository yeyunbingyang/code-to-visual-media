function createHolographicChoreography(layout, group, items, glowMap, beltTexture, openItem) {
  const {width, depth, screenY, screenZ} = layout;
  const atlas = new THREE.Group();
  atlas.name = '全息鸟瞰内容';
  group.add(atlas);

  const labels = document.createElement('div');
  labels.className = 'holographic-atlas';
  labels.setAttribute('role', 'group');
  labels.setAttribute('aria-label', '全息内容总览');
  labels.hidden = true;
  document.body.append(labels);

  const summaries = [
    '在三维空间呈现数字内容。', '保留网页点击、滚动和链接。',
    '冷色玻璃、分层边框与扫描线。', '中央平缓，两翼向观众环抱。',
    '从最后一段继续回到第一段。', '从上方、斜侧和正面观察。',
    '星点、地面光环与粒子汇聚。', '网页和空间场景分别加载。'
  ];
  const tileWidth = width * .224;
  const tileDepth = depth * .33;
  const tileGeometry = new THREE.BoxGeometry(tileWidth, .065, tileDepth);
  const outlineGeometry = new THREE.EdgesGeometry(tileGeometry);
  const faceGeometry = new THREE.PlaneGeometry(tileWidth - .08, tileDepth - .08);
  const tiles = items.map(([number, , title], index) => {
    const tile = new THREE.Group();
    tile.name = title;
    const x = (index % 4 - 1.5) * width * .237;
    const z = (Math.floor(index / 4) - .5) * depth * .37 + .14;
    const surface = new THREE.Mesh(tileGeometry, new THREE.MeshBasicMaterial({color:0x0a2032, toneMapped:false}));
    const outline = new THREE.LineSegments(outlineGeometry,
      new THREE.LineBasicMaterial({color:0x31667e, toneMapped:false}));
    const map = beltTexture.clone();
    map.repeat.x = 1 / items.length;
    map.offset.x = index / items.length;
    const face = new THREE.Mesh(faceGeometry, new THREE.MeshBasicMaterial({map, toneMapped:false}));
    face.position.y = .035;
    face.rotation.x = -Math.PI / 2;
    face.visible = false;
    tile.add(surface, outline, face);
    atlas.add(tile);

    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'holographic-atlas-label';
    const heading = document.createElement('strong');
    const sequence = document.createElement('span');
    sequence.className = 'holographic-atlas-number';
    sequence.textContent = number;
    heading.append(sequence, title);
    const description = document.createElement('span');
    description.className = 'holographic-atlas-caption';
    description.textContent = summaries[index];
    label.append(heading, description);
    label.setAttribute('aria-label', title + '。' + summaries[index] + ' 在平视弧屏打开');
    label.addEventListener('click', () => openItem(index));
    labels.append(label);
    return {tile, label, surface, outline, face, x, z};
  });

  const source = [
    new THREE.Vector3(-width * .43, .32, depth * .42),
    new THREE.Vector3(0, .32, depth * .46),
    new THREE.Vector3(width * .43, .32, depth * .42)
  ];
  const target = new THREE.Vector3();
  const paths = source.map((start, index) => new THREE.CubicBezierCurve3(
    start,
    new THREE.Vector3(start.x * .92, .7, start.z - .45),
    new THREE.Vector3(start.x * .32, screenY * .92 + (index === 1 ? .95 : .43), .82),
    target
  ));
  const count = 35;
  const particlePositions = new THREE.Float32BufferAttribute(new Float32Array(paths.length * count * 3), 3);
  particlePositions.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry().setAttribute('position', particlePositions);
  const particles = new THREE.Points(geometry, new THREE.PointsMaterial({
    color:0x87e9ff, map:glowMap, size:.27, transparent:true, depthWrite:false,
    blending:THREE.AdditiveBlending, toneMapped:false
  }));
  particles.name = '全息汇聚粒子';
  particles.visible = false;
  particles.frustumCulled = false;
  const guides = paths.map(() => {
    const positions = new THREE.Float32BufferAttribute(new Float32Array(25 * 3), 3);
    const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', positions),
      new THREE.LineBasicMaterial({color:0x4bcdfa, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false}));
    line.frustumCulled = false;
    line.visible = false;
    group.add(line);
    return line;
  });
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({
    color:0x8feaff, map:glowMap, transparent:true, depthWrite:false,
    blending:THREE.AdditiveBlending, toneMapped:false
  }));
  flash.name = '全息汇聚落点';
  flash.visible = false;
  group.add(particles, flash);

  const point = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const foot = new THREE.Vector3();
  let highlighted = -1;
  let liftingIndex = 0;
  function select(index) {
    if (index === highlighted) return;
    highlighted = index;
    tiles.forEach(({label, surface, outline}, i) => {
      const selected = index === i;
      label.setAttribute('aria-current', String(selected));
      outline.material.color.setHex(selected ? 0x6cdbf3 : 0x31667e);
      surface.material.color.setHex(selected ? 0x11374d : 0x0a2032);
    });
  }

  return {
    select,
    beginLift(index) {
      liftingIndex = index;
    },
    setLayout(rise) {
      atlas.visible = rise < .97;
      if (!atlas.visible) return;
      const gather = THREE.MathUtils.smoothstep(rise, 0, .73);
      tiles.forEach(({tile, face, x, z}, index) => {
        const focal = index === liftingIndex;
        tile.visible = focal || gather < 1;
        face.visible = focal && rise > .035;
        if (focal) {
          // 同一片内容沿空间弧线抬起，旋转后正面朝向观众。
          tile.position.set(
            THREE.MathUtils.lerp(x, 0, rise),
            THREE.MathUtils.lerp(.26, screenY, rise) + Math.sin(Math.PI * rise) * .63,
            THREE.MathUtils.lerp(z, screenZ + .19, rise) + Math.sin(Math.PI * rise) * .78
          );
          tile.rotation.x = Math.PI / 2 * rise;
          tile.scale.set(1 + rise * .35, 1, 1 + rise * .34);
          return;
        }
        tile.position.set(x * (1 - gather * .83), .26 + gather * .08, THREE.MathUtils.lerp(z, screenZ + .95, gather));
        tile.rotation.x = 0;
        tile.scale.setScalar(1 - gather * .88);
      });
    },
    setParticles(progress, visible) {
      const playing = visible && progress < 1;
      particles.visible = playing;
      flash.visible = false;
      for (const guide of guides) guide.visible = playing;
      if (!playing) return;

      // 三条路径共用同一个终点，在落点短暂增强亮度。
      target.set(0, screenY, screenZ + .34);
      let written = 0;
      paths.forEach((path, index) => {
        const line = guides[index];
        const rail = line.geometry.attributes.position;
        const lead = Math.min(1, progress * 1.8);
        for (let i = 0; i < rail.count; i++) {
          path.getPoint(i / (rail.count - 1) * lead, point);
          rail.setXYZ(i, point.x, point.y, point.z);
        }
        rail.needsUpdate = true;
        line.material.opacity = .48 * Math.sin(Math.PI * progress);

        for (let i = 0; i < count; i++) {
          const travel = (progress - (i % 12) * .021 - index * .035) / .66;
          if (travel <= 0 || travel >= 1) continue;
          path.getPoint(travel, point);
          const spread = Math.sin(Math.PI * travel) * (.075 + Math.floor(i / 12) * .09);
          point.x += Math.sin(i * 2.4 + travel * 8) * spread;
          point.y += Math.cos(i * 1.8 + travel * 7) * spread;
          point.z += Math.sin(i * 1.2) * spread;
          particlePositions.setXYZ(written++, point.x, point.y, point.z);
        }
      });
      geometry.setDrawRange(0, written);
      particlePositions.needsUpdate = true;
      particles.material.opacity = Math.min(1, progress * 9) * .95;
      const pulse = Math.max(0, 1 - Math.abs(progress - .89) / .11);
      flash.visible = pulse > 0;
      flash.position.copy(target);
      flash.scale.setScalar(.55 + pulse * 1.35);
      flash.material.opacity = pulse * .78;
    },
    project(camera, canvas, visible, left, right, bottom) {
      labels.hidden = !visible;
      if (!visible) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      for (const {tile, label} of tiles) {
        tile.getWorldPosition(point);
        corner.copy(point);
        corner.x += tileWidth / 2;
        foot.copy(point);
        foot.z += tileDepth / 2;
        point.project(camera);
        corner.project(camera);
        foot.project(camera);
        const x = (point.x + 1) * width / 2;
        const y = (1 - point.y) * height / 2;
        const boxWidth = Math.abs(corner.x - point.x) * width;
        label.hidden = point.z < -1 || point.z > 1 || x - boxWidth / 2 < left + 4 ||
          x + boxWidth / 2 > right - 4 || y < 87 || y > height - bottom - 21 || boxWidth < 54;
        if (label.hidden) continue;
        label.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
        label.style.width = Math.floor(boxWidth - 10) + 'px';
        label.style.height = Math.max(32, Math.floor(Math.abs(foot.y - point.y) * height - 10)) + 'px';
        label.classList.toggle('is-distant', boxWidth < 115);
      }
    },
    hideLabels() { labels.hidden = true; }
  };
}
