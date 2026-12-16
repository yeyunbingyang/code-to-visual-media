import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { cadence } from './cadence.mjs';
import { calibrated, presented, verdict } from './presentation.mjs';

// 仅在隔离页的同一个交换链纹理上写入标记，不创建独立合成层。
async function install() {
  const s = window.testEditor.stage;
  const ctx = s.canvas.getContext('webgpu');
  const { device, format } = ctx.getConfiguration();
  const shader = device.createShaderModule({
    code: `
    struct V { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) id: u32 }
    @vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) id: u32) -> V {
      return V(vec4f(array<vec2f,3>(vec2f(-1,-1),vec2f(-1,3),vec2f(3,-1))[i],0,1),id);
    }
    @fragment fn fs(v: V) -> @location(0) vec4f {
      let x = u32(v.pos.x) - 640u;
      var value = 0u;
      if (x < 16u) { value = 0xa35cu >> (15u-x); }
      else if (x < 40u) { value = v.id >> (39u-x); }
      else { value = (~v.id) >> (63u-x); }
      return vec4f(vec3f(f32(value & 1u)), 1);
    }`,
  });
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: shader, entryPoint: 'vs' },
    fragment: { module: shader, entryPoint: 'fs', targets: [{ format }] },
  });
  window.observeVisibility = () => {
    let visible = document.visibilityState === 'visible';
    const record = () => {
      visible &&= document.visibilityState === 'visible';
    };
    document.addEventListener('visibilitychange', record);
    return () => {
      document.removeEventListener('visibilitychange', record);
      return visible;
    };
  };
  window.stamp = (id) => {
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'load', storeOp: 'store' }],
    });
    pass.setPipeline(pipeline);
    pass.setScissorRect(640, 200, 64, 8);
    pass.draw(3, 1, 0, id);
    pass.end();
    device.queue.submit([encoder.finish()]);
  };
}

export async function desktop(page, home, env) {
  const exe = path.join(home, 'desktop.exe');
  execFileSync('g++', ['-O2', '-static', 'tests/desktop.cpp', '-o', exe, '-ld3d11', '-ldxgi'], { env });
  await page.evaluate(install);
  const point = await page.evaluate(() => {
    const c = window.testEditor;
    const rect = c.stage.canvas.getBoundingClientRect();
    return [
      Math.round(screenX + rect.left + 640),
      Math.round(screenY + outerHeight - innerHeight + rect.top + 200),
    ];
  });
  return async (ms) => {
    const child = spawn(exe, [...point, ms + 1500], {
      env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const closed = once(child, 'close');
    let raw = '';
    child.stdout.on('data', (chunk) => (raw += chunk));
    await Promise.race([once(child.stdout, 'data'), closed]);
    assert.ok(raw.startsWith('ready '), '桌面采集启动失败');
    return async (count, visible, name) => {
      assert.equal((await closed)[0], 0);
      const [header, ...rows] = raw.trim().split(/\r?\n/);
      const samples = rows.map((row) => row.split(' ').map(Number));
      const start = samples.findIndex((row) => row[1]);
      const end = samples.findLastIndex((row) => row[1]);
      const result = presented(samples.slice(Math.max(0, start), end + 1), count);
      const { frames, unmatched, ...summary } = result;
      const span = frames.length ? frames.at(-1)[0] - frames[0][0] : 0;
      const report = { header, point, ...summary, span, visible, unmatchedCount: unmatched.length };
      report.verdict = verdict(report);
      fs.writeFileSync(
        path.join(home, name + '-desktop.json'),
        JSON.stringify({ report, samples, frames, unmatched })
      );
      return { report, frames, samples };
    };
  };
}

export async function probe(page, home, env) {
  const start = await desktop(page, home, env);
  await page.evaluate(() => {
    window.testEditor.playing = true;
  });
  await page.waitForTimeout(1500);
  const finish = await start(5000);
  const data = await page.evaluate(async () => {
    const c = window.testEditor,
      s = c.stage,
      draw = s.draw;
    const times = [],
      submissions = [],
      holds = [];
    const visibility = window.observeVisibility();
    let skip = false,
      visible = true;
    s.draw = function () {
      if (skip) return;
      draw.call(this);
      window.stamp(submissions.length + 1);
      submissions.push(performance.now());
    };
    await new Promise((done) => {
      function tick(t) {
        times.push(t);
        const ms = t - times[0];
        visible &&=
          document.visibilityState === 'visible' && s.canvas.width === 1920 && s.canvas.height === 1080;
        const hold = ms >= 2000 && ms < 2600;
        if (skip !== hold) {
          skip = hold;
          holds.push([t, submissions.length]);
        }
        if (ms >= 5000) return done();
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    s.draw = draw;
    c.playing = false;
    return {
      times,
      submissions,
      holds,
      visible: visibility() && visible,
      errors: s.engine.gpuReport().errors,
    };
  });
  const { report, frames, samples } = await finish(data.submissions.length, data.visible, 'probe');
  Object.assign(report, {
    holds: data.holds,
    callbacks: cadence(data.times),
    draws: cadence(data.submissions),
  });
  fs.writeFileSync(path.join(home, 'probe.json'), JSON.stringify({ report, data }));
  console.log(report);
  assert.deepEqual(data.errors, []);
  assert.ok(data.visible && frames.length > 2 && data.holds.length === 2);
  assert.ok(
    calibrated(data, frames, samples) && !report.stats.withinLimits,
    '停画期间缺少持续回调或完整重复帧证据'
  );
}
