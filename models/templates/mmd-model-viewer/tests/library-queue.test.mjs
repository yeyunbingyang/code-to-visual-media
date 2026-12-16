import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, readdir, rmdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { setImmediate as tick } from 'node:timers/promises'
import { createQueue } from '../server/aplaybox/queue.mjs'

const url = (n) => 'https://www.aplaybox.com/details/model/model' + n
async function temporary(t) {
  const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa'
  assert.ok(root && !/^C:/i.test(root))
  const dir = await mkdtemp(join(root, 'queue-'))
  t.after(async () => {
    for (const f of await readdir(dir)) await unlink(join(dir, f))
    await rmdir(dir)
  })
  return dir
}
test('按序执行，重复链接去重，置顶和暂停不打断当前任务', async (t) => {
  const calls = []
  let finish
  const q = createQueue(await temporary(t), async (url, report) => {
    calls.push(url)
    report('下载中', { received: 33, total: 100 })
    return new Promise((done) => (finish = done))
  })
  const a = q.add(url(1))
  assert.equal(q.add(url(1) + '?x=2').id, a.id)
  q.add(url(2))
  const c = q.add(url(3))
  q.change('first', c.id)
  await tick()
  assert.equal(q.state().job.received, 33)
  assert.deepEqual(calls, [url(1)])
  q.change('pause')
  finish('a.zip')
  await tick()
  assert.equal(a.state, 'done')
  assert.equal(calls.length, 1)
  q.change('resume')
  await tick()
  assert.equal(c.state, 'active')
  finish('c.zip')
  await tick()
  finish('b.zip')
  await tick()
  assert.deepEqual(calls, [url(1), url(3), url(2)])
})
test('取消等待与活动任务，失败不阻塞后续，手动重试并只清除记录', async (t) => {
  const dir = await temporary(t)
  const file = join(dir, '原包.zip')
  await writeFile(file, '保留')
  let calls = 0
  const q = createQueue(dir, async (url, report, signal) => {
    calls++
    if (calls === 1)
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
    if (calls === 2) throw Error('需要关注')
    return file
  })
  const a = q.add(url(1)),
    b = q.add(url(2)),
    c = q.add(url(3)),
    d = q.add(url(4))
  await tick()
  q.change('cancel', b.id)
  q.change('cancel', a.id)
  await tick()
  assert.deepEqual(
    [a, b, c, d].map((x) => x.state),
    ['canceled', 'canceled', 'failed', 'done'],
  )
  assert.equal(c.message, '需要关注')
  q.change('retry', c.id)
  await tick()
  assert.equal(calls, 4)
  q.change('clear')
  assert.equal(q.state().tasks.length, 2)
  q.change('remove', b.id)
  assert.equal(q.state().tasks.length, 1)
  assert.equal(await readFile(file, 'utf8'), '保留')
})
test('连接中断后暂停剩余任务，手动继续前不再请求授权', async (t) => {
  let calls = 0
  const q = createQueue(await temporary(t), async () => {
    if (++calls === 1) throw Object.assign(Error('Chrome 已断开'), { pauseQueue: true })
    return 'file'
  })
  const a = q.add(url(1))
  const b = q.add(url(2))
  await tick()
  assert.equal(q.state().paused, true)
  assert.deepEqual([a.state, b.state, calls], ['failed', 'queued', 1])
  q.change('resume')
  await tick()
  assert.deepEqual([b.state, calls], ['done', 2])
})
test('重启后未完成任务暂停，执行中的任务需手动重试', async (t) => {
  const dir = await temporary(t)
  const q = createQueue(dir, () => new Promise(() => {}))
  const a = q.add(url(1) + '?from=test'),
    b = q.add(url(2))
  await tick()
  let count = 0
  const restart = createQueue(dir, async () => {
    count++
    return 'file'
  })
  assert.equal(restart.state().paused, true)
  assert.equal(restart.state().tasks.find((x) => x.id === a.id).state, 'failed')
  assert.equal(restart.state().tasks.find((x) => x.id === b.id).state, 'queued')
  assert.equal(count, 0)
  assert.ok(!(await readFile(join(dir, '下载任务.json'), 'utf8')).includes('?from'))
  restart.change('resume')
  await tick()
  assert.equal(count, 1)
})
test('不能移除活动任务或将任意网址加入队列', async (t) => {
  const q = createQueue(await temporary(t), async () => 'file')
  assert.throws(() => q.add('https://example.org'))
  const a = q.add(url(4))
  assert.throws(() => q.change('remove', a.id))
  await tick()
  assert.equal(a.state, 'done')
})
