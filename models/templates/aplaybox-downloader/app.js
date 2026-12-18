import { taskPage } from './tasks.js'
const $ = (selector) => document.querySelector(selector)
const paths = {
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  folder: 'M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7h10',
  box: 'm12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
  play: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 8l6 4-6 4z',
  people:
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4a4 4 0 0 1 0 7 M18 15q4 1 4 6',
  close: 'M6 6l12 12M18 6 6 18',
  next: 'M9 5l7 7-7 7',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v5 M12 7v.2',
  eye: 'M2 12Q12-3 22 12 12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  download: 'M12 3v12m-5-5 5 5 5-5 M3 15v4q0 2 2 2h14q2 0 2-2v-4',
}
function icon(name, size = 18) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>'
  )
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const num = (n) => (n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : (n ?? '—'))
const items = $('#items'),
  modal = $('dialog'),
  notice = $('#notice')
let current = [],
  kind = 'model',
  uid = '',
  seq = 0,
  detailSeq = 0,
  busy = false,
  tasks = [],
  requestId = 0,
  timer
const pending = new Set()
const manager = taskPage({
  api,
  esc,
  icon,
  show,
  fail,
  refresh: status,
  library: () => {
    if (!seq) load('model')
  },
})
async function api(path, post = false) {
  const response = await fetch(path, post ? { method: 'POST', headers: { 'X-Aplaybox': '1' } } : {})
  const data = await response.json()
  if (!response.ok) throw Error(data.error)
  return data
}
function show(message, state = 'info') {
  clearTimeout(timer)
  timer = setTimeout(() => (notice.hidden = true), state === 'failed' ? 12000 : 4500)
  notice.hidden = false
  notice.dataset.state = state
  notice.innerHTML =
    '<span>' +
    esc(message) +
    '</span>' +
    (state === 'active' ? '' : '<button aria-label="关闭提示">' + icon('close') + '</button>')
  if (notice.querySelector('button')) notice.querySelector('button').onclick = () => (notice.hidden = true)
}
function fail(e) {
  show(e instanceof TypeError ? '无法连接本机服务，请检查启动窗口' : e.message, 'failed')
}
function updateButtons() {
  document.querySelectorAll('[data-get]').forEach((el) => {
    const url = el.dataset.url || current[el.dataset.get]?.url
    const job = tasks.find((t) => t.url === url && ['queued', 'active'].includes(t.state))
    const disabled = !!job || pending.has(url)
    const label = job
      ? job.state === 'queued'
        ? '排队中'
        : '进行中'
      : disabled
        ? '添加中'
        : el.dataset.url
          ? '点赞、收藏、关注并下载'
          : '下载'
    if (el.textContent.trim() !== label) el.innerHTML = icon('download', 16) + label
    el.disabled = disabled
  })
}
async function status() {
  const id = ++requestId
  try {
    const data = await api('/status')
    if (id !== requestId) return
    $('#connect').classList.toggle('on', data.connected)
    $('#connect span:last-child').textContent = data.connected ? 'Chrome 已连接' : '连接 Chrome'
    tasks = data.tasks || []
    busy = tasks.some((t) => t.state === 'active')
    manager.update(data)
    updateButtons()
  } catch (e) {
    fail(e)
  }
}
$('#connect').onclick = async () => {
  if ($('#connect').classList.contains('on')) return show('已连接当前 Chrome，下载时会核对模之屋登录状态')
  $('#connect').disabled = true
  show('请在当前 Chrome 中允许连接')
  try {
    await api('/connect', true)
    await status()
    show('已连接当前 Chrome')
  } catch (e) {
    fail(e)
  } finally {
    $('#connect').disabled = false
  }
}
$('#folder').onclick = () => api('/folder', true).catch(fail)
async function start(w) {
  if (pending.has(w.url)) return
  pending.add(w.url)
  updateButtons()
  if (modal.open) modal.close()
  try {
    const query = new URLSearchParams({ url: w.url, name: w.name.slice(0, 90), author: w.author || '' })
    const job = await api('/download?' + query, true)
    show((job.state === 'queued' ? '已加入队列 · ' : '开始下载 · ') + w.name)
    await status()
  } catch (e) {
    fail(e)
  } finally {
    pending.delete(w.url)
    updateButtons()
  }
}
function avatar(a) {
  return a.avatar ? '<img class="avatar" src="' + esc(a.avatar) + '" alt="">' : ''
}
function person(a, i) {
  return (
    '<button class="person" data-author="' +
    i +
    '">' +
    avatar(a) +
    '<span><strong>' +
    esc(a.name) +
    '</strong><small>模型 ' +
    num(a.models) +
    '　动作 ' +
    num(a.motions) +
    '</small><small><span>' +
    num(a.followers) +
    ' 粉丝</span></small></span>' +
    icon('next') +
    '</button>'
  )
}
function cover(w) {
  return w.cover ? '<img loading="lazy" decoding="async" src="' + esc(w.cover) + '" alt="">' : '暂无封面'
}
function card(w, i) {
  const open = ' data-open="' + i + '"'
  return (
    '<article><button class="cover" aria-label="查看 ' +
    esc(w.name) +
    '"' +
    open +
    '>' +
    cover(w) +
    (uid ? '' : '<span class="rank">' + String(i + 1).padStart(2, '0') + '</span>') +
    '</button>' +
    '<div class="copy"><button class="name"' +
    open +
    ' title="' +
    esc(w.name) +
    '">' +
    esc(w.name) +
    '</button>' +
    '<div class="meta"><button class="by" data-author="' +
    i +
    '">' +
    esc(w.author) +
    '</button><time>' +
    esc(w.date) +
    '</time></div>' +
    '<div class="row"><span class="stats" aria-label="浏览 ' +
    w.views +
    ' 次，下载 ' +
    w.downloads +
    ' 次">' +
    icon('eye', 16) +
    num(w.views) +
    icon('download', 15) +
    num(w.downloads) +
    '</span>' +
    '<button class="get" data-get="' +
    i +
    '" aria-label="点赞、收藏、关注并下载 ' +
    esc(w.name) +
    '">' +
    icon('download', 16) +
    '下载</button></div></div></article>'
  )
}
function empty(msg, retry = false) {
  items.innerHTML =
    '<div class="empty">' +
    esc(msg) +
    (retry ? '<button class="primary" data-retry>重新加载</button>' : '') +
    '</div>'
}
async function load(next, id = '') {
  const request = ++seq
  if (location.hash !== '#tasks') window.scrollTo(0, 0)
  kind = next
  uid = id
  current = []
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === (uid ? 'authors' : kind)))
  $('#creator').hidden = true
  $('#creator').replaceChildren()
  $('#title').textContent = uid
    ? '作者创作'
    : { model: '热门模型', motion: '热门动作', authors: '作者目录' }[kind]
  $('#count').textContent = ''
  empty('正在读取模之屋…')
  try {
    const data = await api('/catalog?kind=' + kind + '&uid=' + encodeURIComponent(uid))
    if (request !== seq) return
    current = data.items
    const a = data.author
    if (a) {
      $('#creator').hidden = false
      $('#creator').innerHTML =
        avatar(a) +
        '<h2>' +
        esc(a.name) +
        '</h2><div class="switch">' +
        '<button data-kind="model" aria-pressed="' +
        (kind === 'model') +
        '">模型 ' +
        num(a.models) +
        '</button>' +
        '<button data-kind="motion" aria-pressed="' +
        (kind === 'motion') +
        '">动作 ' +
        num(a.motions) +
        '</button></div>' +
        '<a href="https://www.aplaybox.com/u/' +
        esc(uid) +
        '/' +
        kind +
        '" target="_blank" rel="noopener">原站主页</a>'
    }
    $('#count').textContent = '第 1 页 · ' + current.length + (kind === 'authors' ? ' 位作者' : ' 件作品')
    if (current.length === 0) return empty('这位作者还没有公开的' + (kind === 'model' ? '模型' : '动作'))
    items.innerHTML = current.map(kind === 'authors' ? person : card).join('')
    updateButtons()
  } catch (e) {
    if (request === seq) empty(e.message, true)
  }
}
$('nav').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) {
    if (location.hash) history.replaceState(null, '', location.pathname)
    load(b.dataset.kind)
    manager.route()
  }
}
$('#creator').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) load(b.dataset.kind, uid)
}
items.onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if ('retry' in d) load(kind, uid)
  if ('open' in d) details(current[d.open].url)
  if ('get' in d) start(current[d.get])
  if ('author' in d) {
    const a = current[d.author]
    load(kind === 'authors' ? (a.models ? 'model' : 'motion') : kind, a.uid)
    window.scrollTo(0, 0)
  }
}
$('.close').onclick = () => modal.close()
modal.onclose = () => {
  detailSeq++
  $('#detail').replaceChildren()
}
$('#resolver').onsubmit = (e) => {
  e.preventDefault()
  details($('#url').value.trim())
}
async function details(input) {
  let url
  try {
    url = new URL(input)
  } catch {
    return show('请输入有效的作品链接', 'failed')
  }
  if (
    !['https://aplaybox.com', 'https://www.aplaybox.com'].includes(url.origin) ||
    url.username ||
    url.password ||
    !/^\/details\/(model|motion)\/[\w-]{5,64}\/?$/.test(url.pathname)
  )
    return show('请粘贴模之屋单个模型或动作的详情链接', 'failed')
  const code = ++detailSeq
  const box = $('#detail')
  box.innerHTML = '<div class="empty" id="detail-title">正在解析作品…</div>'
  modal.showModal()
  try {
    const w = await api('/lookup?url=' + encodeURIComponent(url.origin + url.pathname))
    if (code !== detailSeq) return
    box.innerHTML =
      (w.cover ? '<img class="art" alt="" src="' + esc(w.cover) + '">' : '') +
      '<div class="details"><h2 id="detail-title">' +
      esc(w.name) +
      '</h2><div class="muted">' +
      [w.author, w.kind === 'model' ? '模型' : '动作', w.format, w.date]
        .filter(Boolean)
        .map(esc)
        .join(' · ') +
      '</div>' +
      (w.rules.length ? '<strong>' + w.rules.map(esc).join(' · ') + '</strong>' : '') +
      '<p>' +
      esc(w.description || '请前往原站查看完整配布规则') +
      '</p>' +
      '<div class="actions"><a class="external" target="_blank" rel="noopener" href="' +
      esc(w.url) +
      '">查看原作与规则</a>' +
      '<button class="primary" data-get>' +
      icon('download') +
      '点赞、收藏、关注并下载</button></div></div>'
    box.querySelector('button').dataset.url = w.url
    box.querySelector('button').onclick = () => start(w)
    updateButtons()
  } catch (e) {
    if (code === detailSeq) {
      modal.close()
      fail(e)
    }
  }
}
document.addEventListener(
  'error',
  (e) => {
    const img = e.target
    if (img.tagName !== 'IMG') return
    img.alt = '图片暂不可用'
    if (!img.dataset.retried) {
      img.dataset.retried = '1'
      setTimeout(() => {
        if (img.isConnected) img.src = img.src
      }, 1200)
    }
  },
  true,
)
manager.route()
async function poll() {
  await status()
  setTimeout(poll, busy || location.hash === '#tasks' ? 900 : 3500)
}
poll()
