import test from 'node:test';
import assert from 'node:assert/strict';
import { bindScene, combineVmd } from '../server/bindings.mjs';
import { validate } from '../server/store.mjs';

function clip(bones, morphs) {
  const b = Buffer.alloc(74 + bones * 111 + morphs * 23);
  b.write('Vocaloid Motion Data 0002');
  b.writeUInt32LE(bones, 50);
  b.writeUInt32LE(morphs, 54 + bones * 111);
  return b;
}
test('同包演员和道具按实例标识绑定，不能按模型名串角', () => {
  const asset = { pmx: '_local/a.pmx', hash: '0'.repeat(64), version: '原版', character: '角色' };
  const rows = {
    'actor:a': { asset },
    'prop:p': { asset },
    'motion:m': { path: '_local/m.vmd', name: '动作' },
    'music:s': { name: '音乐', path: '_local/' + 'a'.repeat(64) + '.wav' },
  };
  const doc = {
    name: '场景',
    assets: {
      models: [
        { id: 'a', model: 'a' },
        { id: 'b', model: 'a', animation: 'm' },
        { id: 'c', model: 'p', prop: true, attach: { model: 'b', bone: '手' } },
      ],
      audio: 's',
    },
  };
  const p = bindScene(
    doc,
    (k) => rows[k],
    () => {}
  );
  assert.equal(p.actors[0].motion, null);
  assert.equal(p.actors[1].motion.vmd, rows['motion:m'].path);
  assert.equal(p.objects[0].attach.model, p.actors[1].id);
  assert.equal(p.production.music.path, rows['music:s'].path);
  assert.equal(p.production.exposure, -1.3);
  validate(p);
  assert.throws(
    () =>
      bindScene(
        doc,
        () => undefined,
        () => {}
      ),
    /缺少/
  );
});
test('独立表情轨和骨骼动作合成，边界截断拒绝', () => {
  const out = combineVmd(clip(1, 0), clip(0, 2));
  assert.equal(out.readUInt32LE(50), 1);
  assert.equal(out.readUInt32LE(165), 2);
  assert.equal(out.length, 231);
  assert.throws(() => combineVmd(clip(1, 0), Buffer.alloc(5)));
});
test('道具动作不允许引用工程目录之外的路径', () => {
  const prop = {
    name: '道具',
    asset: { pmx: '_local/p.pmx', hash: '0'.repeat(64), version: '原版', character: '物件' },
  };
  const p = bindScene(
    { assets: { models: [{ id: 'object', model: 'p', prop: true, animation: 'v' }] } },
    (key) => (key === 'prop:p' ? prop : { name: '动作', path: '_local/m.vmd' })
  );
  assert.equal(p.objects[0].motion.vmd, '_local/m.vmd');
  validate(p);
  p.objects[0].motion.vmd = '../m.vmd';
  assert.throws(() => validate(p), /道具/);
});
test('音轨显示名称无后缀时，整包导出回读仍保留音频和物件动作', async (t) => {
  const fs = await import('node:fs');
  const { openStore } = await import('../server/store.mjs');
  const { saveMedia } = await import('../server/production.mjs');
  const { exportScene, importScene } = await import('../server/exchange.mjs');
  const { importSpace } = await import('../server/space.mjs');
  const home = fs.mkdtempSync((process.env.MMD_TEST_HOME || 'X:/mmd-qa') + '/bound-');
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const store = openStore(home);
  const asset = importSpace(home, 'prop', '', Buffer.alloc(0), 'lamp').asset;
  const rows = {
    'prop:p': { asset },
    'motion:v': { name: '动作', path: store.importMotion(clip(1, 0)).vmd },
    'music:s': { ...saveMedia(home, 'audio.wav', Buffer.alloc(40)), name: '配乐' },
  };
  const p = bindScene(
    { assets: { models: [{ id: 'object', model: 'p', prop: true, animation: 'v' }], audio: 's' } },
    (k) => rows[k]
  );
  const result = importScene(home, exportScene(home, home, { project: p, paths: [[]] })).project;
  assert.equal(result.production.music.name, '配乐');
  assert.equal(result.production.music.path, rows['music:s'].path);
  assert.match(result.objects[0].motion.vmd, /^_local\/bundle-/);
});
test('原包双舞台同时显示，保留位置、静态跟随和手动显隐存档', () => {
  const asset = { pmx: '_local/a.pmx', hash: '0'.repeat(64), version: '原版', character: '角色' };
  const p = bindScene({
    settings: { camera: { target: [0, 1, 0], distance: 10, follow: '头' } },
    assets: { models: [
      { id: 'a', model: 'a' },
      { stage: true, model: 'b', transform: { position: [1, 2, 3] } },
      { stage: true, model: 'c' },
    ] },
  }, () => ({ asset }));
  assert.deepEqual(p.objects.map(o => [o.kind, o.visible]), [['stage', true], ['stage', true]]);
  assert.deepEqual(p.objects[0].position, [1, 2, 3]);
  assert.equal(p.production.follow['全景'].model, p.actors[0].id);
  p.objects[0].visible = false;
  validate(JSON.parse(JSON.stringify(p)));
});
test('替换首座舞台不会移除同包其他布景', async () => {
  const { placeMaterial } = await import('../engine/core/project.ts');
  const stages = [{ kind: 'stage', id: 'a' }, { kind: 'stage', id: 'b', locked: true }];
  const replacement = { kind: 'stage', id: 'c' };
  assert.deepEqual(placeMaterial(stages, replacement), [replacement, stages[1]]);
});
