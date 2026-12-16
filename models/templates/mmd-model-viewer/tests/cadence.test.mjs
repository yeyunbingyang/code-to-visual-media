import test from 'node:test';
import assert from 'node:assert/strict';
import { cadence } from './cadence.mjs';

test('缺失、回退、重复和非有限时间戳不能成为有效样本', () => {
  for (const input of [[], [7], [7, 6], [1, 1], [0, NaN], [0, Infinity]]) assert.throws(() => cadence(input));
});
test('按相邻间隔计算百分位与最长连续卡顿，不能只看均值', () => {
  const s = cadence([0, 10, 50, 110, 120, 221]);
  assert.equal(s.count, 5);
  assert.equal(s.inBudget, 2);
  assert.equal(s.overBudgetRatio, 3 / 5);
  assert.equal(s.longestRunFrames, 2);
  assert.equal(s.longestRunMs, 101);
  assert.deepEqual([s.p50, s.p95, s.p99, s.max], [40, 101, 101, 101]);
});
test('1/30 秒、95%、100 毫秒的边界均按原值检查', () => {
  const sample = (last) => cadence([...Array.from({ length: 20 }, (_, i) => 10 * i), 190 + last]);
  assert.equal(cadence([0, 1000 / 30]).inBudget, 1);
  assert.equal(cadence([0, 1000 / 30 + 0.00001]).inBudget, 0);
  assert.equal(sample(100).withinLimits, true);
  assert.equal(sample(100.001).withinLimits, false);
  assert.equal(cadence([...Array.from({ length: 19 }, (_, i) => 10 * i), 220]).withinLimits, false);
});
test('即使其余条件达标，平均不足 30 仍不达标', () => {
  const s = cadence([...Array.from({ length: 20 }, (_, i) => 33 * i), 727]);
  assert.equal(s.inBudget, 19);
  assert.ok(s.hz < 30);
  assert.equal(s.withinLimits, false);
});
test('正常节奏整段 30 Hz 不会因浮点减法失真而被拒绝', () => {
  for (const origin of [0, 93758.2]) {
    const sample = cadence(Array.from({ length: 901 }, (_, i) => origin + (i * 1000) / 30));
    assert.equal(sample.inBudget, 900);
    assert.equal(sample.withinLimits, true);
  }
});
