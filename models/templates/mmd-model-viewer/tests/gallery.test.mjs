import test from 'node:test';
import assert from 'node:assert/strict';
import { zipSync } from 'fflate';
import { gallery } from '../server/gallery.mjs';
import { materials } from '../server/materials.mjs';

const url = 'https://reze.design/test/abcDEF?utm_source=x';
function fixture() {
  const assets = {
    bundle: 'https://assets.reze.one/b/owner/scene.bin',
    models: [{ model: 'x.pmx', animation: 'a.vmd' }],
  };
  const item = {
    id: 'abcDEF',
    author: 'test',
    kind: 'scene',
    displayOnly: false,
    name: '场景',
    credits: '原作者',
    payload: { doc: { version: 2, assets } },
  };
  const calls = [];
  const shelf = materials('unused', {});
  const read = (body) =>
    gallery(body, shelf, async (target) => {
      calls.push(target);
      return target === assets.bundle
        ? new Response(zipSync({ 'a.vmd': Buffer.alloc(60) }))
        : Response.json({ item });
    });
  return { read, item, assets, calls, shelf };
}
test('图库只读取作品清单，确认后才获取资源，保留署名并只提交选中项', async () => {
  const { read, calls, shelf } = fixture();
  const pack = await read({ url });
  assert.equal(pack.rows.length, 2);
  assert.deepEqual(calls, ['https://reze.design/api/library/abcDEF']);
  assert.match(pack.rows[0].credits, /原作者/);
  shelf.take = (input, keys, doc) => [keys, doc.name, input['a.vmd'].length];
  const keys = ['motion:a.vmd'];
  assert.deepEqual(await read({ url, revision: pack.revision, keys }), [keys, pack.rows[0].source, 60]);
  assert.equal(calls.length, 3);
});
test('拒绝伪造域名、首页、仅展示、第三方包和错误作者', async () => {
  const { read, calls, item, assets } = fixture();
  for (const link of [
    'https://reze.design.evil/test/abcDEF',
    'https://reze.design/gallery',
    'http://127.0.0.1/a/b',
  ])
    await assert.rejects(read({ url: link }), /作品链接/);
  assert.equal(calls.length, 0);
  await assert.rejects(read({ url: url.replace('/test/', '/other/') }), /作者/);
  item.displayOnly = true;
  await assert.rejects(read({ url }), /仅展示/);
  item.displayOnly = false;
  assets.bundle = 'https://example.org/file.zip';
  await assert.rejects(read({ url }), /来源/);
});
test('换包、无效选择与外部引用均不下载', async () => {
  const { read, assets, calls } = fixture();
  assets.models[0].model = 'https://assets.reze.one/demo/x.pmx';
  const { revision, rows } = await read({ url });
  assert.ok(rows[0].error);
  await assert.rejects(read({ url, revision, keys: [rows[0].key] }), /选择/);
  assets.audio = 'audio/music.wav';
  await assert.rejects(read({ url, revision, keys: ['motion:a.vmd'] }), /更新/);
  assert.equal(calls.length, 3);
});
test('兼容明文 ZIP 包头，截断包给出可读提示', async () => {
  const { openBundle } = await import('../server/gallery.mjs');
  const bytes = openBundle(Buffer.from('504b030414000008', 'hex'), 'sample.bin');
  assert.equal(bytes.toString('hex'), '504b030414000008');
  assert.deepEqual(openBundle(Buffer.from('6dd0807c318182f3', 'hex'), 'sample.bin'), bytes);
  assert.throws(() => openBundle(Buffer.alloc(2), 'a.bin'), /损坏/);
});
test('本机归档可复用同一份原包，先校验最新展示状态', async (t) => {
  const fs = await import('node:fs');
  const root = fs.mkdtempSync((process.env.MMD_TEST_HOME || 'X:/mmd-qa') + '/reuse-');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const { item, shelf, read } = fixture();
  const { revision } = await read({ url });
  fs.mkdirSync(root + '/abcDEF');
  fs.writeFileSync(root + '/abcDEF/scene.bin', zipSync({ 'a.vmd': Buffer.alloc(60) }));
  const keys = ['motion:a.vmd'];
  shelf.take = (files) => files['a.vmd'].length;
  const run = () =>
    gallery(
      { url, revision, keys },
      shelf,
      async (target) => {
        assert.equal(target, 'https://reze.design/api/library/abcDEF');
        return Response.json({ item });
      },
      root
    );
  assert.equal(await run(), 60);
  item.displayOnly = true;
  await assert.rejects(run(), /仅展示/);
});
