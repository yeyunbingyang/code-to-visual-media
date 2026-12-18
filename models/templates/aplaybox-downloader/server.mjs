import { createServer } from 'node:http'
import { readFile, mkdir, stat } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { join, resolve, sep } from 'node:path'
import { createQueue } from './queue.mjs'
import { createCache } from './cache.mjs'
import { Chrome } from './chrome.mjs'
import { catalog, coverPath, lookup, parseWork, fetchCover } from './catalog.mjs'
import { root, download } from './download.mjs'

const origin = 'http://127.0.0.1:8786'
const files = {
  '/': 'text/html',
  '/app.js': 'text/javascript',
  '/tasks.js': 'text/javascript',
  '/style.css': 'text/css',
}
const errorText = (e) => (e.syscall ? '请检查 X 盘目录、文件占用与可用空间（' + e.code + '）' : e.message)
export function createApp(
  chrome = new Chrome(),
  queue = createQueue(root, async (url, report, signal) => {
    try {
      return await download(chrome, url, report, signal)
    } catch (e) {
      const error = e.syscall ? Error(errorText(e)) : e
      if (!chrome.connected) error.pauseQueue = true
      throw error
    }
  }),
) {
  const cached = createCache(join(root, '缓存', 'v1'))
  return createServer(async (req, res) => {
    const json = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json;charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
    )
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Referrer-Policy', 'no-referrer')
    if (
      req.headers.host !== '127.0.0.1:8786' ||
      req.url.length > 2048 ||
      (req.headers.origin && req.headers.origin !== origin)
    )
      return json({ error: '只允许本机界面访问' }, 403)
    try {
      const { pathname: path, searchParams: q } = new URL(req.url, origin)
      if (req.method === 'GET') {
        if (Object.hasOwn(files, path)) {
          const body = await readFile(new URL('.' + (path === '/' ? '/index.html' : path), import.meta.url))
          res.writeHead(200, { 'Content-Type': files[path] + ';charset=utf-8', 'Cache-Control': 'no-cache' })
          return res.end(body)
        }
        if (path === '/status') return json({ connected: chrome.connected, ...queue.state(), root })
        if (path === '/catalog') {
          const kind = q.get('kind')
          const uid = kind === 'authors' ? '' : q.get('uid') || ''
          return json(await cached('catalog', JSON.stringify([kind, uid]), () => catalog(kind, uid)))
        }
        if (path === '/lookup') {
          const { url } = parseWork(q.get('url'))
          return json(await cached('detail', url, () => lookup(url)))
        }
        if (path.startsWith('/cover/')) {
          const src = 'https://oss.aplaybox.com' + path.slice(6)
          if (coverPath(src) !== path) return json({ error: '封面地址无效' }, 400)
          const { mime, bytes } = await cached('image', path, () => fetchCover(src))
          res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'private,max-age=86400' })
          return res.end(bytes)
        }
      }
      if (req.method === 'POST' && req.headers.origin === origin && req.headers['x-aplaybox'] === '1') {
        if (path === '/connect') {
          await chrome.connect()
          return json({ connected: true })
        }
        if (path === '/folder') {
          await mkdir(root, { recursive: true })
          let args = [root]
          if (q.has('id')) {
            const task = queue.state().tasks.find((t) => t.id === q.get('id') && t.state === 'done')
            const file = task?.file && resolve(task.file)
            if (!file || !file.startsWith(root + sep) || !(await stat(file).catch(() => null))?.isFile())
              throw Error('文件已移动或不存在')
            args = ['/select,', file]
          }
          const proc = spawn('explorer.exe', args, { windowsHide: true, stdio: 'ignore' })
          await new Promise((resolve, reject) => {
            proc.once('spawn', resolve)
            proc.once('error', reject)
          })
          return json({ ok: true })
        }
        if (path === '/download') return json(queue.add(q.get('url'), q.get('name'), q.get('author')), 202)
        if (path === '/tasks') {
          queue.change(q.get('action'), q.get('id'))
          return json(queue.state())
        }
      }
      json({ error: '请求无效' }, 404)
    } catch (e) {
      json({ error: errorText(e) }, 400)
    }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp()
    .on('error', (e) => {
      console.error(e.code === 'EADDRINUSE' ? '端口已占用，请检查是否已启动 ' + origin : e.message)
      process.exitCode = 1
    })
    .listen(8786, '127.0.0.1', () => console.log('请在当前 Chrome 打开 ' + origin))
}
