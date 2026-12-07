import * as THREE from 'three';
import { MMDLoader } from 'three/examples/jsm/loaders/MMDLoader.js';
import { MMDAnimationHelper } from 'three/examples/jsm/animation/MMDAnimationHelper.js';
import { modelUrl } from './model-loader.js';

function scaleStepTranslations(clip, mesh, referenceLength) {
  if (!referenceLength) return;
  const knee = mesh.skeleton?.getBoneByName('右ひざ');
  const ankle = mesh.skeleton?.getBoneByName('右足首');
  if (!knee || !ankle) return;
  const scale = (knee.position.length() + ankle.position.length()) / referenceLength;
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

export function createMotionPlayer({ onStateChange }) {
  const helper = new MMDAnimationHelper({ sync: false, pmxAnimation: true });
  let mesh = null;
  let currentMotion = null;
  let action = null;
  let revision = 0;
  let statusText = '载入角色后显示可用动作。';

  function emit() {
    const isPlaying = Boolean(action && !action.paused);
    const isPaused = Boolean(action && action.paused && action.time < action.getClip().duration);
    onStateChange?.({
      hasMotion: Boolean(currentMotion && mesh),
      hasAction: Boolean(action),
      isPlaying,
      isPaused,
      statusText,
      motionName: currentMotion?.name || ''
    });
  }

  function clear() {
    if (!action || !mesh) {
      action = null;
      return;
    }
    action.stop();
    helper.remove(mesh);
    mesh.pose();
    mesh.updateMatrixWorld(true);
    action = null;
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
    action.reset().play();
    helper.update(0);
    statusText = `正在播放：${currentMotion.name}`;
    emit();
  }

  async function toggle() {
    const activeMesh = mesh;
    const motion = currentMotion;
    const rev = revision;
    if (!activeMesh || !motion) return;

    if (action) {
      if (action.paused && action.time >= action.getClip().duration) {
        restart();
      } else {
        action.paused = !action.paused;
        statusText = action.paused ? `已暂停：${motion.name}` : `正在播放：${motion.name}`;
        emit();
      }
      return;
    }

    statusText = `正在读取 ${motion.name}…`;
    emit();
    try {
      const loader = new MMDLoader();
      const clip = await new Promise((resolve, reject) =>
        loader.loadAnimation(modelUrl(motion.vmd), activeMesh, resolve, undefined, reject)
      );
      if (rev !== revision || activeMesh !== mesh) return;
      if (!clip.tracks.length || !(clip.duration > 0)) {
        throw new Error('动作没有可用于此模型的关键帧');
      }
      scaleStepTranslations(clip, activeMesh, motion.legLength);
      helper.add(activeMesh, { animation: clip, physics: false });
      const mixer = helper.objects.get(activeMesh).mixer;
      action = mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      mixer.addEventListener('finished', () => {
        statusText = `播放完成：${motion.name}`;
        emit();
      });
      restart();
    } catch (error) {
      if (rev !== revision) return;
      statusText = `动作读取失败：${motion.vmd}（${error?.message || error?.type || String(error)}）`;
      emit();
    }
  }

  function update(delta) {
    if (action && currentMotion && !action.paused) {
      helper.update(delta);
    }
  }

  return {
    setModel,
    setMotion,
    clear,
    toggle,
    restart,
    update
  };
}
