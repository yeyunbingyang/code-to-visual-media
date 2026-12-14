import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const minute = 60_000
const day = 1440 * minute
// 详情包含配布规则，过期时必须重新读取。目录与图片可以先显示旧副本。
const timing = {
  catalog: { fresh: 5 * minute, max: 7 * day },
  detail: { fresh: 10 * minute, max: 10 * minute },
  image: { fresh: 7 * day, max: 30 * day },
}
const imageMime = /^image\/(jpeg|png|webp|gif)$/
const filePattern = /^[0-9a-f]{64}\.cache$/

// 元数据和内容打包为一个文件，避免并发读取半份缓存。
function pack(kind, value, time) {
  const image = kind === 'image'
  const body = image ? Buffer.from(value.bytes) : Buffer.from(JSON.stringify(value))
  const header = JSON.stringify({ time, size: body.length, mime: image ? value.mime : undefined })
  return Buffer.concat([Buffer.from(header + '\n'), body])
}

async function readEntry(file, kind) {
  try {
    const data = await readFile(file)
    const split = data.indexOf(10)
    if (split < 1 || split > 200) return
    const { time, size, mime } = JSON.parse(data.toString('utf8', 0, split))
    const bytes = data.subarray(split + 1)
    if (!Number.isFinite(time) || !size || bytes.length !== size) return
    if (kind === 'image') {
      if (imageMime.test(mime)) return { time, value: { mime, bytes } }
    } else {
      return { time, value: JSON.parse(bytes.toString('utf8')) }
    }
  } catch {
    // 首次访问、手动清理和损坏的缓存都回到公开接口。
  }
}

export function createCache(directory, { now = Date.now, limit = 512 * 1024 * 1024 } = {}) {
  const pending = new Map()
  const retryAfter = new Map()
  let budget
  let writing = Promise.resolve()

  async function trim() {
    const files = []
    let total = 0
    for (const name of await readdir(directory)) {
      if (!filePattern.test(name)) continue
      const path = join(directory, name)
      const info = await stat(path).catch(() => null)
      if (!info?.isFile()) continue
      total += info.size
      files.push({ path, size: info.size, time: info.mtimeMs })
    }
    files.sort((a, b) => a.time - b.time)
    for (const file of files) {
      if (total <= limit * 0.9) break
      await unlink(file.path)
      total -= file.size
    }
    budget = limit - total
  }

  async function save(file, bytes) {
    if (bytes.length > limit) return
    await mkdir(directory, { recursive: true })
    const temp = file + '.' + randomUUID() + '.tmp'
    try {
      await writeFile(temp, bytes, { flag: 'wx' })
      await rename(temp, file)
    } catch (error) {
      await unlink(temp).catch(() => {})
      throw error
    }
    // 按写入量估算余量，仅首次或接近上限时扫描目录。
    if (budget === undefined || (budget -= bytes.length) < 0) await trim()
  }

  function refresh(file, kind, fetchValue) {
    if (!pending.has(file)) {
      const task = Promise.resolve()
        .then(fetchValue)
        .then(async (value) => {
          retryAfter.delete(file)
          // 只串行化本地写入，不阻塞其他资源的网络请求。
          writing = writing
            .then(() => save(file, pack(kind, value, now())))
            .catch(() => {
              budget = undefined
            })
          await writing
          return value
        })
        .finally(() => pending.delete(file))
      pending.set(file, task)
    }
    return pending.get(file)
  }

  return async function cached(kind, key, fetchValue) {
    const hash = createHash('sha256')
      .update(kind + ':' + key)
      .digest('hex')
    const file = join(directory, hash + '.cache')
    const entry = await readEntry(file, kind)
    const age = entry ? now() - entry.time : Infinity
    const { fresh, max } = timing[kind]
    if (age < 0 || age >= max) return refresh(file, kind, fetchValue)
    if (age >= fresh && (retryAfter.get(file) || 0) <= now()) {
      refresh(file, kind, fetchValue).catch(() => {
        if (retryAfter.size >= 256) retryAfter.delete(retryAfter.keys().next().value)
        retryAfter.set(file, now() + minute)
      })
    }
    return entry.value
  }
}
