import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { resolveWork } from './games.mjs'

const running = (task) => ['queued', 'active'].includes(task.state)
const label = (value) =>
  String(value || '')
    .trim()
    .slice(0, 120)
const interrupted = '上次服务中断，请先核对 Chrome 下载记录，确认需要后再重试'

// 只持久化用户点选的作品和结果，浏览器会话、临时链接与原站互动状态不落盘。
export function createQueue(directory, run) {
  const file = join(directory, '下载任务.json')
  let tasks = [],
    paused = false,
    active = null,
    controller,
    warning = ''
  try {
    const saved = JSON.parse(readFileSync(file, 'utf8'))
    tasks = saved.tasks.map((item) => {
      const {url,kind} = resolveWork(item.url)
      if (
        !['active', 'queued', 'failed', 'canceled', 'done'].includes(item.state) ||
        !Number.isFinite(new Date(item.created).getTime()) ||
        !item.id
      )
        throw Error('任务记录格式不正确')
      delete item.stopping
      if (item.state === 'active')
        Object.assign(item, { state: 'failed', message: interrupted, finished: Date.now() })
      return { ...item, url,kind }
    })
    paused = !!saved.paused || tasks.some(running)
  } catch (e) {
    if (e.code !== 'ENOENT') warning = '任务记录读取失败，本次仅使用内存，原记录已保留'
  }
  const readOnly = !!warning
  function save() {
    if (readOnly) return
    try {
      mkdirSync(directory, { recursive: true })
      writeFileSync(file + '.tmp', JSON.stringify({ paused, tasks }))
      renameSync(file + '.tmp', file)
      warning = ''
    } catch {
      warning = '任务记录保存失败，请检查 X 盘可用空间和权限'
    }
  }
  function state() {
    return { paused, warning, tasks, job: active || tasks.find(running) || tasks[0] || null }
  }
  function schedule() {
    if (paused || active) return
    const task = tasks.find((t) => t.state === 'queued')
    if (!task) return
    active = task
    controller = new AbortController()
    const { signal } = controller
    Object.assign(task, { state: 'active', message: '正在准备下载', started: Date.now() })
    save()
    const report = (message, progress = {}) => {
      if (signal.aborted || task !== active) return
      task.message = message
      if (progress.name) task.name = label(progress.name)
      if (progress.author) task.author = label(progress.author)
      if (progress.received != null) {
        task.received = progress.received
        task.total = progress.total
      }
    }
    Promise.resolve()
      .then(() => {
        signal.throwIfAborted()
        return run(task.url, report, signal)
      })
      .then(
        (path) => {
          Object.assign(task, { state: 'done', file: path, message: '已保存' })
        },
        (e) => {
          const canceled = signal.aborted
          task.state = canceled ? 'canceled' : 'failed'
          task.message = canceled ? '下载已停止' : String(e.message).slice(0, 280)
          // 断开后等待用户手动恢复，避免后续任务反复请求浏览器授权。
          if (e.pauseQueue && tasks.some((t) => t.state === 'queued')) paused = true
        },
      )
      .finally(() => {
        delete task.stopping
        task.finished = Date.now()
        tasks = [task, ...tasks.filter((t) => t !== task)]
        active = null
        save()
        schedule()
      })
  }
  function change(action, id) {
    const task = tasks.find((t) => t.id === id)
    if (action === 'pause') paused = true
    else if (action === 'resume') paused = false
    else if (action === 'clear') tasks = tasks.filter((t) => t.state !== 'done')
    else if (!task) throw Error('未找到该任务，请刷新')
    else if (action === 'cancel' && task.state === 'queued') {
      Object.assign(task, { state: 'canceled', finished: Date.now(), message: '已取消排队' })
    } else if (action === 'cancel' && task === active && task.state === 'active') {
      task.stopping = true
      task.message = '正在停止，等待 Chrome 确认'
      controller.abort()
    } else if (action === 'first' && task.state === 'queued') {
      tasks = [task, ...tasks.filter((t) => t !== task)]
    } else if (action === 'remove' && !running(task)) {
      tasks = tasks.filter((t) => t !== task)
    } else if (action === 'retry' && ['failed', 'canceled'].includes(task.state)) {
      if (tasks.some((t) => t.url === task.url && running(t))) throw Error('该作品已在队列中')
      tasks = tasks.filter((t) => t !== task)
      add(task.url, task.name, task.author)
      return
    } else throw Error('任务状态已变化，请检查最新状态')
    save()
    schedule()
  }
  function add(input, name, author) {
    const ref=resolveWork(input)
    const { url, kind, id } = ref
    const existing = tasks.find((t) => t.url === url && running(t))
    if (existing) return existing
    const task = {
      id: randomUUID(),
      url,
      kind,
      name: ref.name || label(name) || id,
      author: ref.author || label(author),
      state: 'queued',
      created: Date.now(),
      message: '等待下载',
    }
    tasks.push(task)
    save()
    schedule()
    return task
  }
  return { state, add, change }
}
