import { join, extname } from 'node:path'
import { mkdir, stat, link, unlink, copyFile, constants } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseWork } from './catalog.mjs'

export const root = 'X:\\AplayBox'
export function safeName(input, limit = 96) {
  const name = [
    ...String(input || '')
      .normalize('NFC')
      .replace(/[<>:"/\\|?*\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '_'),
  ]
    .slice(0, limit)
    .join('')
    .trim()
    .replace(/[. ]+$/, '')
  return !name || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name) ? '_' + name : name
}

// 每次点击前重新读取作品组件和作品编号，避免在跳转后操作其他资源或评论。
export function pageAction(ref, action) {
  if ((action === 'read' || action === 'prepare') && location.href === 'about:blank') return {}
  if (location.origin + location.pathname.replace(/\/$/, '') !== ref.url)
    return { error: '作品页已切换，请重试' }
  const visible = (el) => !!el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'
  const text = (el) => el.innerText.trim().replace(/\s+/g, ' ')
  const dialogs = [...document.querySelectorAll('[role=dialog],.el-message-box,.el-message')].filter(visible)
  // 上次被拒绝的作品页可能仍留着“需关注作者”的提示。仅关闭这一种纯提示。
  if (action === 'prepare') {
    const reminder = dialogs.find((el) =>
      /^不满足下载规则[•·]?需关注作者确认$/.test(text(el).replace(/\s/g, '')),
    )
    const ok =
      reminder && [...reminder.querySelectorAll('button')].find((b) => visible(b) && text(b) === '确认')
    if (ok && !reminder.querySelector('input,textarea')) {
      ok.click()
      return { dismissed: true }
    }
    return {}
  }
  const block = dialogs
    .map(text)
    .find((s) =>
      /不满足|验证码|密码|实名|登录|请先关注|支付|余额|付费|操作频繁|失败|禁止下载|已过期|下载次数|已达上限/.test(
        s,
      ),
    )
  if (block) return { error: '原站提示 ' + block.slice(0, 135) }
  // 原站选中后会移除 like_state / collect_state。始终从作品栏定位组件。
  const bar = document.querySelector('.modelName')
  let node = bar
  while (node && !node.__vue__?.$data?.id) node = node.parentElement
  const state = node?.__vue__?.$data
  if (!state || !state.name || !state.userName || state.loading) {
    return action === 'read' || action === 'watch' ? {} : { error: '原站作品页正在更新，请稍后重试' }
  }
  if (state.id !== ref.id || Number(state.type) !== (ref.kind === 'model' ? 1 : 2))
    return { error: '当前作品与下载请求不一致' }
  if (!document.querySelector('.HeaderImg .hover_headimage img')) {
    return document.body.innerText.includes('登录') ? { error: '请先在当前 Chrome 登录模之屋' } : {}
  }
  if (state.isDoingLike || state.isDoingSave || state.isDoingCancelLike || state.isDoingCancelSave) {
    return action === 'read' || action === 'watch' ? {} : { error: '原站正在处理互动，请稍后重试' }
  }
  // 空值不是未选中，未知状态绝不点击切换按钮。
  const status = (value) => (value === '0' || value === '1' ? Number(value) : value)
  const info = {
    name: state.name,
    author: state.userName,
    like: status(state.like_status),
    collect: status(state.collect_status),
  }
  const relationship = state.follow_ship_status
  if (![0, 1, 2, '0', '1', '2'].includes(relationship)) return { error: '无法确认作者关注状态，请检查作品页' }
  info.follow = Number(relationship) === 0 ? 0 : 1
  info.followDays = Number(state.work_download_rules?.follow_length || 0)
  if (![0, 1].includes(info.like) || ![0, 1].includes(info.collect))
    return { error: '无法确认互动状态，已停止' }
  if (action === 'read') return info
  if (action === 'follow') {
    if (info.follow !== 0) return info
    const button = node.querySelector('.UserInfoFocus button.followBtnDetails')
    if (!visible(button) || button.disabled || !['立即关注', '关注'].includes(text(button)))
      return { error: '未找到当前作者的关注按钮，请在作品页核对' }
    button.click()
    return info
  }
  if (action === 'like' || action === 'collect') {
    if (info[action] === 0) {
      const button = bar.querySelector(action === 'like' ? '.like_state' : '.collect_state')
      if (!visible(button)) return { error: '作品互动按钮不可用' }
      button.click()
    }
    return info
  }
  if (!info.like || !info.collect) return { error: '原站未确认点赞或收藏，请检查作品页' }
  if (info.follow === 0) return { error: '原站尚未确认关注作者，请检查作品页' }
  const buttons = (parent) => [...parent.querySelectorAll('button')].filter((b) => visible(b) && !b.disabled)
  if (action === 'download') {
    const label = ref.kind === 'model' ? /^下载模型(?:压缩包)?$/ : /^下载动作(?:压缩包)?$/
    const btn = buttons(document).find((b) => label.test(text(b)))
    if (!btn) return { error: '未找到可用的原站下载按钮，请检查作品规则' }
    btn.click()
  }
  if (action === 'watch') {
    for (const dialog of dialogs) {
      const body = text(dialog)
      if (/下载列表/.test(body)) {
        const picks = buttons(dialog).filter((b) => /^下载(?:压缩包|文件)?$/.test(text(b)))
        if (picks.length === 1 && !/币|付费|购买|积分/.test(body)) return { ...info, confirm: 'list' }
        return { error: '原站提供多个文件，请在作品页选择所需文件' }
      }
      if (/^下载\s*确认$/.test(body) && !dialog.querySelector('input,textarea'))
        return { ...info, confirm: 'free' }
    }
  }
  if (action === 'free' || action === 'list') {
    const dlg = dialogs.find((d) =>
      action === 'free' ? /^下载\s*确认$/.test(text(d)) : /下载列表/.test(text(d)),
    )
    if (!dlg || /币|付费|购买|积分/.test(text(dlg)) || dlg.querySelector('input,textarea')) return info
    const picks = buttons(dlg).filter((b) =>
      action === 'free' ? text(b) === '确认' : /^下载(?:压缩包|文件)?$/.test(text(b)),
    )
    if (picks.length === 1) picks[0].click()
  }
  return info
}

async function waitState(act, key) {
  const until = Date.now() + (key ? 45000 : 30000)
  while (Date.now() < until) {
    const data = await act('read')
    if (data.name && (!key || data[key] === 1)) return data
    await sleep(350)
  }
  throw Error(
    key
      ? '等待原站确认' +
          { like: '点赞', collect: '收藏', follow: '关注作者' }[key] +
          '超时，未重复点击，请核对作品页'
      : '作品未就绪，请检查 Chrome 登录状态和作品地址',
  )
}

export async function interact(act, report) {
  let data = await waitState(act)
  for (const [key, label] of [
    ['like', '点赞'],
    ['collect', '收藏'],
    ['follow', '关注作者'],
  ]) {
    if (data[key] === 1) continue
    const requiredDays = data.followDays
    report('正在' + label + ' · ' + data.name)
    await act(key)
    data = await waitState(act, key)
    if (key === 'follow' && requiredDays > 0)
      throw Error('已关注作者，原站要求关注满 ' + requiredDays + ' 天后再下载')
  }
  return data
}

// 保留原扩展名，重复文件递增命名，不解压、不执行或覆盖。
export async function archive(source, folder, suggested) {
  const ext = extname(suggested)
  const base = safeName(suggested.slice(0, suggested.length - ext.length), 110)
  const suffix = ext ? safeName(ext, 16) : ''
  for (let i = 0; i < 1000; i++) {
    const path = join(folder, base + (i ? ' (' + i + ')' : '') + suffix)
    try {
      try {
        await link(source, path)
      } catch (e) {
        if (!['ENOSYS', 'EXDEV', 'EPERM', 'ENOTSUP'].includes(e.code)) throw e
        await copyFile(source, path, constants.COPYFILE_EXCL)
      }
      await unlink(source)
      return path
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
  }
  throw Error('同名文件过多，请整理下载目录')
}

export async function receive(chrome, tab, act, folder, report, signal) {
  const { frameTree } = await tab.call('Page.getFrameTree')
  const frameIds = new Set()
  function collect(tree) {
    frameIds.add(tree.frame.id)
    tree.childFrames?.forEach(collect)
  }
  collect(frameTree)
  const temp = join(root, '临时下载')
  await mkdir(temp, { recursive: true })
  let current,
    progress,
    redirected = false
  const begin = (e) => {
    if (!current && frameIds.has(e.frameId)) current = e
  }
  const update = (e) => {
    if (current && e.guid === current.guid) progress = e
  }
  const restore = async () => {
    if (redirected) {
      await chrome.send('Browser.setDownloadBehavior', { behavior: 'default', eventsEnabled: true })
      redirected = false
    }
  }
  chrome.on('Browser.downloadWillBegin', begin)
  chrome.on('Browser.downloadProgress', update)
  try {
    // Chrome 的目录设置作用于整个默认上下文，目标传输一启动即恢复。
    await chrome.send('Browser.setDownloadBehavior', {
      behavior: 'allowAndName',
      downloadPath: temp,
      eventsEnabled: true,
    })
    redirected = true
    await act('download')
    const confirmed = new Set()
    for (let i = 0; !current && i < 100; i++) {
      await sleep(450)
      if (current) break
      signal?.throwIfAborted()
      const { confirm } = await act('watch')
      if (confirm && !confirmed.has(confirm)) {
        confirmed.add(confirm)
        await act(confirm)
      }
    }
    await restore()
    if (!current) throw Error('尚未收到文件，请在原站检查下载条件或提示')
    const until = Date.now() + 30 * 60 * 1000
    while (progress?.state !== 'completed') {
      if (signal?.aborted) {
        await chrome.send('Browser.cancelDownload', { guid: current.guid })
        signal.throwIfAborted()
      }
      if (!chrome.connected || progress?.state === 'canceled' || Date.now() > until)
        throw Error('下载已中断，请检查 Chrome 下载记录')
      const percent =
        progress?.totalBytes > 0 ? Math.floor((progress.receivedBytes / progress.totalBytes) * 100) + '%' : ''
      report('下载中 ' + percent + ' · ' + current.suggestedFilename, {
        received: progress?.receivedBytes || 0,
        total: progress?.totalBytes || 0,
      })
      await sleep(450)
    }
    const source = join(temp, current.guid)
    if (!/^[\da-f-]+$/i.test(current.guid) || !(await stat(source)).size)
      throw Error('未找到完整文件，请检查临时下载目录')
    return await archive(source, folder, current.suggestedFilename)
  } finally {
    chrome.off('Browser.downloadWillBegin', begin)
    chrome.off('Browser.downloadProgress', update)
    await restore()
  }
}

export async function download(chrome, input, report, signal) {
  const ref = parseWork(input)
  report('正在连接当前 Chrome')
  await chrome.connect()
  signal?.throwIfAborted()
  await mkdir(root, { recursive: true })
  const tab = await chrome.attach(ref.url)
  const act = async (action) => {
    signal?.throwIfAborted()
    const result = await tab.evaluate(pageAction, ref, action)
    if (result?.error) throw Error(result.error)
    return result || {}
  }
  try {
    report('正在核对作品和登录状态')
    if ((await act('prepare')).dismissed) await sleep(500)
    const info = await waitState(act)
    report('已核对作品', info)
    const folder = join(root, ref.kind === 'model' ? '模型' : '动作', safeName(info.author, 45))
    await mkdir(folder, { recursive: true })
    await interact(act, report)
    report('已点赞、收藏并关注，等待原站下载 · ' + info.name)
    return await receive(chrome, tab, act, folder, report, signal)
  } catch (e) {
    if (!signal?.aborted) await tab.focus().catch(() => {})
    throw e
  } finally {
    await tab.detach().catch(() => {})
  }
}
