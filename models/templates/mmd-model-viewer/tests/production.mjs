// 只在独立的临时工程库中运行，不读写用户的正式工程。
import { chromium } from 'playwright-core';
import { gpuFlag } from '../server/chrome.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { observeEditor } from './physics.mjs';
import {
  verifyVoice,
  melody,
  narration,
  sampleFrames,
  markerOffset,
  observeEncodedPoses,
  verifyEncodedPoses,
  verifyPhysicsDifference,
  sampleProject,
  observeMusic,
  verifyPlayback,
} from './voice.mjs';
const voice = process.argv.includes('--voice');

const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa/p2';
fs.mkdirSync(root, { recursive: true });
const output = fs.mkdtempSync(path.join(root, 'film-'));
const cache = path.join(output, 'cache');
fs.mkdirSync(cache);
const port = process.env.MMD_TEST_PORT || '8888';
const base = 'http://127.0.0.1:' + port + '/';
const env = { ...process.env, PORT: port, MMD_HOME: output, TEMP: cache, TMP: cache };
const start = () => spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
let service = start();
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
  page.on('dialog', (d) =>
    d.accept(d.type() === 'prompt' ? (voice ? '金环回廊 · 双人演出' : '双人影棚') : undefined)
  );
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
  if (voice) await observeMusic(page);
  await page.goto(base);
  await page.waitForSelector('#statusBanner.ok');
  await stable(1);
  const edit = (fn) => page.evaluate(fn);
  const wait = (fn) => page.waitForFunction(fn);
  const field = (label) => page.locator('[aria-label="' + label + '"]');
  await wait(() => window.testEditor?.canEdit);
  const verifyLight = async (name) => {
    const actual = await edit(async () => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const c = window.testEditor,
        e = c.stage.engine;
      const { saturation, contrast } = e.getColorGrading();
      return [
        e.getViewTransformOptions().exposure,
        saturation,
        contrast,
        e.getBloomOptions().enabled,
        !!e.worldEquirectTexture,
        !!c.film.hdr,
        c.missing.has('hdr'),
      ];
    });
    console.log(name, actual);
    assert.deepEqual(actual, [-1.3, 1, 1, false, false, false, false]);
  };
  await verifyLight('新建工程');
  await edit(async () => {
    const c = window.testEditor,
      original = c.project;
    const production = {
      ...c.film,
      exposure: -0.55,
      saturation: 1.08,
      contrast: 1.03,
      bloom: 0.1,
      hdr: { name: '失效环境', path: 'missing.hdr' },
    };
    if (!(await c.apply({ ...original, production }, '', c.selected, 'open'))) throw Error(c.error);
  });
  await verifyLight('旧工程');
  await edit(() => window.testEditor.open());
  await wait(() => window.testEditor.canEdit && !window.testEditor.project.production);
  if (process.env.MMD_BENCH) await benchmark(page, output);
  await click('#quickSnapBtn');
  await button('采用当前视角');
  await button('◆ 记录机位');
  await button('预览成片机位');
  await page.keyboard.press('Escape');
  await page.keyboard.press('3');
  await page.waitForSelector('[data-view=top].active');
  assert.equal(await edit(() => window.testEditor.monitor), false, '切回鸟瞰应退出成片预览');
  await page.keyboard.press('1');
  await edit(() => window.testEditor.undo());
  await wait(() => window.testEditor.canEdit && !window.testEditor.project.production);
  const data = await edit(async () => {
    const c = window.testEditor;
    await c.motion(c.motions[0]);
    c.playing = false;
    await c.choose(c.catalog[2], true);
    await c.motion(c.motions[1]);
    c.playing = false;
    c.seek(0);
    c.select(c.project.actors[0].id);
    return [
      c.error,
      [...c.missing],
      c.stage.engine.getCameraOrbit(),
      c.stage.camera.height,
      c.project.actors.map((a) => a.name),
      c.stage.device.adapterInfo?.description,
    ];
  });
  console.log(data);
  await stable(2);
  await click('#quickSnapBtn');
  const record = async () => {
    await wait(() => window.testEditor.canEdit);
    await button('采用当前视角');
    await button('◆ 记录机位');
  };
  await record();
  await button('在此切至全景');
  await page.locator('.film-panel').getByRole('button', { name: '特写' }).click();
  await edit(() => {
    const c = window.testEditor,
      e = c.stage.engine,
      t = e.getCameraOrbit().target;
    t.x = 0;
    t.y = c.instance.height * 0.8;
    e.setCameraTarget(t);
    e.setCameraDistance(c.instance.height * 0.82);
    c.seek(300);
  });
  await record();
  await button('在此切至特写');
  await button('中景');
  await edit(() => {
    const c = window.testEditor,
      e = c.stage.engine,
      t = e.getCameraOrbit().target;
    t.x = c.stage.camera.center.x;
    t.y = c.instance.height * 0.63;
    e.setCameraTarget(t);
    e.setCameraDistance(c.instance.height * 1.7);
    e.setCameraAlpha(3.38);
    c.seek(600);
  });
  await record();
  await button('在此切至中景');
  const wav = Buffer.alloc(44 + 48000 * 30 * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(48000, 24);
  wav.writeUInt32LE(96000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  const speech = voice ? narration(output) : null;
  for (let i = 0; i < 48000 * 30; i++) {
    const t = i / 48000;
    const marker = (t >= 0.5 && t < 0.6) || (t >= 29.5 && t < 29.6);
    const value = marker
      ? 20000 * Math.sin(t * 880 * Math.PI * 2)
      : voice
        ? melody(t) * 0.62 + speech[i] * 12800
        : 1600 * Math.sin(t * 2 * Math.PI * [220, 330, 440, 550][Math.floor(t) % 4]) * Math.exp(-3 * (t % 1));
    wav.writeInt16LE(value, 44 + i * 2);
  }
  if (voice) fs.writeFileSync(path.join(output, 'performance.wav'), wav);
  await field('选择音乐').setInputFiles({
    name: voice ? '回廊 · 朗读与伴奏.wav' : '校时.wav',
    mimeType: 'audio/wav',
    buffer: wav,
  });
  await wait(() => window.testEditor.film.music);
  if (voice) await verifyVoice({ page, output, edit, button, field, wait, shot, stable, click });
  await edit(() => window.testEditor.seek(0));
  await button('预览成片机位');
  await click('[data-module=light]');
  await button('三点布光与材质');
  await field('灯位X').fill('8');
  await button('◆ 记录灯光');
  // 验证每盏灯实际影响画面，避免只保存了参数而着色器未取用。
  const lightFrame = async (name) => {
    const file = path.join(output, name + '.png');
    const dl = page.waitForEvent('download');
    await click('#shutterBtn');
    await (await dl).saveAs(file);
    return decode(file, ['-pix_fmt', 'rgb24', '-f', 'rawvideo']);
  };
  const lit = await lightFrame('normal');
  for (const lamp of ['key', 'fill', 'rim']) {
    await page.evaluate((id) => {
      const c = window.testEditor;
      c.lighting = structuredClone(c.film.lamps[0]);
      c.lighting[id].power = 0;
      c.change();
    }, lamp);
    const pixels = await lightFrame(lamp);
    const changed = pixels.reduce((n, v, i) => n + Number(Math.abs(v - lit[i]) > 4), 0);
    console.log('关闭灯光后变化的颜色分量', lamp, changed);
    assert.ok(changed > 100);
    assert.ok(await edit(() => window.testEditor.pending));
  }
  await edit(() => {
    const c = window.testEditor;
    c.discard();
    c.change();
  });
  await field('材质预设').selectOption('warm');
  await page.getByLabel('地面反射').check();
  const hdr = Buffer.concat([
    Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 4\n'),
    Buffer.from(Array(8).fill([90, 100, 128, 126]).flat()),
  ]);
  await field('导入 HDR').setInputFiles({ name: '柔光.hdr', mimeType: 'image/vnd.radiance', buffer: hdr });
  await wait(() => window.testEditor.film.hdr);
  // 独立验证手动导入与移除，不把测试用 HDR 带入样片。
  await page
    .locator('.film-file')
    .filter({ hasText: '柔光.hdr' })
    .getByRole('button', { name: '移除' })
    .click();
  await wait(() => !window.testEditor.film.hdr && window.testEditor.canEdit);
  await edit(() => {
    const c = window.testEditor,
      rig = c.film.lamps[0],
      flash = { ...rig, key: { ...rig.key, power: 8 } };
    const end = { ...rig, fill: { ...rig.fill, color: '#efada3' } };
    c.configure({
      lamps: {
        0: rig,
        14: rig,
        15: flash,
        17: flash,
        18: rig,
        600: end,
        884: end,
        885: flash,
        887: flash,
        888: end,
      },
      aperture: 0.3,
    });
  });
  await button('调色');
  assert.deepEqual(
    await edit(() => {
      const { exposure, saturation, contrast, bloom, hdr } = window.testEditor.film;
      return [exposure, saturation, contrast, bloom, !!hdr];
    }),
    [-1.3, 1, 1, 0, false]
  );
  await shot('wide');
  await page.setViewportSize({ width: 1024, height: 768 });
  await button('输出');
  await shot('compact');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.film-panel', { state: 'hidden' });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await edit(async () => {
    const c = window.testEditor;
    await c.save();
    if (c.error) throw Error(c.error);
  });
  await click('#utilInfoBtn');
  const dl = page.waitForEvent('download', { timeout: 40000 });
  await button('导出迁移包');
  const zip = path.join(output, 'studio.reze.zip');
  await (await dl).saveAs(zip);
  console.log('工程包', zip);
  await button('关闭工程菜单');
  await click('#quickSnapBtn');
  await button('输出');
  const original = await edit(() => JSON.parse(JSON.stringify(window.testEditor.project)));
  const snapshots = voice ? await sampleProject(page) : null;
  console.log('Chrome', browser.version());

  const render = async (name) => {
    const previous = await page.locator('.film-result').allTextContents();
    await button(name);
    const result = await page.waitForFunction(
      (old) => {
        const text = document.querySelector('.film-result')?.textContent;
        return text && text !== old && text;
      },
      previous[0],
      { timeout: 600000 }
    );
    const text = await result.jsonValue();
    console.log(name, text);
    assert.match(text, /^已保存至 /);
    return text.slice(5);
  };
  const noPhysics = new Map();
  const mainFilm = async (physics, pass) => {
    if (!voice) return render('导出 MP4');
    await edit(observeEncodedPoses);
    const file = await render('导出 MP4');
    const poses = await edit(() => window.finishPoseTrace());
    fs.writeFileSync(
      path.join(output, 'poses-' + (physics ? 'on' : 'off') + '-' + pass + '.json'),
      JSON.stringify(poses)
    );
    verifyEncodedPoses(poses, physics);
    if (physics) verifyPhysicsDifference(noPhysics.get(pass), poses.bones);
    else noPhysics.set(pass, poses.bones);
    return file;
  };
  // 检查离线渲染调用时的引擎实际参数，防止仅预览恢复了全局光照。
  await edit(() => {
    const c = window.testEditor,
      e = c.stage.engine,
      render = e.renderFrame;
    let count = 0;
    e.renderFrame = function (...args) {
      if (c.exporting) {
        const { saturation, contrast } = e.getColorGrading();
        if (
          e.getViewTransformOptions().exposure !== -1.3 ||
          saturation !== 1 ||
          contrast !== 1 ||
          e.getBloomOptions().enabled ||
          e.worldEquirectTexture
        )
          throw Error('导出画面偏离全局光照');
        count++;
      }
      return render.apply(this, args);
    };
    window.finishLightCheck = () => {
      e.renderFrame = render;
      return count;
    };
  });
  const first = await mainFilm(false, 1);
  const checked = await edit(() => window.finishLightCheck());
  console.log('已核对全局光照的离线绘制次数', checked);
  assert.ok(checked >= 900);

  const outputs = { first };
  const reopen = async (physics = false, reference = snapshots) => {
    if (voice) {
      await page.goto('about:blank');
      const stopped = once(service, 'exit');
      service.kill();
      await stopped;
      service = start();
      service.stderr.pipe(process.stderr);
      await new Promise((ok, fail) => {
        service.stdout.on('data', (b) => {
          if (b.toString().includes('本地动画工作台已启动')) ok();
        });
        service.once('exit', () => fail(Error('重启失败')));
      });
      await page.goto(base);
    } else await page.reload();
    await page.waitForSelector('#statusBanner.ok');
    await stable(1);
    await click('#utilInfoBtn');
    // 性能样本可与正式样片同名，按控制器中的工程 ID 匹配当前行。
    await page.waitForFunction(
      (id) => window.testEditor.rows.some((r) => r.kind === 'projects' && r.id === id),
      original.id
    );
    const row = await page.evaluate(
      (id) => window.testEditor.rows.findIndex((r) => r.kind === 'projects' && r.id === id),
      original.id
    );
    await page.locator('.project-row').nth(row).click();
    await stable(voice ? 4 : 2);
    await wait(() => window.testEditor.canEdit);
    const p = await edit(() => window.testEditor.project);
    await verifyLight('保存重开');
    assert.equal(p.id, original.id);
    assert.equal(Object.keys(p.production.cameras).length, 3);
    assert.equal(p.production.switches[600], '中景');
    assert.ok(!p.production.hdr && p.production.music);
    assert.deepEqual(p.actors[0].finishes, original.actors[0].finishes);
    assert.deepEqual(p.production, original.production);
    assert.equal(p.loop, original.loop);
    if (voice) {
      assert.deepEqual(p.actors, original.actors);
      assert.deepEqual(p.objects, original.objects);
      assert.equal(Boolean(p.physics), physics);
      const reopened = await sampleProject(page);
      const frames = [...sampleFrames].reverse().flatMap((n) => [n, n]);
      const started = Date.now();
      const replayed = await sampleProject(page, frames);
      const elapsedMs = Date.now() - started;
      const compare = (row, frame) => {
        const baseline = reference[sampleFrames.indexOf(frame)];
        assert.equal(row.length, baseline.length);
        return Math.max(...row.map((x, i) => Math.abs(x - baseline[i])));
      };
      const differences = [
        ...reopened.map((row, i) => ({
          frame: sampleFrames[i],
          mode: '重开',
          delta: compare(row, sampleFrames[i]),
        })),
        ...replayed.map((row, i) => ({
          frame: frames[i],
          mode: i % 2 ? '重复定位' : '回跳',
          delta: compare(row, frames[i]),
        })),
      ];
      const worst = differences.reduce((a, b) => (a.delta >= b.delta ? a : b));
      const max = worst.delta;
      console.log('重开、回跳与重复定位', { physics, worst, elapsedMs });
      fs.writeFileSync(
        path.join(output, physics ? 'samples-physics.json' : 'samples.json'),
        JSON.stringify({ snapshots: reference, reopened, max, differences, elapsedMs })
      );
      assert.ok(max < 1e-5);
    }
    await click('#quickSnapBtn');
    await button('预览成片机位');
    await button('输出');
  };
  await reopen();
  outputs.second = await mainFilm(false, 2);
  if (voice) {
    await edit(async () => {
      const c = window.testEditor;
      c.edit({ physics: true }, '开启综合样片物理');
      await c.save();
      if (!c.project.physics || c.error) throw Error(c.error || '物理未开启');
    });
    await wait(() => window.testEditor.stage.engine.getPhysicsEnabled() && !window.testEditor.seeking);
    const reference = await sampleProject(page);
    outputs.physicsFirst = await mainFilm(true, 1);
    await reopen(true, reference);
    outputs.physicsSecond = await mainFilm(true, 2);
    await edit(async () => {
      const c = window.testEditor;
      c.edit({ physics: false }, '恢复样片初始设置');
      await c.save();
      if (c.error) throw Error(c.error);
    });
  }
  const sample = async () => {
    const d = page.waitForEvent('download');
    await click('#shutterBtn');
    await (await d).saveAs(path.join(output, 'view.png'));
  };
  await button('机位');
  await button('返回观察');
  await sample();
  await button('输出');
  outputs.still = await render('成片抓拍');
  await button('PNG 序列');
  await button('取消导出');
  await page.getByText('已取消导出', { exact: true }).waitFor();
  assert.ok(!fs.readdirSync(cache).some((f) => f.startsWith('render-')));
  await field('分辨率').selectOption('720');
  await field('画幅').selectOption('1');
  await field('输出时长').fill('1');
  await field('输出时长').press('Enter');
  await button('24');
  await field('输出背景').selectOption('alpha');
  outputs.alpha = await render('PNG 序列');
  await field('输出背景').selectOption('green');
  outputs.green = await render('成片抓拍');
  if (process.env.MMD_FULL) {
    await field('输出时长').fill('30');
    await field('输出时长').press('Enter');
    outputs.portrait = await render('导出 MP4');
    await button('60');
    await field('画幅').selectOption('0');
    await field('输出背景').selectOption('studio');
    outputs.fast = await render('导出 MP4');
  }
  fs.writeFileSync(path.join(output, 'outputs.json'), JSON.stringify(outputs, null, 2));
  await page.keyboard.press('Escape');
  const migrate = async (file, tag) => {
    if (!(await page.locator('.project-menu').count())) await click('#utilInfoBtn');
    const id = await edit(() => window.testEditor.project.id);
    await field('导入 Reze').setInputFiles(file);
    await page.waitForFunction((old) => window.testEditor.project.id !== old || window.testEditor.error, id, {
      timeout: 50000,
    });
    await stable(voice ? 4 : 2);
    const data = await edit(() => {
      const c = window.testEditor;
      return [
        c.error,
        [...c.missing],
        c.project.actors.map((a) => [a.asset.hash, a.motion?.vmd]),
        c.film.switches,
      ];
    });
    await verifyLight('迁移导入');
    console.log(tag, data);
    assert.equal(data[0], '');
    assert.deepEqual(data[1], []);
    assert.deepEqual(
      data[2].map(([h]) => h),
      original.actors.map((a) => a.asset.hash)
    );
    assert.ok(data[2].every(([, v]) => v.startsWith('_local/')));
    assert.equal(data[3][300], '特写');
    assert.equal(data[3][600], '中景');
    const angles = await edit(() => Object.values(window.testEditor.film.cameras).map((k) => k.alpha));
    assert.ok(
      angles.every((a, i) => Math.abs(a - Object.values(original.production.cameras)[i].alpha) < 1e-5)
    );
    await shot(tag);
  };
  await migrate(zip, 'roundtrip');
  if (voice) assert.deepEqual(await edit(() => window.testEditor.actor.voice), original.actors[0].voice);
  assert.deepEqual(await edit(() => window.testEditor.film.lamps), original.production.lamps);
  if (!voice && process.env.MMD_UPSTREAM) await migrate(process.env.MMD_UPSTREAM, 'upstream');
  await page.locator('button[aria-label="关闭工程菜单"]').click();
  if (voice) {
    await click('#quickSnapBtn');
    await button('机位');
    await button('预览成片机位');
    await page.keyboard.press('Escape');
    await verifyPlayback(page, output);
  }
  await click('#quickSnapBtn');
  await button('输出');
  await edit(() => {
    window.VideoEncoder = undefined;
  });
  await button('导出 MP4');
  await page.locator('.film-result').filter({ hasText: '不支持视频编码' }).waitFor();
  assert.ok(await edit(() => window.testEditor.canEdit));
  assert.ok(fs.existsSync(outputs.first));
  assert.deepEqual(errors, []);
  if (voice) verifyPair(outputs.physicsFirst, outputs.physicsSecond);
  verifyOutput(outputs);
  assert.ok(requests.every((url) => !url.startsWith('http') || url.startsWith(base)));
} finally {
  await browser?.close();
  if (service.exitCode === null && service.signalCode === null) {
    const exit = once(service, 'exit');
    service.kill();
    await exit;
  }
  console.log('测试输出', output);
}
async function benchmark(page, output) {
  const samples = [];
  await page.setViewportSize({ width: 1920, height: 1080 });
  for (const actors of [1, 2, 4, 2]) {
    const sample = await page.evaluate(async (count) => {
      const c = window.testEditor;
      if (count < c.project.actors.length)
        await c.apply(
          { ...c.project, actors: c.project.actors.slice(0, count) },
          '移除演员',
          c.project.actors[0].id
        );
      while (c.project.actors.length < count) {
        const before = c.project.actors.length;
        await c.choose(c.catalog[before * 2], true);
        if (c.project.actors.length === before) throw Error(c.error || '加入演员失败');
      }
      for (const [i, a] of c.project.actors.entries()) {
        c.select(a.id);
        await c.motion(c.motions[i % 2]);
      }
      c.time = 0;
      c.playing = true;
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const ts = [];
      await new Promise((resolve) => {
        function record(t) {
          ts.push(t);
          if (t - ts[0] >= 4000) resolve();
          else requestAnimationFrame(record);
        }
        requestAnimationFrame(record);
      });
      c.playing = false;
      const intervals = ts
        .slice(1)
        .map((t, i) => t - ts[i])
        .sort((a, b) => a - b);
      return {
        count,
        instances: c.stage.engine.getModelNames().length,
        fps: ((ts.length - 1) * 1000) / (ts.at(-1) - ts[0]),
        p95: intervals[Math.floor(intervals.length * 0.95)],
        heap: performance.memory?.usedJSHeapSize,
      };
    }, actors);
    samples.push(sample);
    assert.equal(sample.instances, actors);
  }
  console.log('1080p 预览采样', samples);
  fs.writeFileSync(path.join(output, 'performance.json'), JSON.stringify(samples, null, 2));
  // 在离开性能样本之前保存，避免未保存会话的恢复提示干扰后续重开测试。
  await page.evaluate(async () => {
    const c = window.testEditor;
    await c.save();
    if (c.error || c.dirty) throw Error(c.error || '性能工程保存失败');
  });
  await page.reload();
  await page.waitForSelector('#statusBanner.ok');
  await page.waitForFunction(() => window.testEditor?.canEdit);
  await page.setViewportSize({ width: 1600, height: 1000 });
}

function decode(file, args) {
  return execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', file, ...args, 'pipe:1'], {
    maxBuffer: 16000000,
  });
}
function probe(file, width, height, fps) {
  const args = [
    '-v',
    'error',
    '-count_frames',
    '-show_entries',
    'stream=codec_name,nb_read_frames,r_frame_rate,duration,width,height,start_time',
    '-of',
    'json',
    file,
  ];
  const { streams } = JSON.parse(execFileSync('ffprobe', args));
  const [v, a] = streams;
  assert.deepEqual(
    [v.width, v.height, v.r_frame_rate, v.nb_read_frames, +v.duration],
    [width, height, fps + '/1', String(30 * fps), 30]
  );
  assert.equal(a.codec_name, 'aac');
  assert.equal(v.codec_name, 'h264');
  const pcm = decode(file, ['-vn', '-ac', '1', '-ar', '48000', '-f', 's16le']);
  const markers = [0.5, 29.5].map((time) => {
    for (let i = Math.round((time - 0.08) * 48000); i < (time + 0.08) * 48000; i++)
      if (Math.abs(pcm.readInt16LE(2 * i)) > 9000)
        return markerOffset(i, time, Number(a.start_time), Number(v.start_time));
    throw Error('没有找到音频标记');
  });
  const pictures = decode(file, ['-an', '-vf', 'scale=96:54', '-pix_fmt', 'gray', '-f', 'rawvideo']);
  const size = 96 * 54;
  assert.equal(pictures.length, size * 30 * fps);
  const light = (i) => pictures.subarray(i * size, (i + 1) * size).reduce((a, b) => a + b, 0) / size;
  const levels = [0.5, 29.5].map((t) => [-2, -1, 0, 1, 2, 3, 4].map((d) => +light(t * fps + d).toFixed(3)));
  const delta = (i) =>
    pictures
      .subarray(i * size, (i + 1) * size)
      .reduce((a, b, j) => a + Math.abs(b - pictures[(i - 1) * size + j]), 0) / size;
  const cuts = [10, 20].map((t) => delta(t * fps));
  console.log({ file, streams, markers, levels, cuts });
  assert.ok(cuts.every((d) => d > 4));
  assert.ok(markers.every((d) => Math.abs(d) <= 1 / fps));
  if (fps === 30) assert.ok(levels.every((l) => l[2] - l[1] > 1));
  return { streams, markers, levels, cuts, pictures };
}
function rgba(dir) {
  const bytes = decode(path.join(dir, 'frame-000000.png'), ['-pix_fmt', 'rgba', '-f', 'rawvideo']);
  let solid = 0,
    clear = 0;
  for (let i = 3; i < bytes.length; i += 4) {
    if (bytes[i] === 0) clear++;
    if (bytes[i] === 255) solid++;
  }
  return { corner: [...bytes.slice(0, 4)], clear, solid, length: bytes.length };
}
function verifyPair(a, b) {
  assert.notEqual(a, b);
  const first = probe(a, 1920, 1080, 30);
  const second = probe(b, 1920, 1080, 30);
  const errors = [0, 299, 300, 599, 600, 899].map(
    (n) =>
      first.pictures
        .subarray(n * 5184, (n + 1) * 5184)
        .reduce((d, x, i) => d + Math.abs(x - second.pictures[n * 5184 + i]), 0) / 5184
  );
  console.log('复导平均亮度绝对差', errors);
  assert.ok(errors.every((e) => e < 1));
}
function verifyOutput(outputs) {
  verifyPair(outputs.first, outputs.second);
  assert.deepEqual(
    fs.readdirSync(outputs.alpha).sort(),
    Array.from({ length: 24 }, (_, i) => 'frame-' + String(i).padStart(6, '0') + '.png')
  );
  const alpha = rgba(outputs.alpha),
    green = rgba(outputs.green);
  console.log({ alpha, green });
  assert.equal(alpha.length, 720 * 1280 * 4);
  assert.ok(alpha.clear && alpha.solid && alpha.corner[3] === 0);
  assert.deepEqual(green.corner, [0, 255, 0, 255]);
  if (outputs.portrait) probe(outputs.portrait, 720, 1280, 24);
  if (outputs.fast) probe(outputs.fast, 1280, 720, 60);
}
