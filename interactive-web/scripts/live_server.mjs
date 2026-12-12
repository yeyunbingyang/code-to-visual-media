import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const host = '127.0.0.1';
const port = Number(process.env.PORT || 8769);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json'
};

const LIVE_CLIENT_SNIPPET = `
<script>
(() => {
  if (window.__CW_LIVE_RELOAD__) return;
  window.__CW_LIVE_RELOAD__ = true;
  const es = new EventSource('/__live_reload');
  es.addEventListener('css', event => {
    try {
      const data = JSON.parse(event.data);
      const target = (data.path || '').replace(/^\\//, '');
      const links = document.querySelectorAll('link[rel="stylesheet"]');
      let updated = false;
      links.forEach(link => {
        const url = new URL(link.href, window.location.href);
        if (!target || url.pathname.endsWith('/' + target) || url.pathname.endsWith(target.split('/').pop())) {
          url.searchParams.set('__hmr', String(data.ts));
          link.href = url.toString();
          updated = true;
        }
      });
      if (!updated) window.location.reload();
    } catch {
      window.location.reload();
    }
  });
  es.addEventListener('reload', () => window.location.reload());
})();
</script>
`;

const clients = new Set();

function broadcast(eventName, payload) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(frame);
    } catch {
      clients.delete(res);
    }
  }
}

let debounceTimer = null;
const pendingChanges = new Set();

fs.watch(rootDir, { recursive: true }, (_eventType, filename) => {
  if (!filename) return;
  const normalized = filename.replace(/\\/g, '/');
  if (
    normalized.startsWith('.git/') ||
    normalized.includes('/node_modules/') ||
    normalized.includes('/archive/')
  ) {
    return;
  }
  const ext = path.extname(normalized).toLowerCase();
  if (!['.html', '.js', '.mjs', '.css', '.json', '.webp', '.png', '.jpg', '.svg', '.glb'].includes(ext)) {
    return;
  }
  pendingChanges.add(normalized);
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const batch = [...pendingChanges];
    pendingChanges.clear();
    const cssOnly = batch.every(file => file.endsWith('.css'));
    const ts = Date.now();
    if (cssOnly && batch.length === 1) {
      broadcast('css', { path: '/' + batch[0], ts });
    } else {
      broadcast('reload', { files: batch, ts });
    }
  }, 80);
});

function safeResolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const target = path.resolve(rootDir, '.' + (clean.startsWith('/') ? clean : '/' + clean));
  if (!target.startsWith(rootDir)) return null;
  return target;
}

const server = http.createServer((req, res) => {
  const reqUrl = req.url || '/';
  const [reqPath, reqQuery = ''] = reqUrl.split('?');
  if (reqPath === '/' || reqPath === '') {
    const dest = '/templates/Hybrid%20Spatial%20Canvas/spatial-canvas-engine/index.html' + (reqQuery ? '?' + reqQuery : '');
    res.writeHead(302, { Location: dest, 'Cache-Control': 'no-store' });
    res.end();
    return;
  }
  if (reqUrl.startsWith('/__live_reload')) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-store',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write('retry: 1000\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  let filePath = safeResolve(reqUrl);
  if (!filePath) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'no-store, must-revalidate');

  if (ext === '.html') {
    let html = fs.readFileSync(filePath, 'utf8');
    if (html.includes('</body>')) {
      html = html.replace('</body>', `${LIVE_CLIENT_SNIPPET}</body>`);
    } else {
      html += LIVE_CLIENT_SNIPPET;
    }
    res.writeHead(200);
    res.end(html);
    return;
  }

  res.writeHead(200);
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, host, () => {
  console.log(`[live-reload] Serving ${rootDir} at http://${host}:${port}/ (SSE /__live_reload active)`);
});
