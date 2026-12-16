import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';
import { openStore, resolveAsset } from '../server/store.mjs';
import { importSpace } from '../server/space.mjs';
import { materials } from '../server/materials.mjs';

// 一条骨骼关键帧，末尾是空的表情、镜头、灯光、阴影和 IK 轨。
const motion = Buffer.alloc(54 + 111 + 20);
motion.write('Vocaloid Motion Data 0002');
motion.writeUInt32LE(1, 50);
motion.writeUInt32LE(30, 69);
function setup(t) {
  const home = fs.mkdtempSync(path.join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'materials-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const store = openStore(home);
  return { home, db: materials(home, store), assets: path.join(home, 'assets') };
}
function bundle(files, models) {
  return zipSync({
    ...files,
    'scene.json': Buffer.from(JSON.stringify({ version: 2, name: '舞会', assets: { models } })),
  });
}
test('只看清单不落盘，只选动作不入库模型，重启后可复用、改名、收藏、移除', (t) => {
  const { home, db, assets } = setup(t);
  const zip = bundle({ 'a.pmx': Buffer.from('PMX '), 'dance.vmd': motion }, [
    { model: 'a.pmx', animation: 'dance.vmd' },
  ]);
  const items = db.inspect(zip);
  assert.equal(items.length, 2);
  assert.deepEqual(fs.readdirSync(assets), []);
  const key = items.find((x) => x.kind === 'motion').key;
  assert.throws(() => db.take(zip, [key, 'fake']));
  assert.deepEqual(db.list(), []);
  const [item] = db.take(zip, [key]);
  assert.equal(fs.readdirSync(assets).length, 1);
  db.update(item.id, { name: '挥手', favorite: true });
  db.add('motion', '重复.vmd', motion);
  const next = materials(home, openStore(home));
  assert.equal(next.list().length, 1);
  assert.equal(next.list()[0].name, '挥手');
  assert.equal(next.list()[0].favorite, true);
  next.update(item.id, { remove: true });
  assert.deepEqual(next.list(), []);
  assert.deepEqual(fs.readFileSync(resolveAsset(assets, item.path.slice(7))), motion);
});
test('舞台与道具按用途独立入库，丢弃原演员挂接，不带入其他文件', (t) => {
  const { home, db, assets } = setup(t);
  const pmx = importSpace(home, 'prop', '', Buffer.alloc(0), 'lamp').asset.pmx;
  const bytes = fs.readFileSync(resolveAsset(assets, pmx.slice(7)));
  const zip = bundle({ 'lamp.pmx': bytes, 'secret.png': Buffer.from('ignore') }, [
    { model: 'lamp.pmx', stage: true },
    { model: 'lamp.pmx', prop: true, attach: { bone: '首' } },
  ]);
  const rows = db.take(
    zip,
    db.inspect(zip).map((x) => x.key)
  );
  assert.deepEqual(rows.map((x) => x.kind).sort(), ['prop', 'stage']);
  for (const r of rows) {
    assert.ok(!r.attach);
    assert.deepEqual(fs.readdirSync(path.dirname(resolveAsset(assets, r.asset.pmx.slice(7)))), ['model.pmx']);
  }
});
test('拒绝无效素材与越界路径，失败不写入目录', (t) => {
  const { db } = setup(t);
  assert.throws(() => db.add('motion', 'x.vmd', Buffer.from('Vocaloid Motion Data')));
  assert.throws(() => db.inspect(bundle({ '../x.vmd': motion }, [{ animation: '../x.vmd' }])));
  assert.throws(() => db.take(bundle({}, []), []));
  assert.deepEqual(db.list(), []);
});

test('素材中心的角色只由清单发布，修改与移除同步，失败不泄露到角色库', async (t) => {
  const { home, db, assets } = setup(t);
  const { localCatalog } = await import('../server/exchange.mjs');
  const obj = importSpace(home, 'prop', '', Buffer.alloc(0), 'lamp');
  const model = fs.readFileSync(resolveAsset(assets, obj.asset.pmx.slice(7)));
  const zip = bundle({ 'a.pmx': model, 'bad.vmd': Buffer.alloc(2) }, [
    { model: 'a.pmx', animation: 'bad.vmd' },
  ]);
  assert.throws(() =>
    db.take(
      zip,
      db.inspect(zip).map((x) => x.key)
    )
  );
  assert.deepEqual(localCatalog(home), []);
  const x = db.add('actor', 'a.pmx', model);
  db.update(x.id, { name: '角色甲' });
  assert.equal(db.actors()[0].character, '角色甲');
  db.update(x.id, { remove: true });
  assert.deepEqual(db.actors(), []);
  assert.deepEqual(localCatalog(home), []);
});

test('演员顺序和文件名改变不应重复入库同一份 PMX', (t) => {
  const { home, db, assets } = setup(t);
  const obj = importSpace(home, 'prop', '', Buffer.alloc(0), 'lamp');
  const model = fs.readFileSync(resolveAsset(assets, obj.asset.pmx.slice(7)));
  for (const file of ['models/0/小道具.pmx', 'models/1/lamp.pmx']) {
    const zip = bundle({ [file]: model }, [{ model: file, prop: true }]);
    db.take(
      zip,
      db.inspect(zip).map((x) => x.key)
    );
  }
  assert.equal(db.list().length, 1);
});
