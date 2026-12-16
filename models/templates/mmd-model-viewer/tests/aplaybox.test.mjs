import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { once } from 'node:events';

test('下载服务与工作台同源，拒绝跨站、缺标记及外站链接，测试不发起下载', async (t) => {
  const { createLibrary } = await import('../server/aplaybox/library.mjs');
  const home = mkdtempSync(join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'library-'));
  const server = createServer((req, res) => handle(req, res));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const handle = createLibrary(origin, home);
  const api = origin + '/api/aplaybox/';
  const status = await (await fetch(api + 'status')).json();
  assert.equal(status.connected, false);
  assert.deepEqual(status.tasks, []);
  assert.equal((await fetch(api + 'status', { headers: { origin: 'https://example.org' } })).status, 403);
  assert.equal((await fetch(api + 'connect', { method: 'POST', headers: { origin } })).status, 403);
  const post = (path) => fetch(api + path, { method: 'POST', headers: { origin, 'x-aplaybox': '1' } });
  assert.equal((await post('download?url=https://example.org')).status, 400);
  await post('tasks?action=pause');
  const url = 'https://www.aplaybox.com/details/model/abc123';
  assert.equal((await post('download?url=' + url)).status, 202);
  const state = await (await fetch(api + 'status')).json();
  assert.equal(state.paused, true);
  assert.equal(state.tasks[0].state, 'queued');
  assert.equal(state.connected, false);
});
test('接收目标标签页文件，保留同名文件并恢复默认下载行为', async () => {
  const { receive } = await import('../server/aplaybox/download.mjs');
  const { EventEmitter } = await import('node:events');
  const { writeFile, readFile } = await import('node:fs/promises');
  const root = mkdtempSync(join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'archive-'));
  await writeFile(join(root, '模型.zip'), '原包');
  const chrome = new EventEmitter();
  const changes = [];
  chrome.send = async (_, options) => changes.push(options.behavior);
  const tab = { call: async () => ({ frameTree: { frame: { id: 'model' } } }) };
  const act = async (name) => {
    assert.equal(name, 'download');
    await writeFile(join(root, '临时下载', 'ab12'), '新包');
    chrome.emit('Browser.downloadWillBegin', { frameId: 'other', guid: 'bad' });
    chrome.emit('Browser.downloadWillBegin', {
      frameId: 'model',
      guid: 'ab12',
      suggestedFilename: '模型.zip',
    });
    chrome.emit('Browser.downloadProgress', { guid: 'ab12', state: 'completed' });
  };
  const file = await receive(chrome, tab, act, root, () => {}, new AbortController().signal, root);
  assert.equal(file, join(root, '模型 (1).zip'));
  assert.equal(await readFile(file, 'utf8'), '新包');
  assert.equal(await readFile(join(root, '模型.zip'), 'utf8'), '原包');
  assert.deepEqual(changes, ['allowAndName', 'default']);
});
