// 仅请求公开资料。原站账号操作全部留在 Chrome 标签页中。
const site = 'https://www.aplaybox.com'
const guest = { is_login: 0, user_uid: '' }

export function parseWork(input) {
  let url
  try {
    url = new URL(String(input).trim())
  } catch {}
  const parts = url?.pathname.match(/^\/details\/(model|motion)\/([a-zA-Z0-9_-]{5,64})\/?$/)
  if (
    !parts ||
    !['https://www.aplaybox.com', 'https://aplaybox.com'].includes(url.origin) ||
    url.username ||
    url.password
  )
    throw Error('请粘贴模之屋单个模型或动作的详情链接')
  const [, kind, id] = parts
  return { kind, id, url: site + '/details/' + kind + '/' + id }
}

export function coverPath(src) {
  try {
    const u = new URL(src)
    if (
      u.origin === 'https://oss.aplaybox.com' &&
      /^\/uploads\/(works\/covers|users\/headimg)\/[\w/-]+(?:\.(?:png|jpe?g)_\d+x\d+)?\.(png|jpe?g|webp|gif)$/i.test(u.pathname)
    )
      return '/cover' + u.pathname
  } catch {}
  return ''
}

async function request(url, options = {}, read = (res) => res.json()) {
  for (let n = 0; n < 3; n++) {
    try {
      const res = await fetch(url, {
        ...options,
        redirect: 'error',
        signal: AbortSignal.timeout(options.method ? 15000 : 60000),
        headers: { Origin: site, Referer: site + '/', ...options.headers },
      })
      if (res.ok) return await read(res)
      if (res.status < 500) break
    } catch {}
    if (n < 2) await new Promise((done) => setTimeout(done, 400 * (n + 1)))
  }
  throw Error('模之屋暂时没有响应，请稍后重试')
}

export async function fetchCover(src) {
  return request(src, {}, async (image) => {
    const mime = image.headers.get('content-type')?.split(';')[0]
    if (!/^image\/(jpeg|png|webp|gif)$/.test(mime)) throw Error('封面不可用')
    const bytes = Buffer.from(await image.arrayBuffer())
    if (!bytes.length) throw Error('封面为空')
    return { mime, bytes }
  })
}

async function post(route, data) {
  const { data: body } = await request('https://api.aplaybox.com/api/web/v1/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (body?.status !== 1 || !body.result?.data) throw Error('未找到公开作品或作者，请检查链接或在原站查看')
  return body.result.data
}

function author(a) {
  return {
    uid: String(a.user_uid || a.uid),
    name: a.nick_name,
    avatar: coverPath(a.headimg),
    models: a.work_model_count,
    motions: a.work_motion_count,
    followers: a.be_followed_count,
  }
}
function work(w, a) {
  const kind = Number(w.work_type_id) === 1 ? 'model' : 'motion'
  const ref = parseWork(site + '/details/' + kind + '/' + w.work_uuid)
  return {
    ...ref,
    name: w.work_name,
    cover: coverPath(w.cover),
    author: a?.name || w.nick_name,
    uid: String(a?.uid || w.user_uuid || w.user_uid),
    views: w.visited_count,
    downloads: w.downloaded_count,
    date: (w.audited_at || w.created_at || '').slice(0, 10),
  }
}
export async function lookup(input) {
  const { kind, id } = parseWork(input)
  const w = await post('work/getWorkDetails', {
    ...guest,
    work_uuid: id,
    work_type_id: kind === 'model' ? 1 : 2,
  })
  const item = work(w)
  if (item.id !== id || item.kind !== kind) throw Error('作品类型或编号不一致，请核对链接')
  return {
    ...item,
    format: w.work_format_name,
    description: String(w.introduction || w.content || '')
      .replace(/<br\s*\/?>|<\/p>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .trim()
      .slice(0, 4000),
    rules: [
      w.allow_commercial === 0 && '禁止商用',
      w.allow_redistribute === 0 && '禁止二次配布',
      w.allow_modify === 0 && '禁止修改',
      w.need_complete_information === 1 && '需完整借物表',
      w.allow_other_purpose === 0 && '仅限视频制作',
    ].filter(Boolean),
  }
}

export async function catalog(kind, uid = '', current = 1, keyword = '') {
  if (!Number.isSafeInteger(current) || current<1 || current>500 || keyword.length>64) throw Error('页码或搜索内容无效')
  if (!['authors', 'model', 'motion'].includes(kind) || (uid && !/^\d{1,16}$/.test(uid)))
    throw Error('无效的目录')
  let data
  const page = { current_page: 1, per_page: 12 }
  if (kind === 'authors') {
    const list = await post('work/searchAuthor', { ...guest, ...page, page_type: 1 })
    data = { items: list.data.map(author) }
  } else {
    const work_type_id = kind === 'model' ? 1 : 2
    if (uid) {
      const target = { target_user_uid: uid }
      const [info, list] = await Promise.all([
        post('user/getTargetUserMainPageInfo', { ...guest, ...target }),
        post('user/getTargetUserWorks', {
          ...target,
          work_type_id,
          current_page: current,
          per_page: 20,
          keyword,
        }),
      ])
      const a = author(info.target_user_info)
      data = { author: a, items: list.data.map((w) => work(w, a)), pages:list.last_page,total:list.total }
    } else {
      const list = await post('work/getWorkRankList', { ...page, work_type_id })
      data = { items: list.data.map((w) => work(w)) }
    }
  }
  return data
}
