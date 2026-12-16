import { cadence } from './cadence.mjs';
import { createHash } from 'node:crypto';
import { checkBaseline, checkDevice, clockResidual } from './baseline.mjs';
// 使用已通过样片测试的原包，所有测试写入单独的工程库。
import { gpuFlag } from '../server/chrome.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { observeEditor } from './physics.mjs';
import { observeMusic } from './voice.mjs';
const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa/p2-end';
const zip = process.env.MMD_SAMPLE;
if (!zip || !fs.existsSync(zip)) throw Error('请用 MMD_SAMPLE 指定 test:voice 生成的 studio.reze.zip');
const seconds = Number(process.env.MMD_SECONDS ?? 300);
assert.ok(Number.isFinite(seconds) && seconds >= 300, '长测至少 300 秒');
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const sha256 = hash(zip);
fs.mkdirSync(root, { recursive: true });
const home = fs.mkdtempSync(path.join(root, 'run-')),
  port = process.env.MMD_TEST_PORT || '8899',
  base = 'http://127.0.0.1:' + port + '/';
const env = { ...process.env, TMP: home, TEMP: home, PORT: port, MMD_HOME: home };
const server = spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
console.log('测试输出', home);
server.stderr.pipe(process.stderr);
const pilot = process.env.MMD_PROBE === '1';
const display = process.env.MMD_PROBE === 'desktop';
let browser;
runTest: try {
  await new Promise((ok, fail) => {
    server.stdout.on('data', (s) => {
      if (s.toString().includes('工作台已启动')) ok();
    });
    server.once('exit', () => fail(Error('启动失败')));
  });
  browser = await chromium.launch({
    channel: 'chrome',
    headless: !(pilot || display),
    env,
    downloadsPath: home,
    args: [
      gpuFlag,
      ...(pilot || display
        ? ['--window-position=0,0', '--window-size=2000,1250', '--force-device-scale-factor=1']
        : []),
      '--disk-cache-dir=' + home + '/chrome',
      '--disable-background-networking',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('dialog', (d) => d.accept());
  page.on('pageerror', (e) => errors.push(e.message));
  await observeEditor(page);
  await observeMusic(page);
  await page.goto(base);
  await page.waitForFunction(() => window.testEditor?.canEdit);
  await page.click('#utilInfoBtn');
  await page.getByLabel('导入 Reze', { exact: true }).setInputFiles(zip);
  await page.waitForFunction(
    () => window.testEditor?.actor?.voice && window.testEditor.canEdit && window.testMusic.readyState >= 2,
    null,
    { timeout: 60000 }
  );
  await page.click('button[aria-label="关闭工程菜单"]');
  const run = (fn) => page.evaluate(fn);
  await run(() => {
    const c = window.testEditor;
    c.monitor = true;
    c.seek(305);
    c.change();
  });
  await page.waitForFunction(() => window.testEditor.canEdit);
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send('SystemInfo.getInfo');
  const adapter = await run(() => {
    const { vendor, architecture, device, description } = window.testEditor.stage.device.adapterInfo;
    return { vendor, architecture, device, description };
  });
  const renderer = gpu.auxAttributes.glRenderer;
  console.log('实际适配器', adapter, renderer);
  if (process.env.MMD_GPU) assert.ok(renderer.includes(process.env.MMD_GPU));
  if (pilot) {
    const { probe } = await import('./present-probe.mjs');
    await probe(page, home, env);
    break runTest;
  }
  const face = async (tag) => {
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(home, tag + '.png'),
      clip: { x: 740, y: 240, width: 440, height: 310 },
    });
  };
  await face('warm');
  const diagnostics = await run(() => {
    const c = window.testEditor,
      s = c.stage,
      e = s.engine,
      i = c.instance,
      inst = e.modelInstances.get(i.key);
    const test = () => [
      e.currentClaims(inst).get('颜'),
      inst.drawCalls?.find((d) => d.materialName === '颜')?.groupId,
    ];
    const original = test();
    s.studio.materials(i, {});
    const reset = test();
    return {
      original,
      reset,
      finishes: c.actor.finishes,
      groups: [...inst.styleGroups.keys()],
      textures: e.textureCache.size,
      stats: e.gpuReport().errors,
    };
  });
  console.log('脸部材质', diagnostics);
  await face('original');
  await run(() => {
    const c = window.testEditor;
    c.stage.studio.materials(c.instance, c.actor.finishes);
  });
  const checks = await run(async () => {
    const c = window.testEditor,
      s = c.stage,
      e = s.engine,
      i = c.instance;
    let called = 0;
    const update = e.updateInstances;
    e.updateInstances = function (...args) {
      called++;
      return update.apply(this, args);
    };
    const film = c.film;
    s.studio.install({ ...film, follow: { 全景: { model: c.actor.id, bone: '頭', origin: [0, 0, 0] } } });
    s.evaluate(0, true, false);
    s.studio.camera(0, true);
    s.draw();
    e.updateInstances = update;
    s.studio.install(film);
    const destroyed = new WeakSet();
    const destroy = GPUBuffer.prototype.destroy;
    GPUBuffer.prototype.destroy = function () {
      destroyed.add(this);
      return destroy.call(this);
    };
    const previous = [e.groundVertexBuffer, e.groundIndexBuffer, e.groundShadowMaterialBuffer];
    s.light({ ...c.project.light, gridVisible: !c.project.light.gridVisible }, false);
    s.light(c.project.light, false);
    const oldCount = previous.filter((b) => b && !destroyed.has(b)).length;
    const setup = e.setupMaterialsForInstance;
    let failed = [],
      message = '';
    const textureCount = e.textureCache.size;
    try {
      e.setupMaterialsForInstance = async function (inst) {
        await setup.call(this, inst);
        failed = [...inst.gpuBuffers, inst.lightBuffer];
        throw Error('模拟材质中断');
      };
      await s.load({ ...c.actor, asset: c.catalog[1] });
    } catch (err) {
      message = err.message;
    } finally {
      e.setupMaterialsForInstance = setup;
      GPUBuffer.prototype.destroy = destroy;
    }
    return {
      called,
      oldCount,
      failed: failed.length,
      unreleased: failed.filter((b) => !destroyed.has(b)).length,
      extraTextures: e.textureCache.size - textureCount,
      message,
    };
  });
  console.log('单帧求值和释放', checks);
  const measure = async (ms, physics) =>
    page.evaluate(
      async ({ ms, physics, capture }) => {
        const c = window.testEditor,
          e = c.stage.engine,
          a = window.testMusic;

        const events = [],
          corrections = [],
          replay = c.stage.replay;
        const navigation = [],
          navigationRestarts = [];
        c.edit({ physics }, '基线物理开关');
        c.speed = 1;
        c.onClock = (ev) => navigation.push(ev);
        replay.onRestart = (target) => navigationRestarts.push([navigation.length, target]);
        // 第一段从零求值。第二段必须由回跳本身触发重演。
        replay.invalidate();
        for (const frame of [899, 0]) {
          c.seek(frame);
          const deadline = performance.now() + 60000;
          do {
            await new Promise(requestAnimationFrame);
            if (!c.ready || performance.now() > deadline) throw Error('定位重演未完成 ' + frame);
          } while (c.seeking);
        }
        c.onClock = undefined;
        replay.onRestart = undefined;
        c.monitor = true;
        c.loop = true;
        c.playing = true;
        const warm = performance.now();
        await new Promise((ok) => setTimeout(ok, 1500));
        const warmupMs = performance.now() - warm;
        let maxDrift = 0,
          seeks = 0,
          last = 0;
        if (capture) await window.beginDesktop(ms);
        const visibility = capture ? window.observeVisibility() : () => true;
        let visible = true;
        const firstFrame = await new Promise(requestAnimationFrame);
        const start = c.time,
          speed = c.speed;
        let physicsMatched = true,
          playing = true,
          sequence = 0;
        c.onClock = (ev) => {
          const now = performance.now();
          ++sequence;
          if (ev.reason === 'correction') {
            corrections.push([sequence, now, ev.prev, ev.input, ev.time]);
            if (ev.input >= ev.prev) return;
          }
          events.push({ sequence, now, ...ev });
        };
        replay.onRestart = (target) =>
          events.push({ reason: 'replay', sequence, now: performance.now(), target });
        const memory = [],
          sizes = new Set();
        const times = [firstFrame],
          submissions = [];
        const draw = c.stage.draw;
        c.stage.draw = function () {
          draw.call(this);
          if (capture) window.stamp(submissions.length + 1);
          submissions.push(performance.now());
        };
        await new Promise((done) => {
          function tick(t) {
            times.push(t);
            visible &&= document.visibilityState === 'visible';
            sizes.add(c.stage.canvas.width + 'x' + c.stage.canvas.height);
            if (!last || t - last >= 10000) {
              last = t;
              memory.push([
                t - times[0],
                performance.memory?.usedJSHeapSize,
                e.getModelNames().length,
                e.textureCache.size,
                c.time,
              ]);
            }
            physicsMatched &&= c.project.physics === physics && e.getPhysicsEnabled() === physics;
            playing &&= c.playing && c.speed === speed && c.loop;
            if (a.seeking) seeks++;
            else maxDrift = Math.max(maxDrift, Math.abs(c.time - a.currentTime));
            if (!c.ready || t - times[0] >= ms) return done();
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
        c.onClock = undefined;
        replay.onRestart = undefined;
        c.playing = false;
        c.stage.draw = draw;
        return {
          visible: visibility() && visible,
          submissions,
          physics,
          physicsMatched,
          playing,
          start,
          end: c.time,
          duration: c.duration,
          warmupMs,
          speed,
          navigation,
          navigationRestarts,
          corrections,
          times,
          elapsed: times.at(-1) - times[0],
          events,
          memory,
          sizes: [...sizes],
          maxDrift,
          seeks,
          ready: c.ready,
          error: c.error,
          errors: e.gpuReport().errors,
        };
      },
      { ms, physics, capture: display && ms >= 300000 }
    );
  const short = await measure(5000, false);
  short.callbacks = cadence(short.times);
  short.drawSubmissions = cadence(short.submissions);
  delete short.submissions;
  delete short.times;
  delete short.corrections;
  console.log('双人样片', short);
  const save = (name, data) =>
    fs.writeFileSync(path.join(home, name + '.json'), JSON.stringify(data, null, 2));
  save('checks', { adapter, renderer, browser: browser.version(), diagnostics, checks, short });
  assert.deepEqual(diagnostics.original, ['face', 'face']);
  assert.equal(checks.called, 1);
  assert.equal(checks.oldCount, 0);
  assert.ok(checks.failed > 0 && checks.message === '模拟材质中断');
  assert.equal(checks.unreleased, 0);
  assert.equal(checks.extraTextures, 0);
  assert.ok(short.ready && !short.error && !short.errors.length);

  const cards = execFileSync('nvidia-smi', ['--query-gpu=name,driver_version', '--format=csv,noheader'], {
    encoding: 'utf8',
  })
    .split(/\r?\n/)
    .filter(Boolean);
  const driver = cards
    .find((line) => line.includes('RTX 4060 Laptop GPU'))
    ?.split(',')
    .at(-1)
    .trim();
  const report = {
    adapter,
    renderer,
    driver,
    nvidiaCount: cards.length,
    sha256,
    browser: browser.version(),
    source: execFileSync('git', ['status', '--short', '--', '.'], { encoding: 'utf8' }).trim(),
    scriptHash: hash('tests/endurance.mjs'),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    build: fs.readFileSync('.next/BUILD_ID', 'utf8').trim(),
    groups: [],
    presentation: '待验',
  };
  checkDevice(report);
  assert.ok(
    await run(() => {
      const c = window.testEditor,
        p = c.project;
      return (
        c.duration === 30 &&
        p.actors.length === 2 &&
        p.actors.every((a) => a.motion) &&
        p.objects.length === 2 &&
        p.objects.some((o) => o.attach) &&
        c.film.music &&
        c.film.switches[300] &&
        c.film.switches[600]
      );
    }),
    '样片缺少角色、动作、挂接、音轨或切镜'
  );
  save('baseline', report);
  let finish;
  if (display) {
    const { desktop } = await import('./present-probe.mjs');
    const start = await desktop(page, home, env);
    await page.exposeFunction('beginDesktop', async (ms) => {
      finish = await start(ms);
    });
  }
  for (const physics of [false, true]) {
    console.log('连续播放开始', physics, seconds, new Date().toISOString());
    const { times, submissions, corrections, ...group } = await measure(
      seconds * 1000 + (display ? 500 : 0),
      physics
    );
    group.trace = physics ? 'physics-on' : 'physics-off';
    save(group.trace, {
      callbackTimesMs: times,
      drawSubmissionTimesMs: submissions,
      columns: ['sequence', 'nowMs', 'previousSeconds', 'audioSeconds', 'timeSeconds'],
      corrections,
    });
    if (display) {
      const result = await finish(submissions.length, group.visible, group.trace);
      group.desktop = result.report;
      console.log('桌面呈现', group.desktop);
    }
    group.callbacks = cadence(times);
    group.drawSubmissions = cadence(submissions);
    group.correctionCount = corrections.length;
    group.loops = group.events.filter((e) => e.reason === 'loop').reduce((sum, e) => sum + e.crossings, 0);
    group.clockResidualSeconds = clockResidual(group);
    report.groups.push(group);
    save('baseline', report);
    const { events, memory, ...summary } = group;
    console.log('连续播放结束', summary);
  }
  for (const { memory } of report.groups)
    assert.ok(memory.every((row) => row[2] === 4 && row[3] === memory[0][3]));
  assert.equal(hash(zip), sha256, '测试期间样片发生变化');
  assert.deepEqual(errors, []);
  const result = checkBaseline(report);
  if (display) {
    const states = report.groups.map((g) => g.desktop.verdict);
    result.presentation = states.includes('未通过')
      ? '未通过'
      : states.every((v) => v === '通过')
        ? '通过'
        : '待验';
  }
  save('baseline', { ...report, ...result, clock: '通过' });
  console.log('双组基线采集完成，实际呈现', result.presentation);
} finally {
  await browser?.close();
  server.kill();
}
