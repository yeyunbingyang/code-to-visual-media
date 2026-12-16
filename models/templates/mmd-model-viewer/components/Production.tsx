import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { request, type Controller } from '../engine/core/controller';
import {
  cameraNames,
  defaults,
  dimensions,
  lightAt,
  shotAt,
  supports4K,
  type Rig,
  type Lamp,
  type Media,
  type Production,
} from '../engine/core/production';
import { baseRig, observe } from '../engine/renderer/studio';
import { pack, unpack } from '../engine/renderer/exchange';
import { exportFilm } from '../engine/renderer/output';
import { CameraMotion, relativeShot } from './CameraMotion';

type Props = { c: Controller };
function Upload({
  label,
  accept,
  load,
  disabled,
}: {
  label: string;
  accept: string;
  load: (f: File) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        hidden
        type="file"
        ref={ref}
        aria-label={label}
        accept={accept}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) load(f);
        }}
      />
      <button className="btn" disabled={disabled} onClick={() => ref.current?.click()}>
        {label}
      </button>
    </>
  );
}
export function Exchange({ c }: Props) {
  const [busy, setBusy] = useState(false);
  function run(file?: File) {
    if (busy || !c.canEdit || c.guard(() => run(file))) return;
    if (
      !confirm(
        file
          ? '导入为独立副本。标准包支持 PMX、舞台、道具、基础动作与合成镜头。材质、特效需重设。旧配置沿用当前素材。继续？'
          : '迁移包包含本地模型、舞台、道具、贴图、动作、环境和音轨。Reze 读取首段源动作和合成机位，隐藏物件也会显示。名称、锁定、独立机位、剪辑与灯光轨由本工具恢复。继续？'
      )
    )
      return;
    setBusy(true);
    void (file ? unpack(c, file) : pack(c)).catch(c.fail).finally(() => setBusy(false));
  }
  return (
    <>
      <div className="btn-row">
        <Upload label="导入 Reze" accept=".zip,.json" disabled={busy || !c.canEdit} load={run} />
        <button className="btn" disabled={busy || !c.canEdit} onClick={() => run()}>
          {busy ? '处理中…' : '导出迁移包'}
        </button>
      </div>
      {c.error && <small role="alert">{c.error}</small>}
    </>
  );
}
function Range({
  label,
  value,
  min = 0,
  max,
  step = 0.05,
  set,
  c,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  set: (n: number) => void;
  c: Controller;
}) {
  return (
    <label className="film-range">
      <span>
        {label}
        <output>{Number(value.toFixed(2))}</output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onPointerDown={() => c.history.begin(label)}
        onLostPointerCapture={() => {
          c.history.end();
          c.change();
        }}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
function MediaPicker({ c, type }: { c: Controller; type: 'hdr' | 'music' }) {
  const file = c.film[type];
  const [busy, setBusy] = useState(false);
  async function change(f?: File) {
    if (!c.canEdit || c.guard(() => void change(f))) return;
    setBusy(true);
    const current = c.project;
    try {
      if (f && f.size > 96 * 1024 * 1024) throw Error('媒体文件上限 96 MB');
      const media = f ? await request<Media>('/api/media?name=' + encodeURIComponent(f.name), f) : undefined;
      if (current !== c.project || !c.canEdit) throw Error('工程已变化，请重新选择媒体');
      await c.apply(
        { ...current, production: { ...c.film, [type]: media } },
        type === 'hdr' ? '更换环境' : '更换音轨'
      );
    } catch (err) {
      c.fail(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="film-file">
      <Upload
        label={type === 'hdr' ? '导入 HDR' : '选择音乐'}
        disabled={busy || !c.canEdit}
        accept={type === 'hdr' ? '.hdr' : '.wav,.mp3,.m4a,.aac,.flac,.ogg'}
        load={(f) => void change(f)}
      />
      <span title={file?.name}>
        {busy
          ? '读取中…'
          : c.missing.has(type)
            ? '文件缺失'
            : (file?.name ?? (type === 'hdr' ? '影棚环境' : '无音轨'))}
      </span>
      {file && (
        <button className="btn" disabled={busy} onClick={() => void change()}>
          移除
        </button>
      )}
    </div>
  );
}
function remove<T>(track: Record<number, T>, f: number) {
  const copy = { ...track };
  delete copy[f];
  return copy;
}
function Lighting({ c }: Props) {
  const [channel, set] = useState<keyof Rig>('key');
  const [material, choose] = useState('');
  const p = c.film;
  const rig = c.lighting ?? lightAt(p, c.time) ?? baseRig(c.project.light);
  const lamp = rig[channel];
  function update(patch: Partial<Lamp>) {
    if (!c.canEdit) return;
    const current = c.lighting ?? lightAt(c.film, c.time) ?? baseRig(c.project.light);
    c.playing = false;
    c.lighting = { ...current, [channel]: { ...current[channel], ...patch } };
    c.refreshTime();
  }
  const materials = c.instance?.material.map((m) => m.name) ?? [];
  const selected = materials.includes(material) ? material : materials[0];
  return (
    <div className="production-controls">
      <div className="film-tabs">
        {(['key', 'fill', 'rim'] as const).map((k, n) => (
          <button key={k} aria-pressed={k === channel} onClick={() => set(k)}>
            {['主光', '补光', '轮廓光'][n]}
          </button>
        ))}
      </div>
      <div className="film-row">
        <input
          aria-label="灯色"
          type="color"
          value={lamp.color}
          onChange={(e) => update({ color: e.target.value })}
        />
        <Range c={c} label="光强" value={lamp.power} max={4} set={(power) => update({ power })} />
      </div>
      <div className="film-row">
        {lamp.pos.map((v, i) => (
          <label key={i}>
            {'XYZ'[i]}
            <input
              type="number"
              aria-label={'灯位' + 'XYZ'[i]}
              min="-100"
              max="100"
              value={v}
              onChange={(e) => {
                const pos: Lamp['pos'] = [...lamp.pos];
                pos[i] = Math.max(-100, Math.min(100, Number(e.target.value)));
                update({ pos });
              }}
            />
          </label>
        ))}
      </div>
      <div className="btn-row">
        <button
          className="btn soft-gold"
          onClick={() => {
            c.playing = false;
            c.lighting ??= lightAt(c.film, c.time) ?? baseRig(c.project.light);
            c.recordStudio();
          }}
        >
          ◆ 记录灯光
        </button>
        <button
          className="btn"
          disabled={!p.lamps[c.frame]}
          onClick={() => {
            c.lighting = undefined;
            c.configure({ lamps: remove(p.lamps, c.frame) }, '删除灯光键');
          }}
        >
          删除此键
        </button>
      </div>
      <div className="film-marks">
        {c.lighting ? (
          <button
            onClick={() => {
              c.lighting = undefined;
              c.change();
            }}
          >
            放弃预览
          </button>
        ) : (
          <span>第 {c.frame} 帧</span>
        )}
        {Object.keys(p.lamps).map((f) => (
          <button key={f} onClick={() => c.seek(+f)}>
            ◆ {f}
          </button>
        ))}
      </div>
      <div className="film-title">环境与材质</div>
      <MediaPicker c={c} type="hdr" />
      <label className="film-row">
        地面反射
        <input
          type="checkbox"
          checked={p.reflection}
          onChange={(e) => c.configure({ reflection: e.target.checked })}
        />
      </label>
      {selected && (
        <>
          <select aria-label="演员材质" value={selected} onChange={(e) => choose(e.target.value)}>
            {materials.map((m, n) => (
              <option key={n} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="材质预设"
            disabled={c.actor?.locked}
            value={c.actor?.finishes?.[selected] ?? ''}
            onChange={(e) => {
              const finishes = { ...c.actor?.finishes };
              if (e.target.value) finishes[selected] = e.target.value as (typeof finishes)[string];
              else delete finishes[selected];
              c.update({ finishes }, '调整演员材质');
            }}
          >
            {[
              ['', '原始材质'],
              ['warm', '暖色'],
              ['cool', '冷色'],
              ['silver', '银色高光'],
              ['matte', '哑光'],
            ].map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
}
function Cameras({ c }: Props) {
  const p = c.film;
  const name = c.shotName;
  const exists = !!p.cameras[name];
  const active = shotAt(p, c.time);
  return (
    <>
      <div className="film-tabs">
        {cameraNames.map((n) => (
          <button
            key={n}
            aria-pressed={name === n}
            onClick={() => {
              if (
                c.proposed &&
                c.guard(() => {
                  c.shotName = n;
                  c.change();
                })
              )
                return;
              c.shotName = n;
              c.change();
            }}
          >
            {n}
            {p.cameras[n] ? ' ·' : ''}
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button
          className="btn"
          disabled={c.monitor}
          onClick={() => {
            c.playing = false;
            c.proposed = relativeShot(c, observe(c.stage.engine));
            c.refreshTime();
          }}
        >
          采用当前视角
        </button>
        <button className="btn soft-gold" disabled={!c.proposed} onClick={() => c.recordStudio()}>
          ◆ 记录机位
        </button>
      </div>
      {c.proposed && (
        <div className="film-row">
          待记录 · {name}
          <button
            className="btn"
            onClick={() => {
              c.proposed = undefined;
              c.change();
            }}
          >
            放弃
          </button>
        </div>
      )}
      <div className="film-row">
        <span>{c.monitor ? '成片 · ' + active : '自由观察'}</span>
        <button
          className="btn"
          disabled={!active}
          onClick={() => {
            c.monitor = !c.monitor;
            c.change();
          }}
        >
          {c.monitor ? '返回观察' : '预览成片机位'}
        </button>
      </div>
      <div className="btn-row">
        <button
          className="btn"
          disabled={!exists || !!c.proposed}
          onClick={() => c.configure({ switches: { ...p.switches, [c.frame]: name } }, '切换机位')}
        >
          在此切至{name}
        </button>
        <button
          className="btn"
          disabled={!p.switches[c.frame]}
          onClick={() => c.configure({ switches: remove(p.switches, c.frame) }, '删除切点')}
        >
          删除切点
        </button>
      </div>
      <div className="film-marks">
        <span>第 {c.frame} 帧</span>
        {Object.entries(p.switches).map(([k, v]) => (
          <button key={k} onClick={() => c.seek(+k)}>
            {k} · {v}
          </button>
        ))}
      </div>
      <CameraMotion c={c} />
      <MediaPicker c={c} type="music" />
      {c.wave && (
        <div className="btn-row">
          <button
            className="btn"
            onClick={() => {
              c.timeline = true;
              c.change();
            }}
          >
            查看波形
          </button>
          <button
            className="btn"
            onClick={() => {
              c.photography = false;
              c.voiceOpen = true;
              c.openPanel('morph');
              c.change();
            }}
          >
            歌词与口型
          </button>
        </div>
      )}
    </>
  );
}
function Grade({ c }: Props) {
  const options: [
    keyof Pick<Production, 'exposure' | 'saturation' | 'contrast' | 'aperture' | 'focus' | 'bloom'>,
    string,
    number,
    number,
    number,
  ][] = [
    ['exposure', '曝光', -3, 3, 0.05],
    ['saturation', '饱和度', 0, 2, 0.05],
    ['contrast', '对比度', 0.1, 2, 0.05],
    ['aperture', '景深强度', 0, 6, 0.1],
    ['focus', '焦距 · 0 自动对焦', 0, 200, 1],
    ['bloom', '辉光', 0, 4, 0.05],
  ];
  return (
    <>
      {options.map(([key, label, min, max, step]) => (
        <Range
          key={key}
          c={c}
          label={label}
          value={c.film[key]}
          min={min}
          max={max}
          step={step}
          set={(n) => c.configure({ [key]: n }, label)}
        />
      ))}
      <div className="btn-row">
        {[
          ['原色', defaults.exposure, defaults.saturation, defaults.contrast],
          ['清透', -0.55, 1.08, 1.03],
          ['黑白', -0.72, 0, 1.15],
        ].map(([label, e, s, k]) => (
          <button
            key={label}
            className="btn"
            onClick={() => c.configure({ exposure: +e, saturation: +s, contrast: +k }, '选择调色预设')}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
function Output({ c, start }: { c: Controller; start: (kind: 'mp4' | 'png' | 'still') => void }) {
  const p = c.film,
    { width, height, frames } = dimensions(p);
  const name = shotAt(p, 0);
  const device = c.stage.device;
  const [tested, setTested] = useState('');
  const spec = p.fps + '-' + p.portrait;
  useEffect(() => {
    let active = true;
    void supports4K(p.portrait, p.fps, device?.limits.maxTextureDimension2D ?? 0).then((ok) => {
      if (active) setTested(ok ? spec : '');
    });
    return () => {
      active = false;
    };
  }, [device, p.fps, p.portrait, spec]);
  const blocked = p.size === 2160 && tested !== spec;
  return (
    <>
      <div className="film-row">
        <span>起始机位</span>
        <strong>{name ?? '尚未记录'}</strong>
      </div>
      <div className="film-row">
        <span>画幅</span>
        <select
          aria-label="画幅"
          value={+p.portrait}
          onChange={(e) => c.configure({ portrait: e.target.value === '1' })}
        >
          <option value="0">横屏 16∶9</option>
          <option value="1">竖屏 9∶16</option>
        </select>
      </div>
      <div className="film-row">
        <span>分辨率</span>
        <select
          aria-label="分辨率"
          value={p.size}
          onChange={(e) => c.configure({ size: +e.target.value as Production['size'] })}
        >
          {[720, 1080].map((n) => (
            <option key={n} value={n}>
              {n}p
            </option>
          ))}
          <option value={2160} disabled={tested !== spec}>
            2160p · 4K
          </option>
        </select>
      </div>
      <div className="film-row">
        <span>帧率</span>
        <div className="film-tabs">
          {([24, 30, 60] as const).map((fps) => (
            <button key={fps} aria-pressed={fps === p.fps} onClick={() => c.configure({ fps })}>
              {fps}
            </button>
          ))}
        </div>
      </div>
      <label className="film-row">
        时长（秒）
        <input
          aria-label="输出时长"
          type="number"
          key={p.seconds}
          min="1"
          max="120"
          defaultValue={p.seconds}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
          onBlur={(e) => {
            const seconds = Math.min(120, Math.max(1, Math.round(+e.target.value)));
            e.target.value = String(seconds);
            c.configure({ seconds });
          }}
        />
      </label>
      <div className="film-row">
        <span>背景</span>
        <select
          aria-label="输出背景"
          value={p.background}
          onChange={(e) => c.configure({ background: e.target.value as Production['background'] })}
        >
          <option value="studio">当前影棚</option>
          <option value="green">纯绿幕</option>
          <option value="alpha">透明 · PNG</option>
        </select>
      </div>
      <div className="film-summary">
        {width} × {height}　·　{frames} 帧　·　{p.music ? '有声' : '静音'}
      </div>
      {!name && <span>请先在「机位」采用视角并记录。</span>}
      {blocked && <span>当前画幅和帧率下 4K 暂不可用，请降低帧率或选择 1080p。</span>}
      <button
        className="btn primary"
        disabled={!name || blocked || p.background === 'alpha'}
        onClick={() => start('mp4')}
      >
        导出 MP4
      </button>
      <div className="btn-row">
        <button className="btn" disabled={!name || blocked} onClick={() => start('png')}>
          PNG 序列
        </button>
        <button className="btn" disabled={!name || blocked} onClick={() => start('still')}>
          成片抓拍
        </button>
      </div>
    </>
  );
}
function Progress({ c, n }: Props & { n: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="pending-keys production-controls"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        c.cancelOutput?.abort();
      }}
    >
      <b>正在导出　{Math.floor(n * 100)}%</b>
      <progress value={n} max={1} />
      <button className="btn" onClick={() => c.cancelOutput?.abort()}>
        取消导出
      </button>
    </dialog>
  );
}
export function ProductionTools({ c }: Props) {
  const [tab, select] = useState('机位');
  const [progress, set] = useState(0);
  const [result, show] = useState('');
  const [advanced, toggle] = useState(false);
  const shell = document.getElementById('appShell')!;
  const light = document.getElementById('view-light')!;
  useEffect(() => {
    shell.classList.toggle('film-monitor', c.monitor);
    shell.classList.toggle('film-guides', c.guides);
    shell.style.setProperty('--film-aspect', c.film.portrait ? '0.5625' : '1.77777778');
  }, [shell, c.monitor, c.film.portrait, c.guides]);
  useEffect(() => {
    if (!c.playing || !(c.photography || (advanced && c.panel === 'light'))) return;
    const timer = setInterval(() => c.change(), 120);
    return () => clearInterval(timer);
  }, [c, c.playing, c.photography, advanced, c.panel]);
  useEffect(() => {
    light.classList.toggle('advanced', advanced);
    light.scrollTop = 0;
  }, [advanced, light]);
  function start(kind: 'mp4' | 'png' | 'still') {
    if (!c.canEdit || c.guard(() => start(kind))) return;
    set(0);
    show('');
    void exportFilm(c, kind, set)
      .then((path) => show('已保存至 ' + path))
      .catch((err) => show(err.name === 'AbortError' ? '已取消导出' : '导出失败 · ' + err.message));
  }
  return (
    <>
      {createPortal(
        <>
          <button className="btn soft-gold film-light-switch" onClick={() => toggle(!advanced)}>
            {advanced ? '返回影棚预设' : '三点布光与材质'}
          </button>
          {advanced && <Lighting c={c} />}
        </>,
        light
      )}
      {c.photography &&
        createPortal(
          <aside className="production-controls film-panel" aria-label="摄影与输出">
            <div className="block-head">
              <b className="block-title">摄影与输出</b>
              <button
                className="panel-close-btn"
                aria-label="关闭摄影面板"
                onClick={() => {
                  c.photography = false;
                  c.change();
                }}
              >
                ×
              </button>
            </div>
            <div className="film-tabs main">
              {['机位', '调色', '输出'].map((t) => (
                <button key={t} aria-pressed={t === tab} onClick={() => select(t)}>
                  {t}
                </button>
              ))}
            </div>
            {tab === '机位' ? (
              <Cameras c={c} />
            ) : tab === '调色' ? (
              <Grade c={c} />
            ) : (
              <Output c={c} start={start} />
            )}
            {tab === '输出' && result && (
              <div className="film-result" role="status">
                {result}
              </div>
            )}
          </aside>,
          shell
        )}
      {c.exporting && createPortal(<Progress c={c} n={progress} />, shell)}
    </>
  );
}
