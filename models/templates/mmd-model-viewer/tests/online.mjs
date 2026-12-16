// 仅在独立测试工程中验证公开活动原包，绝不连接账号或向正式队列添加任务。
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { observeEditor } from './physics.mjs';
const dir = process.env.MMD_TEST_HOME;
assert.ok(dir && /^[D-Z]:[\\/]/i.test(dir));
const home = mkdtempSync(join(dir, 'online-'));
const origin = 'http://127.0.0.1:8874/';
const server = spawn(process.execPath, ['server/start.mjs', '--no-open'], {
  env: { ...process.env, PORT: '8874', MMD_HOME: home },
  windowsHide: true,
});
let browser;
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('测试端口被占用');
    }),
  ]);
  const status = await (await fetch(origin + 'api/aplaybox/status')).json();
  assert.equal(status.root, join(home, '模之屋'));
  browser = await chromium.launch({ channel: 'chrome', args: ['--force-high-performance-gpu'] });
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await observeEditor(p);
  p.on('pageerror', (e) => console.log(e.message));
  await p.goto(origin);
  await p.waitForFunction(() => window.testEditor?.canEdit);
  const button = (name) => p.getByRole('button', { name, exact: true });
  const d = p.getByRole('dialog', { name: '在线模型库' });
  await button('在线模型库').click();
  await d.getByLabel('模型来源').selectOption('活动直链');
  await d.getByTitle('基尼奇', { exact: true }).click();
  await button('加入下载队列').click();
  await d.getByText('已保存', { exact: true }).waitFor({ timeout: 150000 });
  await button('加入角色库').click();
  await d.getByLabel('已入库角色').waitFor();
  assert.equal(await d.locator('select[aria-label="已入库角色"] option').count(), 1);
  await d.getByRole('button', { name: '加入场景' }).click();
  await p.waitForFunction(
    () => window.testEditor.actor?.asset.character === '基尼奇' && window.testEditor.canEdit
  );
  console.log(
    home,
    await p.evaluate(() => {
      const c = window.testEditor;
      return [
        c.actor.name,
        c.project.actors.length,
        c.error,
        c.stage.items.size,
        c.stage.engine.gpuReport().errors,
      ];
    })
  );
  assert.equal(await p.evaluate(() => window.testEditor.stage.items.size), 2);
  assert.deepEqual(await p.evaluate(() => window.testEditor.instance.missingTextures), []);
  assert.deepEqual(await p.evaluate(() => window.testEditor.stage.engine.gpuReport().errors), []);
  await p.waitForTimeout(600);
  await p.screenshot({ path: join(dir, 'online-scene.png') });
} finally {
  await browser?.close();
  server.kill();
}
