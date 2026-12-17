import { useState, type ReactNode } from 'react';
import { request, type Controller } from '../engine/core/controller';
import type { SceneObject, Anchor } from '../engine/core/project';

export function AnchorPicker({
  c,
  value,
  onChange,
  camera = false,
}: {
  c: Controller;
  value?: Anchor;
  onChange: (v?: Anchor) => void;
  camera?: boolean;
}) {
  const bones = (id: string) => Array.from(c.stage.items.get(id)?.bones ?? []);
  const label = camera ? '机位跟随' : '道具挂接';
  return (
    <>
      <label>
        {label}
        <select
          className="field-select"
          aria-label={label}
          value={value?.model ?? ''}
          onChange={(e) => {
            const model = e.currentTarget.value,
              list = bones(model);
            const bone =
              list.find((b) =>
                camera ? /^(頭|head|头)$/i.test(b) : /^(右手首|右手腕|rightHand)$/i.test(b)
              ) ?? list[0];
            onChange(model && bone ? { model, bone } : undefined);
          }}
        >
          <option value="">{camera ? '固定在世界空间' : '独立放置'}</option>
          {c.project.actors.map((a) => (
            <option key={a.id} value={a.id} disabled={!bones(a.id).length}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      {value && (
        <label>
          目标骨骼
          <select
            className="field-select"
            aria-label={label + '骨骼'}
            value={value.bone}
            onChange={(e) => onChange({ ...value, bone: e.currentTarget.value })}
          >
            {bones(value.model).map((b, i) => (
              <option key={i}>{b}</option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
type Update = (patch: Partial<SceneObject>, label: string) => void;
export function Space({
  c,
  fields,
}: {
  c: Controller;
  fields: (o: SceneObject, update: Update) => ReactNode;
}) {
  const [selected, select] = useState('');
  const [busy, setBusy] = useState(false);
  const list = c.project.objects ?? [],
    stage = list.find((o) => o.kind === 'stage');
  const stages = list.filter((x) => x.kind === 'stage');
  const shown = stages.filter((x) => x.visible);
  const o = list.find((x) => x.id === selected) ?? list[0];
  const change = async (objects: SceneObject[], label: string, id?: string) => {
    if ((await c.apply({ ...c.project, objects }, label)) && id) select(id);
  };
  const load = async (kind: SceneObject['kind'], file?: File, replace?: SceneObject) => {
    if (busy || !c.canEdit || c.guard(() => void load(kind, file, replace))) return;
    const project = c.project;
    try {
      setBusy(true);
      const q = new URLSearchParams({
        kind,
        ...(file ? { name: file.name } : { sample: kind === 'stage' ? 'hall' : 'lamp' }),
      });
      const item = await request<SceneObject>('/api/space?' + q, file ?? new Blob());
      if (c.project !== project || !c.canEdit || c.pending) throw Error('工程已变化，请重新选择场景素材');
      if (replace)
        await change(
          list.map((x) => (x === replace ? { ...x, asset: item.asset, name: item.name } : x)),
          '重新关联物件',
          replace.id
        );
      else await change([...list, item], '添加' + item.name, item.id);
    } catch (e) {
      c.fail(e);
    } finally {
      setBusy(false);
    }
  };
  const update: Update = (patch, label) => {
    if (o.locked && patch.locked === undefined) return;
    c.edit({ objects: list.map((x) => (x === o ? { ...o, ...patch } : x)) }, label);
  };
  const upload = (kind: SceneObject['kind'], label: string, replace?: SceneObject) => (
    <label className="btn space-upload">
      {label}
      <input
        type="file"
        aria-label={label}
        accept=".glb,.pmx,.zip"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void load(kind, f, replace);
        }}
      />
    </label>
  );
  return (
    <details className="space-tools">
      <summary>舞台与道具 · {list.length}</summary>
      <fieldset disabled={busy || !c.canEdit}>
        {stages.length > 1 && (
          <>
            <div className="stage-switch" role="group" aria-label="切换舞台">
              <button className="btn" aria-pressed={shown.length === stages.length}
                onClick={() => void c.switchStage(null)}>原包组合</button>
              {stages.map((x, index) => (
                <button className="btn" key={x.id} title={x.name}
                  aria-pressed={shown.length === 1 && x.visible}
                  onClick={() => void c.switchStage(x.id, select)}>舞台 {index + 1}</button>
              ))}
            </div>
            <div className="block-meta" role="status">
              {c.saving ? '正在保存工程…' : c.dirty && c.error ? '工程未保存，请检查错误' :
                c.note.startsWith('已保存') ? '已保存到本机' : '切换时自动保存整个工程'}
            </div>
          </>
        )}
        <div className="btn-row">
          {!stage && upload('stage', '导入舞台')}
          {upload('prop', '添加道具')}
        </div>
        <div className="block-meta">{busy ? '正在读取素材…' : 'GLB、PMX 或含贴图的 PMX 压缩包'}</div>
        <div className="btn-row">
          {!stage && (
            <button className="btn" onClick={() => void load('stage')}>
              金环回廊
            </button>
          )}
          <button className="btn" onClick={() => void load('prop')}>
            手提灯
          </button>
        </div>
        <div className="actor-list">
          {list.map((x) => (
            <button
              key={x.id}
              data-object-id={x.id}
              data-kind={x.kind}
              className="btn actor"
              aria-pressed={o === x}
              onClick={() => select(x.id)}
            >
              <span>{x.name}</span>
              <small>
                {c.missing.has(x.id)
                  ? '缺件'
                  : x.locked
                    ? '锁定'
                    : !x.visible
                      ? '隐藏'
                      : x.kind === 'stage'
                        ? '舞台'
                        : (x.attach?.bone ?? '道具')}
              </small>
            </button>
          ))}
        </div>
        {o && (
          <div className="actor-controls">
            {c.missing.has(o.id) && <div className="status-banner err">{c.missing.get(o.id)}</div>}
            <div className="btn-row">
              <button
                className="btn"
                disabled={o.locked}
                onClick={() => update({ visible: !o.visible }, '物件可见性')}
              >
                {o.visible ? '隐藏' : '显示'}
              </button>
              <button className="btn" onClick={() => update({ locked: !o.locked }, '锁定物件')}>
                {o.locked ? '解锁' : '锁定'}
              </button>
              {o.kind === 'prop' && (
                <button
                  className="btn"
                  onClick={() => {
                    const copy = {
                      ...o,
                      id: crypto.randomUUID(),
                      name: o.name.slice(0, 60) + ' 副本',
                      locked: false,
                    };
                    if (!c.guard(() => void change([...list, copy], '复制道具', copy.id)))
                      void change([...list, copy], '复制道具', copy.id);
                  }}
                >
                  复制
                </button>
              )}
              <button
                className="btn"
                disabled={o.locked}
                onClick={() => {
                  const remove = () =>
                    void change(
                      list.filter((x) => x !== o),
                      '删除物件'
                    );
                  if (!c.guard(remove)) remove();
                }}
              >
                删除
              </button>
            </div>
            <fieldset disabled={o.locked}>
              {o.kind === 'prop' && (
                <>
                  <AnchorPicker
                    c={c}
                    value={o.attach}
                    onChange={(attach) =>
                      update({ attach, position: [0, 0, 0], rotation: [0, 0, 0] }, '更改道具挂接')
                    }
                  />
                  {o.attach && <span>变换以骨骼为准，换挂点时归零。</span>}
                </>
              )}
              {fields(o, update)}
              {upload(o.kind, '重新关联素材', o)}
            </fieldset>
          </div>
        )}
      </fieldset>
    </details>
  );
}
