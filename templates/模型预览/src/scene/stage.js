import * as THREE from 'three';

export const STAGE_PRESETS = {
  'studio-light': {
    id: 'studio-light',
    name: '柔光棚',
    theme: 'light',
    bgTop: '#f6f4ef',
    bgMid: '#ece8e0',
    bgBottom: '#dfd9ce',
    fogColor: 0xe6e1d7,
    hemiSky: 0xffffff,
    hemiGround: 0xd9d0c5,
    hemiIntensity: 1.75,
    keyColor: 0xfffaf2,
    keyIntensity: 1.75,
    keyPos: [-10, 24, 22],
    fillColor: 0xdce8f8,
    fillIntensity: 0.72,
    fillPos: [18, 12, 16],
    rimColor: 0xfff0dc,
    rimIntensity: 0.55,
    rimPos: [-14, 18, -22],
    shadowOpacity: 0.16,
    gridCenter: 0xbeb6aa,
    gridLines: 0xd8d2c7
  },
  'studio-dark': {
    id: 'studio-dark',
    name: '暗夜棚',
    theme: 'dark',
    bgTop: '#24262b',
    bgMid: '#181a1e',
    bgBottom: '#111215',
    fogColor: 0x15171b,
    hemiSky: 0xdbe6f6,
    hemiGround: 0x20232a,
    hemiIntensity: 1.55,
    keyColor: 0xfffdf8,
    keyIntensity: 1.95,
    keyPos: [-10, 24, 24],
    fillColor: 0x8ca8d8,
    fillIntensity: 0.78,
    fillPos: [18, 12, 16],
    rimColor: 0xf4dec0,
    rimIntensity: 0.85,
    rimPos: [-14, 18, -22],
    shadowOpacity: 0.38,
    gridCenter: 0x454a54,
    gridLines: 0x2a2d34
  },
  'studio-rim': {
    id: 'studio-rim',
    name: '轮廓光',
    theme: 'dark',
    bgTop: '#29242a',
    bgMid: '#1b181d',
    bgBottom: '#121014',
    fogColor: 0x171419,
    hemiSky: 0xc9c2d6,
    hemiGround: 0x1e1a21,
    hemiIntensity: 1.1,
    keyColor: 0xfff4e6,
    keyIntensity: 1.15,
    keyPos: [-12, 20, 20],
    fillColor: 0x7e94c4,
    fillIntensity: 0.45,
    fillPos: [20, 10, 14],
    rimColor: 0xffd5a8,
    rimIntensity: 1.75,
    rimPos: [-10, 19, -24],
    shadowOpacity: 0.44,
    gridCenter: 0x544b58,
    gridLines: 0x302b33
  }
};

function createCycloramaTexture(top, mid, bottom) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const linear = ctx.createLinearGradient(0, 0, 0, 512);
  linear.addColorStop(0, top);
  linear.addColorStop(0.58, mid);
  linear.addColorStop(1, bottom);
  ctx.fillStyle = linear;
  ctx.fillRect(0, 0, 512, 512);

  const glow = ctx.createRadialGradient(256, 210, 20, 256, 210, 260);
  glow.addColorStop(0, 'rgba(255,255,255,0.16)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStage(viewport) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd9d0c5, 1.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.75);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdce8f8, 0.72);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfff0dc, 0.55);
  scene.add(rimLight);

  const shadowMaterial = new THREE.ShadowMaterial({ opacity: 0.16 });
  const shadowFloor = new THREE.Mesh(new THREE.CircleGeometry(46, 64), shadowMaterial);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0.001;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  let grid = null;
  let gridVisible = false;
  let shadowEnabled = true;
  let backdropTexture = null;
  let currentPresetId = 'studio-light';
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
    const preset = STAGE_PRESETS[presetId] || STAGE_PRESETS['studio-light'];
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

  applyPreset('studio-light');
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
    getState
  };
}
