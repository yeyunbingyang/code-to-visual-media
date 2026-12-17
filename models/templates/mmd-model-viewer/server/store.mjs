import fs from 'node:fs';
import { validateFilm } from './production.mjs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const text = (value) => typeof value === 'string' && value.trim() && value.length <= 512;
const triple = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const record = (v) => v && typeof v === 'object' && !Array.isArray(v);
const relative = (v) =>
  text(v) &&
  !v.includes(':') &&
  !v.includes('\\') &&
  v.split('/').every((part) => part && part !== '..' && part !== '.');
const hash = (data) => createHash('sha256').update(data).digest('hex');
const motion = (m) =>
  text(m?.name) &&
  relative(m.vmd) &&
  /\.vmd$/i.test(m.vmd) &&
  (m.legLength === undefined || (Number.isFinite(m.legLength) && m.legLength > 0));
const frameNumber = (v) => Number.isSafeInteger(v) && v >= 0 && v <= 0xffffffff;
const frameKey = (key) => frameNumber(+key) && String(+key) === key;
const weight = (n) => Number.isFinite(n) && n >= 0 && n <= 1;
function validTimeline(a) {
  if (
    a.mouthEdits !== undefined &&
    (!Array.isArray(a.mouthEdits) ||
      a.mouthEdits.length > 5 ||
      !a.mouthEdits.every((n) => ['あ', 'い', 'う', 'え', 'お'].includes(n)))
  )
    return false;
  if (a.voice !== undefined) {
    const v = a.voice;
    if (
      !text(v?.name) ||
      (v.source != null && (!relative(v.source) || !/^_local\/[a-f0-9]{64}\.\w+$/.test(v.source))) ||
      !Array.isArray(v.lyrics) ||
      !v.lyrics.length ||
      v.lyrics.length > 4000 ||
      !v.lyrics.some((c) => c?.text) ||
      !v.lyrics.every(
        (c, i) =>
          frameNumber(c?.frame) &&
          c.frame <= 36000 &&
          (!i || v.lyrics[i - 1].frame < c.frame) &&
          typeof c.text === 'string' &&
          c.text.length <= 512
      ) ||
      !record(v.keys) ||
      !Object.entries(v.keys).every(
        ([f, values]) =>
          frameKey(f) &&
          +f <= 36000 &&
          record(values) &&
          Object.entries(values).every(([k, n]) => ['あ', 'い', 'う', 'え', 'お'].includes(k) && weight(n))
      )
    )
      return false;
  }
  if (a.cuts !== undefined) {
    if (!Array.isArray(a.cuts) || (a.cuts[0]?.motion?.vmd ?? null) !== (a.motion?.vmd ?? null)) return false;
    let free = 0;
    for (const cut of a.cuts) {
      if (
        !motion(cut?.motion) ||
        ![cut.from, cut.to, cut.fade, cut.frames].every(frameNumber) ||
        cut.from >= cut.to ||
        cut.to > cut.frames ||
        cut.fade >= cut.to - cut.from ||
        cut.fade > Math.max(0, free - 1)
      )
        return false;
      free = cut.to - cut.from - cut.fade;
    }
  }
  if (
    a.expressions !== undefined &&
    (!record(a.expressions) ||
      !Object.entries(a.expressions).every(
        ([f, values]) => frameKey(f) && record(values) && Object.values(values).every(weight)
      ))
  )
    return false;
  return (
    a.curves === undefined ||
    (record(a.curves) &&
      Object.entries(a.curves).every(
        ([lane, keys]) =>
          ['keys', 'expressions'].includes(lane) &&
          record(keys) &&
          Object.entries(keys).every(
            ([f, c]) =>
              frameKey(f) &&
              a[lane]?.[f] &&
              (c === 'hold' || c === 'linear' || (Array.isArray(c) && c.length === 4 && c.every(weight)))
          )
      ))
  );
}

export function validate(p) {
  validateFilm(p?.production);
  if (p?.version !== 1) throw Error('不支持的工程版本，请用匹配的版本打开');
  const light = p.light;
  if (
    !uuid.test(p.id) ||
    (p.loop !== undefined && typeof p.loop !== 'boolean') ||
    !text(p.title) ||
    !Array.isArray(p.actors) ||
    new Set(p.actors.map((a) => a.id)).size !== p.actors.length ||
    !['studio-dark', 'studio-light', 'studio-rim'].includes(light?.presetId) ||
    ![light.keyIntensity, light.rimIntensity].every(Number.isFinite) ||
    ![light.gridVisible, light.shadowEnabled, p.physics].every((v) => typeof v === 'boolean')
  )
    throw Error('工程结构不完整');
  const actors = new Set(p.actors.map((a) => a.id));
  const ids = new Set(actors);
  const anchor = (r) => actors.has(r?.model) && text(r.bone);
  const objects = p.objects === undefined ? [] : p.objects;
  if (!Array.isArray(objects) || objects.filter((o) => o.kind === 'stage' && !o.companionStage).length > 1)
    throw Error('仅允许一座主舞台');
  for (const o of objects) {
    if (
      !uuid.test(o.id) ||
      ids.has(o.id) ||
      !['stage', 'prop'].includes(o.kind) ||
      (o.companionStage !== undefined && (o.kind !== 'stage' || o.companionStage !== true)) ||
      !text(o.name) ||
      !relative(o.asset?.pmx) ||
      !/\.pmx$/i.test(o.asset.pmx) ||
      !text(o.asset.character) ||
      !text(o.asset.version) ||
      !/^[a-f0-9]{64}$/.test(o.asset.hash) ||
      !triple(o.position) ||
      !triple(o.rotation) ||
      !Number.isFinite(o.scale) ||
      o.scale <= 0 ||
      typeof o.visible !== 'boolean' ||
      typeof o.locked !== 'boolean' ||
      (o.motion != null && !motion(o.motion)) ||
      (o.attach !== undefined && (o.kind !== 'prop' || !anchor(o.attach)))
    )
      throw Error('舞台、道具或挂接目标无效');
    ids.add(o.id);
  }
  for (const r of Object.values(p.production?.follow ?? {}))
    if (!anchor(r) || !triple(r.origin)) throw Error('跟随机位目标无效');
  for (const a of p.actors) {
    if (
      !uuid.test(a.id) ||
      !text(a.name) ||
      !relative(a.asset?.pmx) ||
      !/\.pmx$/i.test(a.asset.pmx) ||
      !text(a.asset.character) ||
      !text(a.asset.version) ||
      !/^[a-f0-9]{64}$/.test(a.asset.hash) ||
      !triple(a.position) ||
      !triple(a.rotation) ||
      !Number.isFinite(a.scale) ||
      a.scale <= 0 ||
      typeof a.visible !== 'boolean' ||
      typeof a.locked !== 'boolean' ||
      !record(a.keys) ||
      !Object.entries(a.keys).every(
        ([frame, pose]) => frameKey(frame) && record(pose) && Object.values(pose).every(triple)
      ) ||
      !record(a.morphs) ||
      (a.finishes !== undefined &&
        (!record(a.finishes) ||
          !Object.values(a.finishes).every((v) => ['warm', 'cool', 'matte', 'silver'].includes(v)))) ||
      !Object.values(a.morphs).every(Number.isFinite) ||
      (a.motion !== null && !motion(a.motion)) ||
      !validTimeline(a)
    )
      throw Error('演员数据无效，请检查素材引用和变换');
  }
  return p;
}

export function atomic(file, data) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temp, data, { flag: 'wx', flush: true });
    if (hash(fs.readFileSync(temp)) !== hash(data)) throw Error('写入校验失败');
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

export function openStore(root) {
  for (const dir of ['projects', 'autosave', 'assets', 'exports', 'cache', 'logs'])
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  function file(id, kind) {
    if (!uuid.test(id) || !['projects', 'autosave', 'backup'].includes(kind)) throw Error('工程标识无效');
    return path.join(
      root,
      kind === 'backup' ? 'projects' : kind,
      id + (kind === 'backup' ? '.bak' : '') + '.json'
    );
  }
  function read(id, kind = 'projects') {
    const raw = fs.readFileSync(file(id, kind), 'utf8');
    const project = validate(JSON.parse(raw));
    if (kind !== 'autosave' && project.id !== id) throw Error('工程标识不匹配');
    return { project, revision: hash(raw) };
  }
  function list() {
    const rows = [];
    for (const dir of ['projects', 'autosave']) {
      for (const entry of fs.readdirSync(path.join(root, dir))) {
        const id = entry.split('.')[0];
        if (!uuid.test(id)) continue;
        const kind = dir === 'projects' && entry === id + '.bak.json' ? 'backup' : dir;
        if (path.basename(file(id, kind)) !== entry) continue;
        try {
          const time = fs.statSync(file(id, kind)).mtimeMs;
          const { project } = read(id, kind);
          rows.push({ id, title: project.title, kind, time });
        } catch {
          rows.push({ id, kind, time: 0, title: '工程损坏或版本不兼容', invalid: true });
        }
      }
    }
    return rows.sort((a, b) => b.time - a.time);
  }
  function save({ project, revision, draft = false, session }) {
    const { id } = validate(project);
    const target = file(id, 'projects');
    // 一个编辑窗口的一次打开对应一个恢复文件。冲突只阻止覆盖正式稿。
    const recovery = file(session, 'autosave');
    const raw = JSON.stringify(project);
    if (draft) {
      atomic(recovery, raw);
      return { revision };
    }
    const previous = fs.existsSync(target) ? read(id) : null;
    if ((previous?.revision ?? null) !== revision) throw Error('磁盘工程已变化，请另存副本或重新打开');
    if (previous && previous.revision !== hash(raw)) atomic(file(id, 'backup'), fs.readFileSync(target));
    atomic(target, raw);
    fs.rmSync(recovery, { force: true });
    return { revision: hash(raw) };
  }
  function importMotion(bytes) {
    if (!bytes.subarray(0, 26).toString().startsWith('Vocaloid Motion Data')) throw Error('无效的 VMD');
    const name = hash(bytes) + '.vmd';
    const dest = path.join(root, 'assets', name);
    if (!fs.existsSync(dest)) atomic(dest, bytes);
    return { vmd: '_local/' + name };
  }
  return { read, list, save, importMotion };
}

export function resolveAsset(root, name) {
  if (!relative(name)) throw Error('无效的素材路径');
  const real = fs.realpathSync(root);
  const target = fs.realpathSync(path.join(real, name));
  if (!target.startsWith(real + path.sep) || !fs.statSync(target).isFile()) throw Error('找不到素材');
  return target;
}

export function catalog(root) {
  const items = JSON.parse(
    fs.readFileSync(resolveAsset(root, 'catalog.json'), 'utf8').replace(/^\uFEFF/, '')
  );
  return items.map((item) => {
    try {
      const digest = hash(fs.readFileSync(resolveAsset(root, item.pmx)));
      return { ...item, hash: digest };
    } catch {
      return { ...item, hash: '' };
    }
  });
}
