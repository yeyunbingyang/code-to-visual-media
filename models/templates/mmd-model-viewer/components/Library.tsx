import { useEffect, useRef, useState } from 'react';
import s from './Library.module.css';
import type { Controller } from '../engine/core/controller';
import type { Asset } from '../engine/core/project';
const games = ['原神', '绝区零', '崩铁', '鸣潮'];
type Work = {
  page?: string;
  bytes?: number;
  alternate?: string;
  name: string;
  author: string;
  uid: string;
  url: string;
  cover: string;
  kind: string;
  downloads: number;
  format?: string;
  rules?: string[];
  description?: string;
};
type Author = { name: string; uid: string; avatar: string; models: number; motions: number };
type Task = {
  kind: string;
  url: string;
  id: string;
  name: string;
  author: string;
  message: string;
  file?: string;
  state: string;
  received?: number;
  total?: number;
};
type Status = { connected: boolean; paused: boolean; tasks: Task[]; warning: string };
const api = '/api/aplaybox';
async function request<T>(route: string, params: Record<string, string> = {}, post = false): Promise<T> {
  const r = await fetch(
    api + '/' + route + '?' + new URLSearchParams(params),
    post ? { method: 'POST', headers: { 'x-aplaybox': '1' } } : {}
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error || '请求失败');
  return data;
}
const tabs = { model: '模型', motion: '动作', authors: '作者', tasks: '下载任务' };
type Tab = keyof typeof tabs;
// 限制同源图片请求，为切换目录、搜索、查看进度保留连接。
const pendingCovers = new Set<() => void>();
const covers = {active: 0};
function pump() {
  while (covers.active < 3 && pendingCovers.size) {
    const next = pendingCovers.values().next().value!;
    pendingCovers.delete(next);
    next();
  }
}
function Cover({ src }: { src: string }) {
  const [image, setImage] = useState('');
  useEffect(() => {
    setImage('');
    if (!src) return;
    const abort = new AbortController();
    let url = '';
    function run() {
      covers.active++;
      void fetch(api + src, { signal: abort.signal })
        .then(async (r) => {
          if (!r.ok) return;
          const data = await r.blob();
          if (!abort.signal.aborted) {
            url = URL.createObjectURL(data);
            setImage(url);
          }
        })
        .catch(() => {})
        .finally(() => {
          covers.active--;
          pump();
        });
    }
    pendingCovers.add(run);
    pump();
    return () => {
      pendingCovers.delete(run);
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);
  return image ? (
    <img src={image} alt="" />
  ) : (
    <div className={s.placeholder} aria-hidden="true">
      MMD
    </div>
  );
}
export default function Library({ c, close }: { c: Controller; close: () => void }) {
  const [game, setGame] = useState('原神'),
    [source, setSource] = useState('全部'),
    [keyword, setKeyword] = useState(''),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1);
  const [imported, setImported] = useState<Asset[]>([]),
    [selected, setSelected] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>('model'),
    [author, setAuthor] = useState<Author>(),
    [items, setItems] = useState<(Author | Work)[]>([]);
  const [status, setStatus] = useState<Status>(),
    [detail, setDetail] = useState<Work>(),
    [error, setError] = useState(''),
    [acting, setActing] = useState(false),
    [inspecting, setInspecting] = useState(false),
    [link, setLink] = useState(''),
    [loading, setLoading] = useState(false),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('');
  const busy = acting || inspecting;
  const seq = useRef(0),
    poll = useRef(0);
  async function refresh() {
    const id = ++poll.current;
    try {
      const data = await request<Status>('status');
      if (id === poll.current) setStatus(data);
    } catch (e) {
      if (id === poll.current) setError((e as Error).message);
    }
  }
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    void refresh();
    const t = setInterval(refresh, 2000);
    return () => {
      clearInterval(t);
      d.close();
    };
  }, []);
  function switchTo(next: Tab, a?: Author) {
    setPage(1);
    setPages(1);
    setKeyword('');
    setGame('');
    setImported([]);
    seq.current++;
    setInspecting(false);
    setDetail(undefined);
    setTab(next);
    setAuthor(a);
    setError('');
    setLink('');
    setSearch('');
    setFilter('');
  }
  const [retry, setRetry] = useState(0);
  function browse(name: string, channel = '全部', query = '', index = 1) {
    switchTo('model');
    setGame(name);
    setSource(channel);
    setKeyword(query);
    setLink(query);
    setPage(index);
    setRetry((n) => n + 1);
  }
  async function importTask(id: string) {
    setActing(true);
    setError('');
    setImported([]);
    try {
      const assets = await request<Asset[]>('import', { id }, true);
      c.catalog = [...c.catalog, ...assets.filter((a) => !c.catalog.some((x) => x.pmx === a.pmx))];
      c.sync();
      c.change();
      setSelected(0);
      setImported(assets);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setActing(false);
    }
  }
  useEffect(() => {
    let live = true;
    setItems([]);
    setLoading(tab !== 'tasks');
    if (tab !== 'tasks')
      request<{ items: (Author | Work)[]; pages?: number; warning?: string }>('catalog', {
        kind: tab,
        uid: author?.uid || '',
        game,
        source,
        keyword,
        page: String(page),
      })
        .then((data) => {
          if (live) {
            setItems(data.items);
            setPages(data.pages || 1);
            if (data.warning) setError(data.warning);
          }
        })
        .catch((e) => {
          if (live) setError(e.message);
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    return () => {
      live = false;
    };
  }, [tab, author, retry, game, source, page, keyword]);
  async function inspect(url: string) {
    const id = ++seq.current;
    setDetail(undefined);
    setError('');
    setInspecting(true);
    try {
      const w = await request<Work>('lookup', { url });
      if (id === seq.current) setDetail(w);
    } catch (e) {
      if (id === seq.current) setError((e as Error).message);
    } finally {
      if (id === seq.current) setInspecting(false);
    }
  }
  async function action(route: string, params: Record<string, string> = {}) {
    setActing(true);
    setError('');
    try {
      await request(route, params, true);
      if (route === 'download') switchTo('tasks');
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setActing(false);
    }
  }
  const task = (actionName: string, id = '') => action('tasks', { action: actionName, id });
  const tasks = (status?.tasks || []).filter(
    (t) =>
      (!filter || filter === t.state) &&
      [t.name, t.author, t.file].join(' ').toLowerCase().includes(search.toLowerCase())
  );
  return (
    <dialog
      ref={ref}
      className={s.modal}
      aria-label="在线模型库"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <strong>在线模型库</strong>
        <span>{game || (tab === 'tasks' ? '下载任务' : '模之屋')}</span>
        <button disabled={busy || status?.connected} onClick={() => action('connect')}>
          {status?.connected ? '已连接 Chrome' : '连接 Chrome'}
        </button>
        <button onClick={() => action('folder')}>下载目录</button>
        <button aria-label="关闭素材库" onClick={close}>
          ×
        </button>
      </header>
      <nav>
        {games.map((name) => (
          <button key={name} aria-pressed={game === name} onClick={() => browse(name)}>
            {name}
          </button>
        ))}
        <button aria-pressed={!game && tab !== 'tasks'} onClick={() => switchTo('model')}>
          模之屋
        </button>
        <button aria-pressed={tab === 'tasks'} onClick={() => switchTo('tasks')}>
          下载任务
        </button>
        {game && (
          <select
            aria-label="模型来源"
            value={source}
            onChange={(e) => browse(game, e.target.value, keyword)}
          >
            <option value="全部">全部来源</option>
            <option>活动直链</option>
            <option>模之屋</option>
          </select>
        )}
        {tab !== 'tasks' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = link.trim();
              if (/^https?:/i.test(input)) void inspect(input);
              else if (game) browse(game, source, input);
              else if (input) void inspect(input);
            }}
          >
            <input
              maxLength={600}
              aria-label="作品链接"
              placeholder={game ? '搜索角色或粘贴作品链接…' : '粘贴模之屋作品链接…'}
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
            <button disabled={(!game && !link.trim()) || busy}>
              {game && !/^https?:/i.test(link.trim()) ? '搜索' : '解析'}
            </button>
          </form>
        )}
      </nav>
      {!game && tab !== 'tasks' && (
        <nav>
          {(['model', 'motion', 'authors'] as Tab[]).map((key) => (
            <button
              key={key}
              aria-pressed={tab === key}
              onClick={() => {
                switchTo(key, key === 'model' || key === 'motion' ? author : undefined);
              }}
            >
              {tabs[key]}
            </button>
          ))}
        </nav>
      )}
      {(error || status?.warning) && (
        <div role="alert">
          {error || status?.warning}{' '}
          {error && (
            <button
              onClick={() => {
                setError('');
                setRetry((n) => n + 1);
              }}
            >
              刷新
            </button>
          )}
        </div>
      )}
      {tab === 'tasks' ? (
        <section className={s.tasks}>
          <div className={s.row}>
            <input
              placeholder="搜索作品、作者或文件"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select aria-label="筛选任务" value={filter} onChange={(e) => setFilter(e.target.value)}>
              {Object.entries({
                '': '全部状态',
                active: '下载中',
                queued: '排队中',
                done: '已完成',
                failed: '失败',
                canceled: '已取消',
              }).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <button disabled={busy || !status} onClick={() => task(status?.paused ? 'resume' : 'pause')}>
              {status?.paused ? '继续队列' : '暂停队列'}
            </button>
            <button disabled={busy} onClick={() => task('clear')}>
              清除已完成记录
            </button>
          </div>
          {!!imported.length && (
            <div className={s.row}>
              已入角色库
              <select aria-label="已入库角色" value={selected} onChange={(e) => setSelected(+e.target.value)}>
                {imported.map((a, i) => (
                  <option key={a.pmx} value={i}>
                    {a.character} · {a.version}
                  </option>
                ))}
              </select>
              <button
                disabled={!c.canEdit}
                onClick={() => {
                  void c.choose(imported[selected], true);
                  close();
                }}
              >
                加入场景
              </button>
            </div>
          )}
          {!tasks.length && <p>暂无匹配任务</p>}
          {tasks.map((t) => (
            <article key={t.id}>
              <div>
                <b>{t.name}</b>　{t.author}
                <p>{t.message}</p>
                {t.file && <small>{t.file}</small>}
              </div>
              {t.state === 'queued' && <button onClick={() => task('first', t.id)}>置顶</button>}
              {['active', 'queued'].includes(t.state) ? (
                <button onClick={() => task('cancel', t.id)}>取消</button>
              ) : (
                <>
                  {t.state === 'done' ? (
                    <>
                      {t.kind === 'model' && (
                        <button disabled={busy} onClick={() => importTask(t.id)}>
                          加入角色库
                        </button>
                      )}
                      <button onClick={() => action('folder', { id: t.id })}>定位文件</button>
                    </>
                  ) : (
                    <button onClick={() => task('retry', t.id)}>重试</button>
                  )}
                  <button onClick={() => task('remove', t.id)}>移除</button>
                </>
              )}
            </article>
          ))}
        </section>
      ) : (
        <div className={s.body}>
          <section key={tab + game + page + keyword + source + (author?.uid || '')}>
            {game && pages > 1 && (
              <div className={s.pager}>
                <span>
                  第 {page} 页 / 共 {pages} 页
                </span>
                <button disabled={page === 1} onClick={() => browse(game, source, keyword, page - 1)}>
                  上一页
                </button>
                <button disabled={page >= pages} onClick={() => browse(game, source, keyword, page + 1)}>
                  下一页
                </button>
              </div>
            )}
            {author && <button onClick={() => switchTo(tab)}>← 全部作品　/　{author.name} ×</button>}
            {loading ? <p>正在读取模之屋…</p> : !items.length && !error ? <p>暂无作品</p> : null}
            <div className={s.grid}>
              {items.map((item) =>
                'url' in item ? (
                  <button
                    key={item.url}
                    data-work=""
                    aria-pressed={detail?.url === item.url}
                    title={item.name}
                    onClick={() => inspect(item.url)}
                  >
                    <Cover key={item.cover} src={item.cover} />
                    <b>{item.name}</b>
                    <small>
                      {item.page
                        ? '活动直链 · ' + item.format
                        : game
                          ? '模之屋 · ↓ ' + item.downloads
                          : item.author + '　↓ ' + item.downloads}
                    </small>
                  </button>
                ) : (
                  <button data-author="" key={item.uid} onClick={() => switchTo('model', item)}>
                    <Cover src={item.avatar} />
                    <b>{item.name}</b>
                    <small>
                      {item.models} 模型　{item.motions} 动作
                    </small>
                  </button>
                )
              )}
            </div>
          </section>
          <aside key={detail?.url}>
            {detail ? (
              <>
                <Cover src={detail.cover} />
                <h3>{detail.name}</h3>
                {detail.page ? (
                  <>
                    <p>
                      活动直链 · {detail.format} · {((detail.bytes || 0) / 1e6).toFixed(1)} MB
                    </p>
                    <h4>配布规则</h4>
                    <p>以活动页和包内使用说明为准。直接下载原包并校验，无需连接 Chrome。</p>
                    <a href={detail.page} target="_blank" rel="noreferrer">
                      活动原页 ↗
                    </a>
                    　<button onClick={() => inspect(detail.alternate!)}>查看模之屋版本</button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() =>
                        switchTo(detail.kind === 'motion' ? 'motion' : 'model', {
                          name: detail.author,
                          uid: detail.uid,
                          avatar: '',
                          models: 0,
                          motions: 0,
                        })
                      }
                    >
                      {detail.author} ↗
                    </button>
                    　{detail.format}
                    <h4>配布规则</h4>
                    <p>{detail.rules?.join(' · ') || '使用前请核对作者在原站公布的规则。'}</p>
                    <a href={detail.url} target="_blank" rel="noreferrer">
                      原站详情 ↗
                    </a>
                    <p>{detail.description}</p>
                  </>
                )}
                <button
                  className={s.gold}
                  disabled={
                    busy ||
                    status?.tasks.some((t) => t.url === detail.url && ['queued', 'active'].includes(t.state))
                  }
                  onClick={() =>
                    action('download', { url: detail.url, name: detail.name, author: detail.author })
                  }
                >
                  {status?.tasks.some((t) => t.url === detail.url && t.state === 'done')
                    ? '再次下载'
                    : '加入下载队列'}
                </button>
              </>
            ) : (
              <>
                <h3>{busy ? '正在解析作品…' : '作品详情'}</h3>
                <p>选择封面查看作者、简介与配布规则，或粘贴单件作品链接。</p>
                <p>活动直链无需登录。模之屋下载需连接已登录的 Chrome。互动、验证或付款请在原站处理。</p>
              </>
            )}
          </aside>
        </div>
      )}
      <footer>
        {status?.paused ? '队列已暂停' : '下载队列'}　
        {status?.tasks.filter((t) => ['active', 'queued'].includes(t.state)).length || 0}{' '}
        项　·　原包按作者保存，移除记录会保留文件
      </footer>
    </dialog>
  );
}
