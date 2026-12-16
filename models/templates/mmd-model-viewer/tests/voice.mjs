import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const hash = (data) => createHash('sha256').update(data).digest('hex');
// 只在隔离测试页观测真实媒体时钟，避免只检查编辑器内部的游标。
export function observeMusic(page) {
  return page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...args) {
        super(...args);
        window.testMusic = this;
      }
    };
  });
}
export async function verifyPlayback(page, output) {
  await page.waitForFunction(() => window.testMusic?.readyState >= 2 && window.testEditor.canEdit);
  const file = await page.evaluate(() => window.testMusic.currentSrc);
  const range = (value) => page.request.get(file, { headers: { Range: 'bytes=' + value } });
  const part = await range('128-143');
  assert.equal(part.status(), 206);
  assert.equal((await part.body()).length, 16);
  assert.match(part.headers()['content-range'], /^bytes 128-143\/\d+$/);
  assert.equal((await (await range('-8')).body()).length, 8);
  assert.equal((await range('99999999-')).status(), 416);
  const clocks = [];
  for (const cut of [10, 20]) {
    await page.evaluate((cut) => window.testEditor.seek((cut - 1) * 30), cut);
    await page.waitForFunction(() => window.testEditor.canEdit);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.testEditor.playing);
    const rows = await page.evaluate(collectCut, cut);
    await page.keyboard.press('Space');
    clocks.push(rows);
    fs.writeFileSync(path.join(output, 'playback.json'), JSON.stringify(clocks, null, 2));
    const near = rows.filter((r) => Math.abs(r.time - cut) <= 0.35);
    console.log('切镜时钟', cut, near[0], near.at(-1));
    checkClock(near, cut);
  }
}
export function checkClock(near, cut) {
  assert.ok(near[0]?.audio < cut && near.at(-1)?.audio >= cut);
  assert.ok(
    near.every((r) => !r.seeking),
    '连续播放时不应反复重新定位音频'
  );
  assert.ok(near.every((r) => r.monitor && !r.paused && Math.abs(r.time - r.audio) <= 1 / 30));
}
const lines = [
  '啊 星光落在窗前',
  '风吹过金色的海',
  '夜空点亮每盏灯',
  '听见远方的回声',
  '沿着月光向前走',
  '你在岸边向我挥手',
  '我把微光捧在手心',
  '唱给每一个明天',
  '桥上的风轻轻吹',
  '我们在这里相遇',
];
const lrc =
  lines.map((s, i) => '[' + new Date(1000 + i * 2800).toISOString().slice(14, 22) + ']' + s).join('\n') +
  '\n[00:29.00]\n';
// 验收音轨单独制作，编辑器无需系统语音服务。通过环境变量传文件名和文稿。
export function narration(folder) {
  const speech = new Float32Array(48000 * 30);
  if (process.platform !== 'win32' || process.env.MMD_NO_SPEECH) return speech;
  const script = `
 $ErrorActionPreference='Stop'
 $ProgressPreference='SilentlyContinue'
 Add-Type -AssemblyName System.Speech
 $speaker=New-Object System.Speech.Synthesis.SpeechSynthesizer
 try{
 $speaker.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Female,[System.Speech.Synthesis.VoiceAge]::Adult,0,[cultureinfo]'zh-CN')
 $speaker.Rate=1
 $i=0
 foreach($line in (ConvertFrom-Json $env:MMD_LINES)){
   $speaker.SetOutputToWaveFile((Join-Path $env:MMD_AUDIO_DIR "line-$i.wav"))
   $speaker.Speak($line)
   $speaker.SetOutputToNull()
   $i++
 }
 }finally{$speaker.Dispose()}
 `;
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
    { env: { ...process.env, MMD_LINES: JSON.stringify(lines), MMD_AUDIO_DIR: folder }, windowsHide: true }
  );
  for (let i = 0; i < lines.length; i++) {
    const buf = execFileSync('ffmpeg', [
      '-v',
      'error',
      '-i',
      path.join(folder, 'line-' + i + '.wav'),
      '-ac',
      '1',
      '-ar',
      '48000',
      '-f',
      'f32le',
      'pipe:1',
    ]);
    const samples = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
    const from = samples.findIndex((x) => Math.abs(x) > 0.005),
      to = samples.findLastIndex((x) => Math.abs(x) > 0.005);
    assert.ok(from >= 0 && to > from);
    // 保持音高，将每句对齐到两秒半，句末留出换气时间。
    const aligned = execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-f',
        'f32le',
        '-ar',
        '48000',
        '-ac',
        '1',
        '-i',
        'pipe:0',
        '-af',
        'atempo=' + Math.max(0.5, (to - from) / 120000) + ',alimiter=limit=0.9:level_in=2',
        '-f',
        'f32le',
        'pipe:1',
      ],
      { input: buf.subarray(from * 4, to * 4) }
    );
    speech.set(
      new Float32Array(aligned.buffer, aligned.byteOffset, Math.min(aligned.length / 4, 130000)),
      48000 + i * 134400
    );
  }
  return speech;
}
// 原创分解和弦和短旋律，保留首尾两个高电平同步标记。
export function melody(t) {
  const roots = [130.81, 110, 87.31, 98],
    root = roots[Math.floor(t / 2) % 4];
  const tone = (hz, phase) => Math.sin(hz * 2 * Math.PI * phase);
  const beat = t % 0.5,
    part = t % 2;
  const note = root * [2, 2.5, 3, 4, 5, 4, 3, 2.5][Math.floor(t * 2) % 8];
  const lead =
    (tone(note, beat) + 0.27 * tone(note * 2, beat)) * Math.exp(-4 * beat) * Math.min(1, beat * 80);
  const pad = (tone(root, part) + 0.45 * tone(root * 1.5, part)) * Math.sin((Math.PI * part) / 2);
  return Math.round((3100 * lead + 1500 * pad) * Math.min(1, t * 4, (30 - t) * 2));
}
function fixture(source) {
  const end = 54 + source.readUInt32LE(50) * 111;
  assert.equal(source.readUInt32LE(end), 0);
  const body = Buffer.from(source.subarray(0, end));
  // 第一个骨骼关键帧采用已知的平滑贝塞尔参数。
  for (let j = 0; j < 4; j++) body.fill([20, 0, 107, 127][j], 54 + 47 + 4 * j, 54 + 51 + 4 * j);
  const pairs = [
    ['82a0', 0, 0.12],
    ['82a0', 36, 0.12],
    ['82a0', 60, 0.12],
    ['82dc82ce82bd82ab', 0, 0],
    ['82dc82ce82bd82ab', 33, 0],
    ['82dc82ce82bd82ab', 36, 0.65],
    ['82dc82ce82bd82ab', 39, 0],
  ];
  const block = Buffer.alloc(4 + pairs.length * 23);
  block.writeUInt32LE(pairs.length);
  pairs.forEach(([name, f, x], i) => {
    const offset = 4 + i * 23;
    Buffer.from(name, 'hex').copy(block, offset);
    block.writeUInt32LE(f, offset + 15);
    block.writeFloatLE(x, offset + 19);
  });
  return Buffer.concat([body, block, source.subarray(end + 4)]);
}
export async function verifyVoice({ page, output, edit, button, field, wait, shot, stable, click }) {
  const sourceFile = path.join(
    process.env.MODELS_DIR || '../../assets/mmd-library',
    await edit(() => window.testEditor.motions[0].vmd)
  );
  const source = fs.readFileSync(sourceFile),
    sample = fixture(source);
  fs.writeFileSync(path.join(output, 'input.vmd'), sample);
  fs.writeFileSync(path.join(output, 'lyrics.lrc'), lrc);
  await page.evaluate(async (data) => {
    const c = window.testEditor;
    const { vmd } = await (
      await fetch('/api/motions', { method: 'POST', body: Uint8Array.from(data) })
    ).json();
    await c.motion({ vmd, name: '右手挥两下 · 口型测试' });
    c.playing = false;
    c.seek(0);
    if (c.error) throw Error(c.error);
    const add = async (kind, sample) =>
      (await fetch('/api/space?kind=' + kind + '&sample=' + sample, { method: 'POST' })).json();
    const hall = await add('stage', 'hall'),
      lamp = await add('prop', 'lamp');
    lamp.position = [0, 0, 0];
    lamp.scale = 1.25;
    lamp.rotation = [0, 0, -70];
    lamp.attach = { model: c.actor.id, bone: '右手首' };
    if (!(await c.apply({ ...c.project, objects: [hall, lamp] }, '布置空间'))) throw Error(c.error);
    const p = c.film;
    const moves = structuredClone(p.moves);
    for (const [i, name] of ['全景', '特写', '中景'].entries()) {
      const k = moves[name][300 * i];
      moves[name][300 * i + 299] = {
        ...k,
        distance: k.distance * 0.9,
        alpha: k.alpha + 0.14,
        interpolation: Array(6).fill([53, 74, 0, 127]).flat(),
      };
    }
    c.configure({ moves });
  }, Array.from(sample));
  await stable(4);
  await button('查看波形');
  await page.locator('.tl-wave').waitFor();
  const samples = await edit(() => {
    const w = window.testEditor.wave;
    return [w.duration, w.peaks.length, w.peaks[60], w.peaks[3540]];
  });
  console.log('波形', samples);
  assert.deepEqual(samples.slice(0, 2), [30, 3600]);
  assert.ok(samples[2] > 0.6 && samples[3] > 0.6);
  const weights = async (f) =>
    page.evaluate(async (frame) => {
      const c = window.testEditor;
      c.seek(frame);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return [...c.stage.items.values()].map((i) =>
        ['あ', 'まばたき'].map((name) => i.model.getMorphWeights()[i.names.indexOf(name)])
      );
    }, f);
  const base = await weights(36);
  console.log('原动作', base);
  assert.ok(Math.abs(base[0][0] - 0.12) < 0.0001 && Math.abs(base[0][1] - 0.65) < 0.0001);
  await button('歌词与口型');
  await field('口型演员').selectOption(await edit(() => window.testEditor.project.actors[0].id));
  await field('导入 LRC').setInputFiles(path.join(output, 'lyrics.lrc'));
  await button('自动口型');
  await wait(() => window.testEditor.actor.voice?.keys[36]);
  await page.locator('.tl-lyric').first().click();
  assert.equal(await edit(() => window.testEditor.frame), 30);
  const generated = await weights(36);
  const auto = await edit(() => window.testEditor.actor.voice.keys[36].あ);
  console.log('自动口型', generated, auto);
  assert.ok(auto > 0.2 && Math.abs(generated[0][0] - auto) < 0.0001);
  assert.deepEqual(generated[1], base[1]);
  assert.equal(generated[0][1], base[0][1]);
  const slider = field('口型 あ');
  await slider.focus();
  await slider.press('End');
  await slider.press('ArrowLeft');
  await button('记录修正');
  const corrected = await weights(36);
  console.log('修正', corrected);
  assert.ok(Math.abs(corrected[0][0] - 0.99) < 0.0001);
  assert.equal(corrected[0][1], base[0][1]);
  assert.deepEqual(corrected[1], base[1]);
  await edit(() => window.testEditor.undo());
  await wait(() => window.testEditor.canEdit && !window.testEditor.actor.expressions?.[36]);
  assert.deepEqual(await weights(36), generated);
  await edit(() => window.testEditor.undo(true));
  await wait(() => window.testEditor.canEdit && !!window.testEditor.actor.expressions?.[36]);
  assert.deepEqual(await weights(36), corrected);
  assert.ok(Math.abs((await weights(18))[0][0] - 0.12) < 0.0001);
  await wait(() => document.querySelector('input[aria-label="口型 あ"]').value === '0.12');
  await button('清除歌词');
  assert.ok(Math.abs((await weights(18))[0][0] - 0.12) < 0.0001);
  assert.deepEqual(await weights(36), corrected);
  await edit(() => window.testEditor.undo());
  await wait(() => window.testEditor.canEdit && !!window.testEditor.actor.voice);
  await weights(36);
  const dl = page.waitForEvent('download');
  await button('导出口型 VMD');
  const file = path.join(output, 'voice.vmd');
  await (await dl).saveAs(file);
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.readUInt32LE(50), 0);
  const count = bytes.readUInt32LE(54);
  const decoder = new TextDecoder('shift_jis');
  const actual = {};
  for (let j = 0; j < count; j++) {
    const n = 58 + 23 * j,
      name = decoder.decode(bytes.subarray(n, n + 15)).split('\0')[0];
    (actual[bytes.readUInt32LE(n + 15)] ??= {})[name] = bytes.readFloatLE(n + 19);
  }
  const expected = await edit(() => {
    const a = window.testEditor.actor;
    return { ...a.voice.keys, 36: { ...a.voice.keys[36], ...a.expressions[36] } };
  });
  assert.equal(count, Object.keys(expected).length * 5);
  assert.deepEqual(Object.keys(actual), Object.keys(expected));
  let error = 0;
  for (const [frame, values] of Object.entries(expected))
    for (const [name, x] of Object.entries(values))
      error = Math.max(error, Math.abs(actual[frame][name] - x));
  assert.ok(error < 1e-6);
  console.log('VMD 回读', count, error);
  const original = hash(source);
  assert.equal(hash(fs.readFileSync(sourceFile)), original);
  const testFile = path.join(
    output,
    'assets',
    path.basename(await edit(() => window.testEditor.actor.motion.vmd))
  );
  assert.equal(hash(fs.readFileSync(testFile)), hash(sample));
  fs.writeFileSync(
    path.join(output, 'voice.json'),
    JSON.stringify(
      { base, generated, corrected, samples, count, error, original, fixture: hash(sample) },
      null,
      2
    )
  );
  await edit(() => {
    const c = window.testEditor;
    c.update(
      {
        keys: { 0: { 頭: [0, 0, 0] }, 330: { 頭: [-4, 6, 0] }, 630: { 頭: [0, -4, 0] } },
        expressions: { ...c.actor.expressions, 0: { 笑い: 0 }, 360: { 笑い: 0.18 }, 720: { 笑い: 0 } },
      },
      '点头与微笑'
    );
    c.seek(36);
  });
  await page.mouse.move(620, 110);
  for (const [width, height, tag] of [
    [1600, 1000, 'voice-wide'],
    [1024, 768, 'voice-compact'],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator('.voice-tools').evaluate((el) => (el.scrollTop = 0));
    await shot(tag);
    assert.ok(
      await edit(() =>
        [...document.querySelectorAll('.voice-tools,.voice-body')].every(
          (e) => e.scrollWidth <= e.clientWidth + 1
        )
      )
    );
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.getByRole('button', { name: '收起 ﹀', exact: true }).click();
  for (const [key, name] of [
    ['2', 'ground'],
    ['3', 'top'],
    ['1', 'front'],
  ]) {
    await page.keyboard.press(key);
    await page.waitForSelector('[data-view=' + name + '].active');
    await shot(name);
  }
  await click('#quickSnapBtn');
  await button('机位');
}
export const sampleFrames = [0, 150, 299, 300, 450, 599, 600, 750, 899];
export async function sampleProject(page, frames = sampleFrames) {
  return page.evaluate((frames) => {
    const c = window.testEditor,
      s = c.stage;
    const prop = c.project.objects.find((o) => o.attach);
    const key = s.objects.get(prop.id).key;
    return frames.map((frame) => {
      const time = frame / 30;
      if (!s.evaluate(time, c.loop, false)) throw Error('求值未完成 ' + frame);
      const pose = s.studio.sample(time);
      const row = [
        time,
        pose.distance,
        pose.rotation.x,
        pose.rotation.y,
        pose.rotation.z,
        pose.target.x,
        pose.target.y,
        pose.target.z,
        pose.fov,
        ...s.engine.modelInstances.get(key).parent.rootMatrix,
        ...[...s.items.values()].flatMap((i) => [
          ...i.model.getMorphWeights(),
          ...i.model.getBoneWorldMatrix('頭'),
        ]),
      ];
      if (!row.every(Number.isFinite)) throw Error('求值含非有限值 ' + frame);
      return row;
    });
  }, frames);
}

// 在隔离测试页内只记录完成求值的帧，分段重演的中间步不会进入编码器。
export function observeEncodedPoses() {
  const c = window.testEditor,
    s = c.stage,
    engine = s.engine;
  const evaluate = s.evaluate,
    rows = [],
    bones = {},
    movingActors = new Set();
  s.evaluate = function (time, ...args) {
    const ready = evaluate.call(this, time, ...args);
    if (ready && c.exporting) {
      const enabled = engine.getPhysicsEnabled();
      rows.push([time, enabled, enabled ? s.replay.tick : null]);
      const frame = rows.length - 1;
      if ([150, 450, 750].some((n) => Math.abs(n - frame) <= 1)) {
        for (const [id, item] of s.items) {
          const matrices = item.model.getWorldMatrices().map((m) => Array.from(m.values));
          const dynamic = [];
          let velocity = 0;
          const length = Math.round(item.duration * 120);
          const reset = Boolean(c.loop && length && (frame * 4) % length === 0);
          if (enabled) {
            const store = engine.modelInstances.get(item.key).physics.getStore();
            for (const v of store.linearVelocities) velocity = Math.max(velocity, Math.abs(v));
            for (let k = 0; k < store.count; k++) {
              if (store.invMass[k] > 0 && store.boneIndex[k] >= 0) dynamic.push(store.boneIndex[k]);
            }
          }
          (bones[id] ??= []).push({ frame, matrices, dynamic, reset, velocity });
        }
      }
      if (enabled && movingActors.size < 2) {
        for (const [id, item] of s.items) {
          const store = engine.modelInstances.get(item.key).physics.getStore();
          if (
            store.linearVelocities.some((v, k) => store.invMass[Math.floor(k / 3)] > 0 && Math.abs(v) > 1e-4)
          )
            movingActors.add(id);
        }
      }
    }
    return ready;
  };
  window.finishPoseTrace = () => {
    s.evaluate = evaluate;
    delete window.finishPoseTrace;
    return { rows, bones, movingActors: [...movingActors] };
  };
}

export function verifyEncodedPoses({ rows, movingActors }, physics) {
  assert.equal(rows.length, 900, '有效求值帧数');
  assert.equal(new Set(movingActors).size, physics ? 2 : 0, '运动刚体所属演员数量');
  rows.forEach(([time, enabled, tick], index) => {
    assert.equal(time, index / 30, '输出取样时间');
    assert.equal(enabled, physics, '导出物理状态');
    if (physics) assert.equal(tick, index * 4, '输出物理步号');
  });
}

export function markerOffset(index, time, audioStart, videoStart) {
  assert.ok(Number.isFinite(audioStart) && Number.isFinite(videoStart), '缺少音视频流起点');
  const audio = audioStart + index / 48000,
    video = videoStart + time;
  return audio - video;
}

export async function collectCut(
  cut,
  sample = async () => {
    await new Promise(requestAnimationFrame);
    const c = window.testEditor,
      a = window.testMusic;
    if (!c.playing) throw Error('到达切点前播放已停止');
    return { time: c.time, audio: a.currentTime, paused: a.paused, seeking: a.seeking, monitor: c.monitor };
  }
) {
  const rows = [],
    deadline = performance.now() + 10000;
  do {
    if (performance.now() > deadline) throw Error('十秒内未完成切点采样 ' + cut);
    rows.push(await sample());
  } while (rows.at(-1).time < cut + 0.55);
  return rows;
}

export function verifyPhysicsDifference(off, on) {
  assert.equal(Object.keys(on).length, 2);
  for (const [id, samples] of Object.entries(on)) {
    assert.deepEqual(
      samples.map((s) => s.frame),
      [150, 450, 750].flatMap((n) => [n - 1, n, n + 1])
    );
    for (const { frame, matrices, dynamic, reset, velocity } of samples) {
      // 独立短动作在循环帧从零初始化。邻帧仍须有真实的物理写回。
      if (reset) {
        assert.equal(velocity, 0, '循环帧刚体没有重置');
        continue;
      }
      assert.ok(velocity > 0, '动态骨骼刚体未运动');
      const ref = off[id].find((s) => s.frame === frame);
      assert.ok(
        dynamic.some((b) => matrices[b].some((v, k) => Math.abs(v - ref.matrices[b][k]) > 1e-5)),
        '动态骨骼在物理开关两组没有差异 ' + id + ' / ' + frame
      );
    }
  }
}
