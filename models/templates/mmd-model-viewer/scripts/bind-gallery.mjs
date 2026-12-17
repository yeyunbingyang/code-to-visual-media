import { readPmxDocument } from '../node_modules/reze-engine/dist/pmx-document.js';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { bindScene, combineVmd } from '../server/bindings.mjs';
import { openStore, atomic, resolveAsset, validate } from '../server/store.mjs';

const home = path.resolve(process.env.MMD_HOME || 'X:/MMD-Studio');
const root = path.join(home, 'Reze-Gallery', '入库记录');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const docs = read(path.join(root, '原始场景.json'));
const records = read(path.join(root, '来源与去重.json')).records;
const library = new Map(read(path.join(home, 'materials.json')).map((x) => [x.id, x]));
const apply = process.argv.includes('--apply');
const store = openStore(home);
const local = (row) => {
  if (!row.path.startsWith('_local/')) throw Error('素材必须已入库');
  return fs.readFileSync(resolveAsset(path.join(home, 'assets'), row.path.slice(7)));
};
const hash = (data) => createHash('sha256').update(data).digest('hex');
const merge = (main, face) => {
  const bytes = combineVmd(local(main), local(face));
  return apply ? store.importMotion(bytes).vmd : '_local/' + hash(bytes) + '.vmd';
};
const results = [];
for (const [scene, doc] of Object.entries(docs)) {
  const warnings = [];
  const links = records.filter((x) => x.scene === scene);
  const byKey = new Map(links.map((x) => [x.key, library.get(x.id)]));
  const entry = { scene, warnings };
  results.push(entry);
  try {
    const p = bindScene(
      doc,
      (key) => byKey.get(key),
      merge,
      (row) => camera(local(row), warnings),
      warnings
    );
    const digest = hash('gallery:' + scene);
    p.id = [
      digest.slice(0, 8),
      digest.slice(8, 12),
      digest.slice(12, 16),
      digest.slice(16, 20),
      digest.slice(20, 32),
    ].join('-');
    p.title = ('Gallery · ' + p.title).slice(0, 512);
    const follow = p.production.follow?.['全景'];
    if (follow) {
      const pmx = local({ path: p.actors[0].asset.pmx });
      if (!readPmxDocument(Uint8Array.from(pmx).buffer).bones.some((b) => b.name === follow.bone)) {
        delete p.production.follow;
        warnings.push('原跟随骨骼不存在，保留静态机位');
      }
    }
    entry.follow = !!p.production.follow?.['全景'];
    validate(p);
    entry.project = p.id;
    entry.actors = p.actors.length;
    entry.objects = p.objects.length;
    entry.moves = Object.keys(p.production.moves?.['全景'] ?? {}).length;
    entry.attach = p.objects.filter((o) => o.attach).length;
    entry.music = !!p.production.music;
    entry.attachment = links.find((x) => x.attachment)?.attachment;
    if (apply) {
      if (fs.existsSync(path.join(home, 'projects', p.id + '.json'))) {
        store.read(p.id);
        entry.status = '已有工程，保留';
        continue;
      }
      store.save({ project: p, revision: null, session: randomUUID() });
      store.read(p.id);
      entry.status = '已导入';
    } else entry.status = '通过';
  } catch (e) {
    entry.error = e.message;
  }
}
const group = (xs) =>
  Object.fromEntries(Object.entries(Object.groupBy(xs, (x) => x)).map(([k, v]) => [k, v.length]));
console.log(group(results.map((r) => r.status || r.error)), group(results.flatMap((r) => r.warnings)));
if (apply) atomic(path.join(root, '工程绑定.json'), JSON.stringify(results, null, 2));
if (results.some((r) => r.error)) process.exitCode = 1;

// VMD 镜头键以 61 字节存储，先跳过骨骼和表情两段。零距离按工作台近限处理。
function camera(b, warnings) {
  const pos = 54 + b.readUInt32LE(50) * 111;
  const start = pos + 4 + b.readUInt32LE(pos) * 23;
  const n = b.readUInt32LE(start);
  if (n > 36001 || start + 4 + n * 61 > b.length) throw Error('镜头轨无效');
  const keys = {};
  let adjusted = false;
  for (let i = 0; i < n; i++) {
    const off = start + 4 + i * 61,
      f = (k) => b.readFloatLE(off + k);
    const distance = -f(4);
    if (distance < 0.001) adjusted = true;
    keys[b.readUInt32LE(off)] = {
      target: [f(8), f(12), f(16)],
      alpha: Math.PI - f(24),
      beta: f(20) + Math.PI / 2,
      roll: f(28),
      distance: Math.max(0.001, Math.abs(distance)),
      interpolation: Array.from(b.subarray(off + 32, off + 56)),
      fov: (b.readUInt32LE(off + 56) * Math.PI) / 180,
    };
  }
  if (adjusted) warnings.push('距离非负的镜头已适配');
  return keys;
}
