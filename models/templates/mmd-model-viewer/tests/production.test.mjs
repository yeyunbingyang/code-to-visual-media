import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { zipSync, unzipSync } from 'fflate';
import { SceneHistory } from '../lib/scene-history.ts';
import { createActor, newProject } from '../engine/core/project.ts';
import { defaults, lightAt, shotAt, dimensions, outputTime } from '../engine/core/production.ts';
import { importScene, exportScene, localCatalog } from '../server/exchange.mjs';
import { outputStore, validateFilm, saveMedia } from '../server/production.mjs';
import { openStore, validate } from '../server/store.mjs';

const dir = process.env.MMD_TEST_HOME || 'X:/mmd-qa/p2';
function folder(t) {
  fs.mkdirSync(dir, { recursive: true });
  const home = fs.mkdtempSync(path.join(dir, 'unit-'));
  openStore(home);
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}
const camera = { target: [1, 2, 3], distance: 60, alpha: Math.PI, beta: 1.57, fov: 0.59 };
const film = {
  ...defaults,
  cameras: { 全景: camera, 中景: { ...camera, distance: 30 } },
  switches: { 300: '中景' },
};
test('旧工程的第一笔机位和循环设置可以撤销并重做', () => {
  const p = newProject(),
    h = new SceneHistory();
  h.reset(p);
  const next = { ...p, production: film, loop: false };
  assert.ok(h.jump(next, '记录机位'));
  assert.equal(h.undo(), p);
  assert.equal(h.redo(), next);
  assert.ok(h.jump(p, '移除设置'));
  assert.equal(h.undo(), next);
  assert.throws(() => validate({ ...next, loop: 1 }));
});
test('灯光在子帧插值，切镜在目标帧生效，三种帧率使用绝对时间', () => {
  const rig = (x, color) => {
    const lamp = { pos: [x, 12, 3], color, power: x };
    return { key: lamp, fill: lamp, rim: lamp };
  };
  const p = { ...film, lamps: { 0: rig(0, '#ffffff'), 1: rig(4, '#000000') } };
  assert.equal(lightAt(p, 1 / 60).key.power, 2);
  assert.equal(lightAt(p, 1 / 60).fill.color, '#808080');
  assert.equal(lightAt(p, 1).rim.pos[0], 4);
  for (const fps of [24, 30, 60]) {
    assert.equal(shotAt(p, 10 - 1 / fps), '全景');
    assert.equal(shotAt(p, 10), '中景');
    const { width, height, frames } = dimensions({ ...p, portrait: true, fps });
    assert.deepEqual([width, height, frames], [1080, 1920, fps * 30]);
    const end = outputTime(frames - 1, fps);
    assert.equal(end.timestamp + end.duration, 30e6);
  }
  validateFilm(p);
  for (const patch of [
    { fps: 25 },
    { seconds: -1 },
    { switches: { 100: '特写' } },
    { lamps: { 0: {} } },
    { hdr: { path: '../../a.hdr' } },
    { size: 1440 },
  ]) {
    assert.throws(() => validateFilm({ ...p, ...patch }));
  }
});
test('4K 横竖屏按原时长计帧，编码配置随最高像素率调整，设备拒绝时禁用', async () => {
  const { videoConfig, supports4K } = await import('../engine/core/production.ts');
  for (const portrait of [true, false]) {
    for (const fps of [24, 30, 60]) {
      const p = { ...film, size: 2160, portrait, fps };
      assert.deepEqual(dimensions(p), {
        width: portrait ? 2160 : 3840,
        height: portrait ? 3840 : 2160,
        frames: 30 * fps,
      });
      validateFilm(p);
      const { width, height } = dimensions(p);
      const config = videoConfig(width, height, fps);
      assert.equal(config.codec, fps === 60 ? 'avc1.640034' : 'avc1.640033');
      assert.deepEqual([config.width, config.height, config.framerate], [width, height, fps]);
      assert.ok(config.bitrate >= 30000000);
      assert.ok(
        await supports4K(portrait, fps, 8192, async (spec) => spec.width === width && spec.height === height)
      );
      assert.equal(await supports4K(portrait, fps, 2048, async () => true), false);
      assert.equal(await supports4K(portrait, fps, 8192, async () => false), false);
      assert.equal(
        await supports4K(portrait, fps, 8192, async () => {
          throw Error('无设备');
        }),
        false
      );
    }
  }
  assert.equal(videoConfig(1920, 1080, 30).codec, 'avc1.64002a');
});
test('视频分块写入只允许顺序追加或回写已有区域，取消后不发布残片', (t) => {
  const home = folder(t),
    store = outputStore(home);
  const { id } = store.start('stream', 1);
  const head = Buffer.from('0000ftypabcd');
  assert.throws(() => store.chunk(id, 0, 1, head));
  assert.throws(() => store.chunk(id, 0, 0, Buffer.from('bad')));
  store.chunk(id, 0, 0, head);
  assert.throws(() => store.chunk(id, 0, 12, head));
  assert.throws(() => store.chunk(id, 1, 13, head));
  assert.throws(() => store.chunk(id, 1, -1, head));
  store.chunk(id, 1, 12, Buffer.from('1234'));
  store.chunk(id, 2, 8, Buffer.from('ABCD'));
  assert.throws(() => store.finish(id, 2, 16));
  assert.throws(() => store.finish(id, 3, 17));
  const { path: dest } = store.finish(id, 3, 16);
  assert.equal(fs.readFileSync(dest, 'utf8'), '0000ftypABCD1234');
  const next = store.start('stream', 1);
  store.chunk(next.id, 0, 0, head);
  store.stop(next.id);
  assert.throws(() => store.finish(next.id, 1, 12));
  assert.equal(fs.readdirSync(path.join(home, 'exports')).length, 1);
  assert.deepEqual(fs.readdirSync(path.join(home, 'cache')), []);
});
test('取消、乱序与写入失败后保留旧成片，丢弃未完成的任务', (t) => {
  const home = folder(t),
    store = outputStore(home);
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const { path: dest } = store.write(store.start('png', 1).id, 0, png);
  const { id } = store.start('png', 3);
  assert.throws(() => store.write(id, 1, png));
  store.write(id, 0, png);
  store.stop(id);
  assert.throws(() => store.write(id, 1, png));
  const next = store.start('mp4', 1);
  const original = fs.writeFileSync;
  try {
    fs.writeFileSync = () => {
      throw Error('ENOSPC');
    };
    assert.throws(() => store.write(next.id, 0, Buffer.from('0000ftyp')), /ENOSPC/);
  } finally {
    fs.writeFileSync = original;
  }
  assert.deepEqual(fs.readdirSync(path.join(home, 'cache')), []);
  assert.deepEqual(fs.readFileSync(path.join(dest, 'frame-000000.png')), png);
});
test('共享贴图进入两个 PMX 目录，迁移保留机位和角色，修改素材时拒绝导入', (t) => {
  const home = folder(t),
    dir = path.join(home, 'models');
  fs.mkdirSync(dir);
  const p = { ...newProject(), production: film };
  const textures = [];
  for (const name of ['甲', '乙']) {
    const pmx = 'models/' + name + '.pmx';
    fs.writeFileSync(path.join(home, pmx), name);
    p.actors.push(
      createActor(
        { pmx, hash: createHash('sha256').update(name).digest('hex'), character: name, version: '原版' },
        p.actors
      )
    );
    textures.push(['models/shared.png']);
  }
  fs.writeFileSync(path.join(dir, 'shared.png'), '图片');
  const zip = exportScene(home, home, { project: p, paths: textures });
  const files = unzipSync(zip);
  assert.ok(files['models/1/shared.png'] && files['models/0/shared.png']);
  const { project } = importScene(home, zip);
  assert.notEqual(project.id, p.id);
  assert.deepEqual(project.production, film);
  assert.equal(localCatalog(home).length, 2);
  const repeated = importScene(home, zip);
  assert.notEqual(repeated.project.id, project.id);
  assert.equal(repeated.project.actors[0].asset.pmx, project.actors[0].asset.pmx);
  assert.equal(localCatalog(home).length, 2);
  files['models/0/shared.png'][0] ^= 1;
  assert.throws(() => importScene(home, zipSync(files)), /校验/);
});
test('拒绝未知版本、越界路径和尺寸异常的环境贴图', (t) => {
  const home = folder(t);
  assert.throws(() => importScene(home, zipSync({ 'scene.json': Buffer.from('{"version":65}') })), /版本/);
  assert.throws(() => importScene(home, zipSync({ '../x.pmx': Buffer.from('x') })), /路径/);
  assert.throws(
    () =>
      saveMedia(home, 'a.hdr', Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 999999 +X 999999\n')),
    /像素/
  );
});
test('标准包缺少动作或使用错误资源类型时不登记素材', (t) => {
  const home = folder(t);
  const pack = (animation) =>
    zipSync({
      'scene.json': Buffer.from(
        JSON.stringify({ version: 2, assets: { models: [{ model: 'a.pmx', animation }] }, settings: {} })
      ),
      'a.pmx': Buffer.from('PMX '),
    });
  assert.throws(() => importScene(home, pack('a.pmx')), /动作/);
  assert.throws(() => importScene(home, pack('missing.vmd')), /缺少/);
  assert.deepEqual(localCatalog(home), []);
});
test('机位跟随首帧切点，避免上游静态预览使用错误机位', (t) => {
  const home = folder(t);
  const p = { ...newProject(), production: { ...film, switches: { 0: '中景' } } };
  const files = unzipSync(exportScene(home, home, { project: p, paths: [] }));
  assert.equal(JSON.parse(Buffer.from(files['scene.json'])).settings.camera.distance, 30);
});
test('重新导入同一音频修复残缺文件', (t) => {
  const home = folder(t),
    sample = Buffer.from('RIFF-test');
  const media = saveMedia(home, '双人.wav', sample);
  const file = path.join(home, 'assets', path.basename(media.path));
  fs.writeFileSync(file, sample.subarray(0, 3));
  assert.equal(saveMedia(home, '双人.wav', sample).path, media.path);
  assert.deepEqual(fs.readFileSync(file), sample);
});
