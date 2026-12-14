import fs from 'node:fs';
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

export function validate(p) {
  if (p?.version !== 1) throw Error('不支持的工程版本，请用匹配的版本打开');
  const light = p.light;
  if (
    !uuid.test(p.id) ||
    !text(p.title) ||
    !Array.isArray(p.actors) ||
    new Set(p.actors.map((a) => a.id)).size !== p.actors.length ||
    !['studio-dark', 'studio-light', 'studio-rim'].includes(light?.presetId) ||
    ![light.keyIntensity, light.rimIntensity].every(Number.isFinite) ||
    ![light.gridVisible, light.shadowEnabled, p.physics].every((v) => typeof v === 'boolean')
  )
    throw Error('工程结构不完整');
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
        ([frame, pose]) => /^\d+$/.test(frame) && record(pose) && Object.values(pose).every(triple)
      ) ||
      !record(a.morphs) ||
      !Object.values(a.morphs).every(Number.isFinite) ||
      (a.motion !== null &&
        (!text(a.motion?.name) || !relative(a.motion.vmd) || !/\.vmd$/i.test(a.motion.vmd)))
    )
      throw Error('演员数据无效，请检查素材引用和变换');
  }
  return p;
}

function atomic(file, data) {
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
