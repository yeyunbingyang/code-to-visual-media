import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { writeFile, unlink } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { storeScene } from '../exchange.mjs';

const limit = 400 * 1024 * 1024;
// RAR 需要可定位的输入文件。外部工具只向标准输出写入数据，不使用包内路径落盘。
async function convert(input, home) {
  const file = join(home, 'assets', randomUUID() + '.tmp');
  await writeFile(file, input, { flag: 'wx' });
  try {
    return await new Promise((resolve, reject) => {
      const tar =
        process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar';
      execFile(
        tar,
        ['-cf', '-', '--format=zip', '--options', 'zip:compression=store', '@' + file],
        { windowsHide: true, timeout: 90000, maxBuffer: limit, encoding: 'buffer' },
        (err, out) =>
          err ? reject(Error('系统 tar 无法展开该压缩包，请检查格式、密码或文件大小')) : resolve(out)
      );
    });
  } finally {
    await unlink(file);
  }
}
function clean(path) {
  const name = path.replaceAll('\\', '/').replace(/^(\.\/)+/, '');
  if (
    !name ||
    name.length > 420 ||
    /[<>:"|?*\x00-\x1f]/.test(name) ||
    name.split('/').some((n) => !n || /[ .]$/.test(n) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n))
  )
    throw Error('压缩包路径无效');
  return name;
}
function decode(name) {
  if (!/[\x80-\xff]/.test(name) || /[^\x00-\xff]/.test(name)) return name;
  const bytes = Buffer.from(name, 'latin1');
  for (const enc of ['utf-8', 'gb18030'])
    try {
      return new TextDecoder(enc, { fatal: true }).decode(bytes);
    } catch {}
  return name;
}
export async function importBundle(home, input, filename, pack) {
  const files = Object.create(null),
    seen = new Set(),
    models = [];
  let total = 0,
    count = 0;
  async function expand(buf, name, prefix, depth) {
    if (depth > 2 || buf.length > limit) throw Error('嵌套过深或素材过大');
    if (/\.pmx$/i.test(name)) return add(clean(name), buf);
    if (!/\.(zip|rar|7z)$/i.test(name)) throw Error('支持 PMX、ZIP、RAR 或 7z 模型包');
    const data = /\.zip$/i.test(name) ? buf : await convert(buf, home);
    const entries = unzipSync(data, {
      filter(f) {
        if (
          ++count > 4096 ||
          (total += f.originalSize) > limit ||
          (!f.compression && f.size !== f.originalSize)
        )
          throw Error('素材包条目过多或大小异常');
        if (f.name.endsWith('/')) return false;
        clean(f.name);
        return /\.(pmx|png|jpe?g|bmp|webp|gif|tga|sph|spa|dds|zip|rar|7z)$/i.test(f.name);
      },
    });
    for (const [raw, bytes] of Object.entries(entries)) {
      const key = clean(prefix + decode(raw));
      if (/\.(zip|rar|7z)$/i.test(key)) await expand(bytes, key, key + '/', depth + 1);
      else add(key, bytes);
    }
  }
  function add(key, bytes) {
    const lower = key.toLowerCase();
    if (seen.has(lower)) throw Error('压缩包内路径重复');
    seen.add(lower);
    if (lower.endsWith('.pmx')) {
      if (Buffer.from(bytes.subarray(0, 4)).toString() !== 'PMX ') throw Error('PMX 文件头无效');
      models.push({ model: key });
    }
    files[key] = bytes;
  }
  // 下载器在同名文件末尾追加序号，不能让序号改变包内的稳定相对路径。
  const entry = filename.replace(/ \(\d+\)(?=\.pmx$)/i, '');
  await expand(input, entry, '', 0);
  // 只为已核对的活动包补齐明确的同名路径，保留原文件。
  for (const [target, source] of Object.entries(pack?.textureAliases || {})) {
    if (files[source] && !files[target]) add(clean(target), files[source]);
  }
  if (!models.length) throw Error('原包中未找到 PMX 模型');
  // 活动包中的独立配件仍随原包保存，但不作为演员列入角色库。
  const character = pack?.name.replace('·', '') || '';
  const actors = character ? models.filter((m) => m.model.split('/').pop().includes(character)) : models;
  if (!actors.length) throw Error('没有匹配活动角色的 PMX');
  files['scene.json'] = Buffer.from(JSON.stringify({ version: 1, assets: { models: actors } }));
  const identity = createHash('sha256')
    .update('online-v3' + character + (/\.pmx$/i.test(entry) ? entry : ''))
    .update(input)
    .digest();
  return storeScene(home, identity, files, character).standard.models.map((m) => m.asset);
}
