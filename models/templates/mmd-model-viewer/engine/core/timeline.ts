import type { Actor, Curve, Cut, Draft, Lane, Motion } from './project.ts';

export const FPS = 30;
export const frameAt = (seconds: number) => Math.round(seconds * FPS);
// 精确定位整数帧时消除秒数往返误差，保留连续播放和物理的子帧。
export function sampleFrame(seconds: number) {
  const f = seconds * FPS,
    nearest = Math.round(f);
  return Math.abs(f - nearest) < 1e-8 ? nearest : f;
}
export function localTime(seconds: number, duration: number, loop: boolean) {
  const length = frameAt(duration);
  return loop && length ? (sampleFrame(seconds) % length) / FPS : Math.min(seconds, duration);
}
export const lengthOf = (cut: Cut) => cut.to - cut.from;
export function fullCut(motion: Motion, frames: number): Cut {
  return { motion, frames, from: 0, to: frames, fade: 0 };
}

// 片段顺接，后段的过渡占用前段的尾部。禁止三段重叠，每段至少保留一个独立帧。
export function arrange(cuts: Cut[]) {
  let end = 0,
    free = 0;
  return cuts.map((cut) => {
    const length = lengthOf(cut);
    const fade = Math.max(0, Math.min(free - 1, length - 1, cut.fade));
    const start = end - fade;
    end = start + length;
    free = length - fade;
    return { ...cut, fade, start, end };
  });
}
export function sequence(cuts: Cut[]): Partial<Actor> {
  return {
    motion: cuts[0]?.motion ?? null,
    cuts: arrange(cuts).map(({ motion, frames, from, to, fade }) => ({ motion, frames, from, to, fade })),
  };
}

export function mixAt(spans: ReturnType<typeof arrange>, frame: number) {
  const active = [];
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    if (span.start > frame) break;
    if (frame >= span.end && i < spans.length - 1) continue;
    const t = frame - span.start;
    const next = spans[i + 1];
    const weight =
      span.fade && t < span.fade
        ? t / span.fade
        : next?.fade && frame >= next.start
          ? (span.end - frame) / next.fade
          : 1;
    if (weight > 0) active.push({ index: i, time: Math.min(span.to, span.from + t) / FPS, weight });
  }
  return active;
}

export function ease(curve: Curve = 'linear', x: number) {
  if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
  if (curve === 'linear') return x;
  if (curve === 'hold') return 0;
  const cubic = (a: number, b: number, t: number) => 3 * t * (1 - t) * ((1 - t) * a + t * b) + t * t * t;
  let lo = 0,
    hi = 1;
  for (let n = 0; n < 24; n++) {
    const t = (hi + lo) / 2;
    if (cubic(curve[0], curve[2], t) < x) lo = t;
    else hi = t;
  }
  return cubic(curve[1], curve[3], (lo + hi) / 2);
}

type Point<T> = { frame: number; value: T; curve?: Curve; bounded?: boolean };
// 每个通道独立定位相邻键。其他骨骼的键不会截断当前骨骼的插值。
function compile<T>(keys: Record<number, Record<string, T>>, curves?: Record<number, Curve>) {
  const tracks = new Map<string, Point<T>[]>();
  for (const [f, values] of Object.entries(keys)) {
    const frame = Number(f);
    for (const [name, value] of Object.entries(values)) {
      const track = tracks.get(name) ?? [];
      track.push({ frame, value, curve: curves?.[frame] });
      tracks.set(name, track);
    }
  }
  return tracks;
}
export function tracksOf(a: Actor) {
  let expressions = a.expressions ?? {};
  const generated = a.voice?.keys;
  if (generated) {
    expressions = { ...generated };
    for (const [f, manual] of Object.entries(a.expressions ?? {}))
      expressions[+f] = { ...generated[+f], ...manual };
  }
  const tracks = compile(expressions, a.curves?.expressions);
  for (const name of a.mouthEdits ?? []) {
    const points = tracks.get(name);
    if (points) points[0].bounded = true;
  }
  // 只在生成轨覆盖的范围内接管口型，区间外沿用动作。
  if (generated)
    for (const row of Object.values(generated))
      for (const name of Object.keys(row)) tracks.get(name)![0].bounded = true;
  return {
    keys: compile(a.keys, a.curves?.keys),
    expressions: tracks,
  };
}
export function sample<T, U>(
  tracks: Map<string, Point<T>[]>,
  frame: number,
  interpolate: (a: T, b: T, t: number) => U
) {
  const result: Record<string, U> = Object.create(null);
  for (const [name, points] of tracks) {
    if (points[0].bounded && (frame < points[0].frame || frame > points[points.length - 1].frame)) continue;
    let lo = 0,
      hi = points.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (points[mid].frame <= frame) lo = mid + 1;
      else hi = mid;
    }
    const a = points[Math.max(0, lo - 1)],
      b = points[lo] ?? a;
    result[name] = interpolate(
      a.value,
      b.value,
      a === b ? 0 : ease(a.curve, (frame - a.frame) / (b.frame - a.frame))
    );
  }
  return result;
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function lastFrame(a: Actor) {
  let end = a.voice?.lyrics.at(-1)?.frame ?? 0;
  for (const track of [a.keys, a.expressions, a.voice?.keys]) for (const f in track) end = Math.max(end, +f);
  return end;
}
export function record(a: Actor, frame: number, draft: Draft): Partial<Actor> {
  const patch: Partial<Actor> = {};
  if (draft.keys) patch.keys = { ...a.keys, [frame]: { ...a.keys[frame], ...draft.keys } };
  if (draft.expressions)
    patch.expressions = { ...a.expressions, [frame]: { ...a.expressions?.[frame], ...draft.expressions } };
  if (a.voice && draft.expressions) {
    const edited = Object.keys(draft.expressions).filter((n) => /^[あいうえお]$/.test(n));
    if (edited.length) patch.mouthEdits = [...new Set([...(a.mouthEdits ?? []), ...edited])];
  }
  return patch;
}
export function moveKey(a: Actor, lane: Lane, from: number, to?: number): Partial<Actor> {
  const keys: Record<number, unknown> = { ...a[lane] };
  const curves = { ...a.curves?.[lane] };
  if (!keys[from] || from === to) return {};
  if (to !== undefined) {
    if (keys[to]) throw Error('目标帧已有记录，请先移开或删除');
    keys[to] = keys[from];
    if (curves[from]) curves[to] = curves[from];
  }
  delete keys[from];
  delete curves[from];
  return { [lane]: keys, curves: { ...a.curves, [lane]: curves } };
}
