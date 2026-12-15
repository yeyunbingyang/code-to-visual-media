import { Quat, type AnimationClip, type Model } from 'reze-engine';
import type { Actor, Draft, Triple, Expression } from '../core/project';
import { arrange, FPS, fullCut, lerp, mixAt, sample, sampleFrame, tracksOf } from '../core/timeline';

export const radians = ([x, y, z]: Triple) =>
  Quat.fromEulerOrder((x * Math.PI) / 180, (y * Math.PI) / 180, (z * Math.PI) / 180, 'XYZ');
export const interpolateRotation = (a: Triple, b: Triple, t: number) =>
  t === 0 ? radians(a) : Quat.slerp(radians(a), radians(b), t);
export function angles(q: Quat): Triple {
  const v = Quat.toEulerOrder(q, 'XYZ');
  return [v.x, v.y, v.z].map((x) => Math.round((x * 18000) / Math.PI) / 100) as Triple;
}
export const sources = (a: Actor) => a.cuts?.map((c) => c.motion) ?? (a.motion ? [a.motion] : []);
export const signature = (a: Actor) => JSON.stringify(sources(a));
export const slot = (n: number) => (n ? 'motion-' + n : 'motion');

// 每个模型拥有自己的轨道缓存。Reze 负责 VMD 混合、IK 和物理，编辑器负责采样时间及手动修正。
export class ActorAnimation {
  actor: Actor;
  model: Model;
  tracks: ReturnType<typeof tracksOf>;
  spans: ReturnType<typeof arrange> = [];
  sources: AnimationClip[] = [];
  draft: Draft = {};
  hover: Expression = {};
  selectedExpression = '';
  frame = 0;
  private resetBones: number[] = [];
  motionMorphs = new Set<string>();
  private resetMorphs = new Set<string>();
  private entries = [{ name: 'motion', time: 0, weight: 1 }];
  constructor(model: Model, actor: Actor) {
    this.model = model;
    this.actor = actor;
    this.tracks = tracksOf(actor);
    this.resetMorphs = new Set(this.tracks.expressions.keys());
    Object.assign(model, { studioLayer: this });
  }
  bind(actor: Actor, clips = this.sources) {
    const old = this.actor;
    if (
      old.keys === actor.keys &&
      old.expressions === actor.expressions &&
      old.voice === actor.voice &&
      old.curves === actor.curves &&
      old.cuts === actor.cuts &&
      clips === this.sources &&
      old.motion === actor.motion
    )
      return false;
    this.actor = actor;
    this.sources = clips;
    this.entries = [{ name: 'motion', time: 0, weight: 1 }];
    this.tracks = tracksOf(actor);
    this.spans = clips.length
      ? arrange(actor.cuts ?? (actor.motion ? [fullCut(actor.motion, clips[0].frameCount)] : []))
      : [];
    const boneNames = new Set([
      ...this.tracks.keys.keys(),
      ...clips.flatMap((clip) => [...clip.boneTracks.keys()]),
    ]);
    this.resetBones = this.model.getSkeleton().bones.flatMap((b, n) => (boneNames.has(b.name) ? [n] : []));
    this.motionMorphs = new Set(clips.flatMap((clip) => [...clip.morphTracks.keys()]));
    this.resetMorphs = new Set([...this.tracks.expressions.keys(), ...this.motionMorphs]);
    this.model.resetAllBones();
    this.model.resetAllMorphs();
    return true;
  }
  get duration() {
    return (this.spans.at(-1)?.end ?? 0) / FPS;
  }
  at(time: number, local: number) {
    this.frame = sampleFrame(time);
    if (!this.sources.length) return;
    if (this.sources.length === 1 && !this.actor.cuts) {
      this.entries[0].time = local;
    } else {
      this.entries = mixAt(this.spans, sampleFrame(local)).map(({ index, time, weight }) => ({
        name: slot(index),
        time,
        weight,
      }));
    }
    this.model.setBlendPose(this.entries);
  }
  before() {
    // Reze 仅写当前动作存在的通道。跨片段或反向定位时，先恢复这些通道的静止值。
    for (const index of this.resetBones) {
      this.model.getBoneLocalRotation(index).setIdentity();
      this.model.getBoneLocalTranslation(index).setXYZ(0, 0, 0);
    }
    for (const name of this.resetMorphs) this.model.setMorphWeight(name, 0);
  }
  after() {
    if (this.tracks.keys.size || this.draft.keys) {
      const pose = sample(this.tracks.keys, this.frame, interpolateRotation);
      for (const [name, v] of Object.entries(this.draft.keys ?? {})) pose[name] = radians(v);
      this.model.rotateBones(pose, 0);
    }
    if (this.tracks.expressions.size || this.draft.expressions || Object.keys(this.hover).length) {
      const values = sample(this.tracks.expressions, this.frame, lerp);
      Object.assign(values, this.draft.expressions, this.hover);
      for (const [name, v] of Object.entries(values)) this.model.setMorphWeight(name, v);
    }
  }
  clearPreview() {
    for (const name of Object.keys(this.draft.keys ?? {}))
      this.model.rotateBones({ [name]: Quat.identity() }, 0);
    for (const name of Object.keys({ ...this.draft.expressions, ...this.hover }))
      this.model.setMorphWeight(name, this.actor.morphs[name] ?? 0);
    this.draft = {};
    this.hover = {};
  }
}
