import test from 'node:test';
import assert from 'node:assert/strict';
import { Playback, Replay, tickAt } from '../engine/core/playback.ts';

test('24、30、60 fps 在 30 秒内全部对齐整数物理步', () => {
  for (const fps of [24, 30, 60])
    for (let n = 0; n <= fps * 30; n++) assert.equal(tickAt(n / fps), n * (120 / fps));
  assert.equal(tickAt(0.509), 61);
});

test('时钟不累加帧差，暂停、改速和等待后不补播过去时间', () => {
  const c = new Playback();
  c.playing = true;
  c.advance(50, 5);
  c.advance(550, 5);
  assert.equal(c.time, 0.5);
  c.playing = false;
  c.advance(2000, 5);
  c.speed = 1.5;
  c.playing = true;
  c.advance(2050, 5);
  c.advance(3050, 5);
  assert.equal(c.time, 2);
  c.time = 4.25;
  c.advance(4050, 5);
  assert.equal(c.advance(4550, 5), true);
  assert.equal(c.time, 0);
  c.reanchor();
  c.advance(9000, 5);
  c.loop = false;
  c.advance(13000, 5);
  assert.equal(c.time, 5);
  assert.equal(c.playing, false);
});

test('回跳从零重建，重复定位不推进，重演中可改目标', () => {
  const replay = new Replay();
  const steps = [];
  const step = (t) => steps.push(t);
  assert.equal(replay.seek(0.5, step), true);
  assert.equal(replay.isShortAdvance(0.55), true);
  assert.equal(replay.isShortAdvance(2), false);
  assert.equal(replay.isShortAdvance(0), false);
  replay.seek(0.5, step);
  assert.deepEqual(
    steps,
    Array.from({ length: 61 }, (_, n) => n)
  );
  assert.equal(replay.seek(2, step, -1), false);
  assert.equal(steps.at(-1), 61);
  steps.length = 0;
  assert.equal(replay.seek(1 / 30, step), true);
  assert.deepEqual(steps, [0, 1, 2, 3, 4]);
  replay.invalidate();
  replay.seek(0, step);
  assert.equal(steps.at(-1), 0);
});

test('音频校时允许前进，微小倒退不触发物理回跳，定位和跨界独立记录', () => {
  const c = new Playback(),
    events = [];
  c.onClock = (e) => events.push(e);
  c.playing = true;
  c.advance(100, 30, 12);
  assert.equal(c.time, 12);
  c.advance(105, 30, 11.999);
  assert.equal(c.time, 12);
  c.time = 29.99;
  c.time = 0;
  assert.deepEqual(
    events.map((e) => e.reason),
    ['correction', 'correction', 'seek', 'seek']
  );
  assert.equal(events[1].input, 11.999);
  assert.equal(events[1].time, 12);
  c.advance(110, 30);
  c.advance(60120, 30);
  assert.equal(events.at(-1).reason, 'loop');
  assert.equal(events.at(-1).crossings, 2);
  c.playing = false;
  c.advance(70000, 30, 14);
  assert.equal(events.length, 5);
});

test('暂停改速后重设锚点，音轨结束后可连续跨界', () => {
  const c = new Playback(),
    events = [];
  c.onClock = (e) => events.push(e);
  c.playing = true;
  c.advance(0, 30, 29.9);
  c.playing = false;
  c.speed = 2;
  c.playing = true;
  c.advance(5000, 30);
  assert.equal(c.time, 29.9);
  assert.equal(c.advance(5060, 30), true);
  assert.equal(events.at(-1).speed, 2);
  assert.equal(events.at(-1).crossings, 1);
  assert.ok(Math.abs(c.time - 0.02) < 1e-8);
});

test('重演分批执行只在从零开始时通知一次', () => {
  const r = new Replay(),
    starts = [];
  r.onRestart = (target) => starts.push(target);
  r.seek(1, () => {});
  r.seek(0.5, () => {}, -1);
  r.seek(0.5, () => {});
  r.seek(0.5, () => {});
  assert.deepEqual(starts, [120, 60]);
});

test('音频连续播放遇到 125 毫秒延迟继续追帧，回跳和大跨度定位仍分批重演', () => {
  const replay = new Replay();
  replay.seek(1, () => {});
  assert.equal(replay.isShortAdvance(1.125, true), true);
  assert.equal(replay.isShortAdvance(1.125, false), false);
  assert.equal(replay.isShortAdvance(0.99, true), false);
  assert.equal(replay.isShortAdvance(3, true), false);
  replay.invalidate();
  assert.equal(replay.isShortAdvance(0.02, true), false);
});
