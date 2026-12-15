import { analyze } from './voice';
import { modelUrl } from '../renderer/stage';
export const rate = 48000;
export async function decode(path: string, signal?: AbortSignal) {
  const res = await fetch(modelUrl(path), { signal });
  if (!res.ok) throw Error('音轨缺失，请重新选择音乐');
  const ctx = new OfflineAudioContext(2, 1, rate);
  return ctx.decodeAudioData(await res.arrayBuffer());
}
export async function waveform(path: string) {
  const audio = await decode(path);
  return analyze(
    Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i)),
    audio.sampleRate
  );
}
