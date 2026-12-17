// 只在独立的临时工程库中运行，不读写用户的正式工程。
import { chromium } from 'playwright-core';
import { gpuFlag } from '../server/chrome.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { observeEditor, verifyPhysics } from './physics.mjs';
import { verifyTimeline } from './timeline.mjs';

const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa/p1';
fs.mkdirSync(root, { recursive: true });
const output = fs.mkdtempSync(path.join(root, 'chrome-'));
const cache = path.join(output, 'cache');
fs.mkdirSync(cache);
const port = process.env.MMD_TEST_PORT || '8877';
const base = 'http://127.0.0.1:' + port + '/';
const env = { ...process.env, PORT: port, MMD_HOME: output, TEMP: cache, TMP: cache };
const service = spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
let browser;
service.stderr.pipe(process.stderr);
try {
  await new Promise((resolve, reject) => {
    service.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('本地动画工作台已启动 ' + base.slice(0, -1))) resolve();
    });
    service.once('exit', () => reject(Error('无法启动独立测试服务，请检查构建与端口')));
  });
  browser = await chromium.launch({
    channel: 'chrome',
    env,
    headless: true,
    downloadsPath: output,
    args: [gpuFlag, '--mute-audio', '--disable-background-networking', '--disk-cache-dir=' + cache],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' });
  const errors = [],
    requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (r) => requests.push(r.url()));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? '双人练习' : undefined));
  page.setDefaultTimeout(20000);
  const click = (s) => page.locator(s).first().click();
  const button = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const shot = async (name) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(output, name + '.png') });
  };
  const stable = async (n) => {
    await page.waitForSelector('.studio-toast', { state: 'hidden' });
    await page.waitForFunction(
      (size) => document.querySelector('#engineStatus').dataset.instances === String(size),
      n
    );
    assert.equal(await page.locator('.gpu-fault').count(), 0);
  };
  await page.goto(base);
  await page.waitForSelector('#statusBanner.ok');
  await stable(1);
  const catalog = await (await page.request.get(base + 'api/catalog')).json();
  assert.ok(catalog.length >= 3);
  await shot('wide');
  await page.setViewportSize({ width: 1024, height: 768 });
  await shot('compact');
  for (const key of ['2', '3', '1']) {
    await page.keyboard.press(key);
    const view = ['front', 'ground', 'top'][Number(key) - 1];
    await page.waitForSelector('[data-view=' + view + '].active');
    await shot(view);
  }
  await page.keyboard.press('Tab');
  await page.waitForSelector('.panel-collapsed');
  await page.keyboard.press('Tab');
  await page.keyboard.press('h');
  await page.waitForSelector('.zen-mode');
  await page.keyboard.press('h');
  await page.keyboard.press('f');
  await page.waitForSelector('#faceWindow:visible');
  await shot('face');
  await page.keyboard.press('f');
  await click('#utilThemeBtn');
  await page.waitForSelector('html[data-theme=light]');
  await shot('light');
  await click('#utilThemeBtn');
  await click('#transportPlayBtn');
  await page.waitForFunction(() => Number(document.querySelector('#transportScrubber').value) > 0.1);
  await click('#transportPlayBtn');
  await click('[data-module=display]');
  await page.check('#physicsToggle');
  const seek = async (time) => {
    await page.locator('#transportScrubber').evaluate(async (el, value) => {
      el.value = value;
      el.dispatchEvent(new Event('input'));
      await new Promise(requestAnimationFrame);
    }, time);
    await page.waitForFunction(() => !document.querySelector('#shutterBtn').disabled, null, {
      polling: 'raf',
    });
    await page.mouse.move(512, 384);
    return page.locator('#viewport').screenshot({ animations: 'disabled' });
  };
  const first = await seek(0.5);
  assert.ok(!first.equals(await seek(2)));
  assert.ok(first.equals(await seek(0.5)), '单人回跳画面不一致');
  await click('#physicsToggle');
  await click('[data-module=model]');
  await button('场景');
  await page.selectOption('[aria-label=待加入角色]', { index: 2 });
  await button('加入场景');
  await stable(2);
  await click('[data-module=motion]');
  await click('.motion-item:nth-child(2)');
  await page.waitForFunction(
    () =>
      document.querySelector('#motionStatus').textContent === '正在播放' &&
      Number(document.querySelector('#transportDurTime').textContent.split(':')[1]) >= 5
  );
  await click('#transportPlayBtn');
  await click('[data-module=model]');
  await button('场景 2');
  const x = page.locator('[aria-label=位置X]');
  await x.fill('9');
  await x.press('Enter');
  await shot('duo-compact');
  await page.setViewportSize({ width: 1600, height: 1000 });
  await shot('duo');
  await click('#utilInfoBtn');
  await click('.project-menu .soft-gold');
  await page.waitForSelector('.project-row');
  await click('.project-menu [title="Ctrl+Z"]');
  assert.equal(await x.inputValue(), '11');
  await click('.project-menu [title="Ctrl+Y"]');
  assert.equal(await x.inputValue(), '9');
  await shot('project');
  await click('#utilInfoBtn');
  await button('锁定');
  assert.equal(await x.isDisabled(), true);
  await button('解锁');
  await button('隐藏');
  await button('显示');
  await button('复制');
  await stable(3);
  await button('删除');
  await stable(2);
  await click('.actor-list button:nth-child(2)');
  await click('[data-module=bone]');
  await click('#editBones');
  await page.fill('#boneFrame', '0');
  await page.fill('#boneX', '25');
  await click('#saveBoneFrame');
  await shot('bone');
  const download = page.waitForEvent('download');
  await click('#exportBoneMotion');
  await (await download).saveAs(path.join(output, 'pose.vmd'));
  await click('#editBones');
  await click('#utilInfoBtn');
  await click('.project-menu .soft-gold');
  await page.waitForFunction(() => document.querySelectorAll('.project-row').length === 2);
  const projects = await (await page.request.get(base + 'api/projects')).json();
  const id = projects.find((row) => row.kind === 'projects').id;
  const saved = await (await page.request.get(base + 'api/projects?id=' + id)).json();
  const actors = saved.project.actors;
  assert.equal(actors.length, 2);
  assert.notEqual(actors[0].motion.vmd, actors[1].motion.vmd);
  assert.equal(actors[1].position[0], 9);
  assert.equal(Object.values(actors[1].keys[0])[0][0], 25);
  await observeEditor(page);
  await page.reload();
  await page.waitForSelector('#statusBanner.ok');
  await click('#utilInfoBtn');
  await page.locator('.project-row').filter({ hasText: '工程 ·' }).first().click();
  await stable(2);
  await verifyPhysics(page, output);
  await verifyTimeline(page, output);
  await click('[data-module=model]');
  await button('场景 2');
  await click('.actor-list button:nth-child(2)');
  assert.equal(await x.inputValue(), '9');
  await x.fill('-3.5');
  await x.press('Enter');
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('#statusBanner.ok');
  await click('#utilInfoBtn');
  await page.locator('.project-row').filter({ hasText: '自动恢复' }).first().click();
  await stable(2);
  await button('场景 2');
  await click('.actor-list button:nth-child(2)');
  assert.equal(await x.inputValue(), '-3.5');
  const moved = structuredClone(saved.project);
  moved.id = crypto.randomUUID();
  moved.title = '迁移检查';
  moved.actors[0].asset.pmx = '旧目录/已迁移.pmx';
  const created = await page.request.post(base + 'api/projects', {
    headers: { Origin: new URL(base).origin },
    data: { project: moved, revision: null, session: crypto.randomUUID() },
  });
  assert.ok(created.ok());
  await click('#utilInfoBtn');
  await page.locator('.project-row').filter({ hasText: '迁移检查' }).first().click();
  await page.waitForSelector('.actor-controls .err');
  await page.selectOption('[aria-label=待加入角色]', actors[0].asset.pmx);
  await button('关联上方所选模型');
  await page.waitForSelector('.actor-controls .err', { state: 'hidden' });
  await stable(2);
  await click('#utilInfoBtn');
  await button('另存为');
  await page.waitForFunction(() =>
    document.querySelector('.project-menu [role=status]')?.textContent.includes('已保存')
  );
  await click('#utilInfoBtn');
  await button('角色库');
  const replacement = await page.evaluate(() => {
    const c = window.testEditor;
    return c.catalog.find(a => !c.project.actors.some(x => x.asset.character === a.character)).character;
  });
  await page.locator('#charSearch').fill(replacement);
  await page.locator('#packShelf .pk-card').filter({hasText: replacement}).first().click();
  await click('#packShelf .pk-member button');
  await button('替换当前演员');
  await page.waitForFunction(
    (name) => document.getElementById('topCharName').textContent !== name,
    actors[0].asset.character
  );
  await page.keyboard.press('Control+z');
  await page.waitForFunction(
    (name) => document.getElementById('topCharName').textContent === name,
    actors[0].asset.character
  );
  await stable(2);
  await page.locator('#vmdFileInput').setInputFiles(path.join(output, 'pose.vmd'));
  await page.waitForFunction(() => document.getElementById('transportMotionName').textContent === 'pose');
  await click('[data-module=morph]');
  await click('.morph-row-btn');
  await click('[data-module=display]');
  await click('#physicsToggle');
  const capture = page.waitForEvent('download');
  await click('#shutterBtn');
  await (await capture).saveAs(path.join(output, 'capture.png'));
  assert.equal(await page.textContent('#engineStatus'), 'Reze · WebGPU');
  assert.ok(requests.every((url) => !url.startsWith('http') || url.startsWith(base)));
  assert.ok(!requests.some((url) => url.includes('/classic/')));
  await page.goto(base + '?classic');
  await page.waitForSelector('#statusBanner.ok');
  assert.equal(await page.textContent('#engineStatus'), 'Three.js · WebGL');
  assert.ok(!requests.some((url) => url.includes('/classic/assets/reze-stage')));
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  await page.goto(base);
  await page.waitForSelector('.gpu-fault');
  await shot('fallback');
  await click('.gpu-fault a');
  await page.waitForSelector('#statusBanner.ok');
  assert.equal(await page.textContent('#engineStatus'), 'Three.js · WebGL');
  assert.equal(await page.locator('#rezeToggle').isDisabled(), true);
  await shot('classic');
  assert.deepEqual(errors, []);
  console.log('通过双尺寸、键盘、双演员、工程重开、备份恢复和兼容入口检查', output);
} finally {
  await browser?.close();
  if (service.exitCode === null && service.signalCode === null) {
    const exit = once(service, 'exit');
    service.kill();
    await exit;
  }
  console.log('测试输出', output);
}
