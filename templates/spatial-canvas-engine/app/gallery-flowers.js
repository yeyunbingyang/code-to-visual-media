function createGalleryFlowers(board, layout, pedestals, picker) {
  const styles = {
    natural: {
      colors:[['#bf75a7','#e28da4','#9e76be'],['#f6dfb8','#e9b78d','#eadbd7'],['#668bd4','#97b6e9','#6658af']],
      bed:0x4c3b50, height:[1,1,1],
      surface:{roughness:.72, clearcoat:.05, sheen:.28, sheenColor:0xe4a7c1, sheenRoughness:.72},
      core:['#e3ba63','#f0d79b','#f4debb']
    },
    porcelain: {
      colors:[['#b79ac8','#ecd9d4','#aa8cbc'],['#fff0d1','#dbccd9','#cab3df'],['#91a7cd','#e6d9e4','#b19ecd']],
      bed:0x8f769e, height:[.65,.64,.78],
      surface:{roughness:.29, clearcoat:.46, clearcoatRoughness:.25},
      core:['#cfa65f','#f1d5a2','#dcb77f']
    },
    crystal: {
      colors:[['#b585db','#9362c2','#c3a6f1'],['#ddc9f2','#c0a7e8','#a6bee9'],['#73a8df','#9fbdf0','#b09fef']],
      surface:{roughness:.2, metalness:.10, transmission:.27, thickness:.35, ior:1.46,
        clearcoat:.8, clearcoatRoughness:.13, iridescence:.32},
      bed:0x453265, height:[1.08,.92,1.02],
      core:['#cfc4fc','#f0e4fd','#b6dbf3']
    }
  };
  const material = Object.fromEntries(Object.entries(styles).map(([name, style]) => [
    name,new THREE.MeshPhysicalMaterial({vertexColors:true,...style.surface})
  ]));
  const flowerGroup = new THREE.Group();
  flowerGroup.name = '肖像立体花毯';
  board.add(flowerGroup);

  // 每种花型生成一次曲面，再在整块底板上反复使用。
  function bloomGeometry(rings, ripple) {
    const positions = [], colors = [], indices = [];
    const rows = 6, columns = 5;
    for (const [amount, start, length, width, lift, cup, rotation] of rings) {
      for (let petal = 0; petal < amount; petal++) {
        const angle = petal * Math.PI * 2 / amount + rotation;
        const directionX = Math.cos(angle), directionZ = Math.sin(angle);
        const variation = 1 + Math.sin(petal * 14.73 + rotation) * .095;
        const offset = positions.length / 3;
        for (let row = 0; row < rows; row++) {
          const t = row / (rows - 1);
          const bulge = Math.sin(Math.PI * (.07 + .87 * t)) ** .73;
          for (let col = 0; col < columns; col++) {
            const v = col / (columns - 1) * 2 - 1;
            const forward = start + t * length * variation;
            const sideways = v * width * bulge;
            const x = directionX * forward - directionZ * sideways;
            const z = directionZ * forward + directionX * sideways;
            const stretch = Math.max(1, Math.hypot(x,z));
            const edge = Math.abs(v) ** 2;
            const y = lift + Math.sin(t * Math.PI * .95) * .12 + cup * t ** 2
              + edge * bulge * .12 + Math.sin(t * 10 + v * 4 + petal) * ripple * t;
            positions.push(x / stretch, y, z / stretch);
            const tint = .39 + .57 * t + edge * .035;
            colors.push(tint, tint * (.91 + .085 * t), tint * (.94 + .055 * t));
            if (row > 0 && col > 0) {
              const a = offset + (row - 1) * columns + col - 1;
              const b = a + 1, c = a + columns, d = c + 1;
              indices.push(a,b,c,b,d,c);
            }
          }
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  const wide = bloomGeometry([[5,.09,.9,.46,.055,.19,0],[5,.06,.61,.29,.105,.19,.63]],.033);
  const narrow = bloomGeometry([[12,.18,.81,.15,.06,.055,0],[8,.12,.46,.11,.1,.14,.28]],.022);
  const ruffled = bloomGeometry([[7,.12,.87,.38,.07,.18,0],[6,.11,.63,.34,.14,.24,.52],
    [5,.06,.4,.25,.23,.25,.1],[4,.03,.23,.15,.34,.20,.598]],.039);
  const species = [wide,narrow,ruffled];
  const core = new THREE.SphereGeometry(1,10,6);
  const coreMaterial = new THREE.MeshStandardMaterial({roughness:.66});
  const placement = species.map(() => []);
  const transforms = new THREE.Object3D();
  const tint = new THREE.Color(), second = new THREE.Color();
  const storageKey = 'spatial-gallery-flower-style';

  let seed = 537591;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const halfWidth = layout.width / 2, halfDepth = layout.depth / 2;
  function safeRadius(x,z) {
    // 把圆角板边以及三个底座的完整升降占地作为硬边界。
    const rounded = .23;
    const innerX = halfWidth - rounded, innerZ = halfDepth - rounded;
    const dx = Math.abs(x) - innerX, dz = Math.abs(z) - innerZ;
    let limit = rounded - Math.hypot(Math.max(dx,0), Math.max(dz,0)) - Math.min(Math.max(dx,dz),0);
    for (const item of pedestals) {
      const distanceX = Math.max(0,Math.abs(x-item.x)-item.width/2-.043);
      const distanceZ = Math.max(0,Math.abs(z-item.z)-item.depth/2-.055);
      limit = Math.min(limit,Math.hypot(distanceX,distanceZ));
    }
    return limit - .012;
  }

  const spacing = .35;
  for (let row = 0; row <= Math.ceil(layout.depth / spacing); row++) {
    for (let col = 0; col <= Math.ceil(layout.width / spacing); col++) {
      const x = col * spacing - halfWidth + .08 + (row % 2) * spacing / 2 + (random()-.5)*.12;
      const z = row * spacing - halfDepth + .08 + (random()-.5)*.13;
      const nominal = .24 + random() ** 1.55 * .185;
      const radius = Math.min(nominal,safeRadius(x,z));
      if (radius < .068) continue;
      const chance = random();
      const type = radius < .12 || chance < .23 ? 1 : chance < .77 ? 0 : 2;
      placement[type].push({x,z,radius,y:.215+random()*.032,angle:random()*Math.PI*2, tone:random(), shade:random(), type});
    }
  }

  const flowers = placement.flat();
  // 在槽口之间及板边用较小的花朵补齐，仍按整个花冠半径避让。
  for (let z = -halfDepth+.07; z < halfDepth; z += .118) {
    for (let x = -halfWidth+.07; x < halfWidth; x += .118) {
      const clear = safeRadius(x,z);
      if (clear < .039 || clear > .225) continue;
      if (flowers.some(flower => (flower.x-x)**2+(flower.z-z)**2 < (flower.radius*.86+.044)**2)) continue;
      const flower = {x,z,radius:Math.min(clear,.083+random()*.065),y:.218,
        angle:random()*Math.PI*2,tone:random(),shade:random(),type:1};
      placement[1].push(flower);
      flowers.push(flower);
    }
  }

  // 深色铺材贴在原底板上，给花瓣交叠处提供可见的暗部。
  const corner = .23, w = halfWidth-.025, d = halfDepth-.025;
  const shape = new THREE.Shape();
  shape.moveTo(-w+corner,-d);
  shape.lineTo(w-corner,-d);
  shape.quadraticCurveTo(w,-d,w,-d+corner);
  shape.lineTo(w,d-corner);
  shape.quadraticCurveTo(w,d,w-corner,d);
  shape.lineTo(-w+corner,d);
  shape.quadraticCurveTo(-w,d,-w,d-corner);
  shape.lineTo(-w,-d+corner);
  shape.quadraticCurveTo(-w,-d,-w+corner,-d);
  const bed = new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({roughness:.98}));
  bed.name = '花毯铺材';
  bed.rotation.x = -Math.PI/2;
  bed.position.y = .214;
  bed.receiveShadow = true;
  bed.raycast = () => {};
  flowerGroup.add(bed);

  const blossomMeshes = species.map((geometry,index) => {
    const mesh = new THREE.InstancedMesh(geometry,material.natural,placement[index].length);
    mesh.name = ['铺地花瓣','细瓣填花','重瓣花'][index];
    mesh.castShadow = true;
    flowerGroup.add(mesh);
    return mesh;
  });
  const centers = new THREE.InstancedMesh(core,coreMaterial,flowers.length * 5);
  centers.name = '花芯';
  flowerGroup.add(centers);

  // 装饰花瓣不参与射线命中，槽口和花下底板依然可点击。
  for (const mesh of [...blossomMeshes,centers]) {
    mesh.raycast = () => {};
    mesh.receiveShadow = true;
  }
  let selected;
  function apply(name) {
    const style = styles[name];
    selected = name;
    flowerGroup.userData.style = name;
    bed.material.color.setHex(style.bed);
    blossomMeshes.forEach((mesh,index) => {
      mesh.material = material[name];
      placement[index].forEach(({x,z,radius,y,angle,tone,shade},i) => {
        const zone = THREE.MathUtils.clamp((x/halfWidth+1)*.5,0,1)*2;
        const start = Math.min(1,Math.floor(zone));
        const variant = Math.min(2,Math.floor(tone*3));
        tint.setStyle(style.colors[start][variant]);
        second.setStyle(style.colors[start+1][variant]);
        tint.lerp(second,zone-start).multiplyScalar(.72+shade*.31);
        mesh.setColorAt(i,tint);
        transforms.position.set(x,y,z);
        transforms.rotation.set(0,angle,0);
        transforms.scale.set(radius,radius*style.height[index],radius);
        transforms.updateMatrix();
        mesh.setMatrixAt(i,transforms.matrix);
      });
      mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    });
    flowers.forEach(({x,z,radius,y,angle,tone,type},index) => {
      const height = style.height[type];
      const centerHeight = [ .136,.156,.391 ][type];
      tint.setStyle(style.core[Math.floor(tone*3)]);
      for (let k=0;k<5;k++) {
        const spread = k ? .095 : 0;
        const direction = angle + k*Math.PI/2;
        const size = radius*(k ? .043 : .061);
        transforms.position.set(x+Math.cos(direction)*spread*radius,y+centerHeight*radius*height,z+Math.sin(direction)*spread*radius);
        transforms.rotation.set(0,0,0);
        transforms.scale.set(size,size*.73,size);
        transforms.updateMatrix();
        centers.setMatrixAt(index*5+k,transforms.matrix);
        centers.setColorAt(index*5+k,tint);
      }
    });
    centers.instanceMatrix.needsUpdate = true;
    centers.instanceColor.needsUpdate = true;
  }

  let saved;
  try { saved = localStorage.getItem(storageKey); } catch {
    // 浏览器禁用存储时仍可在本次打开期间切换。
  }
  const initial = Object.hasOwn(styles,saved) ? saved : 'natural';
  const inputs = [...picker.querySelectorAll('input')];
  for (const input of inputs) input.checked = input.value === initial;
  apply(initial);
  picker.addEventListener('change', ({target}) => {
    if (!target.checked || !Object.hasOwn(styles,target.value) || selected === target.value) return;
    apply(target.value);
    try { localStorage.setItem(storageKey,selected); } catch {
      // 浏览器禁用存储时保持当前画布状态。
    }
  });
}
