import { useRef } from 'react';
import type { Controller } from '../engine/core/controller';
import type { Shot } from '../engine/core/production';
import type { Triple } from '../engine/core/project';
import { cameraTrack, readCamera } from '../engine/renderer/exchange';
import { observe } from '../engine/renderer/studio';
import { AnchorPicker } from './Space';

export function relativeShot(c: Controller, s: Shot): Shot {
  const r = c.film.follow?.[c.shotName],
    v = r && c.stage.point(r);
  if (!r || !v) return s;
  return { ...s, target: s.target.map((n, i) => n - v[i] + r.origin[i]) as Triple };
}
export function CameraMotion({ c }: { c: Controller }) {
  const input = useRef<HTMLInputElement>(null);
  const p = c.film,
    name = c.shotName,
    track = p.moves?.[name] ?? {},
    keys = Object.keys(track).map(Number);
  const sampled = c.stage.studio.sample(c.time, name);
  const near = keys.findIndex((v) => v >= c.frame);
  const shot =
    c.proposed ??
    track[c.frame] ??
    relativeShot(
      c,
      sampled
        ? {
            target: [sampled.target.x, sampled.target.y, sampled.target.z],
            distance: -sampled.distance,
            alpha: Math.PI - sampled.rotation.y,
            beta: sampled.rotation.x + Math.PI / 2,
            roll: sampled.rotation.z,
            fov: sampled.fov,
          }
        : observe(c.stage.engine)
    );
  const propose = (patch: Partial<Shot>) => {
    c.playing = false;
    c.proposed = { ...shot, ...patch };
    c.refreshTime();
  };
  async function load(file: File) {
    if (c.guard(() => void load(file))) return;
    if (p.cameras[name] && !confirm('替换「' + name + '」的运镜并解除跟随？其他机位和切点保留。')) return;
    try {
      if (file.size > 16 * 1024 * 1024) throw Error('镜头 VMD 上限 16 MB');
      const t = readCamera(await file.arrayBuffer());
      if (!c.canEdit || c.film !== p || c.pending) throw Error('机位已变化，请重试');
      const follow = { ...p.follow };
      delete follow[name];
      c.configure(
        {
          cameras: { ...p.cameras, [name]: Object.values(t)[0] },
          moves: { ...p.moves, [name]: t },
          follow: Object.keys(follow).length ? follow : undefined,
        },
        '导入镜头'
      );
    } catch (e) {
      c.fail(e);
    }
  }
  async function save() {
    try {
      const data = await cameraTrack(c);
      if (!data) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([data]));
      link.download = c.project.title + '-合成镜头.vmd';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch (e) {
      c.fail(e);
    }
  }
  const fov = Math.round((shot.fov * 180) / Math.PI),
    roll = Math.round(((shot.roll ?? 0) * 180) / Math.PI);
  return (
    <details className="space-tools">
      <summary>连续运镜 · {keys.length} 键</summary>
      <fieldset disabled={!c.canEdit}>
        <label className="film-range">
          <span>
            视场角 <b>{fov}°</b>
          </span>
          <input
            type="range"
            min="1"
            max="179"
            value={fov}
            aria-label="视场角"
            onChange={(e) => propose({ fov: (e.target.valueAsNumber * Math.PI) / 180 })}
          />
        </label>
        <label className="film-range">
          <span>
            横滚 <b>{roll}°</b>
          </span>
          <input
            type="range"
            min="-180"
            max="180"
            value={roll}
            aria-label="横滚"
            onChange={(e) => propose({ roll: (e.target.valueAsNumber * Math.PI) / 180 })}
          />
        </label>
        <label>
          入帧曲线
          <select
            className="field-select"
            value={shot.interpolation ? (shot.interpolation[0] === 53 ? 'ease' : 'vmd') : 'linear'}
            onChange={(e) =>
              propose({
                interpolation: e.target.value === 'ease' ? Array(6).fill([53, 74, 0, 127]).flat() : undefined,
              })
            }
          >
            <option value="linear">线性</option>
            <option value="ease">缓入缓出</option>
            <option value="vmd" disabled>
              原始曲线
            </option>
          </select>
        </label>
        <div className="btn-row">
          <button className="btn" disabled={!c.proposed} onClick={() => c.recordStudio()}>
            记录运镜键
          </button>
          <button
            className="btn"
            disabled={!track[c.frame] || !!c.proposed}
            onClick={() => {
              const rest = { ...track };
              delete rest[c.frame];
              c.configure(
                {
                  moves: { ...p.moves, [name]: rest },
                  cameras: { ...p.cameras, [name]: Object.values(rest)[0] ?? track[c.frame] },
                },
                '删除运镜键'
              );
            }}
          >
            删除运镜键
          </button>
        </div>
        {keys.length > 0 && (
          <div className="film-marks">
            {keys
              .filter((_, i) => keys.length < 30 || Math.abs(i - (near < 0 ? keys.length : near)) < 4)
              .map((f) => (
                <button key={f} onClick={() => c.seek(f)}>
                  ◆ {f}
                </button>
              ))}
          </div>
        )}
        <fieldset disabled={!p.cameras[name] || !!c.proposed}>
          <AnchorPicker
            c={c}
            camera
            value={p.follow?.[name]}
            onChange={(r) => {
              const follow = { ...p.follow };
              if (r) {
                const origin = c.stage.point(r);
                if (!origin) return c.fail('当前骨骼位置不可用');
                follow[name] = { ...r, origin };
              } else delete follow[name];
              c.configure({ follow: Object.keys(follow).length ? follow : undefined }, '调整机位跟随');
            }}
          />
        </fieldset>
        <label>
          <input
            type="checkbox"
            checked={c.guides}
            onChange={(e) => {
              c.guides = e.target.checked;
              c.change();
            }}
          />{' '}
          成片预览显示三分线
        </label>
        <div className="btn-row">
          <input
            hidden
            ref={input}
            type="file"
            accept=".vmd"
            aria-label="导入镜头 VMD"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void load(file);
            }}
          />
          <button className="btn" onClick={() => input.current?.click()}>
            导入镜头 VMD
          </button>
          <button
            className="btn"
            disabled={!Object.keys(p.cameras).length || c.pending}
            onClick={() => void save()}
          >
            导出合成 VMD
          </button>
        </div>
      </fieldset>
    </details>
  );
}
