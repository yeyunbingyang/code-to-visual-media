/* Papercraft Diorama · Real ES-Module 3D Bridge Adapter (Authentic Printed Watercolor Ground + Real Hinged Paper Pieces) */
import * as M3 from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { paperTextures, makeCard, hinge } from 'papercraft/lib/paperkit-3d.js';
import * as EX from 'papercraft/examples/countryside.js';
import { boxHouse, bridge } from 'papercraft/examples/built-ground.js';

const C = {
  ground: '#cfc4a1', wash: '#a8ae84', washWarm: '#d4cba6', path: '#f3e6c6',
  river: '#46aa9e', riverDeep: '#2e8079', foam: '#f6ecd4', field: '#d6b86c',
  leafA: '#e0852c', leafB: '#c9542b', leafC: '#d9a03a', pine: '#62803f',
  bush: '#3f8a74', trunk: '#74452a', wall: '#ecd4b0', roof: '#c8513b',
  roofB: '#9c5636', window: '#ffc45a', stone: '#b7a386', wood: '#a8683a', ink: '#3a2412'
};

function convertToHostTree(srcNode, HostTHREE, maxAnisotropy) {
  const texCache = new Map();
  function cloneMat(srcMat) {
    if (!srcMat) return new HostTHREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.9 });
    const params = {
      color: srcMat.color ? srcMat.color.getHex() : 0xffffff,
      roughness: srcMat.roughness ?? 0.9,
      metalness: srcMat.metalness ?? 0.02,
      transparent: Boolean(srcMat.transparent),
      opacity: srcMat.opacity ?? 1,
      alphaTest: srcMat.alphaTest ?? 0,
      side: HostTHREE.DoubleSide
    };
    if (srcMat.map?.image) {
      let tex = texCache.get(srcMat.map.image);
      if (!tex) {
        tex = new HostTHREE.Texture(srcMat.map.image);
        tex.colorSpace = HostTHREE.SRGBColorSpace;
        tex.flipY = srcMat.map.flipY;
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
        texCache.set(srcMat.map.image, tex);
      }
      params.map = tex;
    }
    return new HostTHREE.MeshStandardMaterial(params);
  }

  function walk(node) {
    let dst;
    if (node.isMesh && node.geometry) {
      const srcGeo = node.geometry;
      const geo = new HostTHREE.BufferGeometry();
      if (srcGeo.attributes.position) {
        geo.setAttribute('position', new HostTHREE.BufferAttribute(new Float32Array(srcGeo.attributes.position.array), srcGeo.attributes.position.itemSize));
      }
      if (srcGeo.attributes.normal) {
        geo.setAttribute('normal', new HostTHREE.BufferAttribute(new Float32Array(srcGeo.attributes.normal.array), srcGeo.attributes.normal.itemSize));
      }
      if (srcGeo.attributes.uv) {
        geo.setAttribute('uv', new HostTHREE.BufferAttribute(new Float32Array(srcGeo.attributes.uv.array), srcGeo.attributes.uv.itemSize));
      }
      if (srcGeo.index) {
        geo.setIndex(new HostTHREE.BufferAttribute(srcGeo.index.array.slice(), 1));
      }
      if (srcGeo.groups && srcGeo.groups.length) {
        for (const grp of srcGeo.groups) {
          geo.addGroup(grp.start, grp.count, grp.materialIndex);
        }
      }
      if (!srcGeo.attributes.normal) geo.computeVertexNormals();
      const mat = Array.isArray(node.material) ? node.material.map(cloneMat) : cloneMat(node.material);
      dst = new HostTHREE.Mesh(geo, mat);
      dst.castShadow = true;
      dst.receiveShadow = true;
    } else {
      dst = new HostTHREE.Group();
    }
    dst.name = node.name || '';
    dst.position.set(node.position.x, node.position.y, node.position.z);
    dst.rotation.set(node.rotation.x, node.rotation.y, node.rotation.z);
    dst.scale.set(node.scale.x, node.scale.y, node.scale.z);
    if (node.userData?.isPapercraftHinge) dst.userData.isPapercraftHinge = true;
    for (const child of node.children) {
      dst.add(walk(child));
    }
    return dst;
  }

  return walk(srcNode);
}

function paintCountrysideGround() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 640;
  const g = cv.getContext('2d');
  g.fillStyle = C.ground;
  g.fillRect(0, 0, cv.width, cv.height);
  const rnd = P2.rng(42);

  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? C.wash : C.washWarm;
    g.globalAlpha = 0.28;
    g.beginPath();
    g.ellipse(rnd() * cv.width, rnd() * cv.height, 180 + rnd() * 140, 110 + rnd() * 90, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  g.fillStyle = C.field;
  g.fillRect(580, 90, 310, 170);
  g.fillStyle = '#c8aa5b';
  for (let y = 105; y < 250; y += 16) g.fillRect(592, y, 286, 4);

  g.lineCap = 'round';
  g.strokeStyle = C.foam;
  g.lineWidth = 104;
  g.beginPath();
  g.moveTo(260, -20);
  g.bezierCurveTo(320, 210, 180, 410, 410, 660);
  g.stroke();

  g.strokeStyle = C.river;
  g.lineWidth = 86;
  g.beginPath();
  g.moveTo(260, -20);
  g.bezierCurveTo(320, 210, 180, 410, 410, 660);
  g.stroke();

  g.strokeStyle = C.path;
  g.lineWidth = 52;
  g.beginPath();
  g.moveTo(70, 520);
  g.quadraticCurveTo(340, 340, 880, 260);
  g.stroke();

  return cv;
}

window.COURSEWARE_MODULES?.register({
  id: 'papercraft-diorama',
  mode: 'es-module-3d-bridge',
  mount(ctx) {
    const { THREE: HostTHREE, maxAnisotropy, normalize, applyClipping } = ctx;
    const srcRoot = new M3.Group();
    const paper = paperTextures({ capabilities: { getMaxAnisotropy: () => maxAnisotropy } }, { color: '#f7f0e2' });
    const rnd = P2.rng(108);

    // 1. Printed cardstock ground sheet
    const groundCanvas = paintCountrysideGround();
    const groundTex = new M3.CanvasTexture(groundCanvas);
    groundTex.colorSpace = M3.SRGBColorSpace;
    const groundMesh = new M3.Mesh(
      new M3.PlaneGeometry(36, 22.5),
      new M3.MeshStandardMaterial({ map: groundTex, roughness: 0.92 })
    );
    groundMesh.rotation.x = -Math.PI / 2;
    srcRoot.add(groundMesh);

    function addHinged(obj, x, z, rotY = 0) {
      const h = hinge(obj, { at: new M3.Vector3(x, 0.04, z), yaw: rotY, open: 1 });
      h.reset(1);
      h.pivot.userData.isPapercraftHinge = true;
      srcRoot.add(h.group);
      return h;
    }

    // 2. Real papercraft cottages & bridge from examples/built-ground.js
    const colors1 = { wall: C.wall, roof: C.roof, window: C.window, ink: C.ink, door: C.trunk };
    const colors2 = { wall: C.wall, roof: C.roofB, window: C.window, ink: C.ink, door: C.trunk };
    try {
      const cottage1 = boxHouse({ colors: colors1, w: 5.2, d: 3.8, wallH: 3.0, roofH: 2.2, paper, seed: 11, print: { pxPerUnit: 36 } });
      addHinged(cottage1, -7.2, -3.5, 0.25);

      const cottage2 = boxHouse({ colors: colors2, w: 4.0, d: 3.1, wallH: 2.4, roofH: 1.8, paper, seed: 22, print: { pxPerUnit: 36 } });
      addHinged(cottage2, 6.2, -4.6, -0.35);

      const br = bridge({ length: 6.2, w: 2.6, arch: 1.0, colors: { stone: C.stone, wood: C.wood, ink: C.ink }, paper, print: { pxPerUnit: 36 } });
      addHinged(br, -1.5, 1.4, -0.25);
    } catch (e) {
      console.warn('[papercraft] built-ground piece warning:', e);
    }

    // 3. Real cut-out storybook trees & pines from examples/countryside.js
    const treeSpecs = [
      [-12.5, -5.2, 'tree', C.leafA, 5.2],
      [-11.2, 4.2, 'pine', C.pine, 4.8],
      [2.8, -6.4, 'tree', C.leafB, 5.4],
      [11.4, -2.0, 'tree', C.leafC, 5.0],
      [10.2, 5.0, 'pine', C.pine, 4.5],
      [4.2, 5.4, 'tree', C.bush, 3.4]
    ];
    treeSpecs.forEach(([tx, tz, kind, col, h], idx) => {
      try {
        const pts = kind === 'pine'
          ? EX.shape.pine(rnd, { w: h * 0.62, h })
          : EX.shape.tree(rnd, { w: h * 0.72, h });
        const card = makeCard(pts, {
          paper,
          pxPerUnit: 36,
          seed: 50 + idx,
          paint: P => {
            P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.14), 0.5);
            P.felt(0.8);
            P.draw(g => {
              g.fillStyle = C.trunk;
              g.fillRect(P.box.x0 + P.box.w * 0.44, P.box.y1 - P.box.h * 0.28, P.box.w * 0.12, P.box.h * 0.28);
            });
          }
        });
        addHinged(card, tx, tz, (idx % 2 ? 0.28 : -0.24));
      } catch (e) {
        console.warn('[papercraft] tree piece warning:', e);
      }
    });

    const hostRoot = convertToHostTree(srcRoot, HostTHREE, maxAnisotropy);
    normalize(hostRoot, { padX: 0.94, padZ: 0.92, padY: 0.98, floorOffset: 0.06 });
    applyClipping(hostRoot);

    const hinges = [];
    hostRoot.traverse(n => {
      if (n.userData?.isPapercraftHinge) hinges.push(n);
    });

    return {
      root: hostRoot,
      setFold(t) {
        const angle = -t * (Math.PI / 2 - 0.02);
        for (const h of hinges) h.rotation.x = angle;
      },
      tick() {},
      dispose() {
        groundTex.dispose();
      }
    };
  }
});
