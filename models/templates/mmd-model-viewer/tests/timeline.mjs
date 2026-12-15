import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';

export async function verifyTimeline(page, output) {
  const tl = page.locator('.timeline');
  const paint = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    );
  const press = async (name) => {
    await tl.getByRole('button', { name, exact: true }).click();
    await paint();
  };
  const number = async (name, value) => {
    const el = tl.getByLabel(name, { exact: true });
    await el.fill(String(value));
    await el.press('Enter');
    await paint();
  };
  const ready = () =>
    page.waitForFunction(() => window.testEditor.canEdit && !document.querySelector('#shutterBtn').disabled);
  const frame = async (value) => {
    await number('帧', value);
    await ready();
    assert.equal(await page.evaluate(() => window.testEditor.frame), value);
  };
  const shot = async (name) => {
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(output, name + '.png') });
  };
  const keys = () => page.evaluate(() => window.testEditor.actor.keys);
  const rotation = () =>
    page.evaluate(() => {
      const i = window.testEditor.instance;
      const q = i.model.getBoneLocalRotation(i.skeleton.bones.findIndex((b) => b.name === '頭'));
      return [q.x, q.y, q.z, q.w];
    });
  const checkRotation = async (degrees) => {
    const v = await rotation();
    assert.ok(Math.abs(v[0] - Math.sin((degrees * Math.PI) / 360)) < 1e-5, JSON.stringify({ degrees, v }));
  };
  const open = async () => {
    await page.click('[data-module=motion]');
    await page.click('.tl-open');
    await tl.waitFor();
  };
  await open();
  assert.equal(await page.isVisible('.transport-bar'), false);
  await number('入点', 10);
  await number('出点', 100);
  await tl.getByLabel('片段素材').selectOption({ index: 1 });
  await press('＋ 添加片段');
  await page.waitForFunction(() => window.testEditor.actor.cuts?.length === 2);
  await number('过渡', 20);
  await number('入点', 5);
  await frame(80);
  const mix = await page.evaluate(() => window.testEditor.instance.model.blendEntries);
  assert.deepEqual(mix, [
    { name: 'motion', time: 3, weight: 0.5 },
    { name: 'motion-1', time: 0.5, weight: 0.5 },
  ]);
  await press('上一帧');
  await ready();
  assert.equal(await tl.getByLabel('帧', { exact: true }).inputValue(), '79');
  await press('下一帧');
  await ready();
  await press('放大时间轴');
  await tl.getByText('200%', { exact: true }).waitFor();
  // 标签先于布局更新。直接等可滚动区域到达目标宽度，避免按固定绘制次数猜测。
  await page.waitForFunction(() => {
    const el = document.querySelector('.timeline .tl-scroll');
    return el && el.clientWidth > 124 && Math.abs(el.scrollWidth - (2 * el.clientWidth - 124)) <= 1;
  });
  await press('缩小时间轴');
  await tl.getByText('100%', { exact: true }).waitFor();
  await page.waitForFunction(() => {
    const el = document.querySelector('.timeline .tl-scroll');
    return el && el.clientWidth > 124 && el.scrollWidth <= el.clientWidth + 1;
  });
  const bar = tl.locator('.tl-resize');
  const box = await bar.boundingBox();
  await page.mouse.move(box.x + 300, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y - 35, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(
    (y) => document.querySelector('.tl-resize').getBoundingClientRect().y < y - 20,
    box.y
  );
  await page.keyboard.press('h');
  await tl.waitFor({ state: 'hidden' });
  await page.keyboard.press('h');
  await tl.waitFor();
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.testEditor.playing && window.testEditor.frame > 81);
  await page.keyboard.press('Space');
  await frame(20);
  await page.click('[data-module=bone]');
  await page.click('#editBones');
  const bone = async (value) => {
    await page.fill('#boneX', String(value));
    await page.press('#boneX', 'Tab');
    await page.waitForFunction(() => window.testEditor.pending || window.testEditor.auto);
  };
  await bone(-10);
  assert.deepEqual(await keys(), {});
  await press('下一帧');
  const resolve = (label) => page.locator('.pending-keys').getByText(label, { exact: true }).click();
  await resolve('取消');
  await press('收起 ﹀');
  await page.waitForSelector('.transport-bar:visible');
  await open();
  assert.deepEqual(await page.evaluate(() => [window.testEditor.frame, window.testEditor.pending]), [
    20,
    true,
  ]);
  await press('下一帧');
  await resolve('放弃');
  await ready();
  assert.deepEqual(await keys(), {});
  await page.click('[data-module=bone]');
  await frame(20);
  await bone(-10);
  await press('下一帧');
  await resolve('记录');
  await ready();
  assert.deepEqual((await keys())[20]['頭'], [-10, 0, 0]);
  await frame(80);
  await bone(60);
  await tl.locator('header .tl-record').click();
  await frame(50);
  await checkRotation(25);
  await frame(20);
  await tl.getByLabel('出帧插值').selectOption('hold');
  await frame(50);
  await checkRotation(-10);
  // 经实际下载再交回 Reze 解析，保持插值应在区间末尾补键。
  async function exportKeys(name) {
    const download = page.waitForEvent('download');
    await page.click('#exportBoneMotion');
    const filename = path.join(output, name + '.vmd');
    await (await download).saveAs(filename);
    return page.evaluate(
      async (data) => {
        const m = window.testEditor.instance.model;
        await m.loadVmd('check', 'data:application/octet-stream;base64,' + data);
        return m
          .getClip('check')
          .boneTracks.get('頭')
          .map((k) => ({
            frame: k.frame,
            x: k.rotation.x,
            points: k.interpolation.rotation.flatMap((p) => [p.x, p.y]),
          }));
      },
      fs.readFileSync(filename, 'base64')
    );
  }
  const exported = await exportKeys('hold');
  assert.deepEqual(
    exported.map((k) => k.frame),
    [20, 79, 80]
  );
  for (const { frame: f, x } of exported)
    assert.ok(Math.abs(x - Math.sin(((f === 80 ? 60 : -10) * Math.PI) / 360)) < 1e-5);
  await frame(20);
  await tl.getByLabel('出帧插值').selectOption('bezier');
  const handle = await page.locator('.curve-editor circle').first().boundingBox();
  await page.mouse.move(handle.x + 6, handle.y + 6);
  await page.mouse.down();
  await page.mouse.move(handle.x + 36, handle.y - 66, { steps: 6 });
  await page.mouse.up();
  await paint();
  const curve = await page.evaluate(() => window.testEditor.actor.curves.keys[20]);
  assert.ok(Math.abs(curve[0] - 0.4) < 0.01 && Math.abs(curve[1] - 0.7) < 0.01);
  const curved = await exportKeys('curve');
  assert.deepEqual(
    curved.at(-1).points,
    curve.map((v) => Math.round(v * 127))
  );
  await shot('timeline-curve');
  await number('X1', 0);
  await number('Y1', 0);
  await number('X2', 100);
  await press('曲线手柄');
  await number('移至', 30);
  assert.ok((await keys())[30]);
  await press('撤销');
  await ready();
  assert.ok((await keys())[20]);
  await press('重做');
  await ready();
  assert.ok((await keys())[30]);
  await press('撤销');
  await ready();
  await frame(50);
  await checkRotation(25);
  const key = tl.locator('.tl-current .tl-key').first();
  const hit = await key.boundingBox();
  const width = await key.evaluate((el) => el.parentElement.clientWidth);
  await page.mouse.move(hit.x + hit.width / 2, hit.y + hit.height / 2);
  await page.mouse.down();
  await page.mouse.move(hit.x + hit.width / 2 + width / 30, hit.y + hit.height / 2, { steps: 6 });
  await page.mouse.up();
  await paint();
  assert.ok((await keys())[30]);
  await press('删除关键帧');
  assert.deepEqual(Object.keys(await keys()), ['80']);
  await press('撤销');
  await press('撤销');
  await ready();
  await frame(50);
  await checkRotation(25);
  await page.click('#editBones');
  await tl.locator('.tl-current .sub>button').nth(1).click();
  const row = page.locator('.morph-row-btn').first();
  await row.hover();
  await page.mouse.move(500, 320);
  assert.equal(await page.evaluate(() => window.testEditor.pending), false);
  await row.click();
  await tl.locator('header .tl-record').click();
  const expression = await page.evaluate(() => window.testEditor.instance.animation.selectedExpression);
  const value = () =>
    page.evaluate((name) => {
      const i = window.testEditor.instance;
      return i.model.getMorphWeights()[i.names.indexOf(name)];
    }, expression);
  await frame(110);
  await press('自动记录');
  const range = page.getByLabel('所选表情强度');
  const rect = await range.boundingBox();
  await page.mouse.move(rect.x + rect.width - 6, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + 1, rect.y + rect.height / 2, { steps: 10 });
  await page.mouse.up();
  await page.waitForFunction(() => window.testEditor.actor.expressions?.[110]);
  const expressions = () => page.evaluate(() => window.testEditor.actor.expressions);
  assert.equal((await expressions())[110][expression], 0);
  await press('撤销');
  await ready();
  assert.deepEqual(Object.keys(await expressions()), ['50']);
  await press('重做');
  await ready();
  await press('自动记录');
  await frame(80);
  assert.ok(Math.abs((await value()) - 0.5) < 1e-5);
  await press('片段');
  await tl.getByLabel('选中片段').selectOption('1');
  await frame(80);
  await page.click('[data-module=motion]');
  if (await page.isVisible('#faceWindow')) await page.click('#quickFaceBtn');
  await page.mouse.move(650, 490);
  for (const [width, height, label] of [
    [1600, 1000, 'wide'],
    [1024, 768, 'compact'],
  ]) {
    await page.setViewportSize({ width, height });
    await shot('timeline-' + label);
    for (const s of ['header', 'footer'])
      assert.ok(await tl.locator(s).evaluate((el) => el.scrollWidth <= el.clientWidth), s + ' 控件被裁切');
    await page.click('#utilThemeBtn');
    await shot('timeline-light-' + label);
    await page.click('#utilThemeBtn');
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  for (const key of ['2', '3', '1', 'r']) {
    await page.keyboard.press(key);
    await shot('timeline-view-' + key);
  }
  await press('删除片段');
  await ready();
  assert.equal(await tl.locator('.tl-current .tl-clip').count(), 1);
  await press('撤销');
  await ready();
  await frame(80);
  assert.equal(await tl.locator('.tl-current .tl-clip').count(), 2);
  await page.click('[data-module=display]');
  await page.check('#physicsToggle');
  await page.waitForFunction(() => window.testEditor.stage.replay.tick === 320);
  const pose = () =>
    page.evaluate(() =>
      Array.from(window.testEditor.stage.items.values(), (i) => ({
        matrices: i.model.getWorldMatrices().flatMap((m) => Array.from(m.values)),
        weights: Array.from(i.model.getEffectiveMorphWeights()),
        mix: i.model.blendEntries,
      }))
    );
  const before = await pose();
  await frame(120);
  await frame(80);
  assert.deepEqual(await pose(), before);
  await page.uncheck('#physicsToggle');
  await page.waitForFunction(() => !window.testEditor.stage.engine.getPhysicsEnabled());
  await page.keyboard.press('Control+s');
  await page.waitForFunction(() => !window.testEditor.dirty && window.testEditor.canEdit);
  const actor = await page.evaluate(() => window.testEditor.actor);
  await page.reload();
  await page.waitForSelector('#statusBanner.ok');
  await page.click('#utilInfoBtn');
  await page.locator('.project-row').filter({ hasText: '工程 ·' }).first().click();
  await page.waitForFunction(() => window.testEditor.canEdit && window.testEditor.stage.items.size === 2);
  assert.deepEqual(await page.evaluate(() => window.testEditor.actor), actor);
  await open();
  await frame(80);
  await checkRotation(60);
  assert.ok(Math.abs((await value()) - 0.5) < 1e-5);
  await press('收起 ﹀');
  fs.writeFileSync(
    path.join(output, 'timeline.json'),
    JSON.stringify(
      { mix, expression, exported, curve, curved, bones: before.map((i) => i.matrices.length / 16), actor },
      null,
      2
    )
  );
}
