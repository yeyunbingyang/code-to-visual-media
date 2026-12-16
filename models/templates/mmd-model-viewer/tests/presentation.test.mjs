import test from 'node:test';
import assert from 'node:assert/strict';
import { presented } from './presentation.mjs';

test('桌面重复显示同一提交时计入停顿，未显示的提交单列', () => {
  const result = presented(
    [
      [10, 1, 1],
      [26, 1, 1],
      [610, 3, 1],
      [626, 4, 1],
    ],
    4
  );
  assert.deepEqual(result.frames, [
    [10, 1],
    [610, 3],
    [626, 4],
  ]);
  assert.deepEqual(result.unmatched, [2]);
  assert.equal(result.stats.max, 600);
  assert.equal(result.stats.withinLimits, false);
  assert.equal(result.complete, true);
});

test('桌面丢采样、遮挡、未知帧号、时间或帧号倒退均不能证明达标', () => {
  for (const entry of [
    [12, 2, 2],
    [12, 0, 1],
    [12, 8, 1],
    [9, 2, 1],
    [12, 1, 1],
  ]) {
    assert.equal(presented([[10, 2, 1], entry, [30, 3, 1]], 3).complete, false);
  }
  assert.equal(presented([], 3).complete, false);
});

test('覆盖不足五分钟、可见性变化或丢采样时保持待验，完整序列才判定', async () => {
  const { verdict } = await import('./presentation.mjs');
  const data = { complete: true, visible: true, span: 300000, stats: { withinLimits: true } };
  assert.equal(verdict(data), '通过');
  for (const change of [{ span: 299999 }, { visible: false }, { complete: false }])
    assert.equal(verdict({ ...data, ...change }), '待验');
  assert.equal(verdict({ ...data, stats: { withinLimits: false } }), '未通过');
});

test('校准期间须有连续回调和桌面重复帧号，单纯采样中断无效', async () => {
  const { calibrated } = await import('./presentation.mjs');
  const frames = [
    [5, 1],
    [610, 2],
  ];
  const samples = [
    [5, 1, 1],
    [300, 1, 1],
    [550, 1, 1],
    [610, 2, 1],
  ];
  const holds = [
    [10, 1],
    [610, 1],
  ];
  const data = { holds, times: Array.from({ length: 64 }, (_, i) => i * 10), visible: true };
  assert.equal(calibrated(data, frames, samples), true);
  assert.equal(
    calibrated(data, frames, [
      [5, 1, 1],
      [610, 2, 1],
    ]),
    false
  );
  assert.equal(calibrated(data, frames, [...samples, [573, 0, 1]]), false);
  assert.equal(calibrated({ ...data, times: [0, 620] }, frames, samples), false);
});
