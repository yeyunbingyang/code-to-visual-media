import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject } from '../engine/core/project.ts';
import { sample, tracksOf, lerp, lastFrame, record } from '../engine/core/timeline.ts';
import { validate } from '../server/store.mjs';
import * as voice from '../engine/audio/voice.ts';
const project = newProject({ character: '演员', version: '原版', pmx: 'a.pmx', hash: 'a'.repeat(64) });
const actor = project.actors[0];
test('清除或替换歌词后保留修正，单键不外推到原动作', () => {
  const a = {
    ...actor,
    voice: {
      name: 'a.lrc',
      lyrics: [{ frame: 30, text: '啊' }],
      keys: { 30: { あ: 0 }, 36: { あ: 0.72 }, 60: { あ: 0 } },
    },
  };
  const edit = record(a, 36, { expressions: { あ: 0.99 } });
  for (const voice of [undefined, { ...a.voice, keys: {} }]) {
    const track = tracksOf({ ...a, ...edit, voice }).expressions;
    assert.equal(sample(track, 18, lerp).あ, undefined);
    assert.equal(sample(track, 36, lerp).あ, 0.99);
    assert.equal(sample(track, 60, lerp).あ, undefined);
  }
});
test('LRC 支持多时间戳、偏移、空行收口与小数精度，拒绝无可用歌词', () => {
  assert.deepEqual(voice.parseLrc('\ufeff[ar:本机]\n[00:02.1][00:01.100]啊\n[00:03.10]\n[offset:-100]'), [
    { frame: 30, text: '啊' },
    { frame: 60, text: '啊' },
    { frame: 90, text: '' },
  ]);
  assert.throws(() => voice.parseLrc('[00:72.3]a\n普通文本'));
  assert.throws(() => voice.parseLrc('[00:01.00]'));
});
test('双声道分开统计，反相不抵消，生成口型与歌词绑定，静音段闭嘴', () => {
  const left = Float32Array.from({ length: 3000 }, (_, i) => (i < 1500 ? 0.5 : 0));
  const wave = voice.analyze([left, left.map((v) => -v)], 1000);
  assert.equal(wave.duration, 3);
  assert.equal(wave.peaks[0], 0.5);
  assert.equal(wave.peaks.at(-1), 0);
  const lyrics = voice.parseLrc('[00:00]啊\n[00:01]咿\n[00:02]呜');
  const keys = voice.generate(lyrics, 90, voice.vowels, wave);
  assert.ok(keys[6].あ > 0.4);
  assert.ok(keys[36].い > 0.4);
  assert.equal(keys[66].う, 0);
  assert.throws(() => voice.generate(lyrics, 90, []));
});
test('修正只覆盖相邻生成键之间的同名通道，保留原动作和眨眼，校验工程与末帧', () => {
  const lyrics = [{ frame: 30, text: '啊' }],
    keys = { 30: { あ: 0 }, 36: { あ: 0.7 }, 42: { あ: 0.4 }, 48: { あ: 0 } };
  const a = {
    ...actor,
    voice: { name: '测试.lrc', lyrics, keys },
    expressions: { 36: { あ: 0.2, まばたき: 0.6 } },
  };
  const track = tracksOf(a).expressions;
  const read = (f) => ({ ...{ あ: 0.9 }, ...sample(track, f, lerp) });
  assert.equal(read(29).あ, 0.9);
  assert.equal(read(36).あ, 0.2);
  assert.equal(read(42).あ, 0.4);
  assert.equal(read(49).あ, 0.9);
  assert.equal(read(42).まばたき, 0.6);
  assert.equal(keys[36].あ, 0.7);
  assert.equal(lastFrame(a), 48);
  validate({ ...project, actors: [a] });
  for (const patch of [
    { lyrics: [] },
    { lyrics: [{ frame: -1, text: 'a' }] },
    { keys: { 0: { あ: 2 } } },
    { keys: { 0: { まばたき: 1 } } },
  ])
    assert.throws(() => validate({ ...project, actors: [{ ...a, voice: { ...a.voice, ...patch } }] }));
});
