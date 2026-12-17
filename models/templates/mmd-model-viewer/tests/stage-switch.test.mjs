import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../engine/core/project.ts';
import { openStore } from '../server/store.mjs';
import { importSpace } from '../server/space.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('舞台独显与原包组合往返，保持道具、坐标和原始对象', () => {
  const list = [
    { kind: 'stage', id: 'a', visible: true, position: [1, 2, 3] },
    { kind: 'prop', id: 'p', visible: false },
    { kind: 'stage', id: 'b', visible: true },
  ];
  const solo = core.switchStages(list, 'b');
  assert.deepEqual(solo.map(o => o.visible), [false, false, true]);
  assert.equal(solo[1], list[1]);
  assert.equal(list[0].visible, true);
  assert.deepEqual(core.switchStages(solo, null), list);
  assert.throws(() => core.switchStages(list, 'p'), /舞台/);
  assert.throws(() => core.switchStages([{...list[0], locked: true}, list[2]], 'b'), /解锁/);
});

test('保存重开保留独显，写入冲突不覆盖其他窗口', t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'stage-switch-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const store = openStore(home);
  const project = core.newProject();
  const a = importSpace(home, 'stage', '', Buffer.alloc(0), 'hall');
  const b = { ...a, id: crypto.randomUUID(), companionStage: true };
  project.objects = [a, b];
  const session = crypto.randomUUID();
  const { revision } = store.save({ project, session, revision: null });
  project.objects = core.switchStages(project.objects, a.id);
  store.save({ project, session, revision });
  project.objects = core.switchStages(project.objects, null);
  assert.throws(() => store.save({ project, session, revision }), /磁盘工程已变化/);
  assert.deepEqual(store.read(project.id).project.objects.map(o => o.visible), [true, false]);
});
