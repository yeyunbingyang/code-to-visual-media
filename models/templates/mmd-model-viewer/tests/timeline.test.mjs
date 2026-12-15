import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, cloneActor } from '../engine/core/project.ts';
import {
  arrange,
  sequence,
  mixAt,
  fullCut,
  record,
  tracksOf,
  moveKey,
  ease,
  sample,
  lerp,
  lastFrame,
} from '../engine/core/timeline.ts';
import { validate } from '../server/store.mjs';
import { localTime, sampleFrame } from '../engine/core/timeline.ts';
test('整数帧硬切与保持不晚一帧，循环按帧取余，保留子帧', () => {
  const frame = sampleFrame(123 / 30);
  const track = tracksOf({
    keys: {},
    expressions: { 0: { 笑: 0 }, 123: { 笑: 1 } },
    curves: { expressions: { 0: 'hold' } },
  });
  assert.equal(sample(track.expressions, frame, lerp).笑, 1);
  assert.equal(mixAt(arrange([cut(0, 100), cut(0, 23), cut(0, 5)]), frame)[0].index, 2);
  assert.equal(localTime(75 / 30, 25 / 30, true), 0);
  assert.equal(sampleFrame(29 / 120), 7.25);
});
const project = () =>
  newProject({ pmx: '样本.pmx', character: '演员', version: '原版', hash: 'a'.repeat(64) });
const cut = (from, to, fade = 0) => ({ ...fullCut({ vmd: '样本.vmd', name: '动作' }, 120), from, to, fade });

test('按源帧裁切，半开区间顺接，过渡首帧、中点和终点互补', () => {
  const spans = arrange([cut(15, 105), cut(3, 63, 30), cut(0, 90, 48)]);
  assert.deepEqual(
    spans.map((x) => [x.start, x.end, x.fade]),
    [
      [0, 90, 0],
      [60, 120, 30],
      [91, 181, 29],
    ]
  );
  assert.deepEqual(mixAt(spans, 60), [{ index: 0, time: 2.5, weight: 1 }]);
  assert.deepEqual(mixAt(spans, 75), [
    { index: 0, time: 3, weight: 0.5 },
    { index: 1, time: 0.6, weight: 0.5 },
  ]);
  assert.deepEqual(mixAt(spans, 90), [{ index: 1, time: 1.1, weight: 1 }]);
  for (let f = 0; f <= 181; f += 0.25) {
    const active = mixAt(spans, f);
    assert.ok(active.length <= 2);
    assert.ok(Math.abs(active.reduce((sum, x) => sum + x.weight, 0) - 1) < 1e-9);
  }
  assert.deepEqual(mixAt(arrange([cut(0, 1), cut(1, 2, 5)]), 1), [{ index: 1, time: 1 / 30, weight: 1 }]);
  assert.deepEqual(mixAt([], 1), []);
});

test('同帧合并，稀疏通道独立插值，移动和删除携带曲线且不覆盖已有键', () => {
  const a = project().actors[0];
  for (const [frame, expressions] of [
    [0, { 笑: 0 }],
    [0, { 眨眼: 1 }],
    [15, { 眨眼: 0 }],
    [30, { 笑: 1 }],
  ])
    Object.assign(a, record(a, frame, { expressions }));
  a.curves = { expressions: { 0: 'linear', 15: 'hold' } };
  assert.equal(lastFrame(a), 30);
  const { expressions } = tracksOf(a);
  assert.equal(sample(expressions, 15, lerp).笑, 0.5);
  assert.equal(sample(expressions, 15, lerp).眨眼, 0);
  assert.equal(sample(expressions, 45, lerp).笑, 1);
  assert.throws(() => moveKey(a, 'expressions', 15, 30), /已有/);
  Object.assign(a, moveKey(a, 'expressions', 15, 12));
  assert.equal(a.curves.expressions[12], 'hold');
  Object.assign(a, moveKey(a, 'expressions', 12));
  assert.equal(a.curves.expressions[12], undefined);
  assert.equal(a.expressions[12], undefined);
});

test('出帧曲线以时间反解参数，保持到下一帧，贝塞尔端点精确', () => {
  assert.equal(ease('hold', 0.999), 0);
  assert.equal(ease('hold', 1), 1);
  const c = [0.25, 0.1, 0.25, 1];
  assert.equal(ease(c, 0), 0);
  assert.equal(ease(c, 1), 1);
  assert.ok(Math.abs(ease(c, 0.5) - 0.8024034) < 1e-6);
});

test('旧工程可读，复制独立，拒绝越界裁切、三重交叠、非法权重和孤立曲线', () => {
  const p = project();
  validate(p);
  const a = p.actors[0];
  Object.assign(a, sequence([cut(0, 40), cut(0, 30, 20), cut(0, 20, 9)]), {
    expressions: { 3: { 笑: 1 } },
    curves: { expressions: { 3: [0.3, 0, 0.7, 1] } },
  });
  const copy = cloneActor(a, p.actors);
  copy.cuts[0].from = 10;
  assert.equal(a.cuts[0].from, 0);
  validate(JSON.parse(JSON.stringify(p)));
  for (const change of [
    (a) => (a.cuts[0].from = -1),
    (a) => (a.cuts[1].to = 130),
    (a) => (a.cuts[2].fade = 10),
    (a) => (a.expressions[3].笑 = 1.2),
    (a) => (a.curves.expressions[4] = 'hold'),
    (a) => (a.curves.expressions[3][0] = -1),
  ]) {
    const next = structuredClone(p);
    change(next.actors[0]);
    assert.throws(() => validate(next));
  }
});
