import fs from 'node:fs/promises';
import path from 'node:path';
import { createDecipheriv, createHash } from 'node:crypto';
import { readFiles } from './exchange.mjs';

const hash = (text) => createHash('sha256').update(text).digest();

// 兼容上游公开场景的 bundleZip 格式与历史明文 ZIP。
// https://github.com/AmyangXYZ/reze-design/blob/main/lib/bundle-cipher.ts
export function openBundle(bytes, filename) {
  if (bytes.length < 4) throw Error('资源包已损坏，请重新获取');
  if (!filename.endsWith('.bin') || bytes.readUInt32LE(0) === 0x04034b50) return bytes;
  const iv = hash('reze-design/bundle/v1:ctr:' + filename).subarray(0, 16);
  iv.fill(0, 8);
  const cipher = createDecipheriv('aes-256-ctr', hash('reze-design/bundle/v1:key:' + filename), iv);
  return cipher.update(bytes);
}

async function load(fetcher, url, limit, timeout) {
  try {
    const res = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(timeout) });
    if (!res.ok) throw Error('作品或资源不可用（HTTP ' + res.status + '）');
    if (Number(res.headers.get('content-length')) > limit * 1048576) {
      await res.body?.cancel();
      throw Error('资源超过 ' + limit + ' MB');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      if (size > limit * 1048576) throw Error('资源超过 ' + limit + ' MB');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (e) {
    if (e instanceof TypeError || e.name === 'TimeoutError') throw Error('Reze 连接失败或超时，请重试');
    throw e;
  }
}

export async function gallery({ url, revision, keys }, shelf, fetcher = fetch, archive) {
  const match =
    typeof url === 'string' &&
    url.trim().match(/^https:\/\/reze\.design\/([\w-]+)\/([\w-]{4,64})\/?(?:[?#].*)?$/i);
  if (!match) throw Error('请粘贴 Reze Gallery 作品链接，格式为 https://reze.design/作者/作品ID');
  const [, author, id] = match;
  const raw = await load(fetcher, 'https://reze.design/api/library/' + id, 32, 20000);
  const { item } = JSON.parse(raw.toString());
  if (item?.kind !== 'scene' || item.id !== id || item.author !== author) throw Error('作品或作者不匹配');
  if (item.displayOnly !== false) throw Error('作品仅展示，不支持入库');
  const scene = item.payload?.doc;
  const bundle = scene?.assets?.bundle;
  if (!bundle) throw Error('该作品没有独立资源包');
  if (!/^https:\/\/assets\.reze\.one\/[\w/-]+\.(bin|zip)$/.test(bundle)) throw Error('资源包来源不受支持');
  const doc = {
    ...scene,
    name: author + ' · ' + item.name,
    credits: 'https://reze.design/' + author + '/' + id + '\n' + (item.credits || scene.credits || ''),
  };
  const rows = shelf.inspect(null, doc);
  const stamp = hash(JSON.stringify(doc)).toString('hex');
  if (keys === undefined) return { name: doc.name, rows, revision: stamp };
  if (revision !== stamp) throw Error('作品已更新，请返回重新读取');
  const allowed = new Set(rows.filter((x) => !x.error).map((x) => x.key));
  if (!Array.isArray(keys) || !keys.length || keys.some((key) => !allowed.has(key)))
    throw Error('选择无效，请重新勾选');
  const filename = bundle.split('/').pop();
  let bytes;
  if (archive) {
    const file = path.join(archive, id, filename);
    try {
      if ((await fs.stat(file)).size > 384 * 1048576) throw Error('资源超过 384 MB，请选用拆分后的本地包');
      bytes = await fs.readFile(file);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  bytes ??= await load(fetcher, bundle, 384, 240000);
  return shelf.take(readFiles(openBundle(bytes, filename)), keys, doc);
}
