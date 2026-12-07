import * as THREE from 'three';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

import { createStage } from './scene/stage.js';
import { createCameraRig } from './scene/camera-rig.js';
import { createModelLoader, isModelPath } from './scene/model-loader.js';
import { createMotionPlayer } from './scene/motion-player.js';
import { createBoneEditor } from './scene/bone-editor.js';
import { createCharacterPanel } from './ui/character-panel.js';
import { createStagePanel } from './ui/stage-panel.js';
import { createMorphPanel } from './ui/morph-panel.js';

const $ = id => document.getElementById(id);

const appShell = $('appShell');
const viewport = $('viewport');
const faceWindow = $('faceWindow');
const faceImage = $('faceImage');
const emptyOverlay = $('emptyOverlay');
const emptyTitle = $('emptyTitle');
const emptyMessage = $('emptyMessage');

const resetViewBtn = $('resetViewBtn');
const dockPlayBtn = $('dockPlayBtn');
const dockPlayLabel = $('dockPlayLabel');
const dockBoneBtn = $('dockBoneBtn');
const dockFaceBtn = $('dockFaceBtn');
const drawerToggleBtn = $('drawerToggleBtn');
const drawerToggleLabel = $('drawerToggleLabel');

const motionSelect = $('motionSelect');
const motionStatus = $('motionStatus');
const playMotionBtn = $('playMotion');
const restartMotionBtn = $('restartMotion');

const stage = createStage(viewport);
const cameraRig = createCameraRig(viewport, stage.renderer);
createStagePanel(stage);

let catalog = [];
let motions = [];
let motionLibraryError = '';
const clock = new THREE.Clock();

// Drawer Tabs
const tabButtons = [...document.querySelectorAll('.tab-btn')];
const tabPanels = [...document.querySelectorAll('.tab-panel')];

function activateTab(tabName) {
  for (const btn of tabButtons) {
    const active = btn.dataset.tab === tabName;
    btn.setAttribute('aria-selected', String(active));
  }
  for (const panel of tabPanels) {
    panel.hidden = panel.id !== `panel-${tabName}`;
  }
}

for (const btn of tabButtons) {
  btn.addEventListener('click', () => activateTab(btn.dataset.tab));
}

function setDrawerCollapsed(collapsed) {
  appShell.classList.toggle('drawer-collapsed', collapsed);
  drawerToggleBtn.setAttribute('aria-expanded', String(!collapsed));
  drawerToggleBtn.classList.toggle('toggled', !collapsed);
  drawerToggleLabel.textContent = collapsed ? '展开面板' : '收起面板';
}

drawerToggleBtn.addEventListener('click', () => {
  setDrawerCollapsed(!appShell.classList.contains('drawer-collapsed'));
});

// Face PiP Synchronization
function syncFaceWindow() {
  const canShow = cameraRig.hasFaceRig();
  const visible = canShow && (morphPanel.isFaceOpen() || morphPanel.isFaceHover());
  faceWindow.hidden = !visible;
  dockFaceBtn.disabled = !canShow;
  dockFaceBtn.classList.toggle('toggled', visible);
  morphPanel.syncToggleButton(visible);
}

const morphPanel = createMorphPanel({
  getCurrentMesh: () => modelLoader.getCurrentMesh(),
  hasFaceRig: () => cameraRig.hasFaceRig(),
  onFaceStateChange: () => syncFaceWindow()
});

$('closeFace').addEventListener('click', () => {
  morphPanel.setFaceOpen(false);
  syncFaceWindow();
  dockFaceBtn.focus({ preventScroll: true });
});

dockFaceBtn.addEventListener('click', () => {
  if (!cameraRig.hasFaceRig()) return;
  morphPanel.setFaceOpen(faceWindow.hidden);
  syncFaceWindow();
});

// Motion Player
const motionPlayer = createMotionPlayer({
  onStateChange({ hasMotion, hasAction, isPlaying, isPaused, statusText }) {
    motionSelect.disabled = !hasMotion || boneEditor.isOpen();
    playMotionBtn.disabled = !hasMotion || boneEditor.isOpen();
    restartMotionBtn.disabled = !hasAction || boneEditor.isOpen();
    dockPlayBtn.disabled = !hasMotion || boneEditor.isOpen();

    const label = isPlaying ? '暂停' : isPaused ? '继续' : '播放';
    playMotionBtn.textContent = label;
    dockPlayLabel.textContent = isPlaying ? '暂停动作' : isPaused ? '继续动作' : '播放动作';
    dockPlayBtn.classList.toggle('toggled', isPlaying);
    motionStatus.textContent = statusText;
  }
});

// Bone Editor
const boneEditor = createBoneEditor(
  stage.scene,
  cameraRig.camera,
  stage.renderer.domElement,
  cameraRig.controls,
  editing => {
    dockBoneBtn.classList.toggle('toggled', editing);
    motionPlayer.setMotion(
      editing ? null : motions[Number(motionSelect.value)] ?? null,
      editing ? '正在编辑骨骼（动作播放已暂停）。' : motionLibraryError || undefined
    );
  }
);

dockBoneBtn.addEventListener('click', () => {
  if (!boneEditor.hasBones()) return;
  if (!boneEditor.isOpen()) {
    setDrawerCollapsed(false);
    activateTab('motion');
  }
  boneEditor.toggleOpen();
});

// Character Panel & Model Loader
const characterPanel = createCharacterPanel({
  onSelect: index => {
    const item = catalog[index];
    if (!item) return;
    characterPanel.setActive(index);
    boneEditor.setModel(null);
    dockBoneBtn.disabled = true;
    dockBoneBtn.classList.remove('toggled');
    motionPlayer.setModel(null);
    motionPlayer.setMotion(null, '正在载入角色…');
    modelLoader.select(item);
  }
});

const modelLoader = createModelLoader({
  scene: stage.scene,
  onBeforeLoad(item) {
    cameraRig.clearFaceCamera();
    morphPanel.reset();
    syncFaceWindow();
    emptyTitle.textContent = item.label;
    emptyMessage.textContent = '正在载入模型与贴图资源…';
    emptyOverlay.hidden = false;
    resetViewBtn.disabled = true;
  },
  onLoaded({ mesh, item, height, center }) {
    stage.fitToHeight(height);
    cameraRig.setModelMetrics(height, center);
    cameraRig.configureFaceCamera(mesh, height);
    cameraRig.setView('front', { immediate: true });
    syncCameraButtons('front');

    characterPanel.updateStats(mesh, item);
    morphPanel.build(mesh);
    syncFaceWindow();

    motionPlayer.setModel(mesh);
    motionPlayer.setMotion(motions[Number(motionSelect.value)] ?? null, motionLibraryError || undefined);

    boneEditor.setModel(mesh, item.pmx);
    dockBoneBtn.disabled = !boneEditor.hasBones();

    resetViewBtn.disabled = false;
    emptyOverlay.hidden = true;
  },
  onStatus(message, kind) {
    characterPanel.setStatus(message, kind);
  },
  onError(item, err) {
    const msg = `载入失败：${item.pmx}。${err?.message || String(err)}`;
    characterPanel.setStatus(msg, 'err');
    emptyTitle.textContent = '模型载入失败';
    emptyMessage.textContent = msg;
    emptyOverlay.hidden = false;
    motionPlayer.setMotion(null, '角色载入失败。');
  }
});

// Camera View Controls
const viewButtons = [...document.querySelectorAll('[data-view]')];

function syncCameraButtons(view) {
  for (const btn of viewButtons) {
    btn.classList.toggle('active', btn.dataset.view === view);
  }
}

function switchView(view) {
  if (!modelLoader.getCurrentMesh()) return;
  cameraRig.setView(view);
  syncCameraButtons(view);
}

for (const btn of viewButtons) {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
}

resetViewBtn.addEventListener('click', () => switchView('front'));

motionSelect.addEventListener('change', () => {
  if (modelLoader.getCurrentMesh() && !boneEditor.isOpen()) {
    motionPlayer.setMotion(motions[Number(motionSelect.value)] ?? null);
  }
});
playMotionBtn.addEventListener('click', () => motionPlayer.toggle());
dockPlayBtn.addEventListener('click', () => motionPlayer.toggle());
restartMotionBtn.addEventListener('click', () => motionPlayer.restart());

// Keyboard Shortcuts
document.addEventListener('keydown', event => {
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  if (event.key === '1') {
    switchView('front');
  } else if (event.key === '2') {
    switchView('ground');
  } else if (event.key === '3') {
    switchView('top');
  } else if (event.key === 'r' || event.key === 'R') {
    switchView('front');
  } else if (event.key === 'f' || event.key === 'F') {
    if (cameraRig.hasFaceRig()) {
      morphPanel.setFaceOpen(faceWindow.hidden);
      syncFaceWindow();
    }
  } else if (event.key === ' ') {
    if (!dockPlayBtn.disabled) {
      event.preventDefault();
      motionPlayer.toggle();
    }
  } else if (event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    setDrawerCollapsed(!appShell.classList.contains('drawer-collapsed'));
  }
});

// Animation Loop
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  boneEditor.update(delta);
  motionPlayer.update(delta);
  cameraRig.update();
  stage.renderer.render(stage.scene, cameraRig.camera);
  cameraRig.renderFace(stage.scene, faceWindow, faceImage, boneEditor.guides);
}
animate();

// Load Motion & Character Catalogs
async function loadMotionLibrary() {
  try {
    const response = await fetch('./models/motions/catalog.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const items = await response.json();
    if (
      !Array.isArray(items) ||
      items.some(
        item =>
          !item ||
          typeof item.name !== 'string' ||
          !item.name ||
          !isModelPath(item.vmd, '.vmd') ||
          (item.legLength !== undefined && (!Number.isFinite(item.legLength) || item.legLength <= 0))
      )
    ) {
      throw new Error('清单格式无效');
    }
    motions = items;
    if (items.length) {
      motionSelect.replaceChildren(...items.map((item, idx) => new Option(item.name, String(idx))));
    } else {
      motionSelect.replaceChildren(new Option('暂无动作'));
    }
  } catch (error) {
    motionLibraryError = `动作清单读取失败（models/motions/catalog.json）：${error?.message || String(error)}`;
    motionSelect.replaceChildren(new Option('动作库不可用'));
  }
}

(async () => {
  const motionPromise = loadMotionLibrary();
  try {
    const response = await fetch('./models/catalog.json', { cache: 'no-cache' });
    if (response.status === 404) {
      emptyTitle.textContent = '模型库未配置';
      emptyMessage.textContent = '请按 README 说明将本地 models 目录放入本模板目录，再刷新页面。';
      characterPanel.setStatus('缺少 models/catalog.json。', 'err');
      return;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const items = await response.json();
    if (
      !Array.isArray(items) ||
      !items.length ||
      items.some(item => !item || !item.character || !item.version || !isModelPath(item.pmx, '.pmx'))
    ) {
      throw new Error('清单格式无效');
    }
    await motionPromise;
    catalog = items.map(item => ({
      ...item,
      label: `${item.character} · ${item.version}`
    }));
    characterPanel.setCatalog(catalog);
    characterPanel.setActive(0);
    await modelLoader.select(catalog[0]);
  } catch (err) {
    const msg = `模型清单读取失败（models/catalog.json）：${err?.message || String(err)}。请通过 npm run dev 启动本地服务后打开页面。`;
    emptyTitle.textContent = '无法读取模型库';
    emptyMessage.textContent = msg;
    characterPanel.setStatus(msg, 'err');
  }
})();
