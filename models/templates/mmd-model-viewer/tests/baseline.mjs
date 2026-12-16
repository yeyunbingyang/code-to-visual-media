import assert from 'node:assert/strict';

export function checkDevice({ adapter, renderer, driver, nvidiaCount }) {
  // Chrome 在部分设备上隐藏 PCI 编号。多卡且无法唯一对应时不能用 WebGL 名称替代 WebGPU。
  assert.ok(
    adapter.vendor === 'nvidia' && renderer.includes('RTX 4060 Laptop GPU') && nvidiaCount === 1 && driver,
    '显卡或驱动不符，无法确认目标 WebGPU 设备'
  );
}

export function clockResidual(g) {
  return g.loops * g.duration + (g.end - g.start) - (g.elapsed * g.speed) / 1000;
}

export function checkBaseline(report) {
  const { groups, sha256, commit, build, browser } = report;
  assert.match(sha256, /^[a-f0-9]{64}$/i, '缺少样片 SHA-256');
  assert.ok(commit && build && browser, '缺少构建或浏览器版本');
  checkDevice(report);
  assert.deepEqual(
    groups.map((g) => g.physics),
    [false, true],
    '物理开关必须分组'
  );
  for (const g of groups) {
    assert.ok(g.physicsMatched, '物理状态与分组不一致');
    assert.ok(g.warmupMs > 0 && Number.isFinite(g.elapsed) && g.elapsed >= 300000, '采样时长不足');
    assert.ok(g.ready && g.playing && !g.error && !g.errors.length, '播放中断');
    assert.deepEqual(g.sizes, ['1920x1080'], '默认分辨率发生变化');
    assert.ok(
      g.duration === 30 && g.speed === 1 && g.start >= 0 && g.start < 30 && g.end >= 0 && g.end < 30,
      '播放区间不符'
    );
    assert.deepEqual(
      g.navigation.map((e) => [e.reason, e.time]),
      [
        ['seek', 899 / 30],
        ['seek', 0],
      ],
      '片尾定位不能计为循环'
    );
    assert.ok(g.correctionCount > 0, '缺少音频校时记录');
    assert.ok(Array.isArray(g.events) && g.events.length > 0, '缺少时钟记录');
    assert.deepEqual(
      g.navigationRestarts,
      g.physics
        ? [
            [1, 899 * 4],
            [2, 0],
          ]
        : [],
      '定位重演不匹配'
    );
    const boundaries = g.events.filter((e) => e.reason === 'loop');
    assert.deepEqual(
      g.events.filter((e) => e.reason === 'replay').map((e) => [e.sequence, e.target]),
      g.physics ? boundaries.map((e) => [e.sequence, Math.floor(e.time * 120 + 1e-8)]) : [],
      '物理重演与自然循环不匹配'
    );
    // 采样终点可能落在片尾两侧。先核对事件实数，再用端点与实测时长独立校验累计差。
    const expectedEnd = g.start + (g.elapsed * g.speed) / 1000;
    const minLoops = Math.floor((expectedEnd - 1) / g.duration);
    const maxLoops = Math.floor((expectedEnd + 1) / g.duration);
    const loops = boundaries.reduce((sum, e) => {
      assert.ok(e.input >= g.duration && e.crossings === Math.floor(e.input / g.duration), '无效循环事件');
      return sum + e.crossings;
    }, 0);
    assert.ok(g.loops === loops && loops >= minLoops && loops <= maxLoops, '循环次数与采样区间不符');
    assert.ok(Math.abs(clockResidual(g)) <= 1, '300 秒累计时间差超过 1 秒');
    assert.ok(
      g.events.every((e) => e.reason !== 'seek'),
      '连续播放中发生定位'
    );
  }
  return { presentation: '待验' };
}
