import { useState } from 'react';
import type { Controller } from '../engine/core/controller';
import { cloneActor, type Triple } from '../engine/core/project';

export function History({ c }: { c: Controller }) {
  return (
    <div className="btn-row">
      <button
        className="btn"
        title="Ctrl+Z"
        disabled={!c.canEdit || !c.history.peekUndo()}
        onClick={() => c.undo()}
      >
        撤销
      </button>
      <button
        className="btn"
        title="Ctrl+Y"
        disabled={!c.canEdit || !c.history.peekRedo()}
        onClick={() => c.undo(true)}
      >
        重做
      </button>
    </div>
  );
}

export default function Scene({ c }: { c: Controller }) {
  const [asset, setAsset] = useState('');
  const a = c.actor,
    actors = c.project.actors;
  const choice =
    c.catalog.find((x) => x.pmx === asset) ?? c.catalog.find((x) => x.hash === a?.asset.hash) ?? c.catalog[0];
  const missing = a && c.missing.get(a.id);
  const add = async () => {
    if (choice) await c.choose(choice, true);
  };
  return (
    <>
      <div className="block-head">
        <b className="block-title">场景演员</b>
        <span className="block-meta">{actors.length} 人</span>
      </div>
      <div className="scene-actions">
        <select
          className="field-select"
          aria-label="待加入角色"
          value={choice?.pmx || ''}
          onChange={(e) => setAsset(e.target.value)}
        >
          {c.catalog.map((x) => (
            <option key={x.pmx} value={x.pmx}>
              {x.character} · {x.version}
            </option>
          ))}
        </select>
        <button className="btn soft-gold" disabled={!c.canEdit || !choice} onClick={add}>
          加入场景
        </button>
      </div>
      <div className="actor-list">
        {actors.map((item, n) => (
          <button
            key={item.id}
            className="btn actor"
            aria-pressed={a === item}
            onClick={() => c.select(item.id)}
          >
            <span>
              {n + 1}　{item.name}
            </span>
            <small>
              {c.missing.has(item.id)
                ? '缺件'
                : item.locked
                  ? '锁定'
                  : !item.visible
                    ? '隐藏'
                    : item.asset.version}
            </small>
          </button>
        ))}
      </div>
      {a && (
        <div className="actor-controls" key={a.id}>
          {missing && (
            <div className="status-banner err">
              {missing}
              {missing.startsWith('动作') ? (
                <button className="btn" onClick={() => c.openPanel('motion')}>
                  重新选择动作
                </button>
              ) : (
                <button
                  className="btn"
                  disabled={a.locked || !choice}
                  onClick={() => {
                    if (choice.hash === a.asset.hash || confirm('文件校验值不同，仍以所选模型替换？'))
                      void c.choose(choice);
                  }}
                >
                  关联上方所选模型
                </button>
              )}
            </div>
          )}
          <div className="btn-row">
            <button
              className="btn"
              onClick={() => {
                c.beforeChange();
                c.update({ visible: !a.visible }, '可见性');
                c.sync();
              }}
              disabled={a.locked}
            >
              {a.visible ? '隐藏' : '显示'}
            </button>
            <button
              className="btn"
              onClick={() => {
                c.beforeChange();
                c.update({ locked: !a.locked }, '锁定');
                c.sync();
              }}
            >
              {a.locked ? '解锁' : '锁定'}
            </button>
            <button
              className="btn"
              onClick={() => {
                const copy = cloneActor(a, actors);
                void c.apply({ ...c.project, actors: [...actors, copy] }, '复制演员', copy.id);
              }}
              disabled={!c.canEdit}
            >
              复制
            </button>
            <button
              className="btn"
              disabled={a.locked || !c.canEdit}
              onClick={() =>
                void c.apply({ ...c.project, actors: actors.filter((x) => x !== a) }, '删除演员')
              }
            >
              删除
            </button>
          </div>
          <fieldset disabled={a.locked || !c.canEdit}>
            <label>
              演员名称
              <input
                className="field-input"
                maxLength={64}
                key={a.name}
                defaultValue={a.name}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  const name = e.target.value.trim() || a.name;
                  e.target.value = name;
                  c.update({ name }, '重命名');
                }}
              />
            </label>
            {(['position', 'rotation'] as const).map((key, n) => (
              <div key={key}>
                <span>{n ? '旋转（度）' : '位置'}</span>
                <div className="coordinates">
                  {a[key].map((v, d) => (
                    <label key={d}>
                      {'XYZ'[d]}
                      <input
                        type="number"
                        className="field-input"
                        aria-label={(n ? '旋转' : '位置') + 'XYZ'[d]}
                        step={n ? 5 : 0.5}
                        defaultValue={v}
                        ref={(input) => {
                          if (input && input !== document.activeElement) input.value = String(v);
                        }}
                        onFocus={() => c.history.begin('调整变换')}
                        onBlur={(e) => {
                          e.target.value = String(v);
                          c.history.end();
                          c.change();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        onChange={(e) => {
                          const values: Triple = [...a[key]];
                          values[d] = e.target.valueAsNumber;
                          if (Number.isFinite(values[d])) c.update({ [key]: values }, '变换');
                        }}
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <label>
              缩放
              <input
                type="number"
                className="field-input"
                step="0.1"
                min="0.01"
                defaultValue={a.scale}
                ref={(input) => {
                  if (input && input !== document.activeElement) input.value = String(a.scale);
                }}
                onFocus={() => c.history.begin('缩放')}
                onBlur={(e) => {
                  e.target.value = String(a.scale);
                  c.history.end();
                  c.change();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                onChange={(e) => {
                  if (e.target.valueAsNumber >= 0.01) c.update({ scale: e.target.valueAsNumber }, '缩放');
                }}
              />
            </label>
          </fieldset>
          <div className="block-meta">动作 · {a.motion?.name || '待机'}</div>
        </div>
      )}
      <History c={c} />
    </>
  );
}
