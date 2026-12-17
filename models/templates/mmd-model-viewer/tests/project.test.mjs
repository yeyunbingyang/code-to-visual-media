import assert from 'node:assert/strict';
import test from 'node:test';
import { SceneHistory } from '../lib/scene-history.ts';
import { cloneActor, newProject, unmapped } from '../engine/core/project.ts';

const asset = { character: '测试', version: '原版', pmx: '测试.pmx', hash: 'a'.repeat(64) };
test('复制演员拥有独立标识、站位、姿势与表情', () => {
  const p = newProject(asset),
    a = p.actors[0];
  a.keys[0] = { 頭: [5, 0, 0] };
  a.morphs = { 笑い: 1 };
  const b = cloneActor(a, p.actors);
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.position[0], b.position[0]);
  b.keys[0]['頭'][0] = 25;
  assert.equal(a.keys[0]['頭'][0], 5);
  assert.deepEqual(unmapped(a, new Set(), new Set()), ['骨骼 頭', '表情 笑い']);
  assert.deepEqual(unmapped(a, new Set(['頭']), new Set(['笑い'])), []);
});
test('复制以原演员为中心错开，保留高度与纵深，避开两侧已有站位', () => {
  const a = newProject(asset).actors[0];
  a.position = [5.1, 0, 0];
  assert.ok(cloneActor(a, [a]).position[0] > 5.1);
  a.position = [50, 3, -8];
  a.scale = 2;
  const b = cloneActor(a, [a]);
  assert.deepEqual(b.position, [72, 3, -8]);
  const c = cloneActor(a, [a, b]);
  assert.deepEqual(c.position, [28, 3, -8]);
  assert.deepEqual(cloneActor(a, [a, b, c]).position, [94, 3, -8]);
});
test('一次连续变换只记一步，撤销后编辑会清除重做分支', () => {
  const h = new SceneHistory(),
    p = newProject(asset);
  h.reset(p);
  h.begin('平移');
  for (let n = 1; n <= 5; n++) h.observe({ ...p, actors: [{ ...p.actors[0], position: [n, 0, 0] }] });
  h.end();
  assert.deepEqual(h.undo(), p);
  assert.equal(h.undo(), null);
  assert.equal(h.redo().actors[0].position[0], 5);
  h.undo();
  h.jump({ ...p, actors: [] }, '删除');
  assert.equal(h.redo(), null);
  assert.deepEqual(h.undo(), p);
});
