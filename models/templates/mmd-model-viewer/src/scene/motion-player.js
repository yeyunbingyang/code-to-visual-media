import * as THREE from 'three';
import { MMDLoader } from 'three/examples/jsm/loaders/MMDLoader.js';
import { MMDAnimationHelper } from 'three/examples/jsm/animation/MMDAnimationHelper.js';
import { modelUrl } from './model-loader.js';

function stepScale(mesh, referenceLength) {
  if (!referenceLength) return 1;
  const knee = mesh.skeleton?.getBoneByName('右ひざ');
  const ankle = mesh.skeleton?.getBoneByName('右足首');
  if (!knee || !ankle) return 1;
  return (knee.position.length() + ankle.position.length()) / referenceLength;
}

function scaleStepTranslations(clip, mesh, scale) {
  if (scale === 1) return;
  for (const track of clip.tracks) {
    const match = /^\.bones\[(.+)\]\.position$/.exec(track.name);
    if (!match) continue;
    const bone = mesh.skeleton.getBoneByName(match[1]);
    if (!bone) continue;
    const rest = bone.position.toArray();
    for (let i = 0; i < track.values.length; i++) {
      const axis = i % 3;
      track.values[i] = rest[axis] + (track.values[i] - rest[axis]) * scale;
    }
  }
}

export function createMotionPlayer({ onStateChange, onTick }) {
  const helper = new MMDAnimationHelper({ sync: false, pmxAnimation: true });
  let mesh = null;
  let currentMotion = null;
  let action = null;
  let source = null;
  let clipDuration = 0;
  let timeScale = 1;
  let loopEnabled = true;
  let revision = 0;
  let statusText = '载入角色后显示可用动作。';
  let lastTickEmit = 0;

  function emit() {
    const isPlaying = Boolean(action && !action.paused);
    const isPaused = Boolean(action && action.paused && (loopEnabled || action.time < clipDuration));
    onStateChange?.({
      hasMotion: Boolean(currentMotion && mesh),
      hasAction: Boolean(action),
      isPlaying,
      isPaused,
      statusText,
      motionName: currentMotion?.name || '',
      currentTime: action ? action.time : 0,
      duration: clipDuration,
      timeScale,
      loopEnabled
    });
  }

  function clear() {
    source = null;
    if (!action || !mesh) {
      action = null;
      clipDuration = 0;
      return;
    }
    action.stop();
    helper.remove(mesh);
    mesh.pose();
    mesh.updateMatrixWorld(true);
    action = null;
    clipDuration = 0;
  }

  function applyLoopMode() {
    if (!action) return;
    if (loopEnabled) {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = false;
    } else {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
  }

  function setModel(nextMesh) {
    clear();
    mesh = nextMesh;
    emit();
  }

  function setMotion(motion, message) {
    ++revision;
    clear();
    currentMotion = motion;
    statusText = message ?? (motion ? `已就绪：${motion.name}` : '暂无通用动作。');
    emit();
  }

  function restart() {
    if (!action || !currentMotion) return;
    action.reset();
    applyLoopMode();
    action.setEffectiveTimeScale(timeScale);
    action.play();
    helper.update(0);
    statusText = `正在播放：${currentMotion.name}`;
    emit();
  }

  async function loadAndPlay(motion, autoPlay = true) {
    const activeMesh = mesh;
    const rev = ++revision;
    if (!activeMesh || !motion) return;

    clear();
    currentMotion = motion;
    statusText = `正在读取 ${motion.name}…`;
    emit();

    try {
      const loader = new MMDLoader();
      const url = motion.objectUrl || modelUrl(motion.vmd);
      const clip = await new Promise((resolve, reject) =>
        loader.loadAnimation(url, activeMesh, resolve, undefined, reject)
      );
      if (rev !== revision || activeMesh !== mesh) return;
      if (!clip.tracks.length || !(clip.duration > 0)) {
        throw new Error('动作没有可用于此模型的关键帧');
      }
      const scale = stepScale(activeMesh, motion.legLength);
      scaleStepTranslations(clip, activeMesh, scale);
      helper.add(activeMesh, { animation: clip, physics: false });
      const mixer = helper.objects.get(activeMesh).mixer;
      action = mixer.clipAction(clip);
      source = { url: new URL(url, document.baseURI).href, scale };
      clipDuration = clip.duration;
      applyLoopMode();
      action.setEffectiveTimeScale(timeScale);
      mixer.addEventListener('finished', () => {
        statusText = `播放完成：${motion.name}`;
        emit();
      });
      if (autoPlay) {
        restart();
      } else {
        action.play();
        action.paused = true;
        helper.update(0);
        statusText = `已就绪：${motion.name}`;
        emit();
      }
    } catch (error) {
      if (rev !== revision) return;
      statusText = `动作读取失败：${motion.name}（${error?.message || error?.type || String(error)}）`;
      emit();
    }
  }

  async function toggle() {
    if (!mesh || !currentMotion) return;
    if (action) {
      if (!loopEnabled && action.paused && action.time >= clipDuration) {
        restart();
      } else {
        action.paused = !action.paused;
        statusText = action.paused ? `已暂停：${currentMotion.name}` : `正在播放：${currentMotion.name}`;
        emit();
      }
      return;
    }
    await loadAndPlay(currentMotion, true);
  }

  function seek(seconds) {
    if (!action || !mesh || !clipDuration) return;
    const clamped = THREE.MathUtils.clamp(Number(seconds) || 0, 0, clipDuration);
    const wasPaused = action.paused;
    action.paused = false;
    action.time = clamped;
    helper.update(0);
    action.paused = wasPaused;
    onTick?.({ currentTime: action.time, duration: clipDuration });
  }

  function setTimeScale(scale) {
    timeScale = Number(scale) || 1;
    if (action) action.setEffectiveTimeScale(timeScale);
    emit();
  }

  function setLoop(enabled) {
    loopEnabled = Boolean(enabled);
    applyLoopMode();
    emit();
  }

  function update(delta) {
    if (action && currentMotion && !action.paused) {
      helper.update(delta);
      const now = performance.now();
      if (now - lastTickEmit >= 50) {
        lastTickEmit = now;
        onTick?.({ currentTime: action.time, duration: clipDuration });
      }
    }
  }

  return {
    setModel,
    setMotion,
    loadAndPlay,
    clear,
    toggle,
    restart,
    seek,
    setTimeScale,
    setLoop,
    update,
    getFrame: () => ({ source, time: action?.time ?? 0, playing: Boolean(action && !action.paused) }),
    getDuration: () => clipDuration
  };
}
