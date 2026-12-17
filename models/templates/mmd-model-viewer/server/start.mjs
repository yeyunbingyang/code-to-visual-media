import { gallery } from './gallery.mjs';
import { materials } from './materials.mjs';
import { createLibrary } from './aplaybox/library.mjs';
import { createServer } from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { openStudio } from './chrome.mjs';
import { fileURLToPath } from 'node:url';
import { openStore, resolveAsset, catalog } from './store.mjs';
import { outputStore, saveMedia } from './production.mjs';
import { exportScene, importScene, localCatalog } from './exchange.mjs';
import { importSpace } from './space.mjs';

process.env.NEXT_TELEMETRY_DISABLED = '1';
const dev = process.argv.includes('--dev');
process.env.NODE_ENV = dev ? 'development' : 'production';
const base = fileURLToPath(new URL('../', import.meta.url));
process.chdir(base);
const port = Number(process.env.PORT || 8765);
const hostname = '127.0.0.1';
const origin = 'http://' + hostname + ':' + port;
const home = path.resolve(process.env.MMD_HOME || 'X:/MMD-Studio');
const library = path.resolve(
  process.env.MODELS_DIR || (fs.existsSync('models') ? 'models' : '../../assets/mmd-library')
);
const identity = 'mmd-local-p0';
const open = () => {
  if (!process.argv.includes('--no-open') && process.platform === 'win32') openStudio(home, origin + '/');
};
const store = openStore(home);
const outputs = outputStore(home);
const shelf = materials(home, store);
const mime = {
  '.json': 'application/json',
  '.png': 'image/png',
  '.bmp': 'image/bmp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.ogg': 'audio/ogg',
  '.aac': 'audio/aac',
  '.m4a': 'audio/mp4',
};
function serve(res, root, name, range) {
  const file = resolveAsset(root, name);
  const ext = path.extname(file).toLowerCase();
  res.setHeader('Content-Type', mime[ext] || 'application/octet-stream');
  const { size } = fs.statSync(file);
  let slice;
  // Chrome 从非零时间起播需要可定位的音源。普通下载和离线解码仍取完整文件。
  if (mime[ext]?.startsWith('audio/')) {
    res.setHeader('Accept-Ranges', 'bytes');
    const match = range?.match(/^bytes=(\d*)-(\d*)$/);
    if (match && (match[1] || match[2])) {
      const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if (start > end) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + size });
        return res.end();
      }
      slice = { start, end };
      res.statusCode = 206;
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
    }
  }
  res.setHeader('Content-Length', slice ? slice.end - slice.start + 1 : size);
  const stream = fs.createReadStream(file, slice);
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy()).pipe(res);
}
async function body(req, limit = 32) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > limit * 1024 * 1024) throw Error('文件超过 ' + limit + ' MB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
let handle, libraryAPI;
const server = createServer(async (req, res) => {
  const json = (data, code = 200) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    if (req.headers.host !== hostname + ':' + port || (req.headers.origin && req.headers.origin !== origin))
      return json({ error: '仅限本机使用' }, 403);
    if (!handle) return json({ error: '程序启动中' }, 503);
    const url = new URL(req.url, origin);
    const route = decodeURIComponent(url.pathname);
    if (url.pathname.startsWith('/api/aplaybox/'))
      return (libraryAPI ??= createLibrary(origin, home))(req, res);
    if (route === '/api/materials' && req.method === 'GET') return json(shelf.list());
    if (route === '/api/status') return json({ app: identity });
    if (req.method === 'POST' && req.headers.origin === origin) {
      const param = (k) => url.searchParams.get(k);
      if (route === '/api/materials/gallery')
        return json(
          await gallery(JSON.parse(await body(req, 1)), shelf, fetch, path.join(home, 'Reze-Gallery'))
        );
      if (route === '/api/materials/inspect') return json(shelf.inspect(await body(req, 384)));
      if (route === '/api/materials/take') {
        const form = await new Response(await body(req, 385), {
          headers: { 'Content-Type': req.headers['content-type'] },
        }).formData();
        return json(
          shelf.take(Buffer.from(await form.get('pack').arrayBuffer()), JSON.parse(form.get('keys')))
        );
      }
      if (route === '/api/materials/add')
        return json(shelf.add(param('kind'), param('name'), await body(req, 128)));
      if (route === '/api/materials/update')
        return json(shelf.update(param('id'), JSON.parse((await body(req, 1)).toString())));
      if (route === '/api/space') {
        const kind = param('kind'),
          name = param('name') || '',
          data = await body(req, 128);
        if (param('sample')) return json(importSpace(home, kind, name, data, param('sample')));
        if (!['prop', 'stage'].includes(kind)) throw Error('请选择舞台或道具');
        const item = shelf.add(kind, name, data);
        return json({
          id: crypto.randomUUID(),
          kind,
          asset: item.asset,
          name: item.name,
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: 1,
          visible: true,
          locked: false,
        });
      }
      if (route === '/api/media') return json(saveMedia(home, param('name') || '', await body(req, 96)));
      if (route === '/api/output/start') return json(outputs.start(param('format'), Number(param('total'))));
      if (route === '/api/output/chunk')
        return json(
          outputs.chunk(param('id'), Number(param('index')), Number(param('offset')), await body(req, 4))
        );
      if (route === '/api/output/finish')
        return json(outputs.finish(param('id'), Number(param('count')), Number(param('bytes'))));
      if (route === '/api/output/write')
        return json(outputs.write(param('id'), Number(param('index')), await body(req, 384)));
      if (route === '/api/output/cancel') {
        outputs.stop(param('id'));
        return json({ ok: true });
      }
      if (route === '/api/exchange/import') return json(importScene(home, await body(req, 384)));
      if (route === '/api/exchange/export') {
        const zip = exportScene(home, library, JSON.parse((await body(req)).toString()));
        res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': zip.length });
        return res.end(zip);
      }
    }
    if (route === '/api/character-packs' && req.method === 'GET') {
      const name = 'character-packs.json';
      if (!fs.existsSync(path.join(home, name))) return json([]);
      const packs = JSON.parse(fs.readFileSync(resolveAsset(home, name), 'utf8'));
      return json(packs);
    }
    if (route === '/api/catalog') {
      let original = [];
      try {
        original = catalog(library);
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
      return json([...original, ...localCatalog(home), ...shelf.actors()]);
    }
    if (route === '/api/textures' && req.method === 'POST' && req.headers.origin === origin) {
      const names = JSON.parse((await body(req)).toString());
      const missing = names.filter((name) => {
        try {
          if (name.startsWith('_local/')) resolveAsset(path.join(home, 'assets'), name.slice(7));
          else resolveAsset(library, name);
          return false;
        } catch {
          return true;
        }
      });
      return json(missing);
    }
    if (route === '/api/projects') {
      if (req.method === 'GET') {
        const id = url.searchParams.get('id');
        return json(id ? store.read(id, url.searchParams.get('kind') || 'projects') : store.list());
      }
      if (req.method === 'POST' && req.headers.origin === origin)
        return json(store.save(JSON.parse((await body(req)).toString())));
      return json({ error: '请求无效' }, 405);
    }
    if (route === '/api/motions' && req.method === 'POST' && req.headers.origin === origin)
      return json({
        vmd: shelf.add('motion', url.searchParams.get('name') || '本地动作.vmd', await body(req)).path,
      });
    if (route.startsWith('/models/_local/'))
      return serve(res, path.join(home, 'assets'), route.slice(15), req.headers.range);
    if (route.startsWith('/models/')) return serve(res, library, route.slice(8), req.headers.range);
    if (route === '/' && url.searchParams.has('classic')) return serve(res, 'dist', 'index.html');
    if (route.startsWith('/classic/')) return serve(res, 'dist', route.slice(9));
    await handle(req, res);
  } catch (e) {
    if (res.headersSent) return res.destroy();
    const missing = e.code === 'ENOENT';
    json({ error: missing ? '文件不存在，请检查素材库或工程位置' : e.message }, missing ? 404 : 400);
  }
});
server.on('error', async (err) => {
  if (err.code === 'EADDRINUSE') {
    const data = await fetch(origin + '/api/status', { signal: AbortSignal.timeout(1500) })
      .then((r) => r.json())
      .catch(() => null);
    if (data?.app === identity) {
      console.log('正在使用已有的本地动画工作台', origin);
      return open();
    }
    console.error('端口已被其他程序占用，请关闭占用程序或指定 PORT', port);
  } else console.error(err.message);
  process.exitCode = 1;
});
server.listen(port, hostname, async () => {
  try {
    const next = (await import('next')).default;
    const app = next({ dir: base, dev, hostname, port, webpack: true });
    await app.prepare();
    handle = app.getRequestHandler();
    console.log('本地动画工作台已启动', origin);
    open();
  } catch (e) {
    console.error('启动失败，请先运行 npm run build', e);
    server.close();
    process.exitCode = 1;
  }
});
