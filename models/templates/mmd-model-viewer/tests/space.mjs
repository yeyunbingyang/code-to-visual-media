// 只在独立的临时工程库中运行，不读写用户的正式工程。
import { chromium } from 'playwright-core';
import { gpuFlag } from '../server/chrome.mjs';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { unzipSync, zipSync } from 'fflate';
import { CylinderGeometry } from 'three';
import { observeEditor } from './physics.mjs';

const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa/p2';
fs.mkdirSync(root, { recursive: true });
const output = fs.mkdtempSync(path.join(root, 'space-'));
const cache = path.join(output, 'cache');
fs.mkdirSync(cache);
const port = process.env.MMD_TEST_PORT || '8893';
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
    args: [gpuFlag, '--disable-background-networking', '--disk-cache-dir=' + cache],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' });
  const errors = [],
    requests = [];
  page.on('pageerror', (error) => console.error(error.message) || errors.push(error.message));
  page.on('request', (r) => requests.push(r.url()));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? '双人影棚' : undefined));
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

  console.log('工作区', output);
  await observeEditor(page);
  page.on('response', async (res) => {
    if (res.status() >= 400) console.error(res.url(), (await res.text()).slice(0, 200));
  });
  await page.goto(base);
  await page.waitForSelector('#statusBanner.ok');
  await stable(1);
  const edit = (fn) => page.evaluate(fn);
  const wait = (fn) => page.waitForFunction(fn);
  const field = (label) => page.locator('[aria-label="' + label + '"]');
  await wait(() => window.testEditor?.canEdit);

  await edit(async () => {
    const c = window.testEditor;
    await c.motion(c.motions[0]);
    c.playing = false;
    c.seek(0);
    c.openPanel('scene');
  });
  const space = page.locator('#view-scene .space-tools');
  // 标准包回读会重建 ID 和名称。每次从当前工程获取目标，显式检查选择状态。
  const chooseObject = async (kind, id) => {
    const ids = await page.evaluate(
      (type) => window.testEditor.project.objects.filter((o) => o.kind === type).map((o) => o.id),
      kind
    );
    if (!id) assert.equal(ids.length, 1, '多个同类物件时必须指定目标 ID');
    const target = id ?? ids[0];
    assert.ok(ids.includes(target));
    const row = space.locator('[data-kind="' + kind + '"][data-object-id="' + target + '"]');
    await row.click();
    await space.locator('[data-object-id="' + target + '"][aria-pressed=true]').waitFor();
    return target;
  };
  const action = (label) => space.getByRole('button', { name: label, exact: true }).click();
  await space.locator('summary').click();
  await action('金环回廊');
  await stable(2);
  await action('手提灯');
  await stable(3);
  const original = await chooseObject('prop');
  await field('道具挂接').selectOption({ index: 1 });
  const hand = await field('道具挂接骨骼').inputValue();
  console.log('挂点', hand);
  assert.match(hand, /右手/);
  await action('复制');
  await stable(4);
  const copy = await space.locator('[data-kind=prop][aria-pressed=true]').getAttribute('data-object-id');
  assert.ok(copy && copy !== original);
  await action('隐藏');
  await action('锁定');
  assert.ok(await space.getByRole('button', { name: '删除' }).isDisabled());
  await action('解锁');
  await action('删除');
  await stable(3);
  await edit(() => window.testEditor.undo());
  await stable(4);
  await edit(() => window.testEditor.undo(true));
  await stable(3);
  await edit(() =>
    window.testEditor.update({ position: [1, 0, -1], rotation: [0, 12, 0], scale: 1.07 }, '移动演员')
  );
  const sample = async (f) => {
    await page.evaluate((v) => window.testEditor.seek(v), f);
    await page.waitForTimeout(350);
    return edit(() => {
      const c = window.testEditor,
        s = c.stage,
        prop = c.project.objects.find((o) => o.kind === 'prop'),
        i = s.objects.get(prop.id);
      const mat = s.engine.modelInstances.get(i.key).parent.rootMatrix;
      const v = s.point(prop.attach);
      return { v, delta: Math.hypot(...v.map((x, i) => x - mat[i + 12])) };
    });
  };
  const a = await sample(0),
    b = await sample(12),
    back = await sample(0);
  console.log('骨骼世界位置与挂接误差', a, b, back);
  assert.ok(Math.max(a.delta, b.delta, back.delta) < 0.0001);
  assert.deepEqual(a, back);
  assert.notDeepEqual(a.v, b.v);
  await chooseObject('prop', original);
  await field('物件旋转Z').fill('-70');
  await field('物件旋转Z').press('Enter');
  await space.getByLabel('物件缩放').fill('1.25');
  await space.getByLabel('物件缩放').press('Enter');
  assert.deepEqual(
    await edit(() => {
      const c = window.testEditor,
        o = c.project.objects.find((x) => x.kind === 'prop');
      return [o.rotation[2], c.stage.objects.get(o.id).model.scale];
    }),
    [-70, 1.25]
  );
  await edit(() => {
    const c = window.testEditor;
    c.update({ position: [0, 0, 0], rotation: [0, 0, 0], scale: 1 }, '归位');
  });
  await space.locator('summary').focus();
  await page.keyboard.press('Enter');
  for (const key of ['2', '3', '1']) {
    await page.keyboard.press(key);
    const view = ['front', 'ground', 'top'][+key - 1];
    await page.waitForSelector('[data-view=' + view + '].active');
    await page.waitForTimeout(500);
    await shot(view);
  }
  await click('#quickSnapBtn');
  const record = async () => {
    await button('采用当前视角');
    await button('◆ 记录机位');
  };
  await record();
  await button('在此切至全景');
  await edit(() => {
    const c = window.testEditor,
      e = c.stage.engine;
    c.configure({ seconds: 2, size: 720 });
    c.seek(60);
    e.setCameraDistance(e.getCameraOrbit().distance * 0.72);
    e.setCameraAlpha(e.getCameraOrbit().alpha + 0.52);
  });
  await record();
  const motion = page.locator('.film-panel .space-tools');
  await motion.locator('summary').click();
  await field('视场角').focus();
  await page.keyboard.press('ArrowRight');
  await button('记录运镜键');
  const report = await edit(() => {
    const c = window.testEditor,
      s = c.stage.studio,
      t = c.film.moves['全景'];
    const angles = [24, 30, 60].map((fps) => s.sample(fps / 2 / fps).rotation.y);
    const sub = s.sample(1 / 60);
    if (sub.distance === s.sample(0).distance || sub.distance === s.sample(1 / 30).distance)
      throw Error('半帧未插值');
    const mid = s.sample(1);
    return {
      angles,
      distance: mid.distance,
      expected: -(t[0].distance + t[60].distance) / 2,
      fov: mid.fov,
      deltaFov: t[60].fov - t[0].fov,
    };
  });
  console.log('运镜中点', report);
  assert.ok(
    Math.abs(report.expected - report.distance) < 0.002 &&
      report.deltaFov !== 0 &&
      new Set(report.angles).size === 1
  );
  await edit(() => window.testEditor.seek(0));
  await field('机位跟随').selectOption({ index: 1 });
  await field('机位跟随骨骼').selectOption(hand);
  await motion.locator('input[type=checkbox]').check();
  await button('预览成片机位');
  await sample(12);
  const delta = await edit(() => {
    const c = window.testEditor,
      s = c.stage,
      t = s.studio.sample(c.time).target,
      r = c.film.follow['全景'];
    const p = s.point(r),
      base = c.film.moves['全景'][0].target;
    return Math.hypot(...p.map((x, i) => x - r.origin[i] + base[i] - [t.x, t.y, t.z][i]));
  });
  console.log('跟随误差', delta);
  assert.ok(delta < 0.001);
  await shot('guides');
  const followDownload = page.waitForEvent('download');
  await button('导出合成 VMD');
  const followFile = path.join(output, 'follow.vmd');
  await (await followDownload).saveAs(followFile);
  const bytes = fs.readFileSync(followFile);
  assert.equal(bytes.readUInt32LE(58), 61);
  const target = await edit(() => {
    const c = window.testEditor;
    return c.stage.studio.sample(c.time).target.x;
  });
  assert.ok(Math.abs(bytes.readFloatLE(62 + 12 * 61 + 8) - target) < 1e-4);
  await motion.locator('input[type=checkbox]').uncheck();
  await edit(() => window.testEditor.seek(0));
  await field('机位跟随').selectOption({ index: 0 });
  await button('返回观察');
  await edit(() => {
    const c = window.testEditor;
    c.openPanel('scene');
    c.photography = true;
    c.change();
  });
  const left = space;
  await left.evaluate((el) => (el.open = true));
  await chooseObject('prop', original);
  await left.locator('summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await motion.locator('summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await button('预览成片机位');
  for (const [width, height, tag] of [
    [1600, 1000, 'wide'],
    [1024, 768, 'compact'],
  ]) {
    await page.setViewportSize({ width, height });
    await shot(tag);
    const widths = await edit(() =>
      [document.documentElement, ...document.querySelectorAll('.space-tools,.space-tools *')]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
        .map((el) => [el.tagName, el.className, el.scrollWidth, el.clientWidth])
    );
    console.log('宽度检查', tag, widths);
    assert.equal(widths.length, 0);
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  const download = async (name, file) => {
    const task = page.waitForEvent('download', { timeout: 45000 });
    await button(name);
    const dest = path.join(output, file);
    await (await task).saveAs(dest);
    return dest;
  };
  const vmd = await download('导出合成 VMD', 'move.vmd');
  await field('导入镜头 VMD').setInputFiles(vmd);
  await wait(() => window.testEditor.film.moves['全景'][0].interpolation?.length === 24);
  await button('输出');
  const render = async (label) => {
    const previous = await page.locator('.film-result').allTextContents();
    await button(label);
    const result = await page.waitForFunction(
      (old) => {
        const text = document.querySelector('.film-result')?.textContent;
        return text && text !== old && text;
      },
      previous[0],
      { timeout: 90000 }
    );
    const value = await result.jsonValue();
    assert.match(value, /^已保存至 /);
    return value.slice(5);
  };
  await edit(() => {
    const c = window.testEditor;
    c.configure({ fps: 60 });
    c.seek(30);
  });
  const still = path.join(await render('成片抓拍'), 'frame-000000.png');
  const movie = await render('导出 MP4');
  // 先统一到 RGB，再按同一权重缩图转灰度，避免直接拿视频的 Y 通道比较 PNG。
  const decode = (file) =>
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-i',
      file,
      '-vf',
      'format=rgb24,scale=96:54',
      '-pix_fmt',
      'gray',
      '-f',
      'rawvideo',
      'pipe:1',
    ]);
  const frames = decode(movie),
    png = decode(still);
  assert.equal(frames.length, 120 * png.length);
  const diff = (n) =>
    png.reduce((sum, x, i) => sum + Math.abs(x - frames[n * png.length + i]), 0) / png.length;
  console.log('60 fps 成片与中点抓拍的灰度差', [diff(0), diff(60), diff(119)]);
  const differences = Array.from({ length: 120 }, (_, i) => diff(i));
  assert.equal(differences.indexOf(Math.min(...differences)), 60);
  assert.ok(diff(60) < 3);
  await button('关闭摄影面板');
  await click('#utilInfoBtn');
  const pkg = await download('导出迁移包', 'space.zip');
  const files = unzipSync(fs.readFileSync(pkg));
  const migrate = async (file) => {
    const id = await edit(() => window.testEditor.project.id);
    await field('导入 Reze').setInputFiles(file);
    await page.waitForFunction((old) => window.testEditor.project.id !== old || window.testEditor.error, id, {
      timeout: 50000,
    });
    await stable(3);
    const data = await edit(() => {
      const c = window.testEditor;
      const prop = c.project.objects.find((o) => o.kind === 'prop');
      return [
        c.error,
        prop.attach.model === c.actor.id,
        prop.attach.bone,
        prop.scale,
        prop.rotation[2],
        Object.keys(c.film.moves['全景']).length,
        c.missing.size,
      ];
    });
    console.log('迁移', data);
    assert.deepEqual(data, ['', true, hand, 1.25, -70, 2, 0]);
  };
  await migrate(pkg);
  delete files['mmd-studio.json'];
  const standard = path.join(output, 'standard.zip');
  fs.writeFileSync(standard, zipSync(files, { level: 0 }));
  await migrate(standard);
  if (process.env.MMD_SPACE_UPSTREAM) await migrate(process.env.MMD_SPACE_UPSTREAM);
  await button('关闭工程菜单');
  await edit(() => window.testEditor.openPanel('scene'));
  await left.evaluate((el) => (el.open = true));
  await chooseObject('stage');
  const glb = fixture();
  await field('重新关联素材').setInputFiles({ name: '圆台.glb', mimeType: 'model/gltf-binary', buffer: glb });
  await wait(() => window.testEditor.project.objects.find((o) => o.kind === 'stage').name === '圆台');
  await stable(3);
  await shot('glb');
  const data = await edit(() => {
    const s = window.testEditor.stage,
      o = s.objects.get(window.testEditor.project.objects.find((v) => v.kind === 'stage').id);
    return [
      o.texturePaths.length,
      o.missingTextures.length,
      Math.round(o.height * 100) / 100,
      s.engine.hasStage(),
    ];
  });
  console.log('GLB', data);
  assert.deepEqual(data, [1, 0, 2.5, true]);
  await action('隐藏');
  assert.equal(await edit(() => window.testEditor.stage.engine.hasStage()), false);
  await action('显示');
  await edit(async () => {
    const c = window.testEditor;
    await c.apply(
      { ...c.project, actors: [], objects: c.project.objects.filter((o) => o.kind === 'stage') },
      '空舞台'
    );
  });
  await stable(1);
  await click('#utilInfoBtn');
  await download('导出迁移包', 'empty-stage.zip');
  await button('关闭工程菜单');
  await edit(async () => {
    const c = window.testEditor;
    const o = c.project.objects.find((v) => v.kind === 'stage');
    await c.apply(
      { ...c.project, objects: [{ ...o, asset: { ...o.asset, hash: '0'.repeat(64) } }] },
      '',
      undefined,
      'open'
    );
  });
  assert.ok(await edit(() => window.testEditor.missing.size === 1));
  assert.deepEqual(errors, []);
  assert.ok(requests.every((url) => !url.startsWith('http') || url.startsWith(base)));
  console.log('Chrome', browser.version(), '空间与运镜通过');
} finally {
  await browser?.close();
  if (service.exitCode === null && service.signalCode === null) {
    const exit = once(service, 'exit');
    service.kill();
    await exit;
  }
  console.log('测试输出', output);
}

function fixture() {
  const g = new CylinderGeometry(1.7, 2, 0.2, 48).toNonIndexed();
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1fYAAAAASUVORK5CYII=',
    'base64'
  );
  const parts = [
    Buffer.from(g.attributes.position.array.buffer),
    Buffer.from(g.attributes.uv.array.buffer),
    png,
  ];
  const data = Buffer.concat(parts);
  const bin = Buffer.alloc(Math.ceil(data.length / 4) * 4);
  data.copy(bin);
  const doc = {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0] }],
    nodes: [{ translation: [0, -0.1, 0], mesh: 0 }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: parts.map((b, i) => ({
      buffer: 0,
      byteOffset: parts.slice(0, i).reduce((n, v) => n + v.length, 0),
      byteLength: b.length,
    })),
    accessors: ['VEC3', 'VEC2'].map((type, i) => ({
      bufferView: i,
      componentType: 5126,
      count: g.attributes.position.count,
      type,
    })),
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
    materials: [
      { pbrMetallicRoughness: { baseColorFactor: [0.2, 0.35, 0.62, 1], baseColorTexture: { index: 0 } } },
    ],
    textures: [{ source: 0 }],
    images: [{ bufferView: 2, mimeType: 'image/png' }],
  };
  const str = JSON.stringify(doc);
  const json = Buffer.from(str.padEnd(Math.ceil(str.length / 4) * 4, ' '));
  const out = Buffer.alloc(28 + bin.length + json.length);
  [0x46546c67, 2, out.length, json.length, 0x4e4f534a].forEach((v, i) => out.writeUInt32LE(v, i * 4));
  json.copy(out, 20);
  out.writeUInt32LE(bin.length, 20 + json.length);
  out.writeUInt32LE(0x004e4942, 24 + json.length);
  bin.copy(out, 28 + json.length);
  return out;
}
