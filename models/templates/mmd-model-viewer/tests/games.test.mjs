import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { createQueue } from '../server/aplaybox/queue.mjs';
import { localCatalog } from '../server/exchange.mjs';
const temp = () => mkdtempSync(join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'games-'));
test('活动包可入队、去重和重启恢复，拒绝未知下载地址', () => {
  const root = temp(),
    q = createQueue(root, () => {});
  q.change('pause');
  const url =
    'https://activity.hdslb.com/blackboard/static/20240828/d32c2bb79f59192cb072d7bf79b61c6d/V7DJQSjd34.zip';
  const t = q.add(url, '伪造', '伪造');
  assert.equal(t.name, '基尼奇');
  assert.equal(q.add(url).id, t.id);
  assert.throws(() => q.add(url + '?x=1'));
  assert.equal(createQueue(root, () => {}).state().tasks[0].url, url);
});
test('活动目录限定游戏，活动包校验失败不得落盘', async () => {
  const { games, official, downloadOfficial, gamePackages } = await import('../server/aplaybox/games.mjs');
  assert.equal(gamePackages('鸣潮', '秧秧').length, 1);
  assert.equal(gamePackages('原神', '秧秧').length, 0);
  assert.throws(() => gamePackages('未知'));
  assert.equal(Object.keys(games).length, 4);
  assert.equal(official.length, 5);
  await assert.rejects(
    downloadOfficial(
      temp(),
      official[0],
      () => {},
      new AbortController().signal,
      async () => new Response('wrong')
    ),
    /校验/
  );
});
test('嵌套模型包只导入安全素材，保留多个 PMX，重复入库不增加条目', async () => {
  const { importBundle } = await import('../server/aplaybox/bundles.mjs');
  const home = temp();
  mkdirSync(join(home, 'assets'));
  const pmx = strToU8('PMX ' + ' '.repeat(100));
  const data = Buffer.from(
    zipSync({ '角色.zip': zipSync({ '角色.pmx': pmx, '配件.pmx': pmx, '图.png': pmx, '未知.exe': pmx }) })
  );
  for (let i = 0; i < 2; i++) assert.equal((await importBundle(home, data, '模型.zip')).length, 2);
  const list = localCatalog(home);
  assert.equal(list.length, 2);
  assert.throws(() => readFileSync(join(home, 'assets', list[0].pmx.slice(7), '..', '未知.exe')));
  for (const path of ['../跨目录.pmx', 'C:/模型.pmx', 'CON.pmx'])
    await assert.rejects(importBundle(home, Buffer.from(zipSync({ [path]: pmx })), '模型.zip'));
});
test('同一裸 PMX 加序号后重复入库复用原目录', async () => {
  const { importBundle } = await import('../server/aplaybox/bundles.mjs');
  const home = temp();
  mkdirSync(join(home, 'assets'));
  const data = Buffer.from('PMX ' + ' '.repeat(100));
  const a = await importBundle(home, data, '测试.pmx');
  const b = await importBundle(home, data, '测试 (1).pmx');
  assert.deepEqual(a, b);
});
test('基尼奇活动包补齐原包内 spa 子目录的同名贴图', async () => {
  const { importBundle } = await import('../server/aplaybox/bundles.mjs');
  const { official } = await import('../server/aplaybox/games.mjs');
  const home = temp();
  mkdirSync(join(home, 'assets'));
  const data = Buffer.from(
    zipSync({ '基尼奇.pmx': strToU8('PMX ' + ' '.repeat(100)), 'spa/hair_s.bmp': strToU8('原贴图') })
  );
  const [a] = await importBundle(home, data, '基尼奇.zip', official[0]);
  assert.equal(readFileSync(join(home, 'assets', a.pmx.slice(7), '..', 'hair_s.bmp'), 'utf8'), '原贴图');
});
