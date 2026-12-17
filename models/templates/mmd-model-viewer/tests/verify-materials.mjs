import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { resolveAsset } from '../server/store.mjs';
import { readPmxDocument } from '../node_modules/reze-engine/dist/pmx-document.js';

// 只读复核发布后的素材库，输出不含素材名及源文件路径。
const home = process.env.MMD_HOME || 'X:/MMD-Studio';
const root = path.join(home, 'assets');
const index = JSON.parse(fs.readFileSync(path.join(home, 'materials.json'), 'utf8'));
const hash = (value) => createHash('sha256').update(value).digest('hex');
const counts = new Map();
const seen = new Set();
let failures = 0;
assert.ok(index.length > 0, '素材库为空');
for (const item of index) {
  try {
    assert.equal(item.id, hash(item.kind + ':' + item.path));
    assert.ok(item.path.startsWith('_local/'));
    const relative = item.path.slice(7);
    const bytes = fs.readFileSync(resolveAsset(root, relative));
    assert.equal(bytes.length, item.size);
    let identity = hash(bytes);
    if (item.asset) {
      assert.equal(item.asset.pmx, item.path);
      if (item.asset.hash) assert.equal(identity, item.asset.hash);
      const doc = readPmxDocument(Uint8Array.from(bytes).buffer);
      const refs = new Set();
      for (const m of doc.materials) {
        refs.add(m.textureIndex);
        if (m.sphereMode) refs.add(m.sphereIndex);
        if (!m.toonShared) refs.add(m.toonIndex);
      }
      const digest = createHash('sha256').update(identity);
      for (const i of [...refs].sort((a, b) => a - b)) {
        if (i === -1) continue;
        assert.ok(Number.isInteger(i) && i >= 0 && i < doc.textures.length);
        const tex = doc.textures[i];
        assert.ok(tex);
        const file = path.posix.join(path.posix.dirname(relative), tex.replaceAll('\\', '/'));
        digest.update(hash(fs.readFileSync(resolveAsset(root, file))));
      }
      identity = digest.digest('hex');
    } else {
      assert.equal(identity, path.parse(relative).name);
    }
    const key = item.kind + ':' + identity;
    assert.ok(!seen.has(key));
    seen.add(key);
    counts.set(item.kind, (counts.get(item.kind) || 0) + 1);
  } catch {
    failures++;
  }
}
console.log('通过', seen.size, Object.fromEntries(counts), '异常或重复', failures);
assert.equal(failures, 0);
