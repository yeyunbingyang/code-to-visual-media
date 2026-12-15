import { pinyin } from 'pinyin-pro';
import type { Expression } from '../core/project';
import { FPS, frameAt } from '../core/timeline.ts';

export const vowels = ['あ', 'い', 'う', 'え', 'お'];
export type Cue = { frame: number; text: string };
export type Voice = { name: string; lyrics: Cue[]; keys: Record<number, Expression>; source?: string | null };
export type Wave = { duration: number; peaks: Float32Array; rms: Float32Array };
export function parseLrc(raw: string): Cue[] {
  const offset = Number(raw.match(/\[offset:\s*([+-]?\d+)\s*\]/i)?.[1] ?? 0);
  const cues = new Map<number, string>();
  for (const row of raw.split(/\r\n?|\n/)) {
    const stamps = [...row.matchAll(/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g)];
    const text = row
      .slice((stamps.at(-1)?.index ?? 0) + (stamps.at(-1)?.[0].length ?? 0))
      .replace(/<\d+:\d{2}(?:\.\d+)?>/g, '')
      .trim();
    for (const [, m, s, ms] of stamps) {
      const frame = Math.max(0, frameAt(+m * 60 + +s + Number('0.' + (ms ?? 0)) + offset / 1000));
      if (frame > 36000 || text.length > 512 || cues.size >= 4000)
        throw Error('歌词超出 20 分钟、4000 行或单行 512 字限制');
      cues.set(frame, text);
    }
  }
  if (![...cues.values()].some(Boolean)) throw Error('未找到有效歌词，请使用带 [分:秒.毫秒] 的 LRC');
  return [...cues].sort(([a], [b]) => a - b).map(([frame, text]) => ({ frame, text }));
}
export function analyze(channels: Float32Array[], rate: number): Wave {
  const length = channels[0].length,
    duration = length / rate;
  const peaks = new Float32Array(Math.ceil(duration * FPS * 4)),
    rms = new Float32Array(Math.ceil(duration * FPS));
  for (let i = 0; i < peaks.length; i++) {
    const start = Math.floor((i * rate) / (FPS * 4)),
      stop = Math.min(length, Math.floor(((i + 1) * rate) / (FPS * 4)));
    let peak = 0,
      sum = 0;
    for (const channel of channels)
      for (let n = start; n < stop; n++) {
        const x = channel[n];
        peak = Math.max(peak, Math.abs(x));
        sum += x * x;
      }
    peaks[i] = peak;
    rms[i >> 2] += sum;
  }
  for (let i = 0; i < rms.length; i++)
    rms[i] = Math.sqrt(
      rms[i] / (channels.length * Math.min(rate / FPS, length - Math.floor((i * rate) / FPS)))
    );
  return { duration, peaks, rms };
}
function shapes(text: string) {
  const syllables = pinyin(text, { type: 'array', toneType: 'none', nonZh: 'consecutive' });
  const result: string[] = [];
  for (const syllable of syllables) {
    for (const token of syllable.toLowerCase().match(/[a-zü]+|[ぁ-んァ-ン]/gu) ?? []) {
      if (/[aあかさたなはまやらわアカサタナハマヤラワ]/.test(token)) result.push('あ');
      else if (/[oおこそとのほもよろをオコソトノホモヨロ]/.test(token)) result.push('お');
      else if (/[eえけせてねへめれエケセテネヘメレ]/.test(token)) result.push('え');
      else if (/[iいきしちにひみりイキシチニヒミリ]/.test(token)) result.push('い');
      else result.push('う');
    }
  }
  return result.length ? result : ['あ'];
}
// 行内按音节分配时间，结合局部响度收放。显式空行结束前一句。
export function generate(lyrics: Cue[], end: number, names: string[], wave?: Wave) {
  const available = vowels.filter((n) => names.includes(n));
  if (!available.length) throw Error('当前演员没有可用的五元音表情');
  const keys: Record<number, Expression> = {};
  const zero = Object.fromEntries(available.map((n) => [n, 0]));
  const levels = wave?.rms;
  const dynamic =
    levels &&
    Array.from(levels)
      .filter((n) => n > 0.003)
      .sort((a, b) => a - b);
  const ref = dynamic?.[Math.floor(dynamic.length * 0.9)] ?? 0.1;
  end = Math.min(36000, end);
  for (const [i, cue] of lyrics.entries()) {
    if (!cue.text || cue.frame >= end) continue;
    const phones = shapes(cue.text);
    const stop = Math.min(end, lyrics[i + 1]?.frame ?? cue.frame + Math.max(30, phones.length * 10));
    const span = stop - cue.frame;
    keys[cue.frame] = { ...zero };
    for (let f = cue.frame + 1; f < stop; f++) {
      const t = ((f - cue.frame) * phones.length) / span;
      const name = phones[Math.floor(t)];
      const level = levels?.[f] ?? 0;
      const gain = !levels ? 1 : level < 0.003 ? 0 : Math.min(1, Math.sqrt(level / ref));
      const articulation =
        (0.38 + 0.62 * Math.sin(Math.PI * (t % 1))) * Math.min(1, (f - cue.frame) / 2, (stop - f) / 2);
      keys[f] = {
        ...zero,
        [available.includes(name) ? name : available[0]]: Math.round(850 * gain * articulation) / 1000,
      };
    }
    keys[stop] = { ...zero };
  }
  if (!Object.keys(keys).length) throw Error('歌词不在音轨时间范围内，请核对时间戳');
  return keys;
}
