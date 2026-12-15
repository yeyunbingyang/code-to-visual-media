import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { VMDWriter, type AnimationClip } from 'reze-engine';
import type { Controller } from '../engine/core/controller';
import { parseLrc, generate, vowels, type Wave } from '../engine/audio/voice';
import { sample, lerp, FPS, frameAt } from '../engine/core/timeline';

function wavePath(w: Wave) {
  const step = Math.max(1, Math.ceil(w.peaks.length / 12000));
  let path = '';
  for (let i = 0; i < w.peaks.length; i += step) {
    let peak = 0;
    for (let j = i; j < Math.min(i + step, w.peaks.length); j++) peak = Math.max(peak, w.peaks[j]);
    const height = Math.max(0.4, Math.sqrt(Math.min(1, peak)) * 13);
    path += 'M' + Math.floor(i / step) + ' ' + (14 - height).toFixed(1) + 'v' + (2 * height).toFixed(1);
  }
  return { path, count: Math.ceil(w.peaks.length / step) };
}
export function VoiceRows({
  c,
  end,
  scrub,
}: {
  c: Controller;
  end: number;
  scrub: (e: PointerEvent<HTMLDivElement>) => void;
}) {
  const wave = c.wave,
    voice = c.actor?.voice;
  const shape = useMemo(() => wave && wavePath(wave), [wave]);
  const pos = (f: number) => (100 * f) / end + '%';
  const open = () => {
    c.voiceOpen = true;
    c.openPanel('morph');
    c.change();
  };
  return (
    <>
      {wave && shape && (
        <div className="tl-row">
          <button
            onClick={() => {
              c.photography = true;
              c.change();
            }}
            title={c.film.music?.name}
          >
            音频 · {wave.duration.toFixed(1)} 秒
          </button>
          <div className="tl-bed" onPointerDown={scrub} onPointerMove={scrub}>
            <svg
              className="tl-wave"
              width={pos(wave.duration * FPS)}
              height="28"
              viewBox={'0 0 ' + shape.count + ' 28'}
              preserveAspectRatio="none"
              aria-label="音频波形"
              role="img"
            >
              <path d={shape.path} stroke="currentColor" strokeWidth="1.1" fill="none" />
            </svg>
          </div>
        </div>
      )}
      {voice && (
        <div className="tl-row sub">
          <button onClick={open} title={c.actor?.name}>
            歌词 · {c.actor?.name}
          </button>
          <div className="tl-bed" onPointerDown={scrub} onPointerMove={scrub}>
            {voice.lyrics.map(
              (line, i) =>
                line.text && (
                  <button
                    key={line.frame}
                    className="tl-lyric"
                    title={line.text}
                    style={{
                      left: pos(line.frame),
                      width: pos((voice.lyrics[i + 1]?.frame ?? end) - line.frame),
                    }}
                    onClick={() => c.seek(line.frame)}
                  >
                    {line.text}
                  </button>
                )
            )}
          </div>
        </div>
      )}
    </>
  );
}

function exportVoice(c: Controller) {
  const a = c.actor!,
    layer = c.instance!.animation;
  const tracks = layer.tracks.expressions;
  const names = vowels.filter((name) => tracks.has(name) && c.instance!.names.includes(name));
  if (!names.length) throw Error('请先生成或记录口型');
  const clip: AnimationClip = { frameCount: 0, boneTracks: new Map(), morphTracks: new Map() };
  for (const name of names) {
    const points = tracks.get(name)!;
    const keys = [];
    const end = points.at(-1)!.frame;
    if (end > 36000) throw Error('口型轨超过 20 分钟');
    const channel = new Map([[name, points]]);
    for (let frame = points[0].frame; frame <= end; frame++) {
      const weight = sample(channel, frame, lerp)[name];
      keys.push({ frame, morphName: name, weight });
    }
    clip.morphTracks.set(name, keys);
    clip.frameCount = Math.max(end, clip.frameCount);
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([new VMDWriter().write(clip)]));
  link.download = a.name + '-口型.vmd';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function VoicePanel({ c }: { c: Controller }) {
  const input = useRef<HTMLInputElement>(null);
  const a = c.actor,
    v = a?.voice,
    open = c.voiceOpen && c.panel === 'morph';
  const lyrics = v?.lyrics ?? [],
    active = lyrics.findLastIndex((line) => line.frame <= c.frame);
  const layer = c.instance?.animation;
  const names = vowels.filter((n) => c.instance?.names.includes(n));
  const disabled = !c.canEdit || !a || a.locked || !layer;
  const weights = layer ? sample(layer.tracks.expressions, c.frame, lerp) : {};
  const source = c.wave ? (c.film.music?.path ?? null) : null;
  // 跳帧时 React 先更新面板，下一次绘制后才能读到原动作的表情值。
  useEffect(() => {
    if (!open || c.playing) return;
    const id = requestAnimationFrame(() => c.change());
    return () => cancelAnimationFrame(id);
  }, [open, c, c.playing, c.frame, c.selected, c.seeking]);
  useEffect(() => {
    if (!open || !c.playing) return;
    const id = setInterval(() => c.change(), 100);
    return () => clearInterval(id);
  }, [open, c, c.playing]);
  async function load(file: File) {
    if (disabled || c.guard(() => void load(file))) return;
    try {
      if (file.size > 1024 * 1024) throw Error('LRC 文件上限 1 MB');
      if (v && !confirm('替换当前演员的歌词和自动口型？手动修正保留。')) return;
      const lyrics = parseLrc(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()));
      if (c.actor !== a || !c.canEdit || c.pending) throw Error('演员或工程已变化，请重新选择歌词');
      c.playing = false;
      c.update({ voice: { lyrics, name: file.name, keys: {} } }, '导入歌词');
      c.timeline = true;
      c.refreshTime();
    } catch (e) {
      c.fail(e instanceof TypeError ? '请使用 UTF-8 编码的 LRC 歌词' : e);
    }
  }
  function build() {
    if (!v || disabled || c.guard(build)) return;
    try {
      const end = c.wave
        ? frameAt(c.wave.duration)
        : Math.max(c.film.seconds * FPS, lyrics.at(-1)!.frame + 150);
      if (lyrics.some((line) => line.frame >= end && line.text))
        throw Error('歌词开始时间超过音轨，请核对歌词或音乐');
      const keys = generate(lyrics, end, names, c.wave);
      c.playing = false;
      c.update({ voice: { ...v, keys, source } }, '生成口型');
      c.refreshTime();
    } catch (e) {
      c.fail(e);
    }
  }
  function clear() {
    if (disabled || c.guard(clear) || !confirm('删除当前演员的歌词和自动口型？手动修正保留。')) return;
    c.update({ voice: undefined }, '清除歌词和自动口型');
    c.refreshTime();
  }
  const keyCount = Object.keys(v?.keys ?? {}).length;
  return (
    <div className="voice-tools">
      <button
        className="btn voice-toggle"
        aria-expanded={open}
        onClick={() => {
          c.voiceOpen = !open;
          c.change();
        }}
      >
        歌词与口型{' '}
        <span>
          {v ? lyrics.filter((l) => l.text).length + ' 句 · ' : ''}
          {open ? '收起 ﹀' : '展开 〉'}
        </span>
      </button>
      {open && (
        <div className="voice-body">
          <label>
            口型演员
            <select
              className="field-select"
              aria-label="口型演员"
              value={a?.id ?? ''}
              onChange={(e) => c.select(e.target.value)}
            >
              {c.project.actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name}
                  {actor.locked ? ' · 锁定' : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="btn-row">
            <input
              ref={input}
              type="file"
              hidden
              accept=".lrc"
              aria-label="导入 LRC"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void load(f);
              }}
            />
            <button className="btn" disabled={disabled} onClick={() => input.current?.click()}>
              导入 LRC
            </button>
            <button className="btn soft-gold" disabled={disabled || !v} onClick={build}>
              {keyCount ? '重新生成' : '自动口型'}
            </button>
          </div>
          <div className="voice-info">
            {v?.name ?? '选择 UTF-8 歌词'} ·{' '}
            {keyCount && v?.source !== source
              ? '音轨已变化，请重新生成'
              : c.wave
                ? '按歌词与音量生成'
                : '按歌词节奏生成'}
          </div>
          {v && (
            <>
              <div className="voice-cue">
                <button
                  className="btn"
                  aria-label="上一句"
                  disabled={active <= 0}
                  onClick={() => c.seek(lyrics[active - 1].frame)}
                >
                  ‹
                </button>
                <div>
                  <span>
                    第 {c.frame} 帧 · {keyCount} 个口型帧
                  </span>
                  <strong>{lyrics[active]?.text || (active < 0 ? '前奏' : '间奏')}</strong>
                </div>
                <button
                  className="btn"
                  aria-label="下一句"
                  disabled={active + 1 >= lyrics.length}
                  onClick={() => c.seek(lyrics[active + 1].frame)}
                >
                  ›
                </button>
              </div>
              <div className="voice-info">微调当前帧 · 手动修正优先</div>
              {names.map((name) => {
                const value =
                  c.draft.expressions?.[name] ??
                  weights[name] ??
                  c.instance?.model.getMorphWeights()[c.instance.names.indexOf(name)] ??
                  0;
                return (
                  <label key={name} className="voice-slider">
                    <span>
                      {name} · {'AIUEO'[vowels.indexOf(name)]}
                    </span>
                    <input
                      aria-label={'口型 ' + name}
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={disabled}
                      value={value}
                      onChange={(e) => c.preview({ expressions: { [name]: e.target.valueAsNumber } }, false)}
                      onPointerUp={() => {
                        if (c.auto) c.commitDraft();
                      }}
                      onKeyUp={() => {
                        if (c.auto) c.commitDraft();
                      }}
                    />
                    <output>{Math.round(value * 100)}%</output>
                  </label>
                );
              })}
              <div className="btn-row">
                <button
                  className="btn"
                  disabled={disabled || !c.draft.expressions}
                  onClick={() => c.commitDraft()}
                >
                  记录修正
                </button>
                <button
                  className="btn"
                  disabled={disabled || !a?.expressions?.[c.frame] || c.pending}
                  onClick={() => {
                    const row = { ...a!.expressions![c.frame] };
                    for (const n of names) delete row[n];
                    const expressions = { ...a!.expressions, [c.frame]: row };
                    if (!Object.keys(row).length) delete expressions[c.frame];
                    const curves = { ...a!.curves?.expressions };
                    if (!expressions[c.frame]) delete curves[c.frame];
                    c.update({ expressions, curves: { ...a!.curves, expressions: curves } }, '移除口型修正');
                    c.refreshTime();
                  }}
                >
                  移除修正
                </button>
              </div>
            </>
          )}
          <div className="btn-row">
            <button className="btn" disabled={!v || disabled} onClick={clear}>
              清除歌词
            </button>
            <button
              className="btn"
              disabled={!layer || !c.canEdit || c.pending}
              onClick={() => {
                try {
                  exportVoice(c);
                } catch (e) {
                  c.fail(e);
                }
              }}
            >
              导出口型 VMD
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
