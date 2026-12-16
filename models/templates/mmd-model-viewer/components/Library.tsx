import { useEffect, useRef, useState } from 'react';
import s from './Library.module.css';
type Work = {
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
function Cover({ src }: { src: string }) {
  return src ? (
    <img src={api + src} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />
  ) : null;
}
export default function Library({ close }: { close: () => void }) {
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
  useEffect(() => {
    let live = true;
    setItems([]);
    setLoading(tab !== 'tasks');
    if (tab !== 'tasks')
      request<{ items: (Author | Work)[] }>('catalog', { kind: tab, uid: author?.uid || '' })
        .then((data) => {
          if (live) setItems(data.items);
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
  }, [tab, author, retry]);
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
      aria-label="模之屋素材库"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <strong>模之屋</strong>
        <span>素材库</span>
        <button disabled={busy || status?.connected} onClick={() => action('connect')}>
          {status?.connected ? '已连接 Chrome' : '连接 Chrome'}
        </button>
        <button onClick={() => action('folder')}>下载目录</button>
        <button aria-label="关闭素材库" onClick={close}>
          ×
        </button>
      </header>
      <nav>
        {(Object.keys(tabs) as Tab[]).map((key) => (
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
        {tab !== 'tasks' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (link.trim()) void inspect(link.trim());
            }}
          >
            <input
              aria-label="作品链接"
              placeholder="粘贴模之屋作品链接…"
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
            <button disabled={!link.trim() || busy}>解析</button>
          </form>
        )}
      </nav>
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
                    <button onClick={() => action('folder', { id: t.id })}>定位文件</button>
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
          <section key={tab + (author?.uid || '')}>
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
                      {item.author}　↓ {item.downloads}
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
                  加入下载队列
                </button>
              </>
            ) : (
              <>
                <h3>{busy ? '正在解析作品…' : '作品详情'}</h3>
                <p>选择封面查看作者、简介与配布规则，或粘贴单件作品链接。</p>
                <p>下载时请在已登录的 Chrome 中允许远程调试。需要登录、互动、验证或付款时，请到原站处理。</p>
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
