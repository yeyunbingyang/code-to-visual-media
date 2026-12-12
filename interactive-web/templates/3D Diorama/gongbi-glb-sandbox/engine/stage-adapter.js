/* Gongbi GLB Sandbox · Real Internal 3D Instance Adapter (garden_full.glb / garden_mvp.glb + Gongbi Watercolor & Ink Outlines) */
(function (global) {
  'use strict';

  const assetsUrl = new URL('../assets/', document.currentScript.src);
  const fullGardenUrl = new URL('garden_full.glb', assetsUrl).href;
  const GLB_BY_INSTANCE = {
    full: fullGardenUrl,
    'jiangnan-garden': fullGardenUrl,
    mvp: new URL('garden_mvp.glb', assetsUrl).href
  };

  function loadGlbWithModuleLoader(url) {
    return new Promise((resolve, reject) => {
      const start = loader => {
        if (!loader) {
          reject(new Error('COURSEWARE_GLTF_LOADER unavailable'));
          return;
        }
        loader.load(url, resolve, undefined, reject);
      };
      if (global.COURSEWARE_GLTF_LOADER) start(global.COURSEWARE_GLTF_LOADER);
      else global.addEventListener('courseware-gltf-ready', () => start(global.COURSEWARE_GLTF_LOADER), { once: true });
    });
  }

  function boostGongbiColor(hex, THREE) {
    const c = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    // Lift slightly muted Blender PBR colors toward luminous mineral-pigment gongbi palette
    hsl.s = Math.min(1, hsl.s * 1.18 + 0.03);
    hsl.l = Math.min(0.92, hsl.l * 1.08 + 0.03);
    c.setHSL(hsl.h, hsl.s, hsl.l);
    return c;
  }

  global.COURSEWARE_MODULES?.register({
    id: 'gongbi-glb-sandbox',
    mode: 'native-3d-stage',
    async mount(ctx) {
      const { THREE, bounds, instanceId, normalize, applyClipping } = ctx;
      const glbUrl = GLB_BY_INSTANCE[instanceId] || GLB_BY_INSTANCE.full;
      const gltf = await loadGlbWithModuleLoader(glbUrl);
      const sourceRoot = gltf.scene;
      sourceRoot.updateMatrixWorld(true);

      const root = new THREE.Group();
      root.name = `gongbi-${instanceId}`;
      const inkLineMat = new THREE.LineBasicMaterial({
        color: 0x263532,
        transparent: true,
        opacity: 0.38
      });

      sourceRoot.traverse(node => {
        if (!node.isMesh || !node.geometry) return;
        const srcGeo = node.geometry;
        const pos = srcGeo.attributes?.position;
        if (!pos) return;

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.array), pos.itemSize));
        if (srcGeo.attributes.normal) {
          geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(srcGeo.attributes.normal.array), srcGeo.attributes.normal.itemSize));
        }
        if (srcGeo.attributes.uv) {
          geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(srcGeo.attributes.uv.array), srcGeo.attributes.uv.itemSize));
        }
        if (srcGeo.index) {
          geo.setIndex(new THREE.BufferAttribute(srcGeo.index.array.slice(), 1));
        }
        if (!srcGeo.attributes.normal) geo.computeVertexNormals();

        const srcMat = Array.isArray(node.material) ? node.material[0] : node.material;
        const baseHex = srcMat?.color ? srcMat.color.getHex() : 0xd0ded2;
        const nameLower = (node.name || '').toLowerCase();
        const isWater = nameLower.includes('water') || nameLower.includes('pond') || nameLower.includes('pool');
        const isLantern = nameLower.includes('lantern') || nameLower.includes('lamp');

        const matParams = {
          color: boostGongbiColor(baseHex, THREE),
          roughness: isWater ? 0.28 : 0.86,
          metalness: isWater ? 0.08 : 0.02,
          side: THREE.DoubleSide
        };
        if (isLantern) {
          matParams.emissive = new THREE.Color(0xffb454);
          matParams.emissiveIntensity = 0.65;
        }
        if (srcMat?.map?.image) {
          const tex = new THREE.Texture(srcMat.map.image);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.flipY = false;
          tex.anisotropy = ctx.maxAnisotropy || 4;
          tex.needsUpdate = true;
          matParams.map = tex;
        }

        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matParams));
        mesh.applyMatrix4(new THREE.Matrix4().fromArray(node.matrixWorld.elements));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        root.add(mesh);

        // Song-ink fine contour outline on architectural meshes (skip tiny foliage/high-poly blobs)
        if (pos.count < 1600 && !isWater) {
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 26), inkLineMat);
          edges.applyMatrix4(new THREE.Matrix4().fromArray(node.matrixWorld.elements));
          root.add(edges);
        }
      });

      normalize(root, { padX: 0.94, padZ: 0.92, padY: 1.0, floorOffset: 0.06 });
      applyClipping(root);

      return {
        root,
        tick() {},
        dispose() {
          inkLineMat.dispose();
        }
      };
    }
  });
})(window);
