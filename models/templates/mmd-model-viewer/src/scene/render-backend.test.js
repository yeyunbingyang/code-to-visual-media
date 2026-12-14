import assert from 'node:assert/strict';
import test from 'node:test';
import { orbitFromCamera } from './render-backend.js';

const target = { x: 2, y: 9, z: -4 };
for (const [name, x, y, z] of [
  ['平视', 2, 9, 46], ['地面', 2, 1, 40], ['鸟瞰', 2, 60, -4],
  ['左侧', -40, 9, -4], ['右后方', 23, 8, -35], ['仰视', 2, -50, -4]
]) {
  test(`${name}转换后保持目标、焦距和空间位置`, () => {
    const p = orbitFromCamera({ position: { x, y, z }, fov: 34 }, target);
    assert.deepEqual(p.target, { x: 2, y: 9, z: 4 });
    assert.ok(Math.abs(p.fov * 180 / Math.PI - 34) < 1e-8);
    assert.ok(p.beta > 0 && p.beta < Math.PI);
    const r = p.distance * Math.sin(p.beta);
    // 两极略微避开视线与上方向平行的奇点。
    assert.ok(Math.abs(p.target.x + r * Math.sin(p.alpha) - x) < 0.01);
    assert.ok(Math.abs(p.target.y + p.distance * Math.cos(p.beta) - y) < 0.01);
    assert.ok(Math.abs(p.target.z + r * Math.cos(p.alpha) + z) < 0.01);
  });
}
