import type { Triple, Anchor } from './project';
import { sampleFrame, lerp } from './timeline.ts';

export type Shot = {
  target: Triple;
  alpha: number;
  beta: number;
  distance: number;
  fov: number;
  roll?: number;
  interpolation?: number[];
};
export type Lamp = { pos: Triple; color: string; power: number };
export type Rig = { key: Lamp; fill: Lamp; rim: Lamp };
export type Track<T> = Record<number, T>;
export type Media = { path: string; name: string };
export type Production = {
  cameras: Record<string, Shot>;
  moves?: Record<string, Track<Shot>>;
  follow?: Record<string, Anchor & { origin: Triple }>;
  switches: Track<string>;
  rig?: Rig;
  lamps: Track<Rig>;
  hdr?: Media;
  music?: Media;
  reflection: boolean;
  exposure: number;
  saturation: number;
  contrast: number;
  bloom: number;
  aperture: number;
  focus: number;
  fps: 24 | 30 | 60;
  portrait: boolean;
  size: 720 | 1080 | 2160;
  seconds: number;
  background: 'studio' | 'green' | 'alpha';
};
export const defaults: Production = {
  cameras: {},
  switches: {},
  lamps: {},
  reflection: false,
  exposure: -1.3,
  saturation: 1,
  contrast: 1,
  bloom: 0,
  aperture: 0,
  focus: 0,
  fps: 30,
  portrait: false,
  size: 1080,
  seconds: 30,
  background: 'studio',
};
// 工作台统一接管初始曝光与调色。旧工程的机位、灯光轨和输出配置保持原值。
export function globalLight(p?: Production): Production | undefined {
  if (!p) return undefined;
  const { exposure, bloom, contrast, saturation } = defaults;
  const { hdr, ...scene } = p;
  return { ...scene, exposure, bloom, contrast, saturation };
}

export function dimensions(p: Production) {
  const long = (p.size * 16) / 9;
  return {
    width: p.portrait ? p.size : long,
    height: p.portrait ? long : p.size,
    frames: Math.round(p.seconds * p.fps),
  };
}
export function videoConfig(width: number, height: number, fps: number): VideoEncoderConfig {
  const uhd = Math.max(width, height) === 3840;
  return {
    codec: uhd ? (fps === 60 ? 'avc1.640034' : 'avc1.640033') : 'avc1.64002a',
    width,
    height,
    framerate: fps,
    bitrate: uhd ? (fps === 60 ? 48000000 : 32000000) : height >= 1080 ? 12000000 : 8000000,
    avc: { format: 'avc' },
  };
}
export async function supports4K(
  portrait: boolean,
  fps: Production['fps'],
  limit: number,
  probe: (config: VideoEncoderConfig) => Promise<boolean> = async (config) =>
    !!(await VideoEncoder.isConfigSupported(config)).supported
) {
  if (limit < 3840) return false;
  const { width, height } = dimensions({ ...defaults, portrait, size: 2160 });
  try {
    return await probe(videoConfig(width, height, fps));
  } catch {
    return false;
  }
}
export const cameraNames = ['全景', '特写', '中景'];
export function shotAt(p: Production, t: number) {
  let name = Object.keys(p.cameras)[0];
  const frame = sampleFrame(t);
  for (const f in p.switches) {
    if (+f > frame) break;
    name = p.switches[+f];
  }
  return name;
}
export function lightAt(p: Production, t: number) {
  const frame = sampleFrame(t);
  const keys = Object.keys(p.lamps).map(Number);
  if (!keys.length) return p.rig;
  const right = keys.findIndex((f) => f > frame);
  if (right === -1) return p.lamps[keys[keys.length - 1]];
  if (!right) return p.lamps[keys[0]];
  const a = keys[right - 1],
    b = keys[right],
    k = (frame - a) / (b - a);
  const mix = (i: number, j: number) => lerp(i, j, k);
  const lamp = (x: Lamp, y: Lamp): Lamp => ({
    pos: x.pos.map((v, n) => mix(v, y.pos[n])) as Triple,
    color:
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(mix(parseInt(x.color.slice(i, i + 2), 16), parseInt(y.color.slice(i, i + 2), 16)))
            .toString(16)
            .padStart(2, '0')
        )
        .join(''),
    power: mix(x.power, y.power),
  });
  const l = p.lamps[a],
    r = p.lamps[b];
  return { key: lamp(l.key, r.key), fill: lamp(l.fill, r.fill), rim: lamp(l.rim, r.rim) };
}
export function outputTime(n: number, fps: number) {
  const stamp = (i: number) => Math.round((i * 1e6) / fps);
  return { timestamp: stamp(n), duration: stamp(n + 1) - stamp(n) };
}
