import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { Controller } from '../engine/core/controller';
import { VoiceRows } from './Voice';
import type { Actor, Curve, Cut, Lane } from '../engine/core/project';
import { arrange, FPS, frameAt, lengthOf, moveKey } from '../engine/core/timeline';

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const click = (id: string) => document.getElementById(id)?.click();
const lanes: Lane[] = ['keys', 'expressions'];
const label = (lane: Lane) => (lane === 'keys' ? '骨骼' : '表情');
const pad = (n: number) => String(n).padStart(2, '0');
const timecode = (frame: number) =>
  [Math.floor(frame / 1800), Math.floor(frame / FPS) % 60, frame % FPS].map(pad).join(':');
const bezier: [number, number, number, number] = [0.25, 0.1, 0.25, 1];
function NumberField({
  name,
  value,
  min = 0,
  max = 18000,
  set,
}: {
  name: string;
  value: number;
  min?: number;
  max?: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {name}
      <input
        type="number"
        aria-label={name}
        min={min}
        max={max}
        defaultValue={value}
        ref={(el) => {
          if (el && document.activeElement !== el) el.value = String(value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') e.currentTarget.value = String(value);
          if (['Enter', 'Escape'].includes(e.key)) e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const n = e.target.valueAsNumber;
          e.target.value = String(value);
          if (Number.isFinite(n) && Math.round(n) !== value) set(clamp(Math.round(n), min, max));
        }}
      />
    </label>
  );
}

function CurveEditor({ value, set }: { value: typeof bezier; set: (v: Curve) => void }) {
  const [draft, show] = useState(value);
  useEffect(() => show(value), [value]);
  const [x, y, u, v] = draft;
  const point = (e: PointerEvent<SVGCircleElement>, i: number) => {
    const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const next: typeof bezier = [...draft];
    next[i] = clamp((((e.clientX - box.left) / box.width) * 220 - 10) / 200, 0, 1);
    next[i + 1] = clamp(1 - (((e.clientY - box.top) / box.height) * 140 - 10) / 120, 0, 1);
    show(next);
    return next;
  };
  return (
    <div className="curve-editor">
      <svg viewBox="0 0 220 140" aria-label="贝塞尔曲线">
        <path d="M10 130H210V10H10Z M10 70H210 M110 10V130" stroke="var(--border-strong)" fill="none" />
        <path
          d={`M10 130 L${10 + x * 200} ${130 - y * 120} M210 10 L${10 + u * 200} ${130 - v * 120}`}
          stroke="var(--text-muted)"
        />
        <path
          d={`M10 130 C${10 + x * 200} ${130 - y * 120} ${10 + u * 200} ${130 - v * 120} 210 10`}
          stroke="var(--gold)"
          strokeWidth="2"
          fill="none"
        />
        {[0, 2].map((i) => (
          <circle
            key={i}
            cx={10 + draft[i] * 200}
            cy={130 - draft[i + 1] * 120}
            r={6}
            fill="var(--gold)"
            stroke="var(--gold-ink)"
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e, i);
            }}
            onPointerCancel={() => show(value)}
            onPointerUp={(e) => set(point(e, i))}
          />
        ))}
      </svg>
      <div>
        {['X1', 'Y1', 'X2', 'Y2'].map((n, i) => (
          <NumberField
            key={n}
            name={n}
            min={0}
            max={100}
            value={Math.round(draft[i] * 100)}
            set={(v) => {
              const next: typeof bezier = [...draft];
              next[i] = v / 100;
              set(next);
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Pending({ c }: { c: Controller }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = box.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="pending-keys"
      ref={box}
      onCancel={(e) => {
        e.preventDefault();
        c.resolve('cancel');
      }}
    >
      <strong>第 {c.frame} 帧有未记录的修改</strong>
      <p>
        是否记录当前
        {[c.proposed && '机位', c.lighting && '灯光', (c.draft.keys || c.draft.expressions) && c.actor?.name]
          .filter(Boolean)
          .join('、')}
        预览？
      </p>
      <div>
        <button className="btn" onClick={() => c.resolve('cancel')}>
          取消
        </button>
        <button className="btn" onClick={() => c.resolve('discard')}>
          放弃
        </button>
        <button className="btn primary" onClick={() => c.resolve('record')}>
          记录
        </button>
      </div>
    </dialog>
  );
}

export default function Timeline({ c }: { c: Controller }) {
  const [height, setHeight] = useState(316);
  const [zoom, setZoom] = useState(1);
  const [inspect, setInspect] = useState<'clip' | 'key'>('clip');
  const [source, setSource] = useState('');
  const [showCurve, toggleCurve] = useState(false);
  const shell = document.getElementById('appShell')!;
  const panel = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLOutputElement>(null);
  const open = c.timeline;
  const actor = c.actor,
    lane = c.lane;
  const disabled = !actor || !c.canEdit || !c.instance || actor.locked;
  const cuts = c.cuts;
  const index = clamp(c.cut, 0, Math.max(0, cuts.length - 1));
  const cut = cuts[index];
  const end = Math.max(300, Math.ceil(Math.max(frameAt(c.duration) + 30, c.frame) / 150) * 150);
  const percent = (frame: number) => (frame * 100) / end + '%';
  const key = actor?.[lane]?.[c.frame];
  const curve = actor?.curves?.[lane]?.[c.frame] ?? 'linear';
  const choices = [...new Map([...c.motions, ...cuts.map((x) => x.motion)].map((m) => [m.vmd, m])).values()];
  const choice = choices.find((m) => m.vmd === source) ?? choices[0];
  useLayoutEffect(() => {
    shell.classList.toggle('editing-time', open);
    shell.style.setProperty('--timeline-h', `min(${height}px, 45dvh)`);
    return () => {
      shell.classList.remove('editing-time');
      shell.style.removeProperty('--timeline-h');
    };
  }, [open, height, shell]);
  useLayoutEffect(() => {
    c.tick = () => {
      if (!open || !line.current || !scroll.current || !counter.current) return;
      const x = c.time * FPS;
      line.current.style.left = percent(x);
      counter.current.textContent = timecode(c.frame);
      const field = panel.current?.querySelector<HTMLInputElement>('input[aria-label="帧"]');
      if (field && field !== document.activeElement) field.value = String(c.frame);
      const box = scroll.current;
      if (
        c.playing &&
        (line.current.offsetLeft + 145 > box.scrollLeft + box.clientWidth ||
          line.current.offsetLeft < box.scrollLeft)
      )
        box.scrollLeft = Math.max(0, line.current.offsetLeft - 36);
    };
    c.tick();
    return () => {
      c.tick = () => {};
    };
  });
  useEffect(() => {
    if (c.pending) setInspect('key');
  }, [c.pending]);
  function toggle() {
    c.timeline = !open;
    c.change();
  }
  function toggleAuto() {
    if (c.guard(toggleAuto)) return;
    c.auto = !c.auto;
    c.change();
  }
  function select(a: Actor, track: Lane | 'clip', frame?: number, n?: number) {
    if (!c.canEdit || c.guard(() => select(a, track, frame, n))) return;
    if (a.id !== c.selected) c.select(a.id);
    if (track === 'clip') {
      c.cut = n ?? 0;
      setInspect('clip');
    } else {
      c.lane = track;
      setInspect('key');
    }
    toggleCurve(false);
    if (frame !== undefined) c.seek(frame);
    c.change();
  }
  function change(patch: Partial<Cut>) {
    c.changeCuts(
      cuts.map((x, n) => (n === index ? { ...x, ...patch } : x)),
      index,
      '裁切与混合'
    );
  }
  function setCurve(value: Curve) {
    if (!actor || disabled || !key || c.playing) return;
    c.update(
      { curves: { ...actor.curves, [lane]: { ...actor.curves?.[lane], [c.frame]: value } } },
      '修改插值'
    );
  }
  function move(a: Actor, track: Lane, from: number, to?: number) {
    if (!c.canEdit || a.locked || c.guard(() => move(a, track, from, to))) return;
    const current = c.project.actors.find((x) => x.id === a.id);
    if (!current) return;
    try {
      const patch = moveKey(current, track, from, to);
      select(current, track, to ?? from);
      c.update(patch, to === undefined ? '删除关键帧' : '移动关键帧');
      c.refreshTime();
    } catch (error) {
      c.fail(error);
    }
  }
  function dragKey(e: PointerEvent<HTMLButtonElement>, a: Actor, track: Lane, frame: number) {
    const el = e.currentTarget;
    const x = e.clientX,
      width = el.parentElement!.clientWidth;
    const target = (clientX: number) =>
      clamp(frame + Math.round(((clientX - x) * end) / width), 0, Math.min(end, c.maxFrame));
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (event) => {
      el.style.left = percent(target(event.clientX));
    };
    el.onlostpointercapture = () => {
      el.style.left = percent(frame);
      el.onpointermove = null;
      el.onpointerup = null;
    };
    el.onpointerup = (event) => {
      const value = target(event.clientX);
      if (value !== frame) move(a, track, frame, value);
      else select(a, track, frame);
    };
  }
  function scrub(e: PointerEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget && (e.target as Element).closest('button')) return;
    const el = e.currentTarget;
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId);
    if (!el.hasPointerCapture(e.pointerId) || c.ask) return;
    const r = el.getBoundingClientRect();
    c.seek(clamp(((e.clientX - r.left) * end) / r.width, 0, end));
  }
  const seconds = end / FPS;
  const step = Math.max(1, Math.ceil(seconds / (zoom * 12)));
  const selectedKey = inspect === 'key' && key && !c.playing;
  return (
    <>
      {createPortal(
        <button className="btn soft-gold tl-open" aria-expanded={open} onClick={toggle}>
          {open ? '收起时间轴' : '展开时间轴'}
        </button>,
        document.getElementById('view-motion')!
      )}
      {c.ask && createPortal(<Pending c={c} />, shell)}
      {open &&
        createPortal(
          <section ref={panel} aria-label="专业时间轴" className="timeline">
            <div
              className="tl-resize"
              role="separator"
              tabIndex={0}
              aria-label="调整时间轴高度"
              aria-orientation="horizontal"
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId))
                  setHeight(clamp(innerHeight - e.clientY - 74, 206, innerHeight * 0.45));
              }}
              onKeyDown={(e) => {
                if (['ArrowUp', 'ArrowDown'].includes(e.key))
                  setHeight(clamp(height + (e.key === 'ArrowUp' ? 24 : -24), 206, innerHeight * 0.45));
              }}
            />
            <header>
              <button
                aria-label={c.playing ? '暂停' : '播放'}
                className="tl-play"
                onClick={() => click('transportPlayBtn')}
              >
                {c.playing ? 'Ⅱ' : '▶'}
              </button>
              <button aria-label="上一帧" onClick={() => c.seek(c.frame - 1)}>
                ‹
              </button>
              <output ref={counter} aria-label="分秒帧">
                {timecode(c.frame)}
              </output>
              <button aria-label="下一帧" onClick={() => c.seek(c.frame + 1)}>
                ›
              </button>
              <NumberField name="帧" value={c.frame} max={c.maxFrame} set={(n) => c.seek(n)} />
              <button onClick={() => click('transportSpeedBtn')}>{c.speed}×</button>
              <button aria-pressed={c.loop} onClick={() => click('transportLoopBtn')}>
                循环
              </button>
              <i />
              <button
                disabled={disabled || (c.seeking && !c.pending)}
                className="tl-record"
                title="记录预览或当前通道"
                onClick={() => {
                  c.recordCurrent();
                  setInspect('key');
                }}
              >
                ◆ {c.pending ? '记录预览' : '记录'}
              </button>
              <button aria-pressed={c.auto} onClick={toggleAuto}>
                自动记录
              </button>
              <button disabled={!c.canEdit || !c.history.peekUndo()} onClick={() => c.undo()}>
                撤销
              </button>
              <button disabled={!c.canEdit || !c.history.peekRedo()} onClick={() => c.undo(true)}>
                重做
              </button>
              <span className="tl-space" />
              <button aria-label="缩小时间轴" disabled={zoom <= 1} onClick={() => setZoom(zoom / 2)}>
                −
              </button>
              <span>{zoom * 100}%</span>
              <button aria-label="放大时间轴" disabled={zoom >= 32} onClick={() => setZoom(zoom * 2)}>
                ＋
              </button>
              <button onClick={toggle}>收起 ﹀</button>
            </header>
            <div className="tl-scroll" ref={scroll}>
              <div
                className="tl-grid"
                style={
                  {
                    width: `calc(${zoom * 100}% - ${(zoom - 1) * 124}px)`,
                    '--unit': (step * 100) / seconds + '%',
                  } as CSSProperties
                }
              >
                <div className="tl-row tl-ruler">
                  <span>时间 · 秒</span>
                  <div className="tl-bed" onPointerDown={scrub} onPointerMove={scrub}>
                    {Array.from({ length: Math.ceil(seconds / step) }, (_, j) => (
                      <span style={{ left: percent(j * step * FPS) }} key={j}>
                        {j * step}
                      </span>
                    ))}
                  </div>
                </div>
                <VoiceRows c={c} end={end} scrub={scrub} />
                {c.project.actors.map((a) => {
                  const spans = c.stage.items.get(a.id)?.animation.spans ?? [];
                  return (
                    <div key={a.id} className={actor === a ? 'tl-current' : ''}>
                      <div className="tl-row">
                        <button title={a.name} onClick={() => select(a, 'clip')}>
                          {a.locked ? '· ' : ''}
                          {a.name}
                        </button>
                        <div className="tl-bed" onPointerDown={scrub} onPointerMove={scrub}>
                          {spans.map((span, n) => (
                            <button
                              key={n}
                              title={span.motion.name + ' · ' + lengthOf(span) + ' 帧'}
                              className="tl-clip"
                              aria-pressed={actor === a && index === n && inspect === 'clip'}
                              style={{ left: percent(span.start), width: percent(lengthOf(span)) }}
                              onClick={() => select(a, 'clip', span.start, n)}
                            >
                              {span.fade > 0 && (
                                <em style={{ width: (100 * span.fade) / lengthOf(span) + '%' }} />
                              )}
                              <span
                                style={{
                                  marginLeft: span.fade ? (100 * span.fade) / lengthOf(span) + '%' : 0,
                                }}
                              >
                                {span.motion.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                      {lanes.map((track) => (
                        <div className="tl-row sub" key={track}>
                          <button
                            aria-pressed={actor === a && lane === track && inspect === 'key'}
                            onClick={() => {
                              select(a, track);
                              c.openPanel(track === 'keys' ? 'bone' : 'morph');
                            }}
                          >
                            {label(track)}
                          </button>
                          <div className="tl-bed" onPointerDown={scrub} onPointerMove={scrub}>
                            {Object.keys(a[track] ?? {})
                              .map(Number)
                              .map((f) => (
                                <button
                                  key={f}
                                  className="tl-key"
                                  aria-pressed={Boolean(
                                    selectedKey && actor === a && track === lane && c.frame === f
                                  )}
                                  style={{ left: percent(f) }}
                                  aria-label={a.name + label(track) + '第' + f + '帧'}
                                  onClick={(e) => {
                                    if (!e.detail) select(a, track, f);
                                  }}
                                  onPointerDown={(e) => dragKey(e, a, track, f)}
                                >
                                  ◆
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
                {['switches', 'lamps', ...Object.keys(c.film.moves ?? {})].map((lane) => {
                  const track = lane === 'switches' || lane === 'lamps' ? c.film[lane] : c.film.moves![lane];
                  const title = lane === 'switches' ? '切镜' : lane === 'lamps' ? '灯光' : lane + '运镜';
                  if (!Object.keys(track).length) return null;
                  return (
                    <div className="tl-row sub" key={lane}>
                      <button
                        onClick={() => {
                          if (lane !== 'lamps') {
                            if (lane !== 'switches' && !c.proposed) c.shotName = lane;
                            c.photography = true;
                            c.change();
                          } else c.openPanel('light');
                        }}
                      >
                        {title}
                      </button>
                      <div className="tl-bed" onPointerDown={scrub} onPointerMove={scrub}>
                        {Object.keys(track)
                          .map(Number)
                          .map((f) => (
                            <button
                              key={f}
                              className="tl-key"
                              aria-label={title + '第' + f + '帧'}
                              style={{ left: percent(f) }}
                              onClick={() => c.seek(f)}
                            >
                              ◆
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
                <div className="tl-cursor">
                  <div ref={line} />
                </div>
              </div>
            </div>
            <footer>
              <button aria-pressed={inspect === 'clip'} onClick={() => setInspect('clip')}>
                片段
              </button>
              <button aria-pressed={inspect === 'key'} onClick={() => setInspect('key')}>
                关键帧
              </button>
              <i />
              {inspect === 'clip' ? (
                <>
                  <select
                    aria-label="片段素材"
                    value={choice?.vmd ?? ''}
                    onChange={(e) => setSource(e.target.value)}
                  >
                    {choices.map((m) => (
                      <option key={m.vmd} value={m.vmd}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <button
                    className="tl-record"
                    disabled={disabled || !choice}
                    onClick={() => void c.append(choice)}
                  >
                    ＋ 添加片段
                  </button>
                  {cut && cut.frames > 0 && (
                    <fieldset disabled={disabled}>
                      <select
                        aria-label="选中片段"
                        value={index}
                        onChange={(e) =>
                          select(actor!, 'clip', arrange(cuts)[+e.target.value].start, +e.target.value)
                        }
                      >
                        {cuts.map((x, n) => (
                          <option key={n} value={n}>
                            {n + 1} · {x.motion.name}
                          </option>
                        ))}
                      </select>
                      <NumberField
                        name="入点"
                        value={cut.from}
                        max={cut.to - 1}
                        set={(from) => change({ from })}
                      />
                      <NumberField
                        name="出点"
                        value={cut.to}
                        min={cut.from + 1}
                        max={cut.frames}
                        set={(to) => change({ to })}
                      />
                      <NumberField
                        name="过渡"
                        value={cut.fade}
                        max={index ? lengthOf(cut) - 1 : 0}
                        set={(fade) => change({ fade })}
                      />
                      <button
                        onClick={() =>
                          c.changeCuts(
                            cuts.filter((_, n) => n !== index),
                            index - 1,
                            '删除片段'
                          )
                        }
                      >
                        删除片段
                      </button>
                    </fieldset>
                  )}
                </>
              ) : (
                <>
                  <span>{label(lane)}</span>
                  {selectedKey && actor ? (
                    <fieldset disabled={disabled}>
                      <NumberField
                        name="移至"
                        value={c.frame}
                        max={c.maxFrame}
                        set={(n) => move(actor, lane, c.frame, n)}
                      />
                      <select
                        aria-label="出帧插值"
                        value={Array.isArray(curve) ? 'bezier' : curve}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCurve(val === 'bezier' ? bezier : (val as Curve));
                          toggleCurve(val === 'bezier');
                        }}
                      >
                        <option value="linear">线性</option>
                        <option value="hold">保持</option>
                        <option value="bezier">贝塞尔</option>
                      </select>
                      {Array.isArray(curve) && (
                        <button aria-pressed={showCurve} onClick={() => toggleCurve(!showCurve)}>
                          曲线手柄
                        </button>
                      )}
                      <button onClick={() => move(actor, lane, c.frame)}>删除关键帧</button>
                    </fieldset>
                  ) : (
                    <span>
                      {c.pending ? '预览尚未记录，点击 ◆ 写入当前帧' : '选择菱形键编辑插值，拖动可移动关键帧'}
                    </span>
                  )}
                  {selectedKey && Array.isArray(curve) && showCurve && !disabled && (
                    <CurveEditor value={curve} set={setCurve} />
                  )}
                </>
              )}
            </footer>
          </section>,
          shell
        )}
    </>
  );
}
