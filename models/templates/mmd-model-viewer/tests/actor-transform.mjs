import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { observeEditor } from './physics.mjs';
import { gpuFlag } from '../server/chrome.mjs';

const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa/actor-tool';
fs.mkdirSync(root, { recursive: true });
const dir = fs.mkdtempSync(path.join(root, 'actor-'));
const env = { ...process.env, MMD_HOME: dir, TEMP: dir, TMP: dir, PORT: '8896' };
const server = spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
let browser;
try {
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => {
      if (String(d).includes('工作台已启动')) resolve();
    });
    server.once('exit', () => reject(Error('测试服务未启动')));
  });
  browser = await chromium.launch({
    channel: 'chrome',
    env,
    args: [gpuFlag, '--mute-audio', '--disk-cache-dir=' + dir + '/cache'],
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await observeEditor(p);
  await p.goto('http://127.0.0.1:8896/');
  await p.waitForFunction(() => window.testEditor?.canEdit);
  await p.evaluate(async () => {
    const c = window.testEditor;
    c.update({ position: [-5, 0, 0] }, '左侧');
    await c.choose(c.actor.asset, true);
    c.update({ position: [5, 0, 0] }, '右侧');
    c.stage.camera.frame([...c.stage.items.values()]);
  });
  await p.waitForTimeout(500);
  const state = () =>
    p.evaluate(() => {
      const c = window.testEditor,
        e = c.stage.engine;
      return {
        index: c.project.actors.indexOf(c.actor),
        actors: c.project.actors.map((a) => [...a.position, ...a.rotation, a.scale]),
        angle: e.getCameraAlpha(),
      };
    });
  const point = () =>
    p.evaluate(() => {
      const c = window.testEditor,
        a = c.project.actors[0],
        i = c.stage.items.get(a.id);
      const { x, y } = c.stage.engine.worldToScreen({
        x: a.position[0],
        y: a.position[1] + i.height * a.scale * 0.56,
        z: a.position[2],
      });
      const r = c.stage.canvas.getBoundingClientRect();
      return [r.left + x, r.top + y];
    });
  const drag = async (dx, dy, start) => {
    const [x, y] = start ?? (await point());
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 5 });
    await p.mouse.up();
  };

  const initial = await state();
  assert.equal(initial.index, 1);
  await p.mouse.click(...(await point()));
  assert.equal((await state()).index, 0, '点击左侧模型应切换演员');
  const actorRows = () => p.evaluate(() => window.testEditor.project.actors);
  const before = await actorRows();
  const pmx = '/models/' + before[0].asset.pmx.split('/').map(encodeURIComponent).join('/');
  const bytes = async () => {
    const response = await p.request.get('http://127.0.0.1:8896' + pmx);
    assert.ok(response.ok());
    return response.body();
  };
  const original = await bytes();
  const undo = async () => {
    await p.keyboard.press('Control+z');
    await p.waitForFunction(() => window.testEditor.canEdit);
    assert.deepEqual((await state()).actors, initial.actors);
  };
  const duplicate = async (index) => {
    const rows = await actorRows();
    await p.keyboard.down('Control');
    await p.keyboard.down('d');
    await p.waitForFunction(() => window.testEditor.canEdit);
    await p.keyboard.down('d');
    await p.keyboard.up('d');
    await p.keyboard.up('Control');
    await p.waitForFunction(() => window.testEditor.canEdit);
    const after = await actorRows();
    assert.equal(after.length, rows.length + 1, 'Ctrl+D 只增加一位演员');
    assert.deepEqual(after.slice(0, -1), rows);
    const copy = after.at(-1);
    assert.equal((await state()).index, rows.length);
    assert.ok(rows.every((a) => a.id !== copy.id && Math.abs(a.position[0] - copy.position[0]) >= 10));
    assert.deepEqual(copy.asset, rows[index].asset);
    assert.deepEqual(copy.position.slice(1), rows[index].position.slice(1));
    assert.deepEqual(copy.rotation, rows[index].rotation);
    assert.equal(await p.evaluate(() => window.testEditor.stage.items.size), after.length);
    return after;
  };
  const three = await duplicate(0);
  for (const [width, height] of [
    [1366, 850],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(350);
    await p.evaluate(() => {
      document.querySelector('#topCharName').textContent = '角色 A';
      document.querySelectorAll('.pk-copy b').forEach((el, i) => (el.textContent = '角色包 ' + (i + 1)));
    });
    await p.screenshot({ path: path.join(dir, 'copy-' + width + '.png') });
  }
  await p.setViewportSize({ width: 1366, height: 850 });
  await duplicate(2);
  await p.keyboard.press('Control+z');
  await p.waitForFunction(() => window.testEditor.canEdit);
  assert.deepEqual(await actorRows(), three);
  await undo();
  assert.deepEqual(await actorRows(), before);
  await p.mouse.click(...(await point()));
  const removeAndRestore = async (index) => {
    await p.keyboard.down('Delete');
    await p.waitForFunction(() => window.testEditor.canEdit);
    await p.keyboard.down('Delete');
    await p.keyboard.up('Delete');
    assert.deepEqual(
      (await actorRows()).map((a) => a.id),
      [before[1 - index].id],
      '只删除选中的演员',
    );
    assert.equal(await p.evaluate(() => window.testEditor.stage.items.size), 1);
    assert.ok(original.equals(await bytes()), '本地 PMX 内容保持不变');
    await undo();
    assert.deepEqual(await actorRows(), before);
    assert.equal(await p.evaluate(() => window.testEditor.stage.items.size), 2);
  };
  await p.keyboard.press('Escape');
  await p.keyboard.press('Delete');
  assert.deepEqual(await actorRows(), before, '取消选择后不能删除');
  await p.mouse.click(...(await point()));
  await removeAndRestore(0);
  await p.evaluate(() => window.testEditor.openPanel('scene'));
  await p.locator('[data-actor-id]').nth(1).click();
  const listCopy = await duplicate(1);
  await p.waitForFunction(
    () => document.activeElement.dataset.actorId === window.testEditor.selected,
    undefined,
    { timeout: 1600 },
  );
  await duplicate(2);
  for (const key of ['Control+z', 'Control+y', 'Control+z']) {
    await p.keyboard.press(key);
    await p.waitForFunction(() => window.testEditor.canEdit);
    assert.equal((await actorRows()).length, key === 'Control+y' ? 4 : 3);
  }
  assert.deepEqual(await actorRows(), listCopy);
  await undo();
  await p.locator('[data-actor-id]').nth(1).click();
  await removeAndRestore(1);
  await p.evaluate(() => window.testEditor.openPanel('model'));
  await p.mouse.click(...(await point()));
  await p.keyboard.press('w');
  await drag(60, -15);
  const moved = await state();
  assert.ok(moved.actors[0][0] > -5 && moved.actors[0][2] > 0 && moved.actors[0][1] === 0);
  assert.equal(moved.angle, initial.angle);
  assert.deepEqual(moved.actors[1], initial.actors[1]);
  await undo();
  await p.keyboard.down('Shift');
  await drag(60, -15);
  await p.keyboard.up('Shift');
  assert.ok(Math.abs(((await state()).actors[0][0] + 5) / (moved.actors[0][0] + 5) - 0.1) < 0.01);
  await undo();
  for (const [key, index] of [
    ['e', 4],
    ['r', 6],
  ]) {
    await p.keyboard.press(key);
    await drag(55, 0);
    assert.notEqual((await state()).actors[0][index], initial.actors[0][index]);
    await undo();
  }
  await p.keyboard.press('w');
  const hud = p.locator('#actorTransform');
  await hud.waitFor({ state: 'visible' });
  const grip = await hud.locator('circle').nth(1).boundingBox();
  await drag(0, -35, [grip.x + grip.width / 2, grip.y + grip.height / 2]);
  const lifted = (await state()).actors[0];
  assert.ok(lifted[1] > 0 && lifted[0] === -5 && lifted[2] === 0);
  await undo();
  const [x, y] = await point();
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + 60, y);
  await p.keyboard.press('Escape');
  await p.mouse.up();
  assert.deepEqual((await state()).actors, initial.actors);
  for (const [width, height] of [
    [1366, 850],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(400);
    const rect = await hud.boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height < height);
    await p.evaluate(() => {
      document.querySelector('#topCharName').textContent = '角色 A';
      document.querySelectorAll('.pk-copy b').forEach((el, i) => (el.textContent = '角色包 ' + (i + 1)));
    });
    await p.screenshot({ path: path.join(dir, width + '.png') });
  }
  await drag(65, 0, [720, 145]);
  await p.waitForTimeout(300);
  assert.notEqual((await state()).angle, initial.angle);
  assert.deepEqual((await state()).actors, initial.actors);
  // 直接拖动中心手柄，在侧视和鸟瞰下分别校验世界方向。
  for (const [alpha, beta, dx, dy, sign] of [
    [Math.PI / 2, Math.PI / 2, 30, 0, 1],
    [Math.PI, 0.001, 0, 30, -1],
  ]) {
    await p.evaluate(
      ([a, b]) => {
        const c = window.testEditor;
        c.stage.engine.setCameraAlpha(a);
        c.stage.engine.setCameraBeta(b);
      },
      [alpha, beta],
    );
    await p.keyboard.press('w');
    await p.waitForTimeout(250);
    const rect = await hud.boundingBox();
    await drag(dx, dy, [rect.x + 90, rect.y + 90]);
    assert.ok((await state()).actors[0][2] * sign > 0, '镜头变化后需按屏幕方向移动');
    await undo();
  }
  await p.evaluate(() => {
    const c = window.testEditor;
    c.stage.camera.frame([...c.stage.items.values()]);
    c.select(c.project.actors[1].id);
    c.update({ visible: false, position: [-5, 0, -1] }, '隐藏前方人物');
  });
  await p.waitForTimeout(200);
  await p.mouse.click(...(await point()));
  assert.equal((await state()).index, 0, '隐藏演员不可拦截拾取');
  await p.evaluate(() => window.testEditor.update({ locked: true }, '锁定'));
  const locked = await state();
  await p.keyboard.press('Delete');
  await drag(50, 20);
  assert.deepEqual(await state(), locked);
  await p.locator('#charSearch').fill('w');
  await p.keyboard.press('r');
  assert.equal(await p.inputValue('#charSearch'), 'wr');
  await p.evaluate(() => window.testEditor.update({ locked: false }, '解锁'));
  await p.keyboard.press('Home');
  await p.keyboard.press('Delete');
  await p.keyboard.press('Control+d');
  assert.equal(await p.inputValue('#charSearch'), 'r');
  assert.equal((await actorRows()).length, 2);
  await p.evaluate(() => window.testEditor.openPanel('scene'));
  const space = p.locator('#view-scene .space-tools');
  await space.locator('summary').click();
  await space.getByRole('button', { name: '手提灯', exact: true }).click();
  await space.locator('[data-kind=prop][data-object-id]').click();
  await p.keyboard.press('Delete');
  await p.waitForFunction(() => window.testEditor.canEdit);
  await p.keyboard.press('Control+d');
  await p.waitForFunction(() => window.testEditor.canEdit);
  assert.equal((await actorRows()).length, 2, '选中道具不能增删演员');
  assert.deepEqual(errors, []);
  console.log(
    '双人拾取、Ctrl+D 连续复制与逐次撤销、Delete 移除与恢复、模型文件校验、地面移动、精调、旋转、缩放、单步撤销和空白镜头通过',
    dir,
  );
} finally {
  await browser?.close();
  server.kill();
}
