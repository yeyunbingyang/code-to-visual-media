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
