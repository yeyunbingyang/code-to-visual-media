import assert from 'node:assert/strict';
import test from 'node:test';
import { checkBaseline } from './baseline.mjs';

const group = (physics) => ({
  physics,
  elapsed: 300001,
  sizes: ['1920x1080'],
  ready: true,
  errors: [],
  playing: true,
  navigation: [
    { reason: 'seek', time: 899 / 30 },
    { reason: 'seek', time: 0 },
  ],
  correctionCount: 100,
  navigationRestarts: physics
    ? [
        [1, 3596],
        [2, 0],
      ]
    : [],
  events: Array.from({ length: 10 }, (_, sequence) => [
    { reason: 'loop', sequence, input: 30, crossings: 1, time: 0 },
    ...(physics ? [{ reason: 'replay', sequence, target: 0 }] : []),
  ]).flat(),
  warmupMs: 1500,
  speed: 1,
  loops: 10,
  duration: 30,
  start: 1.5,
  end: 1.501,
  callbackFps: 235,
  physicsMatched: true,
});
const base = () => ({
  adapter: { vendor: 'nvidia', architecture: 'ada' },
  renderer: 'NVIDIA GeForce RTX 4060 Laptop GPU',
  build: 'a',
  commit: 'b',
  browser: 'Chrome',
  nvidiaCount: 1,
  driver: '616.56',
  sha256: 'a'.repeat(64),
  groups: [group(false), group(true)],
});
for (const [name, change, pattern] of [
  ['未长测', (b) => (b.groups = []), /物理/],
  ['缺物理组', (b) => b.groups.pop(), /物理/],
  ['实际物理状态不符', (b) => (b.groups[1].physicsMatched = false), /物理/],
  ['测量不足五分钟', (b) => (b.groups[1].elapsed = 299999), /时长/],
  ['回调仍在运行但播放停止', (b) => (b.groups[1].playing = false), /播放/],
  ['降画质', (b) => b.groups[0].sizes.push('960x540'), /分辨率/],
  ['不同显卡', (b) => (b.renderer = 'Intel'), /显卡/],
  ['错误 WebGPU 设备', (b) => (b.adapter.vendor = 'intel'), /显卡/],
  ['缺样片哈希', (b) => (b.sha256 = ''), /样片/],
  ['多计一次循环', (b) => b.groups[0].loops++, /循环/],
])
  test(name, () => {
    const b = base();
    change(b);
    assert.throws(() => checkBaseline(b), pattern);
  });
test('回调频率不充当实际呈现证据', () => {
  const b = base();
  b.groups[0].callbackFps = 12;
  assert.equal(checkBaseline(b).presentation, '待验');
});

for (const [name, change] of [
  ['缺少构建记录', (b) => delete b.build],
  ['缺少预热记录', (b) => delete b.groups[0].warmupMs],
  ['缺少时钟记录', (b) => delete b.groups[0].events],
  ['多张同厂商显卡时设备不明', (b) => (b.nvidiaCount = 2)],
  [
    '循环少播九秒',
    (b) => Object.assign(b.groups[0], { end: 22.5, loops: 9, events: b.groups[0].events.slice(1) }),
  ],
])
  test(name, () => {
    const b = base();
    change(b);
    assert.throws(() => checkBaseline(b));
  });
for (const [name, change] of [
  ['未真实执行片尾回跳', (b) => (b.groups[0].navigation = [])],
  ['没有音频校时证据', (b) => (b.groups[0].correctionCount = 0)],
  [
    '物理组没有重演事件',
    (b) => (b.groups[1].events = b.groups[1].events.filter((e) => e.reason !== 'replay')),
  ],
])
  test(name, () => {
    const b = base();
    change(b);
    assert.throws(() => checkBaseline(b));
  });
test('物理重演必须与定位和跨界逐次对应', () => {
  for (const change of [
    (g) => (g.navigationRestarts = []),
    (g) => g.events.push({ ...g.events.at(-1) }),
    (g) => (g.events.find((e) => e.reason === 'replay').sequence = 101),
  ]) {
    const b = base();
    change(b.groups[1]);
    assert.throws(() => checkBaseline(b), /重演/);
  }
});

test('300 秒累计时间差按绝对值独立判定，恰好一秒允许通过', () => {
  for (const shift of [-1, 1, -1.001, 1.001, 10.5]) {
    const b = base();
    const group = b.groups[shift > 0 ? 1 : 0];
    group.elapsed = 300000;
    group.end = group.start + shift;
    if (Math.abs(shift) > 1) assert.throws(() => checkBaseline(b), /累计时间差/);
    else checkBaseline(b);
  }
});

test('计时窗口终点紧邻片尾时，尚未发生的跨界不能强行补算', () => {
  const b = base();
  const g = b.groups[0];
  Object.assign(g, { start: 0.1, end: 29.9, elapsed: 300000, loops: 9, events: g.events.slice(1) });
  checkBaseline(b);
});
