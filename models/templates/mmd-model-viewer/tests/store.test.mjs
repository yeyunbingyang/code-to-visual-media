import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { openStore, catalog, validate } from '../server/store.mjs';
import { newProject } from '../engine/core/project.ts';

function setup(t) {
  const base = process.env.MMD_TEST_HOME || 'X:/mmd-qa/cache';
  fs.mkdirSync(base, { recursive: true });
  const root = fs.mkdtempSync(path.join(base, 'mmd-store-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return { store: openStore(root), root };
}
test('正式保存、上版备份和恢复副本隔离，过期窗口可以继续自动保存', (t) => {
  const { store } = setup(t);
  const p = newProject(),
    session = randomUUID(),
    other = randomUUID();
  const { revision } = store.save({ project: p, revision: null, session });
  const a = { ...p, title: '甲' },
    b = { ...p, title: '乙' };
  store.save({ project: a, session, draft: true, revision });
  store.save({ project: b, session: other, draft: true, revision });
  assert.equal(store.list().length, 3);
  store.save({ project: a, session, revision });
  assert.equal(store.read(p.id).project.title, '甲');
  assert.equal(store.read(p.id, 'backup').project.title, p.title);
  assert.throws(() => store.read(session, 'autosave'));
  assert.deepEqual(store.read(other, 'autosave').project, b);
  assert.throws(() => store.save({ project: b, session: other, revision }), /磁盘工程已变化/);
  store.save({ project: { ...b, title: '乙二' }, session: other, revision, draft: true });
  assert.equal(store.read(other, 'autosave').project.title, '乙二');
});
test('无法识别的工程与未完成写入不会覆盖可用版本', (t) => {
  const { store, root } = setup(t);
  const project = newProject(),
    session = randomUUID();
  const saved = store.save({ project, revision: null, session });
  fs.writeFileSync(path.join(root, 'projects', project.id + '.unfinished.tmp'), '截断');
  assert.equal(store.list().length, 1);
  assert.throws(
    () => store.save({ project: { ...project, version: 999 }, revision: saved.revision, session }),
    /版本/
  );
  assert.deepEqual(store.read(project.id).project, project);
  fs.writeFileSync(path.join(root, 'projects', project.id + '.json'), '{');
  assert.equal(store.list()[0].invalid, true);
  assert.throws(() => store.save({ project, revision: saved.revision, session }));
});
test('移动模型后可按内容识别，原文件未被改写，缺件有标记', (t) => {
  const { root } = setup(t);
  function index(pmx) {
    fs.writeFileSync(
      path.join(root, 'catalog.json'),
      JSON.stringify([{ character: '样本', version: '原版', pmx }])
    );
    return catalog(root)[0];
  }
  fs.writeFileSync(path.join(root, '甲.pmx'), '测试内容');
  const asset = index('甲.pmx');
  assert.equal(asset.hash.length, 64);
  fs.renameSync(path.join(root, '甲.pmx'), path.join(root, '乙.pmx'));
  assert.equal(index('甲.pmx').hash, '');
  assert.equal(index('乙.pmx').hash, asset.hash);
  const p = newProject(asset);
  assert.deepEqual(validate(p), p);
  p.actors.push({ ...p.actors[0] });
  assert.throws(() => validate(p));
});
