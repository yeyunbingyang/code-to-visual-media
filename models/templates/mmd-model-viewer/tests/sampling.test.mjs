import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleProject } from './voice.mjs';

test('样片指定回跳顺序、重复定位并采样挂接矩阵，不默认从零顺播', async () => {
  const calls = [];
  const item = { model: { getMorphWeights: () => [0], getBoneWorldMatrix: () => [1] } };
  const stage = {
    evaluate(t) {
      calls.push(t);
      return true;
    },
    items: new Map([
      ['a', item],
      ['b', item],
    ]),
    objects: new Map([['prop', { key: 'key' }]]),
    engine: { modelInstances: new Map([['key', { parent: { rootMatrix: [123] } }]]) },
    studio: {
      sample: () => ({ distance: 5, rotation: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 }, fov: 1 }),
    },
  };
  globalThis.window = { testEditor: { stage, project: { objects: [{ id: 'prop', attach: {} }] } } };
  try {
    const data = await sampleProject({ evaluate: (fn, arg) => fn(arg) }, [600, 299, 299]);
    assert.deepEqual(calls, [20, 299 / 30, 299 / 30]);
    assert.ok(data[0].includes(123));
    stage.evaluate = () => false;
    await assert.rejects(sampleProject({ evaluate: (fn, arg) => fn(arg) }, [0]), /求值/);
  } finally {
    delete globalThis.window;
  }
});
import * as evidence from './voice.mjs';

test('复导两次都错误关闭物理、漏帧或复用过期物理步时不能通过', () => {
  const rows = Array.from({ length: 900 }, (_, i) => [i / 30, true, i * 4]);
  const data = { rows, movingActors: ['a', 'b'] };
  evidence.verifyEncodedPoses(data, true);
  for (const failure of [
    { ...data, rows: rows.slice(1) },
    { ...data, movingActors: [] },
    { ...data, rows: rows.map(([time, , tick]) => [time, false, tick]) },
    { ...data, rows: rows.map(([time, on, tick]) => [time, on, tick - 1]) },
  ]) {
    assert.throws(() => evidence.verifyEncodedPoses(failure, true));
  }
});

test('共同时间轴检查能发现封装中仅音轨起点延后', () => {
  assert.equal(evidence.markerOffset(24000, 0.5, 0, 0), 0);
  assert.ok(evidence.markerOffset(24000, 0.5, 0.1, 0) > 1 / 30);
  assert.throws(() => evidence.markerOffset(24000, 0.5, undefined, 0));
});

test('高回调频率下按真实时间等待过切点，不能在第 300 次回调截断', async () => {
  let now = 9;
  const rows = await evidence.collectCut(10, () =>
    Promise.resolve({ time: (now += 0.002), audio: now, monitor: true, paused: false, seeking: false })
  );
  assert.ok(rows.length > 300);
  evidence.checkClock(rows, 10);
});
test('同一演员中后段骨骼没有物理写回时应被发现', () => {
  const rows = (value) =>
    [150, 450, 750]
      .flatMap((f) => [f - 1, f, f + 1])
      .map((frame) => ({
        frame,
        reset: frame % 150 === 0,
        velocity: frame % 150 === 0 ? 0 : 1,
        matrices: [[frame % 150 === 0 ? 0 : value]],
        dynamic: [0],
      }));
  const off = { a: rows(0), b: rows(0) },
    on = { a: rows(1), b: rows(1) };
  evidence.verifyPhysicsDifference(off, on);
  on.a[8].matrices = [[0]];
  assert.throws(() => evidence.verifyPhysicsDifference(off, on), /骨骼/);
});
