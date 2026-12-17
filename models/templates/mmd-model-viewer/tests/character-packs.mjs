import { chromium } from 'playwright-core';
import { gpuFlag } from '../server/chrome.mjs';
import { observeEditor } from './physics.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const home = fs.mkdtempSync(path.join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'packs-'));
console.log(home);
const env = { ...process.env, PORT: '8898', MMD_HOME: home, TEMP: home, TMP: home };
const server = spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
let browser;
try {
  await new Promise((ok, fail) => {
    server.stdout.on('data', (d) => {
      if (d.toString().includes('工作台已启动')) ok();
    });
    server.once('exit', () => fail(Error('测试服务启动失败')));
  });
  const url = 'http://127.0.0.1:8898';
  const assets = await (await fetch(url + '/api/catalog')).json();
  const names = [...new Set(assets.map((a) => a.character))];
  const members = names.slice(0, 3).map((name, i) => ({
    paths: assets.filter((a) => a.character === name).map((a) => a.pmx),
    aliases: ['别名' + i],
  }));
  fs.writeFileSync(
    path.join(home, 'character-packs.json'),
    JSON.stringify([{ id: 'demo', name: '角色套装', members }]),
  );
  browser = await chromium.launch({
    channel: 'chrome',
    env,
    args: [gpuFlag, '--mute-audio', '--disk-cache-dir=' + home + '/cache'],
  });
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await observeEditor(p);
  await p.route('**/api/catalog', (r) =>
    r.fulfill({
      json: assets.map((a) => ({
        ...a,
        character: '成员 ' + String.fromCharCode(65 + names.indexOf(a.character)),
      })),
    }),
  );
  await p.goto(url);
  await p.waitForFunction(() => window.testEditor?.canEdit);
  const panel = p.locator('#packShelf');
  const dialog = p.getByRole('dialog', { name: '角色包画廊' });
  const shot = (name) => p.screenshot({ path: path.join(home, name + '.png') });
  const check = async (el) => assert.ok(await el.evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
  const count = () => p.evaluate(() => window.testEditor.project.actors.length);
  const ready = () => p.waitForFunction(() => window.testEditor.canEdit);
  await panel.getByText('角色套装').first().waitFor();
  await p.waitForTimeout(500);
  assert.equal(
    await panel
      .locator('.pk-list .pk-card')
      .first()
      .evaluate((el) => getComputedStyle(el).display),
    'flex',
  );
  await shot('wide');
  await panel.locator('#charSearch').fill('别名1');
  await panel.locator('.pk-card').click();
  assert.equal(await panel.locator('.pk-member b').first().innerText(), '成员 B');
  assert.equal(await count(), 1);
  await panel.getByLabel('返回角色包').click();
  await panel.locator('#charSearch').fill('');
  await panel.getByText('打开大画廊', { exact: false }).click();
  await dialog.waitFor();
  await dialog.locator('.pk-member button').first().focus();
  await p.keyboard.press('Space');
  assert.equal(await dialog.locator('.pk-member select').count(), 1);
  await dialog.locator('select').selectOption({ index: 1 });
  await dialog.locator('.pk-member button').nth(1).click();
  await p.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await panel.locator('.pk-member button[aria-pressed=true]').count(), 2);
  await panel.getByText('打开大画廊', { exact: false }).click();
  assert.equal(await dialog.locator('select').first().inputValue(), members[0].paths[1]);
  await shot('gallery');
  await check(dialog);
  await p.setViewportSize({ width: 1024, height: 768 });
  await check(dialog);
  await shot('narrow-gallery');
  await dialog.getByRole('button', { name: '加入场景' }).click();
  await ready();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await count(), 3);
  assert.equal(await p.evaluate(() => window.testEditor.project.actors[1].asset.pmx), members[0].paths[1]);
  await p.keyboard.press('Control+z');
  await ready();
  assert.equal(await count(), 1);
  await panel.locator('.pk-card').filter({ hasText: '角色套装' }).click();
  await panel.getByText('全选', { exact: true }).click();
  assert.equal(await panel.locator('.pk-member button[aria-pressed=true]').count(), 3);
  await check(panel);
  await shot('narrow');
  await panel.getByText('打开大画廊', { exact: false }).click();
  await p.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('角色包侧栏、搜索定位、多选、版本、撤销、键盘与双尺寸通过');
} finally {
  await browser?.close();
  server.kill();
}
