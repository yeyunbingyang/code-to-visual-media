// 只描述输入序列。回调和绘制提交即使满足数值条件，也不能证明实际呈现达标。
export function cadence(times) {
  if (times.length < 2 || !times.every(Number.isFinite)) throw Error('帧时间样本不足或无效');
  // 仅抵消两个原始时间戳相减时的浮点舍入，不把毫秒值截断到显示精度。
  const epsilon = Number.EPSILON * (Math.abs(times.at(-1)) + Math.abs(times[0]));
  const intervals = [];
  let slow = 0,
    run = 0,
    runMs = 0,
    longestRunFrames = 0,
    longestRunMs = 0;
  for (let i = 1; i < times.length; i++) {
    const dt = times[i] - times[i - 1];
    if (dt <= 0) throw Error('时间戳必须递增');
    intervals.push(dt);
    if (dt > 1000 / 30 + epsilon) {
      slow++;
      runMs += dt;
      longestRunFrames = Math.max(longestRunFrames, ++run);
      longestRunMs = Math.max(longestRunMs, runMs);
    } else {
      run = 0;
      runMs = 0;
    }
  }
  intervals.sort((a, b) => a - b);
  const count = intervals.length,
    max = intervals.at(-1);
  const percentile = (p) => intervals[Math.ceil(p * count) - 1];
  const hz = (count * 1000) / (times.at(-1) - times[0]);
  return {
    count,
    hz,
    inBudget: count - slow,
    overBudgetRatio: slow / count,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    max,
    longestRunFrames,
    longestRunMs,
    withinLimits:
      times.at(-1) - times[0] <= (count * 1000) / 30 + epsilon && slow * 20 <= count && max <= 100 + epsilon,
  };
}
