import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const localModelsDir = path.resolve(rootDir, 'models');
const sharedModelsDir = path.resolve(rootDir, '../../assets/mmd-library');
const modelsRoot = process.env.MODELS_DIR
  ? path.resolve(process.env.MODELS_DIR)
  : (fs.existsSync(localModelsDir) ? localModelsDir : sharedModelsDir);

const MIME_TYPES = {
  '.json': 'application/json; charset=utf-8',
  '.pmx': 'application/octet-stream',
  '.pmd': 'application/octet-stream',
  '.vmd': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.bmp': 'image/bmp',
  '.tga': 'image/x-tga',
  '.dds': 'image/vnd-ms.dds',
  '.spa': 'image/bmp',
  '.sph': 'image/bmp',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8'
};

function createModelsMiddleware() {
  return (req, res, next) => {
    const rawUrl = req.url || '';
    const pathname = rawUrl.split('?')[0];
    if (!pathname.startsWith('/models/')) {
      return next();
    }

    let decoded;
    try {
      decoded = decodeURIComponent(pathname.slice('/models/'.length));
    } catch {
      res.statusCode = 400;
      res.end('Bad Request');
      return;
    }

    const filePath = path.resolve(modelsRoot, decoded);
    if (!filePath.startsWith(modelsRoot + path.sep) && filePath !== modelsRoot) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Content-Length', stat.size);
      res.setHeader('Cache-Control', 'no-cache');
      fs.createReadStream(filePath).pipe(res);
    });
  };
}

function serveLocalModelsPlugin() {
  return {
    name: 'serve-local-models',
    configureServer(server) {
      server.middlewares.use(createModelsMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createModelsMiddleware());
    }
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [serveLocalModelsPlugin()],
  server: {
    host: '127.0.0.1',
    port: 8765,
    strictPort: false
  },
  preview: {
    host: '127.0.0.1',
    port: 8765,
    strictPort: false
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true
  }
});
