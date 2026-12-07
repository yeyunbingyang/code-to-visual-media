import { createServer as createHttpServer } from 'node:http'
import { readFile, readdir, mkdir, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer as createViteServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const projectsRoot = path.join(root, 'projects')
const distRoot = path.join(root, 'dist')
// 角色 GLB 体积较大，统一放在方向共享素材库，可用 CHARACTERS_DIR 覆盖。
const charactersRoot = path.resolve(process.env.CHARACTERS_DIR || path.join(root, '..', '..', 'assets', 'grab3d-characters'))
const port = Number(process.env.PORT || 8773)
const host = '127.0.0.1'
const idPattern = /^[a-zA-Z0-9_-]{1,80}$/

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

async function readJson(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 22 * 1024 * 1024) throw new Error('请求数据超过 22 MB')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function validId(id) {
  if (!idPattern.test(id || '')) throw new Error('无效的项目或任务 ID')
  return id
}

async function handleApi(request, response, url) {
  try {
    if (request.method === 'GET' && url.pathname === '/api/projects') {
      await mkdir(projectsRoot, { recursive: true })
      const entries = await readdir(projectsRoot, { withFileTypes: true })
      const projects = []
      for (const entry of entries) {
        if (!entry.isDirectory() || !idPattern.test(entry.name)) continue
        try {
          const data = JSON.parse(await readFile(path.join(projectsRoot, entry.name, 'scene.json'), 'utf8'))
          projects.push({ id: data.id, name: data.name, shotCount: data.shots?.length || 0 })
        } catch { /* 忽略未完成的项目目录。 */ }
      }
      return sendJson(response, 200, { projects })
    }
    const projectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)$/)
    if (projectMatch) {
      const projectId = validId(projectMatch[1])
      const file = path.join(projectsRoot, projectId, 'scene.json')
      if (request.method === 'GET') {
        try { return sendJson(response, 200, JSON.parse(await readFile(file, 'utf8'))) }
        catch { return sendJson(response, 404, { error: '项目不存在' }) }
      }
      if (request.method === 'PUT') {
        const project = await readJson(request)
        if (project.version !== 1 || project.id !== projectId || !Array.isArray(project.shots) || !project.environment) {
          throw new Error('项目文件格式无效')
        }
        await mkdir(path.dirname(file), { recursive: true })
        await writeFile(file, JSON.stringify(project, null, 2), 'utf8')
        return sendJson(response, 200, { saved: true })
      }
    }
    const assetMatch = url.pathname.match(/^\/api\/assets\/([^/]+)\/([^/]+\.glb)$/)
    if (assetMatch && request.method === 'GET') {
      const projectId = validId(assetMatch[1])
      const filename = validId(assetMatch[2].slice(0, -4)) + '.glb'
      const file = path.join(projectsRoot, projectId, 'assets', filename)
      try {
        const info = await stat(file)
        response.writeHead(200, { 'Content-Type': 'model/gltf-binary', 'Content-Length': info.size, 'Cache-Control': 'public, max-age=3600' })
        response.end(await readFile(file))
      } catch { sendJson(response, 404, { error: '模型文件不存在' }) }
      return
    }
    return sendJson(response, 404, { error: '接口不存在' })
  } catch (error) {
    return sendJson(response, 400, { error: error instanceof Error ? error.message : '操作失败' })
  }
}

async function sendCharacterAsset(request, response, url) {
  try {
    const relative = decodeURIComponent(url.pathname.slice('/models/characters/'.length))
    const file = path.resolve(charactersRoot, relative)
    if (!file.startsWith(charactersRoot + path.sep)) throw new Error('无效路径')
    const info = await stat(file)
    if (!info.isFile()) throw new Error('不是文件')
    const mime = { '.glb': 'model/gltf-binary', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' }[path.extname(file)] || 'application/octet-stream'
    response.writeHead(200, { 'Content-Type': mime, 'Content-Length': info.size, 'Cache-Control': 'public, max-age=3600' })
    if (request.method === 'HEAD') return response.end()
    response.end(await readFile(file))
  } catch {
    sendJson(response, 404, { error: '角色模型不存在，请先按 models/assets/grab3d-characters/README.md 放入 GLB' })
  }
}

async function main() {
  const production = process.argv.includes('--production')
  let vite
  const server = createHttpServer(async (request, response) => {
    const authority = `${host}:${server.address().port}`
    if (request.headers.host !== authority) {
      return sendJson(response, 403, { error: '请求地址无效' })
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.origin !== `http://${authority}`) {
      return sendJson(response, 403, { error: '请求来源无效' })
    }
    const url = new URL(request.url || '/', `http://${authority}`)
    const started = performance.now()
    response.once('finish', () => {
      console.log(`[请求] ${new Date().toISOString()} ${request.method} ${url.pathname} → ${response.statusCode} · ${(performance.now() - started).toFixed(1)} ms`)
    })
    if (request.method === 'POST' && url.pathname === '/api/shutdown') {
      response.once('finish', () => {
        server.close()
        server.closeIdleConnections()
        void vite?.close()
      })
      return sendJson(response, 200, { ok: true })
    }
    if (url.pathname.startsWith('/api/')) return handleApi(request, response, url)
    if (url.pathname.startsWith('/models/characters/')) return sendCharacterAsset(request, response, url)
    if (production) {
      try {
        const requested = path.resolve(distRoot, `.${url.pathname}`)
        if (!requested.startsWith(distRoot + path.sep) && requested !== distRoot) throw new Error('无效路径')
        let file = requested
        try { if (!(await stat(file)).isFile()) file = path.join(distRoot, 'index.html') }
        catch { file = path.join(distRoot, 'index.html') }
        const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/octet-stream'
        response.writeHead(200, { 'Content-Type': mime })
        response.end(await readFile(file))
      } catch { sendJson(response, 404, { error: '页面不存在，请先运行 npm run build' }) }
      return
    }
    vite.middlewares(request, response, () => sendJson(response, 404, { error: '页面不存在' }))
  })
  if (!production) {
    vite = await createViteServer({ root, server: { middlewareMode: true, ws: { server } }, appType: 'spa' })
  }
  server.on('error', error => {
    console.error(error.message)
    process.exitCode = ['EACCES', 'EADDRINUSE'].includes(error.code) ? 98 : 1
    void vite?.close()
  })
  server.listen(port, host)
  server.once('listening', () => {
    const address = server.address()
    const activePort = typeof address === 'object' && address ? address.port : port
    console.log(`本地工作台：http://${host}:${activePort}`)
  })
}

main().catch(error => { console.error(error); process.exitCode = 1 })
