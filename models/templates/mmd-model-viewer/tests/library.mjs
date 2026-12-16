import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import path from 'node:path';
const home = process.env.MMD_TEST_HOME;
assert.ok(home && /^[D-Z]:[\\/]/i.test(home));
const origin = 'http://127.0.0.1:8873/';
const b = await chromium.launch({ channel: 'chrome', args: ['--force-high-performance-gpu'] });
try {
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const status = async () => (await p.request.get(origin + 'api/aplaybox/status')).json();
  const initial = await status();
  assert.equal(path.resolve(initial.root), path.resolve(home, 'test', '模之屋'));
  assert.equal(initial.tasks.length, 0);
  await p.goto(origin);
  await p.waitForFunction(
    () => !document.body.innerText.includes('正在同步场景') && document.body.innerText.includes('艾尔妲')
  );
  const btn = (name) => p.getByRole('button', { name, exact: true });
  await btn('在线模型库').click({ timeout: 5000 });
  const dialog = p.getByRole('dialog', { name: '在线模型库' });
  const pick = (name) => dialog.getByRole('button', { name, exact: true }).click();
  const cards = dialog.locator('[data-work]');
  for (const game of ['绝区零', '崩铁', '鸣潮', '原神']) {
    await pick(game);
    await dialog
      .getByTitle({ 绝区零: '蕾米埃尔', 崩铁: '布洛妮娅', 鸣潮: '秧秧·玄翎', 原神: '基尼奇' }[game], {
        exact: true,
      })
      .first()
      .waitFor();
  }
  await dialog.getByLabel('模型来源').selectOption('活动直链');
  await dialog.getByTitle('基尼奇', { exact: true }).click();
  await dialog.getByText('活动原页 ↗', { exact: true }).waitFor();
  await dialog.getByLabel('模型来源').selectOption('模之屋');
  await dialog.getByPlaceholder(/粘贴/).fill('基尼奇');
  await p.keyboard.press('Enter');
  await dialog
    .getByTitle(/【原神】基尼奇/)
    .first()
    .waitFor();
  await dialog.getByPlaceholder(/粘贴/).fill('');
  await p.keyboard.press('Enter');
  await pick('下一页');
  await dialog.getByText(/第 2 页/).waitFor();
  await dialog.getByLabel('模型来源').selectOption('全部');
  await dialog.getByTitle('基尼奇', { exact: true }).click();
  await cards.first().click();
  await dialog.getByText('配布规则', { exact: true }).waitFor();
  await p.waitForFunction(
    () => [...document.querySelectorAll('dialog img')].filter((x) => x.naturalWidth).length >= 10
  );
  for (const [width, height] of [
    [1600, 1000],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(500);
    assert.ok(
      await dialog.evaluate(
        (d) => d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().bottom <= innerHeight
      )
    );
    await p.screenshot({ path: path.join(home, 'gallery' + width + '.png') });
  }
  await pick('下载任务');
  if (!(await status()).paused) await pick('暂停队列');
  await dialog.getByText('继续队列', { exact: true }).waitFor();
  assert.equal((await status()).paused, true);
  await pick('模之屋');
  await pick('模型');
  await cards.first().click();
  await pick('加入下载队列');
  await dialog.getByText('等待下载', { exact: true }).waitFor();
  const task = (await status()).tasks[0];
  assert.equal(task.state, 'queued');
  await pick('取消');
  await pick('移除');
  await pick('模之屋');
  await pick('动作');
  await cards.first().click();
  await dialog.getByText('配布规则', { exact: true }).waitFor();
  await pick('作者');
  await dialog.locator('[data-author]').first().click();
  await cards.first().waitFor();
  const pending = new Promise((resolve) =>
    p.route('**/api/aplaybox/lookup?*', (route) => resolve(route), { times: 1 })
  );
  await cards.first().click();
  const held = await pending;
  await dialog.getByRole('button', { name: /全部作品/ }).click();
  await held.abort();
  assert.ok(await btn('连接 Chrome').isEnabled(), '切回全部作品后应解除详情等待');
  await dialog.getByPlaceholder(/粘贴/).fill(task.url);
  await p.keyboard.press('Enter');
  await dialog.getByText('配布规则', { exact: true }).waitFor();
  await p.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('通过：双尺寸画廊、规则、暂停入队、取消移除、动作、作者、链接与退出');
} finally {
  await b.close();
}
