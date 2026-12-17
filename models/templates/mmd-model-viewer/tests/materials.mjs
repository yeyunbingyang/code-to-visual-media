import { chromium } from 'playwright-core';
import { gpuFlag } from '../server/chrome.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { observeEditor } from './physics.mjs';
const home = fs.mkdtempSync(path.join(process.env.MMD_TEST_HOME || 'X:/mmd-qa', 'gallery-'));
console.log(home);
const env = { ...process.env, TEMP: home, TMP: home, MMD_HOME: home, PORT: '8894' };
const server = spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
let browser;
try {
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('工作台已启动')) resolve();
    });
    server.once('exit', () => reject(Error('服务未启动')));
  });
  browser = await chromium.launch({
    channel: 'chrome',
    env,
    args: [gpuFlag, '--mute-audio', '--disk-cache-dir=' + home + '/cache'],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  page.setDefaultTimeout(15000);
  await observeEditor(page);
  await page.goto('http://127.0.0.1:8894');
  const ready = () => page.waitForFunction(() => window.testEditor?.canEdit);
  await ready();
  const btn = (name) => page.getByRole('button', { name, exact: true }).first();
  const open = () => btn('素材中心').click();
  const box = page.getByRole('dialog', { name: '素材中心' });
  const click = (name) => box.getByRole('button', { name, exact: true }).first().click();
  const shot = (name) =>
    page.screenshot({
      path: path.join(home, name + '.png'),
      mask:
        name === 'link'
          ? [box.getByLabel('搜索素材')]
          : name.startsWith('gallery')
            ? [box.locator('header span, aside p, aside h3, section h3, section strong')]
            : [],
      maskColor: '#37383c',
    });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [key, view] of [
    ['3', 'top'],
    ['2', 'ground'],
    ['1', 'front'],
  ]) {
    await page.keyboard.press(key);
    await page.waitForSelector('[data-view=' + view + '].active');
    await shot(view);
  }
  await open();
  const search = box.getByLabel('搜索素材');
  await search.fill('https://reze.design/gallery');
  await search.press('Enter');
  await box.getByRole('alert').filter({ hasText: '作品链接' }).waitFor();
  await search.fill('');
  if (process.env.MMD_GALLERY) {
    await search.fill(process.env.MMD_GALLERY);
    await shot('link');
    await search.press('Enter');
    await box.getByText('选择入库素材', { exact: true }).waitFor({ timeout: 30000 });
    await click('动作');
    await box.getByRole('checkbox').first().check();
    await shot('gallery');
    await page.setViewportSize({ width: 1024, height: 768 });
    await shot('gallery-small');
    await page.setViewportSize({ width: 1600, height: 1000 });
    await click('入库 1 项');
    await box.getByText('已入库 1 项', { exact: true }).waitFor({ timeout: 90000 });
    await click('移出素材库');
    await box.getByText('本地素材 · 0', { exact: true }).waitFor();
  }
  await box.getByLabel('选择 Reze 工程包').setInputFiles(process.env.MMD_SAMPLE);
  for (const name of ['金环回廊', '手提灯', '登场示意'])
    await box.getByRole('checkbox', { name: '选择 ' + name, exact: true }).check();
  await shot('select');
  await click('入库 3 项');
  await box.getByText('已入库 3 项', { exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => window.testEditor.project.objects ?? []), []);
  await page.reload();
  await ready();
  await page.locator('[data-module=motion]').click();
  await btn('管理动作').click();
  await box.getByRole('button', { name: '动作', exact: true, pressed: true }).waitFor();
  await click('全部');
  await click('登场示意');
  await click('预览动作');
  await box.locator('canvas[data-ready]').waitFor();
  await page.waitForTimeout(500);
  await box.locator('img').first().waitFor();
  await page.waitForFunction(() => Number(document.querySelector('dialog canvas')?.dataset.playhead) > 0.2);
  await shot('wide');
  const canvas = box.locator('canvas');
  const before = await canvas.screenshot();
  await page.waitForTimeout(1100);
  const after = await canvas.screenshot();
  assert.ok(!before.equals(after), '动作预览只显示静态姿势');
  await click('替换动作');
  await page.waitForFunction(() => window.testEditor.actor.motion?.name === '登场示意');
  await ready();
  await btn('管理动作').click();
  await click('登场示意');
  await click('追加片段');
  await page.waitForFunction(() => window.testEditor.cuts.length === 2);
  await ready();
  await page.locator('[data-module=model]').click();
  await open();
  await click('金环回廊');
  await click('预览舞台');
  await box.locator('canvas[data-ready]').waitFor();
  await page.waitForTimeout(250);
  await click('添加舞台');
  await page.waitForFunction(() => window.testEditor.stage.objects.size === 1);
  await ready();
  await open();
  await click('手提灯');
  await box.getByLabel('道具挂接', { exact: true }).selectOption({ index: 1 });
  await page.setViewportSize({ width: 1024, height: 768 });
  await click('预览道具');
  await box.locator('canvas[data-ready]').waitFor();
  await page.waitForTimeout(300);
  await shot('compact');
  await click('添加道具');
  await page.waitForFunction(() => window.testEditor.stage.objects.size === 2);
  await ready();
  assert.ok(await page.evaluate(() => window.testEditor.project.objects[1].attach?.bone));
  await open();
  await click('手提灯');
  await click('收藏');
  await click('仅收藏');
  await box.getByLabel('素材名称').fill('夜灯');
  await click('保存名称');
  await box.getByRole('button', { name: '夜灯', exact: true }).waitFor();
  await click('移出素材库');
  await box.getByText('没有匹配的素材').waitFor();
  await box.getByText('已移出，原工程仍可使用').waitFor();
  await page.keyboard.press('Escape');
  await box.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => window.testEditor.stage.objects.size), 2);
  await page.evaluate(() => window.testEditor.open());
  await ready();
  await open();
  await click('动作');
  await box
    .getByLabel('导入本地素材')
    .setInputFiles('../../assets/mmd-library/motions/艾尔妲-右手挥两下.vmd');
  await box.getByText('已入库 1 项', { exact: true }).waitFor();
  await box.getByLabel('搜索素材').fill('挥两下');
  await box.getByRole('button', { name: '艾尔妲-右手挥两下', exact: true }).waitFor();
  await page.reload();
  await ready();
  assert.ok(await page.evaluate(() => window.testEditor.motions.some((m) => m.name === '艾尔妲-右手挥两下')));
  await open();
  await click('音乐');
  const original = await page.evaluate(() => JSON.stringify(window.testEditor.film.music));
  const tracks = ['配乐 A', '配乐 B', '配乐 C', '配乐 D'].map((name, n) => {
    const pcm = Buffer.alloc(44 + 16000 * (60 + n));
    pcm.write('RIFF');
    pcm.writeUInt32LE(pcm.length - 8, 4);
    pcm.write('WAVEfmt ', 8);
    pcm.writeUInt32LE(16, 16);
    pcm.writeUInt16LE(1, 20);
    pcm.writeUInt16LE(1, 22);
    pcm.writeUInt32LE(8000, 24);
    pcm.writeUInt32LE(16000, 28);
    pcm.writeUInt16LE(2, 32);
    pcm.writeUInt16LE(16, 34);
    pcm.write('data', 36);
    pcm.writeUInt32LE(pcm.length - 44, 40);
    return { name: name + '.wav', mimeType: 'audio/wav', buffer: pcm };
  });
  await box.getByLabel('导入本地素材').setInputFiles(tracks);
  await box.getByText('已入库 4 项', { exact: true }).waitFor();
  await click('音乐');
  const audio = box.locator('audio');
  assert.equal(await audio.count(), 1, '右侧未挂载独立音乐播放器');
  assert.ok(await audio.evaluate((a) => a.paused));
  await click('试听 配乐 B');
  await page.waitForFunction(() => document.querySelector('dialog audio')?.currentTime > 0.1);
  const old = await audio.elementHandle();
  await click('静音');
  assert.ok(await audio.evaluate((a) => a.muted));
  const seek = box.getByLabel('试听进度');
  await seek.press('End');
  await seek.press('Home');
  await click('试听 配乐 C');
  await page.waitForFunction(() => document.querySelector('dialog audio')?.currentTime > 0.1);
  assert.ok(await old.evaluate((a) => a.paused));
  assert.ok(await audio.evaluate((a) => a.muted));
  await seek.press('PageUp');
  await page.waitForFunction(() => document.querySelector('dialog audio').currentTime > 4);
  for (const [width, height] of [
    [1600, 1000],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await box.screenshot({ path: path.join(home, 'music-' + width + '.png') });
    assert.ok(await box.locator('aside').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  }
  await click('暂停试听');
  assert.ok(await audio.evaluate((a) => a.paused));
  await click('播放试听');
  const playing = await audio.elementHandle();
  await page.keyboard.press('Escape');
  await box.waitFor({ state: 'hidden' });
  assert.ok(await playing.evaluate((a) => a.paused));
  assert.equal(await page.evaluate(() => JSON.stringify(window.testEditor.film.music)), original);
  console.log('音乐试听、拖动、静音、切歌、关闭停止与工程隔离通过');
  assert.deepEqual(errors, []);
  console.log('选择入库、重载、动作预览与追加、舞台、挂接、收藏、改名、移除、Esc 通过');
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    const done = once(server, 'exit');
    server.kill();
    await done;
  }
}
