import {
  Engine,
  PmxLoader,
  type Model,
  type AnimationClip,
  Quat,
  Vec3,
  normalizeAssetPath,
  type GizmoDragEvent,
} from 'reze-engine';
import { createBackground, STAGE_PRESETS } from '../../src/scene/presets.js';
import { Camera } from './camera';
import { StudioLighting } from './studio';
import { defaults } from '../core/production';
import type { Actor, Motion, Project, Triple, SceneObject, Anchor } from '../core/project';
import { ActorAnimation, radians, signature, slot, sources } from './animation';
import { unmapped } from '../core/project';
import { PHYSICS_HZ, Replay, tickAt } from '../core/playback';
import { localTime } from '../core/timeline';

// 由 scripts/reze-gizmo.cjs 在主程序构建时从 Reze 的绘制流程分离。
type StudioEngine = Engine & {
  advanceStudioPose(dt: number, restarts: Set<Model>): void;
  refreshStudioMorphs(name: string): void;
};

export const modelUrl = (path: string) =>
  new URL('/models/' + path.split('/').map(encodeURIComponent).join('/'), location.origin).href;
const tint = (hex: number) =>
  new Vec3(...([16, 8, 0].map((shift) => (((hex >> shift) & 255) / 255) ** 2.2) as Triple));
export const presetFor = (id: string) => STAGE_PRESETS[id as keyof typeof STAGE_PRESETS];

function describe(model: Model, key: string, actor: Actor) {
  const v = model.getVertices();
  const min = [Infinity, Infinity, Infinity],
    max = min.map((n) => -n);
  for (let i = 0; i < v.length; i += 8)
    for (let d = 0; d < 3; d++) {
      min[d] = Math.min(min[d], v[i + d]);
      max[d] = Math.max(max[d], v[i + d]);
    }
  const height = Math.max(1, max[1] - min[1]);
  const offset = new Vec3(-(max[0] + min[0]) / 2, -min[1], -(max[2] + min[2]) / 2);
  const skeleton = model.getSkeleton();
  const names = model.getMorphing().morphs.map((m) => m.name);
  const bones = new Set(skeleton.bones.map((b) => b.name));
  return {
    key,
    model,
    asset: actor.asset,
    offset,
    height,
    bones,
    names,
    missingTextures: [] as string[],
    texturePaths: [] as string[],
    geometry: { attributes: { position: { count: v.length / 8 } } },
    skeleton,
    material: model.getMaterials(),
    morphTargetDictionary: Object.fromEntries(names.map((n, i) => [n, i])),
    morphTargetInfluences: names.map((n) => actor.morphs[n] || 0),
    previous: names.map(() => 0),
    animation: new ActorAnimation(model, actor),
    prepared: undefined as { motion: Motion; clip: AnimationClip } | undefined,
    motion: '[]',
    duration: 0,
  };
}
export type Instance = ReturnType<typeof describe>;

export class Stage {
  studio: StudioLighting;
  engine: StudioEngine;
  readonly replay = new Replay();
  private loop = true;
  private restarts = new Set<Model>();
  camera!: Camera;
  items = new Map<string, Instance>();
  objects = new Map<string, Instance>();
  canvas = document.createElement('canvas');
  background!: HTMLCanvasElement;
  device?: GPUDevice;
  disposed = false;
  onDrag?: (event: GizmoDragEvent) => void;
  lastLight?: Project['light'];
  private physics = false;
  private previewStart = 0;
  private previewFrames = 0;
  private reduced = false;
  // 持续低于实时播放目标才缩小内部画布。一次播放只切换一次，防止频繁重建渲染目标。
  preview(now: number, playing: boolean) {
    if (!playing) {
      if (this.reduced) this.engine.setRenderSize(null);
      this.reduced = false;
      this.previewStart = this.previewFrames = 0;
      return;
    }
    if (!this.reduced) {
      if (!this.previewStart) this.previewStart = now;
      const elapsed = now - this.previewStart;
      this.previewFrames++;
      if (elapsed < 1250) return;
      this.reduced = (this.previewFrames - 1) * 1000 < 28 * elapsed;
      this.previewStart = now;
      this.previewFrames = 1;
      if (!this.reduced) return;
    }
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt((960 * 540) / (w * h)));
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (this.canvas.width !== width || this.canvas.height !== height)
      this.engine.setRenderSize(width, height);
  }
  constructor() {
    this.canvas.style.cssText = 'position:absolute;inset:0';
    document.getElementById('viewport')!.append(this.canvas);
    this.engine = new Engine(this.canvas, { onGizmoDrag: (event) => this.onDrag?.(event) }) as StudioEngine;
    this.studio = new StudioLighting(this.engine, (r) => this.point(r));
  }
  async init(lost: () => void) {
    const e = this.engine;
    await e.init();
    this.device = this.canvas.getContext('webgpu')?.getConfiguration()?.device;
    this.device?.lost.then(() => {
      if (!this.disposed) lost();
    });
    e.setPhysicsEnabled(false);
    e.setBloomOptions({ enabled: false });
    e.setViewTransformOptions({ exposure: defaults.exposure });
    this.camera = new Camera(e, document.getElementById('axisGizmoCanvas') as HTMLCanvasElement);
    this.canvas.onpointerdown = this.camera.cancel;
    this.canvas.onwheel = this.camera.cancel;
  }
  async load(actor: Actor, kind?: SceneObject['kind']) {
    const key = crypto.randomUUID();
    try {
      const pmx = actor.asset.pmx;
      const root = pmx.match(/^_local\/bundle-[a-f0-9-]{36}\/data\//)?.[0];
      const reader = {
        async readBinary(name: string) {
          const path = normalizeAssetPath(name);
          if (!root || !path.startsWith(root) || path.split('/').some((part) => !part || part === '..'))
            throw Error('模型贴图超出迁移包范围');
          const res = await fetch(modelUrl(path), { redirect: 'error' });
          if (!res.ok) throw Error('缺少迁移包素材');
          const data = await res.arrayBuffer();
          if (kind && path === pmx) {
            const digest = await crypto.subtle.digest('SHA-256', data);
            const hash = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('');
            if (hash !== actor.asset.hash) throw Error('舞台或道具已改变，请重新关联素材');
          }
          return data;
        },
      };
      if (kind && !root) throw Error('场景素材必须来自本地导入包');
      const model = root
        ? await PmxLoader.loadFromReader(reader, pmx)
        : await this.engine.loadModel(key, modelUrl(pmx));
      if (root) {
        model.setName(key);
        if (kind === 'stage') await this.engine.addStage(model, pmx, { name: key, assetReader: reader });
        else if (kind === 'prop') await this.engine.addProp(model, pmx, { name: key, assetReader: reader });
        else await this.engine.addModel(model, pmx, key, reader);
      }
      model.setVisible(false);
      if (!kind) await this.engine.autoStyleGroups(key);
      const item = describe(model, key, actor);
      const dir = actor.asset.pmx.slice(0, actor.asset.pmx.lastIndexOf('/') + 1);
      const textures = model.getTextures();
      const used = new Set(
        model
          .getMaterials()
          .flatMap((m) => [
            m.diffuseTextureIndex,
            m.normalTextureIndex,
            m.sphereMode ? m.sphereTextureIndex : -1,
            m.sharedToon ? -1 : m.toonTextureIndex,
          ])
      );
      const paths = [...used]
        .filter((n) => textures[n]?.path)
        .map((n) => normalizeAssetPath(dir + textures[n].path));
      if (root && paths.some((path) => !path.startsWith(root))) throw Error('模型贴图超出迁移包范围');
      item.texturePaths = paths;
      const response = await fetch('/api/textures', { method: 'POST', body: JSON.stringify(paths) });
      if (!response.ok) throw Error('无法检查模型贴图');
      item.missingTextures = await response.json();
      return item;
    } catch (error) {
      this.engine.removeModel(key);
      throw error;
    }
  }
  async loadMotion(i: Instance, motion: Motion) {
    const vmd = motion.vmd;
    const model = i.model;
    const cached = sources(i.animation.actor).findIndex(
      (m) => m.vmd === vmd && m.legLength === motion.legLength
    );
    if (cached >= 0 && i.animation.sources[cached]) return i.animation.sources[cached];
    if (i.prepared?.motion === motion) return i.prepared.clip;
    await model.loadVmd('pending', modelUrl(vmd));
    const clip = model.getClip('pending')!;
    if (motion.legLength) {
      const lengths = ['右ひざ', '右足首'].map(
        (name) => i.skeleton.bones.find((b) => b.name === name)?.bindTranslation
      );
      if (lengths[0] && lengths[1]) {
        const scale = (Math.hypot(...lengths[0]) + Math.hypot(...lengths[1])) / motion.legLength;
        for (const frames of clip.boneTracks.values())
          for (const { translation: v } of frames) {
            v.x *= scale;
            v.y *= scale;
            v.z *= scale;
          }
      }
    }
    i.prepared = { motion, clip };
    return clip;
  }
  async prepareMotion(i: Instance, a: Actor) {
    const clips: AnimationClip[] = [];
    for (const motion of sources(a)) {
      const clip = await this.loadMotion(i, motion);
      if (a.cuts && a.cuts[clips.length].frames !== clip.frameCount)
        throw Error('动作长度已变化，请重新选择素材');
      clips.push(clip);
    }
    return clips;
  }
  commitMotion(i: Instance, a: Actor, clips: AnimationClip[]) {
    const model = i.model;
    model.clearAnimation();
    i.prepared = undefined;
    for (let n = clips.length; n < i.animation.sources.length; n++)
      model.loadClip(slot(n), { boneTracks: new Map(), morphTracks: new Map(), frameCount: 0 });
    clips.forEach((clip, n) => model.loadClip(slot(n), clip));
    i.animation.bind(a, clips);
    i.duration = i.animation.duration;
    i.previous.fill(0);
    i.motion = clips.length ? signature(a) : '[]';
  }
  missing(i: Instance, a: Actor) {
    const bones = new Set(i.bones),
      morphs = new Set(i.names);
    const missing = unmapped(a, bones, morphs);
    for (const clip of i.animation.sources) {
      for (const name of clip.boneTracks.keys()) if (!bones.has(name)) missing.push('动作 ' + name);
      for (const name of clip.morphTracks.keys()) if (!morphs.has(name)) missing.push('表情 ' + name);
    }
    return [...new Set(missing)];
  }
  place(i: Instance, a: Actor) {
    if (i.animation.bind(a)) {
      i.duration = i.animation.duration;
      i.previous.fill(0);
      this.replay.invalidate();
    }
    this.engine.setModelPhysicsWhileHidden(i.key, true);
    const rotation = radians(a.rotation),
      offset = Quat.rotateVec(rotation, i.offset);
    const [x, y, z] = a.position,
      s = a.scale;
    this.engine.setModelTransform(i.key, {
      position: new Vec3(x + s * offset.x, y + s * offset.y, z + s * offset.z),
      rotation,
      scale: s,
      visible: a.visible,
    });
  }
  point(ref: Anchor): Triple | undefined {
    const m = this.items.get(ref.model)?.model;
    const local = m?.getBoneWorldPosition(ref.bone);
    if (!local || !m) return;
    const v = Quat.rotateVec(m.rotation, local);
    return [m.position.x + m.scale * v.x, m.position.y + m.scale * v.y, m.position.z + m.scale * v.z];
  }
  placeObject(o: SceneObject) {
    const i = this.objects.get(o.id);
    if (!i) return;
    const parent = o.attach && this.items.get(o.attach.model);
    const transform = { position: new Vec3(...o.position), rotation: radians(o.rotation) };
    this.engine.setModelParent(i.key, parent?.key ?? null, o.attach?.bone, transform);
    this.engine.setModelTransform(i.key, {
      ...transform,
      scale: o.scale,
      visible: o.visible && (!o.attach || !!parent?.model.visible),
    });
  }
  remove(i: Instance) {
    this.restarts.delete(i.model);
    this.engine.removeModel(i.key);
  }
  light(state: Project['light'], physics: boolean) {
    const e = this.engine;
    if (this.physics !== physics) {
      this.replay.invalidate();
      this.physics = physics;
    }
    if (this.lastLight === state) return;
    const { keyIntensity, rimIntensity, shadowEnabled, gridVisible } = state;
    const p = presetFor(state.presetId);
    document.documentElement.dataset.theme = p.theme;
    if (this.lastLight?.presetId !== p.id) {
      this.background?.remove();
      this.background = createBackground(p.bgTop, p.bgMid, p.bgBottom);
      this.canvas.before(this.background);
      e.setWorld({ color: tint(p.hemiSky), strength: p.hemiIntensity * 0.36 });
    }
    if (
      this.lastLight?.gridVisible !== gridVisible ||
      this.lastLight?.shadowEnabled !== shadowEnabled ||
      this.lastLight?.presetId !== p.id
    ) {
      const dark = p.theme === 'dark';
      e.addGround({
        width: 70,
        height: 70,
        fadeStart: 5,
        fadeEnd: 34,
        noiseStrength: 0,
        diffuseColor: tint(dark ? 0x292a30 : 0xbebcc0),
        opacity: 0.78,
        shadowStrength: shadowEnabled ? 0.85 : 0,
        shadowSoftness: 0.25,
        gridSpacing: 2,
        gridLineWidth: 0.018,
        gridLineOpacity: gridVisible ? 0.6 : 0,
        gridLineColor: tint(dark ? 0x858998 : 0x5c5e65),
      });
      e.setGroundVisible(gridVisible || shadowEnabled);
    }
    const [x, y, z] = p.keyPos;
    e.setSun({
      direction: new Vec3(-x, -y, z).normalize(),
      color: tint(p.keyColor),
      strength: keyIntensity * 0.52,
      shadow: shadowEnabled ? 0.65 : 0,
    });
    e.setRimLight({ enabled: rimIntensity > 0, intensity: rimIntensity * 0.36, color: tint(p.rimColor) });
    this.lastLight = state;
  }
  // 使用同一场景再绘制一次人脸。同步复制后立即恢复主相机，避免改写用户构图。
  face(i: Instance, out: HTMLCanvasElement) {
    const e = this.engine,
      m = i.model;
    const head = m.getBoneWorldPosition('頭') ?? m.getBoneWorldPosition('head');
    if (!head || !m.visible) return;
    const orbit = e.getCameraOrbit(),
      fov = e.getCameraFov();
    const offset = Quat.rotateVec(m.rotation, head);
    const height = i.height * m.scale;
    const { x, y, z } = m.position;
    try {
      e.setCameraTarget(
        new Vec3(x + offset.x * m.scale, y + offset.y * m.scale + height * 0.025, z + offset.z * m.scale)
      );
      e.setCameraAlpha(Math.PI);
      e.setCameraBeta(Math.PI / 2);
      e.setCameraDistance(height * 0.42);
      e.setCameraFov(0.3);
      e.renderFrame(0);
      const w = this.canvas.width,
        h = this.canvas.height;
      const side = Math.min(w, h);
      out
        .getContext('2d')!
        .drawImage(this.canvas, (w - side) / 2, (h - side) / 2, side, side, 0, 0, out.width, out.height);
    } finally {
      e.setCameraTarget(orbit.target);
      e.setCameraAlpha(orbit.alpha);
      e.setCameraBeta(orbit.beta);
      e.setCameraDistance(orbit.distance);
      e.setCameraFov(fov);
    }
  }
  private step = (tick: number) => {
    this.restarts.clear();
    for (const i of this.items.values()) {
      const length = tickAt(i.duration);
      const local = this.loop && length ? tick % length : Math.min(tick, length);
      i.animation.at(tick / PHYSICS_HZ, local / PHYSICS_HZ);
      // 短动作独立循环，仅重建这一位演员的刚体。待机演员仍随工程推进。
      if (!tick || (length && this.loop && !local)) this.restarts.add(i.model);
    }
    if (!tick) for (const i of this.objects.values()) this.restarts.add(i.model);
    this.engine.advanceStudioPose(tick ? 1 / PHYSICS_HZ : 0, this.restarts);
  };
  evaluate(time: number, loop: boolean, editing: boolean, deadline = Infinity) {
    const simulate = this.physics && !editing;
    if (this.loop !== loop || this.engine.getPhysicsEnabled() !== simulate) {
      this.loop = loop;
      this.engine.setPhysicsEnabled(simulate);
      this.replay.invalidate();
    }
    for (const i of this.items.values()) {
      if (!simulate) i.animation.at(time, localTime(time, i.duration, loop));
      let refresh = false;
      for (let n = 0; n < i.names.length; n++) {
        const weight = i.morphTargetInfluences[n];
        if (i.previous[n] === weight) continue;
        i.model.setMorphWeight(i.names[n], weight);
        i.previous[n] = weight;
        if (simulate) {
          const type = i.model.getMorphing().morphs[n].type;
          // 纯顶点、UV 和材质变化无须重演。组合、骨骼和动作控制的通道按完整流程求值。
          if (
            (type === 1 || (type >= 3 && type <= 8)) &&
            !i.animation.motionMorphs.has(i.names[n]) &&
            !i.animation.tracks.expressions.has(i.names[n])
          )
            refresh = true;
          else this.replay.invalidate();
        }
      }
      if (refresh) this.engine.refreshStudioMorphs(i.key);
    }
    // 先取得这一帧的骨骼位置，再将摄影机交给主视口或离线输出。
    if (!simulate) {
      this.restarts.clear();
      this.engine.advanceStudioPose(0, this.restarts);
    }
    return !simulate || this.replay.seek(time, this.step, deadline);
  }
  draw() {
    this.camera.update();
    this.engine.renderFrame(0);
  }
  capture() {
    const canvas = document.createElement('canvas');
    canvas.width = this.canvas.width;
    canvas.height = this.canvas.height;
    const ctx = canvas.getContext('2d')!;
    this.engine.renderFrame(0);
    ctx.drawImage(this.background, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.canvas, 0, 0);
    return canvas.toDataURL();
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const i of this.objects.values()) this.remove(i);
    this.objects.clear();
    for (const i of this.items.values()) this.remove(i);
    this.items.clear();
    this.engine.dispose();
    this.canvas.getContext('webgpu')?.unconfigure();
    this.device?.destroy();
    this.canvas.remove();
    this.background?.remove();
  }
}
