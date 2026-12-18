import fs from 'node:fs';
import { checkHDR } from '../engine/core/hdr.mjs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const between = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
const triple = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => between(n, -100000, 100000));
const record = (v) => v && typeof v === 'object' && !Array.isArray(v);
const lamp = (l) => l && triple(l.pos) && /^#[\da-f]{6}$/i.test(l.color) && between(l.power, 0, 10);
const rig = (r) => r && lamp(r.key) && lamp(r.fill) && lamp(r.rim);
const track = (a, test) =>
  record(a) && Object.entries(a).every(([k, v]) => /^(0|[1-9]\d{0,7})$/.test(k) && test(v));
const media = (m, ext) =>
  !m ||
  (typeof m.name === 'string' &&
    m.name.length <= 512 &&
    /^_local\/[\da-f]{64}\.\w+$/.test(m.path) &&
    ext.test(m.path));
const shot = (s) =>
  triple(s?.target) &&
  [s.alpha, s.beta, s.roll ?? 0].every(Number.isFinite) &&
  between(s.distance, 0.001, 1e5) &&
  between(s.fov, 0.001, 3.14) &&
  (s.interpolation === undefined ||
    (Array.isArray(s.interpolation) &&
      s.interpolation.length === 24 &&
      s.interpolation.every((v) => Number.isInteger(v) && between(v, 0, 127))));
export function validateFilm(p) {
  if (p === undefined) return;
  if (
    !record(p) ||
    !record(p.cameras) ||
    !Object.entries(p.cameras).every(([name, s]) => ['全景', '特写', '中景'].includes(name) && shot(s)) ||
    (p.moves !== undefined &&
      (!record(p.moves) ||
        !Object.entries(p.moves).every(([name, t]) => Object.hasOwn(p.cameras, name) && track(t, shot)))) ||
    (p.follow !== undefined &&
      (!record(p.follow) ||
        !Object.entries(p.follow).every(
          ([name, r]) => Object.hasOwn(p.cameras, name) && triple(r?.origin)
        ))) ||
    !track(p.switches, (k) => typeof k === 'string' && Object.hasOwn(p.cameras, k)) ||
    !track(p.lamps, rig) ||
    (p.rig !== undefined && !rig(p.rig)) ||
    !media(p.hdr, /\.hdr$/) ||
    !media(p.music, /\.(mp3|wav|ogg|m4a|aac|flac)$/) ||
    typeof p.reflection !== 'boolean' ||
    typeof p.portrait !== 'boolean' ||
    ![720, 1080, 2160].includes(p.size) ||
    ![24, 30, 60].includes(p.fps) ||
    !['studio', 'green', 'alpha'].includes(p.background) ||
    !between(p.seconds, 1, 120) ||
    !Number.isInteger(p.seconds) ||
    !between(p.exposure, -5, 5) ||
    !between(p.saturation, 0, 2) ||
    !between(p.contrast, 0.1, 2) ||
    !between(p.focus, 0, 500) ||
    !between(p.bloom, 0, 5) ||
    !between(p.aperture, 0, 8)
  )
    throw Error('影棚、机位、音轨或输出参数无效');
}
export function saveMedia(home, name, data) {
  const ext = path.extname(name).toLowerCase();
  if (data.length > 96 * 1024 * 1024) throw Error('媒体文件上限 96 MB');
  if (ext === '.hdr') checkHDR(data);
  if (!data.length || !/^\.(hdr|mp3|wav|ogg|m4a|aac|flac)$/.test(ext) || name.length > 512)
    throw Error('不支持的音频或环境文件');
  const file = createHash('sha256').update(data).digest('hex') + ext;
  const dest = path.join(home, 'assets', file);
  if (!fs.existsSync(dest) || !fs.readFileSync(dest).equals(data)) {
    const temp = dest + '.' + randomUUID() + '.tmp';
    try {
      fs.writeFileSync(temp, data, { flag: 'wx', flush: true });
      if (!fs.readFileSync(temp).equals(data)) throw Error('媒体写入校验失败');
      fs.renameSync(temp, dest);
    } finally {
      fs.rmSync(temp, { force: true });
    }
  }
  return { path: '_local/' + file, name };
}
// 序列只在最后一帧校验成功后对外可见。所有路径均由服务端生成。
export function outputStore(home) {
  const pending = new Map();
  const stop = (id) => {
    const task = pending.get(id);
    if (!task) return;
    clearTimeout(task.timer);
    pending.delete(id);
    fs.rmSync(task.temp, { recursive: true, force: true });
  };
  function start(format, total) {
    if (
      !['mp4', 'png', 'stream'].includes(format) ||
      (format === 'stream' && total !== 1) ||
      !Number.isInteger(total) ||
      total < 1 ||
      total > 7200 ||
      pending.size >= 4
    )
      throw Error('输出任务参数无效或任务过多');
    const id = randomUUID();
    const temp = path.join(home, 'cache', 'render-' + id);
    fs.mkdirSync(temp);
    pending.set(id, {
      temp,
      format,
      total,
      count: 0,
      bytes: 0,
      timer: setTimeout(() => stop(id), 600000).unref(),
    });
    return { id };
  }
  // MP4 封装完成时需要回填 mdat 的长度。仅允许顺序追加或改写已写入的内容。
  function chunk(id, index, offset, data) {
    const t = pending.get(id);
    const end = offset + data.length;
    if (
      t?.format !== 'stream' ||
      t.count !== index ||
      !Number.isSafeInteger(offset) ||
      offset < 0 ||
      offset > t.bytes ||
      !data.length ||
      end > 2 ** 31 - 1 ||
      (offset < t.bytes && (offset < 8 || end > t.bytes)) ||
      (!index && data.toString('ascii', 4, 8) !== 'ftyp')
    )
      throw Error('视频分块或写入位置无效');
    try {
      const fd = fs.openSync(path.join(t.temp, 'video.mp4'), index ? 'r+' : 'wx');
      try {
        if (fs.writeSync(fd, data, 0, data.length, offset) !== data.length) throw Error('视频分块写入不完整');
      } finally {
        fs.closeSync(fd);
      }
      t.bytes = Math.max(t.bytes, end);
      t.timer.refresh();
      return { count: ++t.count };
    } catch (e) {
      stop(id);
      throw e;
    }
  }
  function finish(id, count, bytes) {
    const t = pending.get(id);
    if (t?.format !== 'stream' || !count || t.count !== count || t.bytes !== bytes)
      throw Error('视频尚未写完');
    const dest = path.join(home, 'exports', 'MMD-' + id + '.mp4');
    try {
      fs.renameSync(path.join(t.temp, 'video.mp4'), dest);
      return { path: dest };
    } finally {
      stop(id);
    }
  }
  function write(id, index, data) {
    const t = pending.get(id);
    if (!t || t.format === 'stream' || t.count !== index || index >= t.total)
      throw Error('任务已结束或帧序号错误');
    const movie = t.format === 'mp4';
    const file = movie ? 'video.mp4' : 'frame-' + String(index).padStart(6, '0') + '.png';
    if (
      movie
        ? t.total !== 1 || data.toString('ascii', 4, 8) !== 'ftyp'
        : data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
    )
      throw Error('输出数据无效');
    const out = path.join(t.temp, file);
    try {
      fs.writeFileSync(out, data, { flag: 'wx' });
      t.timer.refresh();
      if (++t.count < t.total) return { count: t.count };
      const dest = path.join(home, 'exports', 'MMD-' + id + (movie ? '.mp4' : ''));
      fs.renameSync(movie ? out : t.temp, dest);
      stop(id);
      return { path: dest };
    } catch (err) {
      stop(id);
      throw err;
    }
  }
  return { start, write, chunk, finish, stop };
}
