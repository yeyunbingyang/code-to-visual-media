import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const TRANSITION_MS = 380;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function createCameraRig(viewport, renderer) {
  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 3000);
  camera.position.set(0, 9, 48);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableRotate = true;
  controls.enablePan = true;
  controls.enableZoom = true;
  controls.screenSpacePanning = true;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN
  };
  controls.minDistance = 0.2;
  controls.maxDistance = 1200;
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;

  const faceCamera = new THREE.OrthographicCamera();
  const faceTarget = new THREE.Vector3();
  const faceForward = new THREE.Vector3();
  const faceRotation = new THREE.Quaternion();
  let faceRig = null;

  let currentHeight = 18;
  const currentCenter = new THREE.Vector3(0, 9, 0);
  let activeView = 'front';
  let transition = null;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function cancelTransition() {
    transition = null;
  }

  controls.addEventListener('start', cancelTransition);

  function computeViewPose(view) {
    const h = Math.max(currentHeight, 1);
    const target = currentCenter.clone();
    const pos = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    if (view === 'front') {
      pos.set(target.x, target.y, target.z + h * 2.8);
    } else if (view === 'ground') {
      pos.set(target.x, Math.max(0.08, h * 0.16), target.z + h * 2.6);
    } else {
      up.set(0, 0, 1);
      pos.set(target.x, target.y + h * 2.8, target.z);
    }
    return { pos, target, up };
  }

  function setModelMetrics(height, center) {
    currentHeight = Math.max(height, 1);
    currentCenter.copy(center);
  }

  function setView(view, { immediate = false } = {}) {
    activeView = view;
    const goal = computeViewPose(view);
    if (immediate || reducedMotionQuery.matches) {
      cancelTransition();
      camera.up.copy(goal.up);
      camera.position.copy(goal.pos);
      controls.target.copy(goal.target);
      camera.lookAt(goal.target);
      controls.update();
      return;
    }

    transition = {
      startTime: performance.now(),
      fromPos: camera.position.clone(),
      toPos: goal.pos,
      fromTarget: controls.target.clone(),
      toTarget: goal.target,
      fromUp: camera.up.clone(),
      toUp: goal.up
    };
  }

  function configureFaceCamera(mesh, height) {
    faceRig = null;
    const skeleton = mesh?.skeleton;
    const head = skeleton?.getBoneByName('頭');
    if (!head) return false;
    const left = skeleton.getBoneByName('左目');
    const right = skeleton.getBoneByName('右目');
    const offset = new THREE.Vector3(0, height * 0.025, 0);
    let halfHeight = height * 0.059;
    if (left && right) {
      const a = head.worldToLocal(left.getWorldPosition(new THREE.Vector3()));
      const b = head.worldToLocal(right.getWorldPosition(new THREE.Vector3()));
      const eyeWidth = a.distanceTo(b);
      offset.copy(a).add(b).multiplyScalar(0.5);
      offset.y -= eyeWidth * 0.13;
      halfHeight = Math.max(eyeWidth * 1.85, height * 0.049);
    }
    faceRig = { head, offset, halfHeight };
    return true;
  }

  function clearFaceCamera() {
    faceRig = null;
  }

  function hasFaceRig() {
    return Boolean(faceRig);
  }

  function renderFace(scene, faceWindow, faceImage, guides) {
    if (!faceRig || faceWindow.hidden) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    const inset = faceImage.getBoundingClientRect();
    const w = inset.width;
    const h = inset.height;
    if (!w || !h) return;

    const x = inset.left - bounds.left;
    const y = bounds.bottom - inset.bottom;
    const { head, offset, halfHeight } = faceRig;

    faceTarget.copy(offset);
    head.localToWorld(faceTarget);
    head.getWorldQuaternion(faceRotation);
    faceForward.set(0, 0, 1).applyQuaternion(faceRotation);
    faceCamera.up.set(0, 1, 0).applyQuaternion(faceRotation);
    faceCamera.position.copy(faceTarget).addScaledVector(faceForward, halfHeight * 5);
    faceCamera.lookAt(faceTarget);

    faceCamera.top = halfHeight;
    faceCamera.bottom = -halfHeight;
    faceCamera.left = (-halfHeight * w) / h;
    faceCamera.right = -faceCamera.left;
    faceCamera.near = 0.01;
    faceCamera.far = halfHeight * 12;
    faceCamera.updateProjectionMatrix();

    const updateShadows = renderer.shadowMap.autoUpdate;
    const prevGuidesVisible = guides ? guides.visible : true;
    try {
      if (guides) guides.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.setScissorTest(true);
      renderer.render(scene, faceCamera);
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, viewport.clientWidth, viewport.clientHeight);
      renderer.shadowMap.autoUpdate = updateShadows;
      if (guides) guides.visible = prevGuidesVisible;
    }
  }

  function resize() {
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function update() {
    if (transition) {
      const elapsed = performance.now() - transition.startTime;
      const t = Math.min(1, elapsed / TRANSITION_MS);
      const k = easeOutCubic(t);
      camera.position.lerpVectors(transition.fromPos, transition.toPos, k);
      controls.target.lerpVectors(transition.fromTarget, transition.toTarget, k);
      camera.up.lerpVectors(transition.fromUp, transition.toUp, k).normalize();
      camera.lookAt(controls.target);
      if (t >= 1) {
        camera.up.copy(transition.toUp);
        transition = null;
      }
    }
    if (controls.enabled) controls.update();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(viewport);
  resize();

  return {
    camera,
    controls,
    setModelMetrics,
    setView,
    getActiveView: () => activeView,
    configureFaceCamera,
    clearFaceCamera,
    hasFaceRig,
    renderFace,
    resize,
    update
  };
}
