import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// 仅给隔离测试页的本地响应加一个读取入口，正常构建不暴露控制器或工程数据。
export async function observeEditor(page) {
  await page.route('**/_next/static/chunks/*.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /present\(\)\{(?=[^{}]*this\.stage\.light\()/,
      'present(){window.testEditor=this;'
    );
    await route.fulfill({ response, body });
  });
}

export async function verifyPhysics(page, output) {
  await page.waitForFunction(() => window.testEditor?.canEdit && window.testEditor.stage.items.size === 2);
  await page.click('[data-module=display]');
  await page.check('#physicsToggle');
  await page.waitForFunction(() => window.testEditor?.stage.engine.getPhysicsEnabled());
  const result = await page.evaluate(() => {
    const c = window.testEditor,
      s = c.stage,
      engine = s.engine;
    const times = [0, 0.5, 1, 2, 3.5, 5];
    const heap = () => performance.memory.usedJSHeapSize;
    const startHeap = heap();
    function read() {
      const data = {};
      for (const [id, i] of s.items) {
        const store = engine.modelInstances.get(i.key).physics.getStore();
        data[id] = {
          positions: Array.from(store.positions),
          rotations: Array.from(store.orientations),
          matrices: i.model.getWorldMatrices().flatMap((m) => Array.from(m.values)),
          morphs: Array.from(i.model.getEffectiveMorphWeights()),
          clip: [i.clip.time],
        };
      }
      return data;
    }
    // 独立对照，直接按 VMD 帧长逐步喂给 Reze，不经回跳调度器。
    const base = {};
    const dynamic = new Set();
    for (let tick = 0; tick <= 600; tick++) {
      const reset = new Set();
      for (const i of s.items.values()) {
        const length = i.model.getClip('motion').frameCount * 4;
        i.clip.time = (tick % length) / 120;
        if (tick % length === 0) reset.add(i.model);
      }
      engine.advanceStudioPose(tick ? 1 / 120 : 0, reset);
      if (tick === 60) {
        for (const [id, i] of s.items) {
          const store = engine.modelInstances.get(i.key).physics.getStore();
          if (
            store.linearVelocities.some((v, k) => store.invMass[Math.floor(k / 3)] > 0 && Math.abs(v) > 1e-4)
          )
            dynamic.add(id);
        }
      }
      if (times.includes(tick / 120)) base[tick / 120] = read();
    }
    const rows = [];
    function compare(mode, time, ms, tick = s.replay.tick) {
      const state = read();
      if (tick !== time * 120 || Object.keys(state).length !== 2) throw Error('步号或演员数量错误');
      const errors = {};
      for (const id of Object.keys(base[time])) {
        for (const [name, expected] of Object.entries(base[time][id])) {
          const actual = state[id][name];
          if (!expected.length || expected.length !== actual.length) throw Error('缺少样本 ' + name);
          let max = errors[name] || 0;
          for (let i = 0; i < expected.length; i++) {
            const d = Math.abs(expected[i] - actual[i]);
            if (!Number.isFinite(d)) throw Error('非有限值 ' + name);
            max = Math.max(max, d);
          }
          errors[name] = max;
        }
      }
      rows.push({ mode, time, ms, errors, heap: heap() });
    }
    for (const fps of [24, 30, 60]) {
      s.replay.invalidate();
      for (let f = 0; f <= fps * 5; f++) {
        const t = f / fps,
          start = performance.now();
        s.evaluate(t, true, false);
        if (times.includes(t)) compare(fps + ' fps', t, performance.now() - start);
      }
    }
    for (const t of [0.5, 2, 0.5, 0, 3.5, 1, 5, 2, 0]) {
      const start = performance.now();
      s.evaluate(t, true, false);
      compare('定位', t, performance.now() - start);
    }
    const actors = Object.entries(base[0]).map(([id, d]) => ({
      id,
      dynamic: dynamic.has(id),
      bodies: d.positions.length / 3,
      bones: d.matrices.length / 16,
      morphs: d.morphs.length,
      moved: d.positions.some((n, k) => Math.abs(n - base[0.5][id].positions[k]) > 1e-4),
    }));
    window.checkPose = (mode, time, ms) => {
      compare(mode, time, ms);
      return rows.at(-1);
    };
    // 在真实播放中读取经过的步，避免假设每次浏览器刷新恰好落在目标时间。
    window.observeRun = () => {
      const original = s.step;
      const samples = [];
      const start = performance.now();
      s.step = (tick) => {
        original(tick);
        if ([60, 120, 240, 420].includes(tick) || (!tick && samples.length >= 4)) {
          compare('播放 ' + c.speed + 'x', tick / 120, performance.now() - start, tick);
          samples.push(rows.at(-1));
          if (!tick) s.step = original;
        }
      };
      window.samples = samples;
    };
    return { startHeap, actors, rows };
  });
  const seek = async (time) => {
    const start = await page.evaluate((t) => {
      const el = document.getElementById('transportScrubber');
      el.value = t;
      el.dispatchEvent(new Event('input'));
      if (!document.getElementById('shutterBtn').disabled) throw Error('定位时快门未锁定');
      return performance.now();
    }, time);
    await page.waitForFunction(
      (t) =>
        window.testEditor.stage.replay.tick === t * 120 && !document.getElementById('shutterBtn').disabled,
      time
    );
    result.rows.push(
      await page.evaluate(
        ([t, start]) => window.checkPose('界面', t, performance.now() - start),
        [time, start]
      )
    );
  };
  const shot = async (name) => {
    await page.mouse.move(800, 500);
    return page
      .locator('#viewport')
      .screenshot({ path: path.join(output, name + '.png'), animations: 'disabled' });
  };
  await seek(0.5);
  const before = await shot('physics-before');
  await page.click('#quickFaceBtn');
  await page.waitForSelector('#faceWindow:visible');
  await seek(2);
  await page.click('#quickFaceBtn');
  // 暂停时连续预览三个顶点表情，检查真实上传后的权重与求解器身份。
  await page.evaluate(() => {
    const c = window.testEditor,
      s = c.stage,
      i = c.instance;
    const inst = s.engine.modelInstances.get(i.key);
    const physics = inst.physics;
    let count = 0;
    for (const [n, morph] of i.model.getMorphing().morphs.entries()) {
      if (morph.type !== 1 || i.model.getClip('motion').morphTracks.has(morph.name)) continue;
      for (const w of [1, 0]) {
        i.morphTargetInfluences[n] = w;
        s.evaluate(2, true, false);
        if (inst.physics !== physics || inst.gpuMorph.weightsData[n] !== w)
          throw Error('顶点表情预览未正确上传或导致了物理重演');
      }
      if (++count === 3) break;
    }
    if (count !== 3) throw Error('顶点表情样本不足');
  });
  await seek(0.5);
  const after = await shot('physics-return');
  await seek(0);
  await page.evaluate(() => window.observeRun());
  await page.click('#transportPlayBtn');
  await page.waitForFunction(() => window.samples.length >= 1);
  await page.click('#transportSpeedBtn');
  await page.waitForFunction(() => window.samples.length === 5);
  await page.click('#transportPlayBtn');
  const samples = await page.evaluate(() => window.samples);
  assert.deepEqual(
    samples.map((r) => r.time),
    [0.5, 1, 2, 3.5, 0]
  );
  assert.equal(samples[0].mode, '播放 1x');
  assert.equal(samples[3].mode, '播放 1.5x');
  result.rows.push(...samples);
  await seek(5);
  await page.click('#physicsToggle');
  await page.waitForFunction(() => !window.testEditor.stage.engine.getPhysicsEnabled());
  await page.click('#physicsToggle');
  await page.waitForFunction(
    () => window.testEditor.stage.replay.tick > 0 && document.querySelector('#shutterBtn').disabled
  );
  await seek(1);
  await page.click('#physicsToggle');
  await page.waitForFunction(() => !window.testEditor.stage.engine.getPhysicsEnabled());
  fs.writeFileSync(path.join(output, 'physics.json'), JSON.stringify(result, null, 2));
  assert.ok(before.equals(after), '双人回跳画面不一致');
  assert.equal(result.actors.length, 2);
  assert.ok(result.actors.every((a) => a.moved && a.dynamic && a.bodies > 1));
  for (const row of result.rows)
    for (const d of Object.values(row.errors)) assert.ok(d <= 1e-5, JSON.stringify(row));
}
