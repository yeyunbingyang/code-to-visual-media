import * as THREE from 'three';
import { MMDLoader } from 'three/examples/jsm/loaders/MMDLoader.js';

export function modelUrl(path) {
  return './models/' + path.split('/').map(encodeURIComponent).join('/');
}

export function isModelPath(value, extension) {
  return (
    typeof value === 'string' &&
    value.endsWith(extension) &&
    value.split('/').every(part => part && part !== '.' && part !== '..' && !part.includes('\\'))
  );
}

export function disposeObject(root) {
  if (!root) return;
  root.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        for (const val of Object.values(mat)) {
          if (val && val.isTexture) val.dispose();
        }
        mat.dispose();
      }
    }
  });
}

export function createModelLoader({ scene, onBeforeLoad, onLoaded, onStatus, onError }) {
  let currentMesh = null;
  let loadQueue = Promise.resolve();
  let loadRevision = 0;

  function clearCurrent() {
    if (!currentMesh) return;
    scene.remove(currentMesh);
    disposeObject(currentMesh);
    currentMesh = null;
  }

  async function loadTask(item, revision) {
    const isCurrent = () => revision === loadRevision;
    try {
      clearCurrent();
      onBeforeLoad?.(item);

      const manager = new THREE.LoadingManager();
      let failedResource = '';
      let ready = false;
      let finished = false;

      function updateTextureStatus() {
        if (!isCurrent() || !ready) return;
        if (failedResource) {
          let path = failedResource;
          try {
            path = decodeURIComponent(path);
          } catch {
            // keep raw path
          }
          onStatus?.(`${item.label} 的贴图读取失败：${path}`, 'err');
        } else if (finished) {
          onStatus?.(`${item.label} 已载入，模型与贴图读取完成。`, 'ok');
        }
      }

      manager.onLoad = () => {
        finished = true;
        updateTextureStatus();
      };
      manager.onError = url => {
        failedResource = url;
        updateTextureStatus();
      };

      const loader = new MMDLoader(manager);
      const url = modelUrl(item.pmx);
      if (!isCurrent()) return;

      const mesh = await new Promise((resolve, reject) => {
        loader.load(url, resolve, undefined, reject);
      });

      if (!isCurrent()) {
        disposeObject(mesh);
        return;
      }

      if (!mesh || !mesh.isObject3D) {
        throw new Error('MMDLoader 未返回有效模型对象，请检查 PMX 文件。');
      }

      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      mesh.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(mesh);
      if (!Number.isFinite(box.min.y) || !Number.isFinite(box.max.y)) {
        throw new Error('无法计算模型边界，请检查 PMX 文件。');
      }

      const center = box.getCenter(new THREE.Vector3());
      const height = Math.max(box.max.y - box.min.y, 1);
      mesh.position.x -= center.x;
      mesh.position.z -= center.z;
      mesh.position.y -= box.min.y;
      mesh.updateMatrixWorld(true);

      currentMesh = mesh;
      const modelCenter = new THREE.Vector3(0, height * 0.5, 0);
      onLoaded?.({ mesh, item, height, center: modelCenter });

      ready = true;
      onStatus?.(`${item.label} 已载入，正在读取贴图…`, 'ok');
      updateTextureStatus();
    } catch (err) {
      console.error(err);
      if (isCurrent()) {
        onError?.(item, err);
      }
    }
  }

  function select(item) {
    if (!item) return Promise.resolve();
    const revision = ++loadRevision;
    onStatus?.(`正在载入 ${item.label}…`, 'loading');
    loadQueue = loadQueue.then(() => {
      if (revision === loadRevision) return loadTask(item, revision);
    });
    return loadQueue;
  }

  return {
    select,
    clearCurrent,
    getCurrentMesh: () => currentMesh
  };
}
