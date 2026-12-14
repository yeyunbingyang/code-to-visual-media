import test from 'node:test'
import { request } from 'node:http'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdtemp, unlink, rmdir, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { parseWork, coverPath } from './catalog.mjs'
import { safeName, archive, interact, pageAction } from './download.mjs'
import { createApp } from './server.mjs'
import { createCache } from './cache.mjs'

async function tempCache(t) {
  const root = process.env.TEMP
  assert.ok(root && !/^C:/i.test(root), '请先将 TEMP 设到非系统盘')
  const directory = await mkdtemp(join(root, 'mmd-cache-'))
  t.after(async () => {
    for (const file of await readdir(directory)) await unlink(join(directory, file))
    await rmdir(directory)
  })
  return directory
}

test('相同冷请求只读取一次，重建服务后目录和二进制都可复用', async (t) => {
  const dir = await tempCache(t)
  const cache = createCache(dir)
  let calls = 0
  const get = () => cache('catalog', 'model', () => ({ items: [++calls] }))
  await Promise.all(Array.from({ length: 20 }, get))
  assert.equal(calls, 1)
  const image = { mime: 'image/png', bytes: Buffer.from([137, 80, 78, 71, 10, 0, 255]) }
  await cache('image', 'model', () => image)
  const restarted = createCache(dir)
  const offline = () => assert.fail('缓存命中时不应访问原站')
  assert.deepEqual(await restarted('catalog', 'model', offline), { items: [1] })
  assert.deepEqual(await restarted('image', 'model', offline), image)
})

test('目录过期先返回旧值，后台合并刷新并替换缓存', async (t) => {
  let now = 0
  const dir = await tempCache(t)
  const cache = createCache(dir, { now: () => now })
  await cache('catalog', 'authors', () => 1)
  now += 5 * 60_000
  let resolve,
    count = 0
  const refresh = () => {
    count++
    return new Promise((done) => {
      resolve = done
    })
  }
  const old = await Promise.all([cache('catalog', 'authors', refresh), cache('catalog', 'authors', refresh)])
  assert.deepEqual(old, [1, 1])
  assert.equal(count, 1)
  now += 7 * 86400_000
  resolve(2)
  assert.equal(await cache('catalog', 'authors', () => 2), 2)
  assert.equal(await createCache(dir, { now: () => now })('catalog', 'authors', () => 3), 2)
})

test('刷新失败保留可用目录，超过七天或详情过期时不返回过期内容', async (t) => {
  let now = 0
  const cache = createCache(await tempCache(t), { now: () => now })
  const offline = () => {
    throw Error('离线')
  }
  await cache('catalog', 'a', () => 1)
  await cache('detail', 'a', () => 2)
  now = 10 * 60_000
  assert.equal(await cache('catalog', 'a', offline), 1)
  await assert.rejects(cache('detail', 'a', offline), /离线/)
  assert.equal(await cache('catalog', 'a', offline), 1)
  now = 7 * 86400_000
  await assert.rejects(cache('catalog', 'a', offline), /离线/)
})

test('损坏可重建，目录不可写时仍正常提供数据', async (t) => {
  const dir = await tempCache(t)
  const cache = createCache(dir)
  await cache('catalog', 'a', () => 1)
  const file = join(dir, (await readdir(dir))[0])
  await writeFile(file, '破损')
  assert.equal(await cache('catalog', 'a', () => 2), 2)
  assert.equal(await createCache(file)('catalog', 'a', () => 3), 3)
})

test('超过容量时淘汰旧缓存，保留其他文件', async (t) => {
  const dir = await tempCache(t)
  const cache = createCache(dir, { limit: 400 })
  await writeFile(join(dir, '说明.txt'), '保留')
  for (let n = 0; n < 8; n++) await cache('catalog', String(n), () => String(n).repeat(100))
  const files = (await readdir(dir)).filter((f) => f.endsWith('.cache'))
  const stats = await Promise.all(files.map((f) => stat(join(dir, f))))
  assert.ok(files.length > 0 && stats.reduce((sum, s) => sum + s.size, 0) <= 400)
  assert.equal(await readFile(join(dir, '说明.txt'), 'utf8'), '保留')
  assert.equal(await cache('catalog', '7', () => null), '7'.repeat(100))
})

test('状态检查和无效请求不能连接浏览器或触发下载', async () => {
  let connections = 0
  const service = createApp({ connected: false, connect: () => connections++ })
  await new Promise((resolve) => service.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + service.address().port
  const call = (path, method = 'GET', origin = 'http://127.0.0.1:8786') =>
    new Promise((resolve, reject) => {
      const headers = { host: '127.0.0.1:8786', origin, 'x-aplaybox': '1' }
      request(base + path, { method, headers }, async (res) => {
        let body = ''
        for await (const chunk of res) body += chunk
        resolve({ status: res.statusCode, body: JSON.parse(body) })
      })
        .on('error', reject)
        .end()
    })
  try {
    assert.equal((await call('/status')).body.job, null)
    assert.equal((await call('/download')).status, 404)
    assert.equal((await call('/download?url=bad', 'POST', 'https://example.org')).status, 403)
    assert.equal((await call('/download?url=bad', 'POST')).status, 400)
    assert.equal(connections, 0)
  } finally {
    service.close()
  }
})

test('仅接受单件模型或动作，去除分享参数与锚点', () => {
  for (const kind of ['model', 'motion']) {
    const ref = parseWork('https://aplaybox.com/details/' + kind + '/abcdefgh/?from=test#123')
    assert.equal(ref.url, 'https://www.aplaybox.com/details/' + kind + '/abcdefgh')
  }
  for (const url of [
    'https://www.aplaybox.com/author',
    'https://www.aplaybox.com/details/article/abcdef',
    'https://aplaybox.com.invalid/details/model/abcdef',
    'https://test@www.aplaybox.com/details/model/abcdef',
    'file:///a',
  ]) {
    assert.throws(() => parseWork(url))
  }
})
test('只转发公开封面和头像路径', () => {
  assert.ok(coverPath('https://oss.aplaybox.com/uploads/users/headimg/20200722/sample.jpg_64x64.jpg'))
  assert.equal(
    coverPath('https://oss.aplaybox.com/uploads/works/covers/2026/xx.jpg?temp=1'),
    '/cover/uploads/works/covers/2026/xx.jpg',
  )
  for (const src of [
    'https://example.org/uploads/works/covers/a.png',
    'https://oss.aplaybox.com/uploads/works/files/a.zip',
    'https://oss.aplaybox.com/uploads/works/covers/../a.jpg',
  ])
    assert.equal(coverPath(src), '')
})
test('四种已有互动组合均只补未完成项', async () => {
  for (const like of [0, 1])
    for (const collect of [0, 1]) {
      const data = { name: '样品', like, collect }
      const clicks = []
      await interact(
        async (action) => {
          if (action !== 'read') {
            clicks.push(action)
            data[action] = 1 - data[action]
          }
          return { ...data }
        },
        () => {},
      )
      assert.deepEqual(clicks, [!like && 'like', !collect && 'collect'].filter(Boolean))
      assert.equal(data.like + data.collect, 2)
    }
})
test('互动被拒绝就停止', async () => {
  await assert.rejects(
    interact(
      async (action) => {
        if (action === 'like') throw Error('需要验证')
        return { name: '样品', like: 0, collect: 0 }
      },
      () => {},
    ),
    /需要验证/,
  )
})
test('原站地址变更时不触发按钮', () => {
  globalThis.location = new URL('https://www.aplaybox.com/author')
  try {
    assert.match(pageAction({ url: 'https://www.aplaybox.com/details/model/abcdefgh' }, 'like').error, /切换/)
  } finally {
    delete globalThis.location
  }
})
test('处理 Windows 保留名和路径字符', () => {
  assert.equal(safeName('CON'), '_CON')
  assert.equal(safeName('..'), '_')
  assert.equal(safeName('作品/测试:原版. '), '作品_测试_原版')
})
test('同名包不覆盖，内容逐字节保留', async () => {
  const root = process.env.TEMP
  assert.ok(root && !/^C:/i.test(root), '请先将 TEMP 设到非系统盘')
  const folder = await mkdtemp(join(root, 'mmd-test-'))
  const paths = []
  try {
    for (const data of ['第一件', '第二件']) {
      const source = join(folder, 'original')
      await writeFile(source, data)
      paths.push(await archive(source, folder, '作品.zip'))
    }
    assert.equal(paths[1], join(folder, '作品 (1).zip'))
    assert.deepEqual(await Promise.all(paths.map((p) => readFile(p, 'utf8'))), ['第一件', '第二件'])
  } finally {
    for (const p of paths) await unlink(p)
    await rmdir(folder)
  }
})
