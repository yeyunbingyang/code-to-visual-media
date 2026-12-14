import * as THREE from 'three';

import { STAGE_PRESETS, createBackground } from './presets.js';
export { STAGE_PRESETS };

function createCycloramaTexture(top, mid, bottom) {
  const canvas = createBackground(top, mid, bottom);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStage(viewport) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xe6ecf5, 0x22242a, 1.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xa2b6db, 0.72);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xf6dfba, 0.88);
  scene.add(rimLight);

  const shadowMaterial = new THREE.ShadowMaterial({ opacity: 0.36 });
  const shadowFloor = new THREE.Mesh(new THREE.CircleGeometry(46, 64), shadowMaterial);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0.001;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  let grid = null;
  let gridVisible = false;
  let shadowEnabled = true;
  let backdropTexture = null;
  let currentPresetId = 'studio-dark';
  let currentScale = 1;

  function rebuildGrid(preset) {
    if (grid) {
      scene.remove(grid);
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) grid.material.forEach(m => m.dispose());
      else grid.material.dispose();
    }
    grid = new THREE.GridHelper(64, 32, preset.gridCenter, preset.gridLines);
    grid.position.y = 0.002;
    grid.scale.setScalar(currentScale);
    grid.visible = gridVisible;
    scene.add(grid);
  }

  function applyPreset(presetId) {
    const preset = STAGE_PRESETS[presetId] || STAGE_PRESETS['studio-dark'];
    currentPresetId = preset.id;

    if (backdropTexture) backdropTexture.dispose();
    backdropTexture = createCycloramaTexture(preset.bgTop, preset.bgMid, preset.bgBottom);
    scene.background = backdropTexture;
    scene.fog = new THREE.Fog(preset.fogColor, 65, 230);

    hemiLight.color.setHex(preset.hemiSky);
    hemiLight.groundColor.setHex(preset.hemiGround);
    hemiLight.intensity = preset.hemiIntensity;

    keyLight.color.setHex(preset.keyColor);
    keyLight.intensity = preset.keyIntensity;
    keyLight.position.set(...preset.keyPos);

    fillLight.color.setHex(preset.fillColor);
    fillLight.intensity = preset.fillIntensity;
    fillLight.position.set(...preset.fillPos);

    rimLight.color.setHex(preset.rimColor);
    rimLight.intensity = preset.rimIntensity;
    rimLight.position.set(...preset.rimPos);

    shadowMaterial.opacity = preset.shadowOpacity;
    shadowFloor.visible = shadowEnabled;
    rebuildGrid(preset);

    document.documentElement.dataset.theme = preset.theme;
    return preset;
  }

  function fitToHeight(height) {
    const h = Math.max(height, 1);
    currentScale = Math.max(0.65, h / 18);
    shadowFloor.scale.setScalar(currentScale);
    if (grid) grid.scale.setScalar(currentScale);

    const d = h * 0.85;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d * 1.45;
    keyLight.shadow.camera.bottom = -d * 0.35;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = h * 5;
    keyLight.shadow.camera.updateProjectionMatrix();
  }

  function setKeyIntensity(value) {
    keyLight.intensity = Number(value);
  }

  function setRimIntensity(value) {
    rimLight.intensity = Number(value);
  }

  function setGroundShadow(enabled) {
    shadowEnabled = Boolean(enabled);
    shadowFloor.visible = shadowEnabled;
    keyLight.castShadow = shadowEnabled;
  }

  function setGridVisible(enabled) {
    gridVisible = Boolean(enabled);
    if (grid) grid.visible = gridVisible;
  }

  function captureSnapshot(camera, guides) {
    const prevVisible = guides ? guides.visible : true;
    try {
      if (guides) guides.visible = false;
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    } finally {
      if (guides) guides.visible = prevVisible;
    }
  }

  function getState() {
    const preset = STAGE_PRESETS[currentPresetId];
    return {
      presetId: currentPresetId,
      preset,
      keyIntensity: keyLight.intensity,
      rimIntensity: rimLight.intensity,
      shadowEnabled,
      gridVisible
    };
  }

  applyPreset('studio-dark');
  fitToHeight(18);

  return {
    scene,
    renderer,
    applyPreset,
    fitToHeight,
    setKeyIntensity,
    setRimIntensity,
    setGroundShadow,
    setGridVisible,
    captureSnapshot,
    getState
  };
}
