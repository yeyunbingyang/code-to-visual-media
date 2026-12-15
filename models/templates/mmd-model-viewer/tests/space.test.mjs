import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { zipSync, unzipSync } from 'fflate';
import { newProject, createActor } from '../engine/core/project.ts';
import { defaults } from '../engine/core/production.ts';
import { openStore, validate } from '../server/store.mjs';
import { localCatalog, exportScene, importScene } from '../server/exchange.mjs';
import { readPmxDocument } from '../node_modules/reze-engine/dist/pmx-document.js';

const actor = createActor({ character: '演员', version: '原版', pmx: 'a.pmx', hash: 'a'.repeat(64) });
const anchor = { model: actor.id, bone: '右手首' };
const prop = { ...actor, id: crypto.randomUUID(), kind: 'prop', attach: anchor };
const shot = { target: [1, 2, 3], distance: 24, alpha: 0, beta: 1, fov: 0.5 };
const p = {
  ...newProject(),
  actors: [actor],
  objects: [prop],
  production: {
    ...defaults,
    cameras: { 全景: shot },
    moves: { 全景: { 0: shot, 30: shot } },
    follow: { 全景: { ...anchor, origin: [0, 0, 0] } },
  },
};
test('单舞台、对象标识、父级和镜头引用必须有效', () => {
  validate(p);
  const stage = { ...prop, kind: 'stage', attach: undefined };
  for (const objects of [
    [stage, { ...stage, id: crypto.randomUUID() }],
    [{ ...prop, id: actor.id }],
    [{ ...prop, kind: 'stage' }],
    [{ ...prop, attach: { ...anchor, model: prop.id } }],
    [{ ...prop, scale: 0 }],
  ])
    assert.throws(() => validate({ ...p, objects }));
  for (const patch of [
    { moves: { 特写: { 0: shot } } },
    { moves: { 全景: { 1: { ...shot, interpolation: [1] } } } },
    { follow: { 全景: { ...anchor, origin: [0] } } },
  ])
    assert.throws(() => validate({ ...p, production: { ...p.production, ...patch } }));
});
test('实景与道具独立于角色库，原包及标准包都保留挂接', async (t) => {
  const { importSpace } = await import('../server/space.mjs');
  const home = fs.mkdtempSync(path.join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'space-'));
  openStore(home);
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const stage = importSpace(home, 'stage', '', Buffer.alloc(0), 'hall');
  const lamp = importSpace(home, 'prop', '', Buffer.alloc(0), 'lamp');
  assert.equal(localCatalog(home).length, 0);
  const raw = fs.readFileSync(path.join(home, 'assets', stage.asset.pmx.slice(7)));
  assert.ok(readPmxDocument(Uint8Array.from(raw).buffer).vertices.length > 300);
  assert.throws(() => importSpace(home, 'prop', 'bad.glb', raw));
  assert.throws(() => importSpace(home, 'prop', 'bad.zip', zipSync({ 'a.pmx': raw, 'b.pmx': raw })));
  const project = {
    ...p,
    actors: [{ ...actor, asset: lamp.asset }],
    objects: [stage, { ...lamp, attach: anchor }],
  };
  const bytes = exportScene(home, home, { project, paths: [[], [], []] });
  const own = importScene(home, bytes).project;
  assert.deepEqual(own.objects[1].attach, anchor);
  assert.deepEqual(own.production, p.production);
  const files = unzipSync(bytes);
  delete files['mmd-studio.json'];
  const s = importScene(home, zipSync(files)).standard;
  assert.equal(s.models.length, 1);
  assert.equal(s.objects.length, 2);
  assert.equal(s.objects[1].attach.model, s.models[0].id);
});
