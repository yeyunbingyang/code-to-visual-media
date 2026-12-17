import { flushSync } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Controller, request } from '../engine/core/controller';
import { StudioLighting } from '../engine/renderer/studio';
import { newProject } from '../engine/core/project';
import type { Asset, Anchor, SceneObject } from '../engine/core/project';
import { defaults } from '../engine/core/production';
import { modelUrl } from '../engine/renderer/stage';
import { AnchorPicker } from './Space';
import gallery from './Library.module.css';
import s from './Materials.module.css';

const kinds = {
  motion: '动作',
  stage: '舞台',
  prop: '道具',
  actor: '角色',
  camera: '镜头',
  music: '音乐',
  hdr: '环境',
};
type Kind = keyof typeof kinds;
type Item = {
  kind: Kind;
  name: string;
  source: string;
  size: number;
  credits?: string;
  id?: string;
  favorite?: boolean;
  path?: string;
  asset?: Asset;
  frames?: number;
  key?: string;
  file?: string;
  error?: string;
};
const accept: Record<Kind, string> = {
  motion: '.vmd',
  camera: '.vmd',
  stage: '.pmx,.zip,.glb',
  prop: '.pmx,.zip,.glb',
  actor: '.pmx,.zip',
  music: '.mp3,.wav,.ogg,.flac,.aac,.m4a',
  hdr: '.hdr',
};
const api = '/api/materials';
const keyOf = (x: Item) => x.id ?? x.key!;
const size = (n: number) =>
  !n ? '待获取' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB';

// 只在用户主动预览后保留小图，不为每张卡片额外启动渲染器。
const covers = new Map<string, string>();
function Preview({
  asset,
  motion,
  onCover,
}: {
  asset: Asset;
  motion?: string;
  onCover: (url: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('正在载入预览…');
  useEffect(() => {
    const canvas = ref.current!;
    let stopped = false;
    async function load() {
      const { Engine, Vec3 } = await import('reze-engine');
      if (stopped) return;
      const e = new Engine(canvas) as Controller['stage']['engine'];
      try {
        await e.init();
        if (stopped) return;
        e.setRenderSize(480, 360);
        e.setPhysicsEnabled(false);
        const lighting = new StudioLighting(e, () => undefined);
        lighting.evaluate(newProject().light, 0);
        e.setGroundVisible(false);
        e.setViewTransformOptions({ exposure: defaults.exposure });
        e.setBloomOptions({ enabled: false });
        const model = await e.loadModel('preview', modelUrl(asset.pmx));
        if (stopped) return;
        await e.autoStyleGroups('preview');
        const v = model.getVertices(),
          lo = [Infinity, Infinity, Infinity],
          hi = lo.map((n) => -n);
        for (let i = 0; i < v.length; i += 8)
          for (let d = 0; d < 3; d++) {
            lo[d] = Math.min(lo[d], v[i + d]);
            hi[d] = Math.max(hi[d], v[i + d]);
          }
        const mid = lo.map((a, i) => (a + hi[i]) / 2);
        e.setCameraTarget(new Vec3(mid[0], mid[1], -mid[2]));
        e.setCameraAlpha(Math.PI);
        e.setCameraBeta(motion ? Math.PI / 2 : 1.22);
        e.setCameraDistance(Math.max(0.1, ...hi.map((a, i) => a - lo[i])) * 1.65);
        if (motion) {
          await model.loadVmd('preview', modelUrl(motion));
          model.play('preview');
        }
        if (stopped) return;
        const restarts = new Set<typeof model>();
        let last = performance.now(),
          captured = false;
        const captureAt = last + (motion ? 350 : 60);
        await new Promise<void>((resolve, reject) => {
          const draw = (now: number) => {
            if (stopped) return resolve();
            try {
              // 工作台构建将动画求值与绘制分离，预览也需显式推进。
              const dt = Math.min((now - last) / 1000, 0.05);
              e.advanceStudioPose(dt, restarts);
              e.renderFrame(dt);
              if (motion && !captured) canvas.dataset.playhead = String(model.getAnimationProgress().current);
              last = now;
              if (!captured && now >= captureAt) {
                captured = true;
                const thumb = document.createElement('canvas');
                thumb.width = 240;
                thumb.height = 180;
                thumb.getContext('2d')?.drawImage(canvas, 0, 0, 240, 180);
                onCover(thumb.toDataURL('image/webp', 0.85));
              }
              if (!canvas.dataset.ready) {
                canvas.dataset.ready = 'true';
                setStatus('拖动预览可旋转视角');
              }
              requestAnimationFrame(draw);
            } catch (err) {
              reject(err);
            }
          };
          draw(last);
        });
      } finally {
        e.dispose();
        const ctx = canvas.getContext('webgpu'),
          device = ctx?.getConfiguration()?.device;
        ctx?.unconfigure();
        device?.destroy();
      }
    }
    void load().catch((err) => {
      if (!stopped) setStatus('预览失败 · ' + err.message);
    });
    return () => {
      stopped = true;
    };
  }, [asset.pmx, motion]);
  return (
    <>
      <canvas className={s.preview} ref={ref} />
      <p>{status}</p>
    </>
  );
}

function SymbolArt({ kind }: { kind: Kind }) {
  const paths = {
    motion:
      'M30 39l10-15 6-13m-6 13 12 4 8 10M23 13l15 5 15-10M12 25h12m-16 6h11M42 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    stage: 'M10 35l30-10 30 10-30 10zM18 32V10l22-6 22 6v22M40 4v21M26 29V15l8-2v13M47 27V13l8 2v14',
    prop: 'M40 3l19 10v21L40 45 21 34V13zM21 13l19 11 19-11M40 24v21M31 8l19 11',
    actor: 'M20 43q1-17 20-17t20 17M30 13a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
    music:
      'M29 36V12l26-7v26m-26-13 26-7M29 36a6 5 0 1 0-12 0 6 5 0 1 0 12 0M55 31a6 5 0 1 0-12 0 6 5 0 1 0 12 0',
    camera: 'M15 11h32v26H15zM47 20l16-8v24l-16-8z',
    hdr: 'M11 40l20-24 14 15 8-9 16 18zM45 10a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
  };
  return (
    <div className={s.art}>
      <svg viewBox="0 0 80 48" aria-hidden="true">
        <path d={paths[kind]} />
      </svg>
    </div>
  );
}

const clock = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

function Audition({
  src,
  muted,
  setMuted,
  toggle,
  playing,
  audio,
  setPlaying,
}: {
  src: string;
  muted: boolean;
  setMuted: (value: boolean) => void;
  toggle: () => void;
  playing: boolean;
  audio: React.RefObject<HTMLAudioElement | null>;
  setPlaying: (value: boolean) => void;
}) {
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  useLayoutEffect(() => {
    const el = audio.current!;
    return () => {
      el.pause();
      setPlaying(false);
    };
  }, [audio, setPlaying]);
  return (
    <div className={s.player}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setError(true)}
        onDurationChange={(e) =>
          setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)
        }
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
      <button
        type="button"
        className={s.listen}
        aria-label={playing ? '暂停试听' : '播放试听'}
        onClick={toggle}
      >
        {playing ? 'Ⅱ' : '▶'}
      </button>
      <output>
        {clock(time)} / {clock(duration)}
      </output>
      <button type="button" onClick={() => setMuted(!muted)}>
        {muted ? '取消静音' : '静音'}
      </button>
      <input
        type="range"
        aria-label="试听进度"
        min={0}
        max={duration}
        step="0.01"
        value={time}
        disabled={!duration}
        onChange={(e) => {
          const t = e.target.valueAsNumber;
          audio.current!.currentTime = t;
          setTime(t);
        }}
      />
      {error && <p role="alert">无法读取这首音乐，请检查音频文件。</p>}
    </div>
  );
}

export default function Materials({
  c,
  close,
  initial,
}: {
  c: Controller;
  close: () => void;
  initial: Kind | 'all';
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    files = useRef<HTMLInputElement>(null),
    zip = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  function audition(track: Item) {
    if (track.id !== item?.id) flushSync(() => select(keyOf(track)));
    const el = audio.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    fail('');
    void el.play().catch((err) => {
      if (audio.current === el && err.name !== 'AbortError') fail('试听失败，请检查音频文件或播放权限');
    });
  }
  const [, redraw] = useState(0);
  const [local, setLocal] = useState<Item[]>([]),
    [pack, setPack] = useState<File | { name: string; url: string; revision: string }>(),
    [entries, setEntries] = useState<Item[]>([]);
  const [selected, select] = useState(''),
    [checked, check] = useState<string[]>([]),
    [query, search] = useState('');
  const [filter, filterBy] = useState<Kind | 'all'>(initial),
    [fav, favorites] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, tell] = useState(''),
    [error, fail] = useState('');
  const [preview, show] = useState(false),
    [attach, hang] = useState<Anchor>(),
    [target, choose] = useState(c.selected);
  const link = !pack && /^https?:\/\//i.test(query.trim());
  const visible = (pack ? entries : local).filter(
    (x) =>
      (filter === 'all' || filter === x.kind) &&
      (!fav || x.favorite) &&
      (link || [x.name, x.source, x.file].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  );
  const item = visible.find((x) => keyOf(x) === selected) ?? visible[0];
  const actor = c.project.actors.find((a) => a.id === target);
  const stage = c.project.objects?.find((o) => o.kind === 'stage');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let live = true;
    request<Item[]>(api)
      .then((data) => {
        if (live) setLocal(data);
      })
      .catch((e) => fail(e.message));
    return () => {
      live = false;
      el.close();
    };
  }, []);
  useEffect(() => {
    show(false);
    hang(undefined);
  }, [item?.id]);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    tell('');
    fail('');
    try {
      await fn();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setPack(undefined);
    setEntries([]);
    check([]);
    search('');
    favorites(false);
    filterBy('all');
    select('');
    show(false);
  }
  async function refresh(items: Item[]) {
    reset();
    setLocal(await request<Item[]>(api));
    await c.refreshMaterials();
    if (items.length) select(keyOf(items[0]));
    const added = new Set(items.filter((x) => !local.some((y) => y.id === x.id)).map(keyOf)).size;
    tell(
      '已入库 ' + added + ' 项' + (added < items.length ? ' · 复用 ' + (items.length - added) + ' 项' : '')
    );
  }
  async function inspect(file: File) {
    if (file.size > 384 * 1024 * 1024) throw Error('工程包超过 384 MB');
    const rows = await request<Item[]>(api + '/inspect', file);
    if (!rows.length) throw Error('工程包中没有可识别素材');
    reset();
    setEntries(rows);
    setPack(file);
  }
  async function readGallery() {
    const url = query.trim();
    const data = await request<{ rows: Item[]; name: string; revision: string }>(
      api + '/gallery',
      JSON.stringify({ url })
    );
    if (!data.rows.length) throw Error('作品中没有可识别素材');
    reset();
    setEntries(data.rows);
    setPack({ name: data.name, revision: data.revision, url });
  }
  async function take() {
    if (!pack) return;
    if ('url' in pack) {
      return refresh(
        await request<Item[]>(
          api + '/gallery',
          JSON.stringify({
            url: pack.url,
            revision: pack.revision,
            keys: checked,
          })
        )
      );
    }
    const data = new FormData();
    data.append('pack', pack!);
    data.append('keys', JSON.stringify(checked));
    await refresh(await request<Item[]>(api + '/take', data));
  }
  async function add(input: File[]) {
    const added: Item[] = [],
      failed: string[] = [];
    for (const file of input)
      try {
        added.push(
          await request<Item>(
            api +
              '/add?' +
              new URLSearchParams({ kind: filter === 'all' ? 'motion' : filter, name: file.name }),
            file
          )
        );
      } catch (e) {
        failed.push(file.name + ' · ' + (e as Error).message);
      }
    await refresh(added);
    if (failed.length) fail(failed.join('；'));
  }
  function update(patch: Partial<Item> & { remove?: boolean }) {
    void run(async () => {
      const rows = await request<Item[]>(api + '/update?id=' + item.id, JSON.stringify(patch));
      await c.refreshMaterials();
      setLocal(rows);
      tell(patch.remove ? '已移出，原工程仍可使用' : '已保存');
    });
  }
  async function useItem(append = false) {
    if (!c.canEdit || c.pending) throw Error('请先处理当前未记录的改动');
    if (item.kind === 'motion') {
      if (!actor || actor.locked || !c.stage.items.has(actor.id)) throw Error('请选择可编辑的演员');
      c.select(actor.id);
      const motion = { name: item.name, vmd: item.path! };
      close();
      if (append) await c.append(motion);
      else await c.motion(motion);
      return;
    }
    if (item.kind === 'stage' || item.kind === 'prop') {
      if (item.kind === 'stage' && stage?.locked) throw Error('请先解锁舞台');
      if (item.kind === 'stage' && stage && !confirm('替换当前舞台？保留演员和道具。')) return;
      const o: SceneObject = {
        id: crypto.randomUUID(),
        name: item.name,
        kind: item.kind,
        asset: item.asset!,
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: 1,
        visible: true,
        locked: false,
        ...(item.kind === 'prop' && attach ? { attach } : {}),
      };
      const objects = [
        ...(c.project.objects ?? []).filter((x) => item.kind !== 'stage' || x.kind !== 'stage'),
        o,
      ];
      if (!(await c.apply({ ...c.project, objects }, '使用' + item.name))) throw Error(c.error || '无法添加');
      c.openPanel('scene');
    } else if (item.kind === 'actor') await c.choose(item.asset!, true);
    else if (item.kind === 'camera') {
      const p = c.film,
        name = c.shotName;
      if (p.cameras[name] && !confirm('替换「' + name + '」运镜？')) return;
      const { readCamera } = await import('../engine/renderer/exchange');
      const track = readCamera(await (await fetch(modelUrl(item.path!))).arrayBuffer());
      const follow = { ...p.follow };
      delete follow[name];
      c.configure(
        {
          cameras: { ...p.cameras, [name]: Object.values(track)[0] },
          moves: { ...p.moves, [name]: track },
          follow,
        },
        '应用镜头'
      );
    } else {
      if (
        !(await c.apply(
          { ...c.project, production: { ...c.film, [item.kind]: { path: item.path, name: item.name } } },
          '使用' + item.name
        ))
      )
        throw Error(c.error || '应用失败');
    }
    close();
  }
  const id = item && keyOf(item);
  const canPreview = item?.asset || (item?.kind === 'motion' && actor);
  return (
    <dialog
      className={gallery.modal + ' ' + s.center}
      ref={dialog}
      aria-label="素材中心"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape' && !busy) {
          e.preventDefault();
          close();
        }
      }}
    >
      <header>
        <strong>{pack ? '选择入库素材' : '素材中心'}</strong>
        <span>{pack?.name ?? '本地素材 · ' + local.length}</span>
        {pack ? (
          <button disabled={busy} onClick={reset}>
            返回素材库
          </button>
        ) : (
          <>
            <button disabled={busy} onClick={() => zip.current?.click()}>
              从 Reze 工程选取
            </button>
            <button className={s.primary} disabled={busy} onClick={() => files.current?.click()}>
              ＋ 导入{filter === 'all' ? '动作' : kinds[filter]}
            </button>
          </>
        )}
        <button disabled={busy} aria-label="关闭素材中心" onClick={close}>
          ×
        </button>
        <input
          hidden
          ref={zip}
          type="file"
          aria-label="选择 Reze 工程包"
          accept=".zip"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void run(() => inspect(f));
          }}
        />
        <input
          hidden
          ref={files}
          type="file"
          multiple
          aria-label="导入本地素材"
          accept={accept[filter === 'all' ? 'motion' : filter]}
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (list.length) void run(() => add(list));
          }}
        />
      </header>
      <nav>
        {(['all', ...Object.keys(kinds)] as (Kind | 'all')[]).map((k) => (
          <button
            key={k}
            disabled={busy}
            aria-pressed={filter === k}
            onClick={() => {
              filterBy(k);
              select('');
              search('');
            }}
          >
            {k === 'all' ? '全部' : kinds[k]}
          </button>
        ))}
        {!pack && (
          <button aria-pressed={fav} onClick={() => favorites(!fav)}>
            仅收藏
          </button>
        )}
        <input
          type="search"
          placeholder={pack ? '搜索名称或来源' : '搜索或粘贴 Gallery 链接'}
          disabled={busy}
          onKeyDown={(e) => {
            if (link && e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void run(readGallery);
            }
          }}
          aria-label="搜索素材"
          value={query}
          onChange={(e) => {
            fail('');
            search(e.target.value);
          }}
        />
      </nav>
      <div className={gallery.body}>
        <section>
          {pack && (
            <div className={s.tools}>
              <button
                disabled={busy}
                onClick={() =>
                  check([...new Set([...checked, ...visible.filter((x) => !x.error).map(keyOf)])])
                }
              >
                全选当前结果
              </button>
              <button disabled={busy} onClick={() => check([])}>
                清空勾选
              </button>
              <span>已选 {checked.length} 项</span>
            </div>
          )}
          <div className={gallery.grid}>
            {visible.map((x) => (
              <div key={keyOf(x)} className={s.card} data-selected={id === keyOf(x)}>
                <button aria-label={x.name} onClick={() => select(keyOf(x))}>
                  {x.id && covers.has(x.id) ? (
                    <img className={s.cover} src={covers.get(x.id)} alt="" />
                  ) : (
                    <SymbolArt kind={x.kind} />
                  )}
                  <b>{x.name}</b>
                  <small>
                    {kinds[x.kind]}　{size(x.size)}
                    {x.error ? ' · ' + x.error : ''}
                  </small>
                </button>
                {!pack && x.kind === 'music' && (
                  <button
                    type="button"
                    className={s.quick}
                    aria-label={(playing && id === x.id ? '暂停 ' : '试听 ') + x.name}
                    aria-pressed={playing && id === x.id}
                    onClick={() => audition(x)}
                  >
                    {playing && id === x.id ? 'Ⅱ' : '▶'}
                  </button>
                )}
                {pack ? (
                  <input
                    type="checkbox"
                    aria-label={'选择 ' + x.name}
                    disabled={busy || !!x.error}
                    checked={checked.includes(keyOf(x))}
                    onChange={(e) => {
                      select(keyOf(x));
                      check(
                        e.target.checked ? [...checked, keyOf(x)] : checked.filter((k) => k !== keyOf(x))
                      );
                    }}
                  />
                ) : x.favorite ? (
                  <span>★</span>
                ) : null}
              </div>
            ))}
          </div>
          {!visible.length && (
            <div className={s.empty}>
              <strong>{pack || query || fav ? '没有匹配的素材' : '还没有本地素材'}</strong>
              <p>选择分类导入本地文件，或从 Reze 工程包勾选素材。</p>
            </div>
          )}
        </section>
        <aside>
          {item ? (
            <div className={s.detail} key={id}>
              <h4>
                {kinds[item.kind]}　/　{size(item.size)}
              </h4>
              <h3>{item.name}</h3>
              {pack ? (
                <>
                  <p>{item.file}</p>
                  <p>{item.error || '勾选卡片左上角，将素材存入本地库。'}</p>
                </>
              ) : (
                <>
                  {item.kind === 'motion' && (
                    <label>
                      目标演员
                      <select
                        value={target}
                        onChange={(e) => {
                          show(false);
                          choose(e.target.value);
                        }}
                      >
                        {c.project.actors.map((a) => (
                          <option key={a.id} value={a.id} disabled={a.locked}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {item.frames !== undefined && (
                    <p>
                      末帧 {item.frames}　·　{(item.frames / 30).toFixed(2)} 秒
                    </p>
                  )}
                  {item.kind === 'music' && (
                    <Audition
                      src={modelUrl(item.path!)}
                      audio={audio}
                      muted={muted}
                      setMuted={setMuted}
                      toggle={() => audition(item)}
                      playing={playing}
                      setPlaying={setPlaying}
                    />
                  )}
                  {item.kind === 'motion' && !actor && <p>先在场景中加入演员，再预览动作。</p>}
                  {canPreview && (
                    <button onClick={() => show(!preview)}>
                      {preview ? '关闭预览' : '预览' + kinds[item.kind]}
                    </button>
                  )}
                  {preview && canPreview && (
                    <Preview
                      onCover={(url) => {
                        if (covers.size >= 96) covers.delete(covers.keys().next().value!);
                        covers.set(id, url);
                        redraw((n) => n + 1);
                      }}
                      asset={item.asset ?? actor!.asset}
                      motion={item.kind === 'motion' ? item.path : undefined}
                    />
                  )}
                  {item.kind === 'prop' && <AnchorPicker c={c} value={attach} onChange={hang} />}
                  <div className={s.tools}>
                    <button
                      className={s.primary}
                      disabled={busy || !c.canEdit}
                      onClick={() => run(() => useItem())}
                    >
                      {
                        {
                          motion: '替换动作',
                          prop: '添加道具',
                          stage: stage ? '更换舞台' : '添加舞台',
                          actor: '加入场景',
                          music: '设为音轨',
                          hdr: '使用环境',
                          camera: '应用到' + c.shotName,
                        }[item.kind]
                      }
                    </button>
                    {item.kind === 'motion' && (
                      <button disabled={busy} onClick={() => run(() => useItem(true))}>
                        追加片段
                      </button>
                    )}
                  </div>
                  <form
                    key={item.name}
                    onSubmit={(e) => {
                      e.preventDefault();
                      update({ name: String(new FormData(e.currentTarget).get('name')) });
                    }}
                  >
                    <input name="name" aria-label="素材名称" maxLength={64} defaultValue={item.name} />
                    <button disabled={busy}>保存名称</button>
                  </form>
                  <div className={s.tools}>
                    <button disabled={busy} onClick={() => update({ favorite: !item.favorite })}>
                      {item.favorite ? '取消收藏' : '收藏'}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (confirm('移出素材库？保留本地文件和已有工程引用。')) update({ remove: true });
                      }}
                    >
                      移出素材库
                    </button>
                  </div>
                </>
              )}
              <p>来源 · {item.source}</p>
              {item.credits && <p>{item.credits}</p>}
            </div>
          ) : (
            <p>选择素材查看详情。</p>
          )}
        </aside>
      </div>
      <footer>
        <span role="status">
          {busy
            ? link
              ? '正在读取作品清单…'
              : pack && 'url' in pack
                ? '正在获取资源包并校验所选素材…'
                : '正在处理素材…'
            : link
              ? '按回车读取 Reze Gallery 作品清单'
              : pack && 'url' in pack
                ? '仅导入有权使用的素材。确认后读取整包，只保存勾选项和关联贴图。'
                : message ||
                  (pack ? '仅保存所选素材和关联贴图，当前工程保持不变。' : '素材保存在本机，可跨工程使用。')}
        </span>
        {pack && (
          <button className={s.primary} disabled={busy || !checked.length} onClick={() => run(take)}>
            入库 {checked.length} 项
          </button>
        )}
      </footer>
      {error && <div role="alert">{error}</div>}
    </dialog>
  );
}
