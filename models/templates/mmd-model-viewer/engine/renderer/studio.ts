import { CameraAnimation, Vec3, parseHDR, type Engine, type HdrImage } from 'reze-engine';
import {
  defaults,
  lightAt,
  shotAt,
  type Rig,
  type Shot,
  type Media,
  type Production,
} from '../core/production';
import type { Actor, Project, Triple, Anchor } from '../core/project';
import type { Instance } from './stage';
import { STAGE_PRESETS } from '../../src/scene/presets.js';
import { checkHDR } from '../core/hdr.mjs';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const rgb = (s: string) =>
  new Vec3(...([1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2) as Triple));
export function baseRig(state: Project['light']): Rig {
  const p = STAGE_PRESETS[state.presetId as keyof typeof STAGE_PRESETS];
  return {
    key: { pos: p.keyPos as Triple, color: hex(p.keyColor), power: state.keyIntensity },
    fill: { pos: p.fillPos as Triple, color: hex(p.fillColor), power: p.fillIntensity },
    rim: { pos: p.rimPos as Triple, color: hex(p.rimColor), power: state.rimIntensity },
  };
}
export function observe(e: Engine): Shot {
  const { target, alpha, beta, distance } = e.getCameraOrbit();
  return { target: [target.x, target.y, target.z], alpha, beta, distance, fov: e.getCameraFov() };
}
export function pose(s: Shot) {
  // 轨道半径为正，VMD 距离为负，偏航还需补偿半周才能保持视点。
  return {
    target: new Vec3(...s.target),
    distance: -s.distance,
    rotation: new Vec3(s.beta - Math.PI / 2, Math.PI - s.alpha, s.roll ?? 0),
    fov: s.fov,
  };
}
export class StudioLighting {
  private loaded?: string;
  private prepared?: { path: string; image: HdrImage };
  private last = '';
  private appliedCutout?: boolean;
  private tracks = new WeakMap<Record<number, Shot>, CameraAnimation>();
  private applied = new WeakMap<Instance, Actor['finishes']>();
  production = defaults;
  constructor(
    private e: Engine,
    private point: (ref: Anchor) => Triple | undefined
  ) {}
  async prepareEnvironment(media?: Media) {
    if (!media || this.loaded === media.path || this.prepared?.path === media.path) return;
    const response = await fetch('/models/' + media.path);
    if (!response.ok) throw Error('缺少 HDR 环境文件，请恢复素材');
    const buffer = await response.arrayBuffer();
    checkHDR(new Uint8Array(buffer));
    const image = parseHDR(buffer);
    this.prepared = { path: media.path, image };
  }
  install(p: Production) {
    this.production = p;
    if (p.hdr?.path !== this.loaded) {
      const ready = this.prepared?.path === p.hdr?.path ? this.prepared : undefined;
      this.e.setWorldEquirect(ready?.image ?? null);
      this.loaded = ready?.path;
      this.prepared = undefined;
    }
    this.last = '';
    this.appliedCutout = undefined;
  }
  sample(time: number, name = shotAt(this.production, time), draft?: Shot) {
    const p = this.production,
      track = p.moves?.[name],
      s = draft ?? p.cameras[name];
    if (!s) return null;
    let value = pose(s);
    if (track && !draft) {
      let animation = this.tracks.get(track);
      if (!animation) {
        animation = new CameraAnimation(
          Object.entries(track).map(([key, k]) => ({
            ...pose(k),
            frame: +key,
            fov: (k.fov * 180) / Math.PI,
            interpolation: k.interpolation ? Uint8Array.from(k.interpolation) : undefined,
          }))
        );
        this.tracks.set(track, animation);
      }
      value = animation.sample(time) ?? value;
    }
    const ref = p.follow?.[name],
      v = ref && this.point(ref);
    if (!ref || !v) return value;
    const t = value.target;
    return {
      ...value,
      target: new Vec3(t.x + v[0] - ref.origin[0], t.y + v[1] - ref.origin[1], t.z + v[2] - ref.origin[2]),
    };
  }
  camera(time: number, monitor: boolean, draft?: Shot, name?: string) {
    this.e.setCameraPose(monitor ? this.sample(time, draft ? name : undefined, draft) : null);
  }
  evaluate(state: Project['light'], time: number, draft?: Rig, cutout = false) {
    const p = this.production,
      e = this.e;
    const rig = draft ?? lightAt(p, time);
    const sig = JSON.stringify([rig, cutout]);
    if (sig === this.last) return;
    this.last = sig;
    const { key, fill, rim } = rig ?? baseRig(state);
    const direction = ([x, y, z]: Triple) => new Vec3(-x, -y, z || (!x && !y ? 1 : 0)).normalize();
    e.setSun({
      direction: direction(key.pos),
      color: rgb(key.color),
      strength: key.power * 0.52,
      shadow: state.shadowEnabled && key.power > 0 ? 0.65 : 0,
    });
    e.setLights(
      rig
        ? [fill, rim]
            .filter((l) => l.power > 0)
            .map((l) => ({
              // 卡通材质只使用一盏方向主光，另外两盏走位置光的叠加通道。
              kind: 'point',
              position: new Vec3(l.pos[0], l.pos[1], -l.pos[2]),
              radius: 85,
              near: 8,
              color: rgb(l.color),
              intensity: l.power * (l === fill ? 140 : 110),
            }))
        : null
    );
    e.setRimLight({ enabled: rim.power > 0, color: rgb(rim.color), intensity: rim.power * 0.36 });
    if (this.appliedCutout === cutout) return;
    this.appliedCutout = cutout;
    e.setGroundVisible(!cutout && (state.gridVisible || state.shadowEnabled || p.reflection));
    e.setGroundMirror(!cutout && p.reflection, 0.22);
    Object.assign(e, { studioCutout: cutout });
    e.setViewTransformOptions({ exposure: p.exposure });
    e.setColorGrading({ contrast: p.contrast, saturation: p.saturation });
    e.setBloomOptions({ enabled: p.bloom > 0, intensity: p.bloom });
    e.setDepthOfField({
      enabled: p.aperture > 0,
      aperture: p.aperture,
      focusMode: p.focus ? 'manual' : 'auto',
      focusDistance: p.focus || 40,
    });
  }
  materials(i: Instance, finishes: Actor['finishes']) {
    const previous = this.applied.get(i);
    if (previous === finishes) return;
    const engine = this.e as Engine & { setStudioMaterials: (key: string, names: string[]) => Set<string> };
    const faces = engine.setStudioMaterials(i.key, Object.keys(finishes ?? {}));
    for (const m of i.material) {
      const finish = finishes?.[m.name];
      if (previous?.[m.name] === finish) continue;
      const scale = finish === 'warm' ? [1, 0.78, 0.58] : finish === 'cool' ? [0.6, 0.82, 1] : [1, 1, 1];
      // 人脸使用专用明暗分区，暖色和冷色只轻微调色，以免脸颈断色。
      const mix = faces.has(m.name) ? 0.2 : 1;
      const tint = (v: number[]) => scale.map((s, n) => (1 + (s - 1) * mix) * v[n]) as Triple;
      this.e.setMaterialUniforms(i.key, m.name, {
        diffuse: [...tint(m.diffuse), m.diffuse[3]],
        ambient: tint(m.ambient),
        specular: finish === 'silver' ? [0.92, 0.95, 1] : finish === 'matte' ? [0, 0, 0] : m.specular,
        specularPower: finish === 'silver' ? 80 : finish === 'matte' ? 1 : m.shininess,
      });
    }
    this.applied.set(i, finishes);
  }
}
