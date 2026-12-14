import { Engine, Vec3 } from 'reze-engine';
import { modelUrl } from './model-loader.js';

function tint(hex) {
  return new Vec3(...[16, 8, 0].map(shift => (((hex >> shift) & 255) / 255) ** 2.2));
}

export async function createRezeStage(viewport, onLost) {
  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;visibility:hidden';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0';
  layer.append(canvas);
  viewport.append(layer);
  const engine = new Engine(canvas);
  let disposed = false;
  let context, device;
  function dispose() {
    if (disposed) return;
    disposed = true;
    layer.remove();
    try {
      engine.removeModel('actor');
      engine.dispose();
    } finally {
      context?.unconfigure();
      device?.destroy();
    }
  }
  try {
    await engine.init();
    context = canvas.getContext('webgpu');
    device = context.getConfiguration?.()?.device;
    device?.lost.then(() => { if (!disposed) onLost(); });
    engine.setPhysicsEnabled(false);
    engine.setBloomOptions({ enabled: false });
    engine.setViewTransformOptions({ exposure: -0.85 });
  } catch (error) {
    dispose();
    throw error;
  }

  let model, mesh, names, weights, previousLight, previousTime, physics;
  let clip = null;
  function clearModel() {
    if (model) engine.removeModel('actor');
    model = mesh = clip = null;
  }

  async function load(data) {
    clearModel();
    model = await engine.loadModel('actor', new URL(modelUrl(data.item.pmx), document.baseURI).href);
    await engine.autoStyleGroups('actor');
    mesh = data.mesh;
    const { x, y, z } = mesh.position;
    engine.setModelTransform('actor', { position: new Vec3(x, y, -z) });
    names = Object.entries(mesh.morphTargetDictionary || {});
    weights = [];
    previousTime = 0;
  }

  async function setMotion(source) {
    model.clearAnimation();
    model.resetAllBones();
    model.resetAllMorphs();
    weights = [];
    clip = null;
    if (source) {
      await model.loadVmd('motion', source.url);
      const animation = model.getClip('motion');
      // 播放器已合并动作表情和手动调整，避免二次采样覆盖面板的结果。
      for (const [name] of names) animation.morphTracks.delete(name);
      if (source.scale !== 1) {
        for (const track of animation.boneTracks.values()) {
          for (const { translation } of track) {
            translation.x *= source.scale;
            translation.y *= source.scale;
            translation.z *= source.scale;
          }
        }
      }
      // 由展厅的播放条统一控制采样时间，避免两个引擎各自累积时差。
      clip = { name: 'motion', weight: 1, time: 0 };
      model.setBlendPose([clip]);
    }
    engine.resetPhysics();
    previousTime = 0;
  }

  function light(state, background) {
    const { preset, keyIntensity, rimIntensity, shadowEnabled } = state;
    const groundChanged = previousLight?.preset !== preset || previousLight.gridVisible !== state.gridVisible ||
      previousLight.shadowEnabled !== shadowEnabled;
    if (!groundChanged && previousLight.keyIntensity === keyIntensity &&
        previousLight.rimIntensity === rimIntensity && layer.firstChild === background) return;
    if (groundChanged) {
      const dark = preset.theme === 'dark';
      engine.addGround({
        width: 70, height: 70, fadeStart: 5, fadeEnd: 34, noiseStrength: 0,
        diffuseColor: tint(dark ? 0x292a30 : 0xbebcc0), opacity: 0.78,
        shadowStrength: shadowEnabled ? 0.85 : 0, shadowSoftness: 0.25,
        gridSpacing: 2, gridLineWidth: 0.018, gridLineOpacity: state.gridVisible ? 0.6 : 0,
        gridLineColor: tint(dark ? 0x858998 : 0x5c5e65)
      });
      engine.setGroundVisible(shadowEnabled || state.gridVisible);
    }
    if (previousLight?.preset !== preset) {
      engine.setWorld({ color: tint(preset.hemiSky), strength: preset.hemiIntensity * 0.36 });
    }
    previousLight = state;
    if (layer.firstChild !== background) {
      if (layer.firstChild !== canvas) layer.firstChild.remove();
      layer.prepend(background);
    }
    const [x, y, z] = preset.keyPos;
    engine.setSun({ direction: new Vec3(-x, -y, z).normalize(), color: tint(preset.keyColor),
      strength: keyIntensity * 0.52, shadow: shadowEnabled ? 0.65 : 0 });
    engine.setRimLight({ enabled: rimIntensity > 0, intensity: rimIntensity * 0.36, color: tint(preset.rimColor) });
  }

  function draw(orbit, state, background, frame, simulate, inset) {
    engine.setCameraTarget(orbit.target);
    engine.setCameraAlpha(orbit.alpha);
    engine.setCameraBeta(orbit.beta);
    engine.setCameraDistance(orbit.distance);
    engine.setCameraFov(orbit.fov);
    light(state, background);
    if (physics !== simulate) {
      engine.setPhysicsEnabled(simulate);
      physics = simulate;
    }
    const dt = frame.time - previousTime;
    previousTime = frame.time;
    if (clip) clip.time = frame.time;
    for (const [name, index] of names) {
      const value = mesh.morphTargetInfluences[index];
      if (weights[index] === value) continue;
      if (value || weights[index]) model.setMorphWeight(name, value);
      weights[index] = value;
    }
    if (simulate && (dt < 0 || dt > 0.2)) engine.resetPhysics();
    engine.renderFrame(frame.playing && dt > 0 && dt <= 0.2 ? dt : 0);
    // 画中画由原来的正交相机绘制，取景框内露出下层 WebGL 画布。
    if (inset) {
      const { left: l, top: t, right: r, bottom: b } = inset;
      layer.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,
        ${l}px ${t}px,${r}px ${t}px,${r}px ${b}px,${l}px ${b}px,${l}px ${t}px)`;
    } else if (layer.style.clipPath) layer.style.clipPath = '';
  }

  // 在 WebGPU 交换链交还画面之前合并已有的棚拍底纹和三维渲染结果。
  function capture() {
    engine.renderFrame(0);
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(layer.firstChild, 0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out.toDataURL('image/png');
  }

  return { load, clearModel, setMotion, draw, capture, dispose,
    show(visible) { layer.style.visibility = visible ? 'visible' : 'hidden'; },
    check() {
      const error = engine.gpuReport().errors[0];
      if (error) throw new Error(error.message);
    }
  };
}
