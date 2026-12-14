import * as THREE from 'three';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

import { createStage } from './scene/stage.js';
import { createRenderBackend } from './scene/render-backend.js';
import { createCameraRig } from './scene/camera-rig.js';
import { createModelLoader, isModelPath } from './scene/model-loader.js';
import { createMotionPlayer } from './scene/motion-player.js';
import { createBoneEditor } from './scene/bone-editor.js';
import { createCharacterPanel } from './ui/character-panel.js';
import { createStagePanel } from './ui/stage-panel.js';
import { createMorphPanel } from './ui/morph-panel.js';
import { createMotionPanel } from './ui/motion-panel.js';
import { createAxisGizmo } from './ui/axis-gizmo.js';

const $ = id => document.getElementById(id);

const appShell = $('appShell');
const viewport = $('viewport');
const captureFlash = $('captureFlash');
const faceWindow = $('faceWindow');
const faceImage = $('faceImage');
const emptyOverlay = $('emptyOverlay');
const emptyTitle = $('emptyTitle');
const emptyMessage = $('emptyMessage');

const panelHeaderTabs = $('panelHeaderTabs');
const panelCloseBtn = $('panelCloseBtn');
const moduleButtons = [...document.querySelectorAll('[data-module]')];
const panelViews = {
  model: $('view-model'),
  morph: $('view-morph'),
  motion: $('view-motion'),
  bone: $('view-bone'),
  light: $('view-light'),
  display: $('view-display')
};

const MODULE_HEADER_CONFIG = {
  model: [{ id: 'model', label: '角色库' }],
  morph: [{ id: 'morph', label: '表情控制' }],
  motion: [
    { id: 'motion', label: '动画' },
    { id: 'bone', label: '摆姿势' }
  ],
  bone: [
    { id: 'motion', label: '动画' },
    { id: 'bone', label: '摆姿势' }
  ],
  light: [{ id: 'light', label: '影棚与灯光' }],
  display: [{ id: 'display', label: '显示与结构' }]
};

const stage = createStage(viewport);
const cameraRig = createCameraRig(viewport, stage.renderer);
createStagePanel(stage);

const axisGizmo = createAxisGizmo({
  canvas: $('axisGizmoCanvas'),
  onSelectAxis: axis => {
    if (!modelLoader.getCurrentMesh()) return;
    cameraRig.setAxisView(axis);
    syncCameraButtons(cameraRig.getActiveView());
  }
});

let catalog = [];
let activeModule = 'model';
let panelOpen = true;
const clock = new THREE.Clock();

// Left Panel & Module Navigation
function renderPanelHeader(mod) {
  const tabs = MODULE_HEADER_CONFIG[mod] || [{ id: mod, label: mod }];
  panelHeaderTabs.replaceChildren();
  for (const tab of tabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'panel-tab-btn';
    btn.textContent = tab.label;
    btn.setAttribute('aria-selected', String(tab.id === mod));
    btn.addEventListener('click', () => openModule(tab.id));
    panelHeaderTabs.append(btn);
  }
}

function setPanelOpen(open) {
  panelOpen = open;
  appShell.classList.toggle('panel-collapsed', !open);
  for (const btn of moduleButtons) {
    btn.classList.toggle('active', open && btn.dataset.module === activeModule);
  }
}

function openModule(mod) {
  activeModule = mod;
  for (const [key, el] of Object.entries(panelViews)) {
    el.hidden = key !== mod;
  }
  renderPanelHeader(mod);
  setPanelOpen(true);
}

for (const btn of moduleButtons) {
  btn.addEventListener('click', () => {
    const mod = btn.dataset.module;
    if (panelOpen && activeModule === mod) {
      setPanelOpen(false);
    } else {
      openModule(mod);
    }
  });
}

panelCloseBtn.addEventListener('click', () => setPanelOpen(false));
openModule('model');

// Face Close-up PiP
const quickFaceBtn = $('quickFaceBtn');

function syncFaceWindow() {
  const canShow = cameraRig.hasFaceRig();
  const visible = canShow && !appShell.classList.contains('zen-mode') &&
    (morphPanel.isFaceOpen() || morphPanel.isFaceHover());
  faceWindow.hidden = !visible;
  quickFaceBtn.disabled = !canShow;
  quickFaceBtn.classList.toggle('active', visible);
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
});

quickFaceBtn.addEventListener('click', () => {
  if (!cameraRig.hasFaceRig()) return;
  morphPanel.setFaceOpen(faceWindow.hidden);
  syncFaceWindow();
});

// Motion Player & Motion Panel
let motionPanel = null;

const motionPlayer = createMotionPlayer({
  onStateChange: state => motionPanel?.syncPlayerState(state),
  onTick: tick => motionPanel?.syncTick(tick)
});

// Bone Editor
const boneEditor = createBoneEditor(
  stage.scene,
  cameraRig.camera,
  stage.renderer.domElement,
  cameraRig.controls,
  editing => {
    const activeMotion = motionPanel?.getActiveMotion() ?? null;
    motionPlayer.setMotion(
      editing ? null : activeMotion,
      editing ? '正在编辑骨骼（动作播放已暂停）。' : undefined
    );
  }
);

motionPanel = createMotionPanel({
  motionPlayer,
  isBoneEditing: () => boneEditor.isOpen()
});

const backend = createRenderBackend({
  viewport, stage, rig: cameraRig, player: motionPlayer, editor: boneEditor, faceWindow, faceImage
});

// Character Panel & Model Loader
const characterPanel = createCharacterPanel({
  onSelect: index => {
    const item = catalog[index];
    if (!item) return;
    characterPanel.setActive(index);
    backend.select(null);
    boneEditor.setModel(null);
    motionPlayer.setModel(null);
    motionPlayer.setMotion(null, '正在载入角色…');
    modelLoader.select(item);
  },
  onOpenModelPanel: () => openModule('model')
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
    motionPanel.setModelReady(true);

    boneEditor.setModel(mesh, item.pmx);
    backend.select({ mesh, item });
    emptyOverlay.hidden = true;
  },
  onStatus(message, kind) {
    characterPanel.setStatus(message, kind);
    if (kind === 'ok' && message.includes('贴图读取完成')) {
      const activeItem = characterPanel.getActiveItem();
      if (activeItem && cameraRig.hasFaceRig()) {
        requestAnimationFrame(() => {
          const avatarUrl = cameraRig.captureFaceAvatar(stage.scene, boneEditor.guides);
          if (avatarUrl) characterPanel.setAvatar(activeItem.pmx, avatarUrl);
        });
      }
    }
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

// Top-Left Camera Views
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

// Top-Right Utility Controls
$('utilResetBtn').addEventListener('click', () => switchView('front'));

$('utilFullBtn').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

function setZenMode(enabled) {
  appShell.classList.toggle('zen-mode', enabled);
  syncFaceWindow();
}

$('utilZenBtn').addEventListener('click', () => setZenMode(true));
$('zenRestoreBtn').addEventListener('click', () => setZenMode(false));
$('utilInfoBtn').addEventListener('click', () => openModule('display'));

// Photography Shutter Snapshot
function takeSnapshot() {
  if (!modelLoader.getCurrentMesh()) return;
  captureFlash.classList.add('active');
  requestAnimationFrame(() => {
    const dataUrl = backend.capture();
    setTimeout(() => captureFlash.classList.remove('active'), 40);
    const active = characterPanel.getActiveItem();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${active?.character || 'model'}-${active?.version || 'shot'}-${stamp}.png`;
    link.click();
  });
}

$('quickSnapBtn').addEventListener('click', takeSnapshot);
$('shutterBtn').addEventListener('click', takeSnapshot);

// Keyboard Shortcuts
document.addEventListener('keydown', event => {
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  if (event.key === '1') switchView('front');
  else if (event.key === '2') switchView('ground');
  else if (event.key === '3') switchView('top');
  else if (event.key === 'r' || event.key === 'R') switchView('front');
  else if (event.key === 'h' || event.key === 'H') setZenMode(!appShell.classList.contains('zen-mode'));
  else if (event.key === 'f' || event.key === 'F') {
    if (cameraRig.hasFaceRig()) {
      morphPanel.setFaceOpen(faceWindow.hidden);
      syncFaceWindow();
    }
  } else if (event.key === ' ') {
    event.preventDefault();
    motionPlayer.toggle();
  } else if (event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    setPanelOpen(!panelOpen);
  }
});

// Animation Loop
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  boneEditor.update(delta);
  motionPlayer.update(delta);
  cameraRig.update();
  backend.render();
  axisGizmo.update(cameraRig.camera);
}
animate();

// Bootstrap Catalogs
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
    motionPanel.setMotions(items);
  } catch (error) {
    motionPanel.setMotions([]);
    $('motionStatus').textContent = `动作清单读取失败：${error?.message || String(error)}`;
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
    const msg = `模型清单读取失败：${err?.message || String(err)}。请通过 npm run dev 启动本地服务后打开页面。`;
    emptyTitle.textContent = '无法读取模型库';
    emptyMessage.textContent = msg;
    characterPanel.setStatus(msg, 'err');
  }
})();
