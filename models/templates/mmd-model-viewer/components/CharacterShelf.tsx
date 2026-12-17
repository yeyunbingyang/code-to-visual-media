import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { request, type Controller } from '../engine/core/controller';
import { buildPacks, searchPacks, type CharacterPack, type PackSource } from '../lib/character-packs';

type Member = CharacterPack['members'][number];
const localImage = (file?: string) =>
  file && /^[a-zA-Z0-9_.-]+\.(png|jpg|webp)$/i.test(file) ? '/models/_local/pack-covers/' + file : undefined;
function Photo({ src }: { src?: string }) {
  const [broken, setBroken] = useState('');
  return src && src !== broken ? (
    <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
  ) : (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden
    >
      <circle cx="16" cy="11" r="5" />
      <path d="M6 27c0-12 20-12 20 0" />
    </svg>
  );
}

export default function CharacterShelf({ c, manage }: { c: Controller; manage: () => void }) {
  const [sources, setSources] = useState<PackSource[]>([]);
  const [query, search] = useState('');
  const [opened, open] = useState('');
  const [wide, expand] = useState(false);
  const [pending, showPending] = useState(false);
  const [selected, pick] = useState<string[]>([]);
  const [choices, choose] = useState<Record<string, string>>({});
  const [recent, remember] = useState(() => {
    try {
      return localStorage.getItem('mmd_recent_pack') || '';
    } catch {
      return '';
    }
  });
  const [cache] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('mmd_avatar_cache_v1') || '{}') || {};
    } catch {
      return {};
    }
  });
  const launcher = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    request<PackSource[]>('/api/character-packs')
      .then((data) => {
        if (!live) return;
        if (
          !Array.isArray(data) ||
          data.some(
            (p) =>
              !p?.id ||
              typeof p.name !== 'string' ||
              !Array.isArray(p.members) ||
              p.members.some(
                (m: PackSource['members'][number]) =>
                  !Array.isArray(m?.paths) ||
                  (m.aliases !== undefined &&
                    (!Array.isArray(m.aliases) || m.aliases.some((a) => typeof a !== 'string'))),
              ),
          )
        )
          throw Error('角色包清单格式无效');
        setSources(data);
      })
      .catch((e) => {
        if (live) c.fail(e);
      });
    return () => {
      live = false;
    };
  }, [c]);
  useEffect(() => {
    if (!wide) return;
    const el = modal.current!;
    el.showModal();
    return () => {
      el.close();
      launcher.current?.focus();
    };
  }, [wide]);
  const packs = useMemo(() => buildPacks(c.catalog, sources), [c.catalog, sources]);
  const hits = useMemo(() => searchPacks(packs, query), [packs, query]);
  const ready = hits.filter((x) => !x.pack.pending),
    waiting = hits.filter((x) => x.pack.pending);
  const rows = pending ? waiting : ready;
  const shown =
    rows.find((x) => x.pack.id === opened) ??
    (wide ? (rows.find((x) => x.pack.id === recent) ?? rows[0]) : undefined);
  const pack = shown?.pack;
  const active = c.actor?.asset.pmx;
  const featured =
    ready.find((x) => x.pack.id === recent) ??
    ready.find((x) => x.pack.members.some((m) => m.versions.some((a) => a.pmx === active)));
  const key = (m: Member) => m.versions[0].pmx;
  function version(m: Member) {
    const explicit = m.versions.find((a) => a.pmx === choices[key(m)]);
    if (explicit || m.versions.length === 1) return explicit ?? m.versions[0];
    const originals = m.versions.filter((a) => a.version === '原版');
    return originals.length === 1 ? originals[0] : undefined;
  }
  const portrait = (m: Member) => {
    const pmx = version(m)?.pmx ?? key(m);
    return (
      c.portraits.get(pmx) ||
      localImage(m.portrait) ||
      (cache[pmx]?.startsWith('data:image/') ? cache[pmx] : undefined)
    );
  };
  function cover(p: CharacterPack) {
    const src = localImage(p.cover);
    return (
      <span className="pk-art" data-frame={p.coverFrame}>
        {src ? (
          <Photo src={src} />
        ) : (
          p.members.slice(0, 3).map((m) => <Photo key={key(m)} src={portrait(m)} />)
        )}
      </span>
    );
  }
  function reset(id = '') {
    open(id);
    pick([]);
    choose({});
  }
  function tab(wait: boolean) {
    showPending(wait);
    reset();
  }
  function card(hit: (typeof hits)[number], hero = false) {
    const p = hit.pack;
    return (
      <button
        type="button"
        key={p.id}
        className={'pk-card' + (hero ? ' pk-hero' : '')}
        aria-pressed={wide && p === pack}
        onClick={() => {
          if (p.id !== pack?.id) reset(p.id);
        }}
        title={p.name}
      >
        {cover(p)}
        <span className="pk-copy">
          <b>{p.name}</b>
          <small>
            {p.pending ? p.members[0].warning || '待整理' : p.members.length + ' 位角色'}
            {hit.match && hit.match.name !== p.name ? ' · ' + hit.match.name : ''}
          </small>
        </span>
        {!wide && <span aria-hidden>›</span>}
      </button>
    );
  }
  const selectedAssets = pack?.members.filter((m) => selected.includes(key(m))).map(version) ?? [];
  const total = selectedAssets.length;
  const unresolved = selectedAssets.includes(undefined);
  function closeGallery() {
    if (selected.length && pack) open(pack.id);
    expand(false);
  }
  const list = (
    <>
      <input
        id="charSearch"
        className="field-input"
        type="search"
        value={query}
        placeholder="搜索角色包、成员或版本"
        aria-label="搜索角色"
        onChange={(e) => {
          const value = e.target.value;
          search(value);
          reset();
          const found = searchPacks(packs, value);
          showPending(!!found.length && found.every((x) => x.pack.pending));
        }}
      />
      <div className="pk-tabs">
        <button aria-pressed={!pending} onClick={() => tab(false)}>
          角色包 {ready.length}
        </button>
        {!!waiting.length && (
          <button aria-pressed={pending} onClick={() => tab(true)}>
            待整理 {waiting.length}
          </button>
        )}
      </div>
      <div className="pk-scroll" key={String(pending) + query}>
        {!wide && !query && !pending && featured && (
          <>
            <div className="pk-heading">{recent === featured.pack.id ? '最近使用' : '当前角色包'}</div>
            {card(featured, true)}
            {rows.length > 1 && <div className="pk-heading">其他角色包</div>}
          </>
        )}
        <div className="pk-list" data-pending={pending}>
          {rows.map((hit) => (!wide && !query && hit === featured ? null : card(hit)))}
        </div>
        {!rows.length && <p className="pk-empty">没有匹配的角色包</p>}
      </div>
    </>
  );
  function finish() {
    if (pack && !pack.pending) {
      remember(pack.id);
      try {
        localStorage.setItem('mmd_recent_pack', pack.id);
      } catch {}
    }
    expand(false);
    reset();
    search('');
    showPending(false);
  }
  async function apply(replace = false) {
    if (!total || unresolved || !c.canEdit) return;
    if (c.pending) {
      closeGallery();
      c.guard(() => void apply(replace));
      return;
    }
    if (replace) {
      const prev = c.project;
      await c.choose(selectedAssets[0]!);
      if (c.project !== prev) finish();
    } else if (await c.addMembers(selectedAssets.filter((a) => a !== undefined))) finish();
  }
  const detail = pack && (
    <>
      <div className="pk-title">
        {!wide && (
          <button onClick={() => reset()} aria-label="返回角色包">
            ‹
          </button>
        )}
        <b>{pack.name}</b>
      </div>
      <div className="pk-scroll" key={pack.id}>
        <div className="pk-banner">{cover(pack)}</div>
        <div className="pk-heading">
          选择成员 · {pack.members.length} 位
          <button onClick={() => pick(total === pack.members.length ? [] : pack.members.map(key))}>
            {total === pack.members.length ? '清空' : '全选'}
          </button>
        </div>
        {[...pack.members]
          .sort((a, b) => Number(b === shown.match) - Number(a === shown.match))
          .map((m) => {
            const id = key(m),
              checked = selected.includes(id);
            return (
              <div className="pk-member" key={id}>
                <button
                  aria-pressed={checked}
                  onClick={() => pick(checked ? selected.filter((x) => x !== id) : [...selected, id])}
                >
                  <span className="pk-art">
                    <Photo src={portrait(m)} />
                  </span>
                  <span className="pk-copy">
                    <b>{m.name}</b>
                    <small>
                      {m.versions.length} 个版本{m.warning ? ' · ' + m.warning : ''}
                    </small>
                  </span>
                  <span aria-hidden>{checked ? '✓' : '○'}</span>
                </button>
                {checked && m.versions.length > 1 && (
                  <select
                    className="field-select"
                    aria-label={m.name + '的版本'}
                    value={version(m)?.pmx ?? ''}
                    onChange={(e) => choose({ ...choices, [id]: e.target.value })}
                  >
                    {!version(m) && (
                      <option value="" disabled>
                        请选择版本
                      </option>
                    )}
                    {m.versions.map((a) => (
                      <option key={a.pmx} value={a.pmx}>
                        {a.version}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
      </div>
      {wide && c.error && <small role="alert">{c.error}</small>}
      <div className="pk-actions">
        {c.actor && total === 1 ? (
          <button disabled={unresolved || !c.canEdit || c.actor.locked} onClick={() => void apply(true)}>
            替换当前演员
          </button>
        ) : (
          <small>已选 {total} 位</small>
        )}
        <button
          className="pk-join"
          disabled={!total || unresolved || !c.canEdit}
          onClick={() => void apply()}
        >
          {c.busy ? '正在加载…' : '加入场景'}
        </button>
      </div>
    </>
  );
  return wide ? (
    createPortal(
      <dialog
        className="pack-dialog"
        ref={modal}
        aria-label="角色包画廊"
        onCancel={(e) => {
          e.preventDefault();
          if (!c.busy) closeGallery();
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="pk-title">
          <b>角色库</b>
          <button aria-label="关闭角色包画廊" disabled={c.busy} onClick={closeGallery}>
            ×
          </button>
        </div>
        <div className="pk-columns">
          <div>{list}</div>
          <div>{detail || <p className="pk-empty">请选择角色包</p>}</div>
        </div>
      </dialog>,
      document.body,
    )
  ) : (
    <>
      {detail || list}
      <div className="pk-links">
        <button onClick={manage}>素材中心</button>
        <button ref={launcher} onClick={() => expand(true)}>
          打开大画廊 ↗
        </button>
      </div>
    </>
  );
}
