import { cadence } from './cadence.mjs';

// DXGI 可能在主视口未更新时重复给出同一帧号。保留第一次出现的系统时间。
export function presented(samples, count) {
  const frames = [],
    seen = new Set();
  let lost = 0,
    invalid = 0,
    previous = -Infinity;
  for (const [time, id, accumulated] of samples) {
    if (accumulated !== 1) lost++;
    if (
      !Number.isFinite(time) ||
      time <= previous ||
      !Number.isInteger(id) ||
      id < 1 ||
      id > count ||
      id < (frames.at(-1)?.[1] ?? 1)
    ) {
      invalid++;
      continue;
    }
    previous = time;
    if (seen.has(id)) continue;
    seen.add(id);
    frames.push([time, id]);
  }
  const unmatched = [];
  for (let i = 1; i <= count; i++) if (!seen.has(i)) unmatched.push(i);
  const stats = frames.length >= 2 ? cadence(frames.map(([t]) => t)) : null;
  return { frames, unmatched, lost, invalid, stats, complete: !!stats && !lost && !invalid };
}

export function verdict({ complete, visible, span, stats }) {
  if (!complete || !visible || !(span >= 300000) || !stats) return '待验';
  return stats.withinLimits ? '通过' : '未通过';
}

// 暂停绘制时仍要看到同一帧号在桌面停留，单个长间隔也可能只是采集器中断。
export function calibrated({ holds, times, visible }, frames, samples) {
  if (!visible || holds.length !== 2) return false;
  const [[start, id], [end, last]] = holds;
  if (id !== last || end - start < 500) return false;
  const ticks = times.filter((t) => t >= start && t <= end);
  if (ticks.length < 2 || cadence(ticks).max > 100) return false;
  const i = frames.findIndex(([, n]) => n > id);
  if (i <= 0) return false;
  const [first, held] = frames[i - 1];
  const until = frames[i][0];
  const repeated = samples.filter(([time]) => time >= first && time < until);
  return (
    repeated.length > 1 &&
    repeated.at(-1)[0] - first >= 500 &&
    repeated.every(([, n, accumulated]) => n === held && accumulated === 1)
  );
}
