const $ = (s) => document.querySelector(s)
const filters = { all: '全部', running: '进行中', done: '已完成', failed: '失败', canceled: '已取消' }
const labels = { active: '执行中', queued: '排队中', done: '已完成', failed: '失败', canceled: '已取消' }
const operations = { cancel: '取消', retry: '重试', first: '置顶', remove: '移除', folder: '定位文件' }
const running = (t) => t.state === 'active' || t.state === 'queued'
const bytes = (n) =>
  n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'
const pageSize = 20

export function taskPage({ api, esc, icon, show, fail, refresh, library }) {
  let tasks = [],
    paused = false,
    filter = 'all',
    page = 0,
    last = '',
    savedScroll = 0,
    changing = false
  const list = $('#jobs'),
    search = $('#search')
  function matches(t, f) {
    return f === 'all' || (f === 'running' ? running(t) : t.state === f)
  }
  function row(t) {
    const active = t.state === 'active',
      queued = t.state === 'queued'
    const percent = t.total > 0 ? Math.min(100, Math.floor((t.received / t.total) * 100)) : null
    const progress = active && t.received != null
    const message = progress
      ? bytes(t.received) + (t.total > 0 ? ' / ' + bytes(t.total) : '')
      : t.file || t.message
    const actions = active
      ? ['cancel']
      : queued
        ? ['first', 'cancel']
        : t.state === 'done'
          ? ['folder', 'remove']
          : ['retry', 'remove']
    const date = new Date(t.created)
    return `<li class="task-grid" data-id="${esc(t.id)}">
      <div class="task-name"><span class="media-symbol">${icon(t.kind === 'model' ? 'box' : 'play', 21)}</span>
      <div><a href="${esc(t.url)}" target="_blank" rel="noopener" title="${esc(t.name)}">${esc(t.name)}</a>
      <small>${t.kind === 'model' ? '模型' : '动作'} · ${esc(t.author || '等待读取作者')}</small></div></div>
      <div class="task-status"><strong class="${t.state}">${t.stopping ? '正在取消' : progress ? '下载中' + (percent === null ? '' : ' ' + percent + '%') : labels[t.state]}</strong>
      ${progress ? '<progress aria-label="文件下载进度" max="100" ' + (percent === null ? '' : 'value="' + percent + '"') + '></progress>' : ''}
      <small title="${esc(message)}">${esc(message)}</small></div>
      <time datetime="${date.toISOString()}">${t.imported ? '导入于 ' : ''}${date.toLocaleDateString('zh-CN')}<small>${date.toLocaleTimeString('zh-CN', { hour12: false })}</small></time>
      <div class="job-actions">${actions.map((a) => '<button data-action="' + a + '" ' + (t.stopping ? 'disabled' : '') + '>' + operations[a] + '</button>').join('')}</div>
    </li>`
  }
  function render(force = false) {
    const open = location.hash === '#tasks'
    const key = JSON.stringify([open, tasks, paused, filter, search.value, page])
    if (!force && key === last) return
    last = key
    const count = tasks.filter(running).length
    $('#badge').textContent = count
    $('#badge').hidden = !count
    if (!open) return
    const active = tasks.find((t) => t.state === 'active')
    const waiting = tasks.filter((t) => t.state === 'queued')
    $('#summary').textContent = paused
      ? active
        ? '已暂停排队，当前任务完成后停止'
        : '队列已暂停，继续后按顺序下载'
      : count
        ? '按顺序下载 · ' + waiting.length + ' 件等待中'
        : '暂无进行中的下载'
    $('#pause').textContent = paused ? '继续队列' : '暂停队列'
    $('#clear').disabled = !tasks.some((t) => t.state === 'done')
    const focused = document.activeElement
    const focusId = focused.closest('li')?.dataset.id
    const action = focused.dataset.action
    const prevFilter = focused.dataset.filter
    $('#tabs').innerHTML = Object.entries(filters)
      .map(
        ([f, label]) =>
          '<button data-filter="' +
          f +
          '" aria-pressed="' +
          (f === filter) +
          '">' +
          label +
          ' <span>' +
          tasks.filter((t) => matches(t, f)).length +
          '</span></button>',
      )
      .join('')
    const query = search.value.toLowerCase().trim()
    const rows = [
      ...(active ? [active] : []),
      ...waiting,
      ...tasks.filter((t) => !running(t)).sort((a, b) => b.finished - a.finished),
    ].filter(
      (t) =>
        matches(t, filter) && [t.name, t.author, t.file, t.url].some((v) => v?.toLowerCase().includes(query)),
    )
    const pages = Math.ceil(rows.length / pageSize)
    page = Math.max(0, Math.min(page, pages - 1))
    list.innerHTML = rows
      .slice(page * pageSize, (page + 1) * pageSize)
      .map(row)
      .join('')
    $('#no-tasks').hidden = rows.length > 0
    $('#no-tasks').innerHTML = !tasks.length
      ? icon('download', 36) +
        '<h2>还没有下载任务</h2><p>在作品卡片上点击下载，或粘贴链接解析后下载。</p><button class="primary" id="browse">浏览模型</button>'
      : '没有符合条件的任务'
    if ($('#browse')) $('#browse').onclick = () => $('nav [data-kind=model]').click()
    $('#pager').hidden = pages < 2
    $('#pager span').textContent = page + 1 + ' / ' + pages
    $('#prev').disabled = !page
    $('#next').disabled = page >= pages - 1
    if (prevFilter) $('#tabs [data-filter="' + prevFilter + '"]')?.focus({ preventScroll: true })
    if (focusId && action)
      (
        list.querySelector('[data-id="' + CSS.escape(focusId) + '"] [data-action="' + action + '"]') || search
      ).focus({ preventScroll: true })
  }
  async function change(action, id = '') {
    if (changing) return
    if (action === 'clear' && !confirm('清除所有已完成记录？本地文件会保留。')) return
    if (
      action === 'cancel' &&
      tasks.some((t) => t.id === id && t.state === 'active') &&
      !confirm('取消当前任务？已经完成的原站互动会保留。')
    )
      return
    changing = true
    try {
      if (action === 'folder') await api('/folder?id=' + encodeURIComponent(id), true)
      else {
        await api('/tasks?' + new URLSearchParams({ action, id }), true)
        if (action === 'retry') {
          filter = 'all'
          page = 0
          search.value = ''
        }
        await refresh()
      }
    } catch (e) {
      fail(e)
    } finally {
      changing = false
    }
  }
  list.onclick = (e) => {
    const b = e.target.closest('[data-action]')
    if (b) change(b.dataset.action, b.closest('li').dataset.id)
  }
  $('#pause').onclick = () => change(paused ? 'resume' : 'pause')
  $('#clear').onclick = () => change('clear')
  $('#tabs').onclick = (e) => {
    const b = e.target.closest('[data-filter]')
    if (b) {
      filter = b.dataset.filter
      page = 0
      render()
    }
  }
  search.oninput = () => {
    page = 0
    render()
  }
  $('#prev').onclick = () => {
    page--
    render()
    window.scrollTo(0, 0)
  }
  $('#next').onclick = () => {
    page++
    render()
    window.scrollTo(0, 0)
  }
  function route() {
    const open = location.hash === '#tasks'
    if (open) savedScroll = window.scrollY
    $('#task-panel').hidden = !open
    $('#library').hidden = open
    $('#task-link').setAttribute('aria-current', open ? 'page' : 'false')
    document.title = (open ? '下载任务' : 'MMD 素材库') + ' · 模之屋下载器'
    $('nav').classList.toggle('in-tasks', open)
    if (open) {
      $('#notice').hidden = true
      window.scrollTo(0, 0)
      render(true)
      refresh()
    } else {
      library()
      window.scrollTo(0, savedScroll)
    }
  }
  window.addEventListener('hashchange', route)
  return {
    route,
    update(data) {
      const previous = tasks
      tasks = data.tasks || []
      paused = !!data.paused
      const warning = data.warning || ''
      $('#task-note').textContent = warning
      $('#task-note').hidden = !warning
      const activeIds = new Set(previous.filter(running).map((t) => t.id))
      const completed = tasks.find((t) => !running(t) && activeIds.has(t.id))
      if (completed && location.hash !== '#tasks')
        show(completed.name + ' · ' + (completed.file || completed.message), completed.state)
      render()
    },
  }
}
