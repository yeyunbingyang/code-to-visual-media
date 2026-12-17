import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readPmxDocument } from '../node_modules/reze-engine/dist/pmx-document.js';
import { readFiles, storeScene } from './exchange.mjs';
import { atomic } from './store.mjs';
import { saveMedia } from './production.mjs';
import { importSpace } from './space.mjs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const title = (name) => path.posix.parse(name).name.trim().slice(0, 64) || '未命名';
function parse(input, document) {
  const files = document ? input : readFiles(input);
  const json = (name) => JSON.parse(Buffer.from(files[name]).toString('utf8'));
  if (!document && !files['scene.json']) throw Error('请选择含 scene.json 的 Reze 场景 ZIP');
  const doc = document ?? json('scene.json');
  if (![1, 2].includes(doc.version) || !Array.isArray(doc.assets?.models)) throw Error('场景版本不支持');
  const ext = !document && files['mmd-studio.json'] && json('mmd-studio.json');
  const rows = new Map();
  const add = (kind, file, name) => {
    if (!file || typeof file !== 'string') return;
    const key = kind + ':' + file;
    if (rows.has(key) && !name) return;
    const bytes = files?.[file];
    const supported =
      { motion: /\.vmd$/i, camera: /\.vmd$/i, music: /\.(mp3|wav|ogg|m4a|aac|flac)$/i, hdr: /\.hdr$/i }[
        kind
      ] ?? /\.pmx$/i;
    const error = !supported.test(file)
      ? '暂不支持此格式'
      : document && /^\/|[:\\]|(^|\/)\.\.\//.test(file)
        ? '外部引用，包内不可用'
        : files && !bytes
          ? '文件缺失'
          : ext?.hashes?.[file] && ext.hashes[file] !== hash(bytes)
            ? '校验失败'
            : '';
    rows.set(key, {
      key,
      kind,
      file,
      name: String(name || title(file)).slice(0, 64),
      size: bytes?.length ?? 0,
      error,
    });
  };
  for (const m of doc.assets.models) {
    add(m.stage ? 'stage' : m.prop ? 'prop' : 'actor', m.model);
    add('motion', m.animation);
    add('motion', m.morph);
  }
  for (const a of ext?.project?.actors ?? []) {
    add('actor', ext.lookup[a.asset.pmx], a.asset.character);
    for (const m of [a.motion, ...(a.cuts ?? []).map((c) => c.motion)])
      if (m) add('motion', ext.lookup[m.vmd], m.name);
  }
  for (const o of ext?.project?.objects ?? [])
    if (['stage', 'prop'].includes(o.kind)) add(o.kind, ext.lookup[o.asset.pmx], o.name);
  add('camera', doc.assets.cameraAnimation);
  add('music', doc.assets.audio, ext?.project?.production?.music?.name);
  add('hdr', doc.assets.hdri);
  const source = String(doc.name || 'Reze 场景').slice(0, 128);
  const credits = String(doc.credits || '').slice(0, 4000);
  return { files, rows, source, credits, hashes: ext?.hashes };
}

// 按 PMX 的贴图引用收集依赖，避免把同目录的其他角色、道具一起复制。
function selectModel(home, kind, file, files, hashes) {
  const data = Object.create(null);
  const raw = files[file];
  if (Buffer.from(raw.subarray(0, 4)).toString() !== 'PMX ') throw Error('PMX 文件头无效');
  const doc = readPmxDocument(Uint8Array.from(raw).buffer);
  // 消除工程内演员序号与文件名差异，贴图仍保持相对路径。
  const model = 'model.pmx';
  data[model] = raw;
  const used = new Set(
    doc.materials.flatMap((m) => [
      m.textureIndex,
      m.sphereMode ? m.sphereIndex : -1,
      m.toonShared ? -1 : m.toonIndex,
    ])
  );
  for (const i of used) {
    const tex = doc.textures[i];
    if (!tex) continue;
    const name = path.posix.join(path.posix.dirname(file), tex.replaceAll('\\', '/'));
    if (!/\.(png|bmp|jpe?g|webp|gif|tga|sph|spa|dds)$/i.test(name) || !files[name])
      throw Error('缺少贴图 ' + name);
    if (hashes?.[name] && hash(files[name]) !== hashes[name]) throw Error('贴图校验失败 ' + name);
    const rel = path.posix.relative(path.posix.dirname(file), name);
    if (rel.startsWith('../')) throw Error('贴图必须位于模型目录内');
    data[rel] = files[name];
  }
  data['scene.json'] = Buffer.from(
    JSON.stringify({ version: 2, assets: { models: [{ model, [kind]: true }] } })
  );
  const digest = createHash('sha256').update('materials-v1');
  for (const key of Object.keys(data).sort())
    digest.update(JSON.stringify([key, data[key].length])).update(data[key]);
  const result = storeScene(home, digest.digest(), data, '', false).standard;
  return (result.models[0] ?? result.objects[0]).asset;
}

export function materials(home, store) {
  const index = path.join(home, 'materials.json');
  const list = () => (fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, 'utf8')) : []);
  const save = (rows) => atomic(index, JSON.stringify(rows));
  function build(kind, file, bytes, name, source, pack) {
    let asset, location, frames;
    if (kind === 'motion' || kind === 'camera') {
      const data = Buffer.from(bytes);
      if (
        !/\.vmd$/i.test(file) ||
        data.length < 58 ||
        !data.toString('ascii', 0, 26).startsWith('Vocaloid Motion Data')
      )
        throw Error('无效的 VMD 文件');
      const bones = data.readUInt32LE(50),
        pos = 54 + bones * 111;
      if (pos + 4 > data.length) throw Error('动作骨骼数据不完整');
      const morphs = data.readUInt32LE(pos),
        end = pos + 4 + morphs * 23;
      if (end > data.length) throw Error('表情数据不完整');
      if (kind === 'motion') {
        if (!bones && !morphs) throw Error('没有动作或表情关键帧，请检查是否为镜头文件');
        frames = 0;
        for (let i = 54; i < pos; i += 111) frames = Math.max(frames, data.readUInt32LE(i + 15));
        for (let i = pos + 4; i < end; i += 23) frames = Math.max(frames, data.readUInt32LE(i + 15));
      } else if (
        end + 4 > data.length ||
        !data.readUInt32LE(end) ||
        end + 4 + data.readUInt32LE(end) * 61 > data.length
      )
        throw Error('镜头轨无效');
      location = store.importMotion(data).vmd;
    } else if (kind === 'music' || kind === 'hdr') {
      if ((kind === 'hdr') !== /\.hdr$/i.test(file)) throw Error('媒体类型不匹配');
      location = saveMedia(home, path.posix.basename(file), Buffer.from(bytes)).path;
    } else if (['stage', 'prop', 'actor'].includes(kind)) {
      if (pack) asset = selectModel(home, kind, file, pack.files, pack.hashes);
      else if (/\.glb$/i.test(file) && kind !== 'actor') asset = importSpace(home, kind, file, bytes).asset;
      else {
        const files = /\.zip$/i.test(file) ? readFiles(bytes) : { [file]: bytes };
        const names = Object.keys(files).filter((k) => /\.pmx$/i.test(k));
        if (names.length !== 1) throw Error('请提供一份 PMX 或含单个 PMX 和贴图的 ZIP');
        asset = selectModel(home, kind, names[0], files);
      }
      asset.character = name;
      location = asset.pmx;
    } else throw Error('未知素材类别');
    return {
      id: hash(kind + ':' + location),
      kind,
      name,
      source,
      credits: pack?.credits || '',
      size: bytes.length,
      path: location,
      asset,
      frames,
      added: Date.now(),
      favorite: false,
    };
  }
  function commit(items) {
    const rows = list(),
      map = new Map(rows.map((x) => [x.id, x]));
    for (const x of items)
      if (!map.has(x.id)) {
        rows.unshift(x);
        map.set(x.id, x);
      }
    save(rows);
    return items.map((x) => map.get(x.id));
  }
  return {
    list,
    actors: () =>
      list()
        .filter((x) => x.kind === 'actor')
        .map((x) => ({ ...x.asset, character: x.name })),
    inspect(input, document) {
      const { rows, source, credits } = parse(input, document);
      return [...rows.values()].map((row) => ({ ...row, source, credits }));
    },
    take(input, keys, document) {
      if (!Array.isArray(keys) || !keys.length || keys.some((k) => typeof k !== 'string'))
        throw Error('请勾选素材');
      const pack = parse(input, document);
      const rows = [...new Set(keys)].map((key) => {
        const r = pack.rows.get(key);
        if (!r || r.error) throw Error(r?.error || '所选素材不存在');
        return r;
      });
      return commit(rows.map((r) => build(r.kind, r.file, pack.files[r.file], r.name, pack.source, pack)));
    },
    add(kind, file, bytes) {
      if (!file || file.length > 200 || /[\\/:]/.test(file)) throw Error('文件名无效');
      return commit([build(kind, file, bytes, title(file), file)])[0];
    },
    update(id, patch) {
      const rows = list(),
        r = rows.find((x) => x.id === id);
      if (!r) throw Error('素材不存在');
      if (patch.remove === true) rows.splice(rows.indexOf(r), 1);
      else {
        if (patch.name !== undefined) {
          if (typeof patch.name !== 'string' || !patch.name.trim() || patch.name.length > 64)
            throw Error('名称限 1 至 64 字');
          r.name = patch.name.trim();
          if (r.asset) r.asset.character = r.name;
        }
        if (typeof patch.favorite === 'boolean') r.favorite = patch.favorite;
      }
      save(rows);
      return rows;
    },
  };
}
