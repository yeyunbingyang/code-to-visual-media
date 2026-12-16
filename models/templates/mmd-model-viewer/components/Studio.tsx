'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Controller } from '../engine/core/controller';
import Materials from './Materials';
import Scene from './Scene';
import Library from './Library';
import ProjectMenu from './ProjectMenu';
import Timeline from './Timeline';
import { VoicePanel } from './Voice';
import { ProductionTools } from './Production';

const labels: Record<string, string> = {
  model: '角色库',
  scene: '场景',
  morph: '表情控制',
  motion: '动画',
  bone: '摆姿势',
  light: '影棚与灯光',
  display: '显示与结构',
};

export default function Studio() {
  const [shelf, openShelf] = useState<'all' | 'motion'>();
  const [library, setLibrary] = useState(false);
  const [c, set] = useState<Controller>();
  const [, render] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    async function init() {
      const { Controller } = await import('../engine/core/controller');
      const state = new Controller();
      if (abort.signal.aborted) return;
      state.change = () => render((n) => n + 1);
      set(state);
      try {
        const { bind } = await import('./bind');
        if (!abort.signal.aborted) await bind(state, abort.signal);
      } catch (err) {
        state.ready = false;
        document.getElementById('emptyOverlay')!.hidden = true;
        state.fail(navigator.gpu ? err : '当前浏览器未提供 WebGPU。请检查硬件加速，或使用兼容展厅。');
      }
    }
    void init();
    return () => abort.abort();
  }, []);
  if (!c) return null;
  const tabs = ['model', 'scene'].includes(c.panel)
    ? ['model', 'scene']
    : ['motion', 'bone'].includes(c.panel)
      ? ['motion', 'bone']
      : [c.panel];
  return (
    <>
      {c.ready && <Timeline c={c} />}
      {c.ready && createPortal(<VoicePanel c={c} />, document.getElementById('view-morph')!)}
      {c.ready && <ProductionTools c={c} />}
      {shelf && <Materials c={c} close={() => openShelf(undefined)} initial={shelf} />}
      {c.ready &&
        createPortal(
          <button className="btn soft-gold" onClick={() => openShelf('all')}>
            素材中心
          </button>,
          document.getElementById('view-model')!
        )}
      {c.ready &&
        createPortal(
          <button className="btn soft-gold" onClick={() => openShelf('motion')}>
            管理动作
          </button>,
          document.querySelector('#view-motion .motion-group-head')!
        )}
      {library && <Library c={c} close={() => setLibrary(false)} />}
      {c.ready &&
        tabs.includes('model') &&
        createPortal(
          <button className="panel-tab-btn" onClick={() => setLibrary(true)}>
            在线模型库
          </button>,
          document.getElementById('panelHeaderTabs')!
        )}
      {createPortal(
        tabs.map((key) => (
          <button
            key={key}
            className="panel-tab-btn"
            aria-selected={key === c.panel}
            onClick={() => c.openPanel(key)}
          >
            {labels[key]}
            {key === 'scene' && c.project.actors.length > 1 ? ' ' + c.project.actors.length : ''}
          </button>
        )),
        document.getElementById('panelHeaderTabs')!
      )}
      {createPortal(
        <section className="panel-view" id="view-scene" hidden={c.panel !== 'scene'}>
          <button className="btn soft-gold" onClick={() => openShelf('all')}>
            素材中心
          </button>
          <Scene c={c} />
        </section>,
        document.querySelector('.panel-body')!
      )}
      {createPortal(
        <button className="btn add-actor" disabled={!c.canEdit} onClick={() => c.openPanel('scene')}>
          ＋ 加入场景
        </button>,
        document.getElementById('view-model')!
      )}
      {createPortal(
        <>
          {c.menu && <ProjectMenu c={c} />}
          {c.error && !c.ready ? (
            <div className="gpu-fault empty-card" role="alert">
              <h2>主视口无法运行</h2>
              <p>{c.error}</p>
              <div className="btn-row">
                <button className="btn" onClick={() => location.reload()}>
                  重新加载
                </button>
                <a className="btn soft-gold" href="/?classic">
                  进入兼容展厅
                </a>
              </div>
            </div>
          ) : (
            (c.error || c.busy || (!c.menu && c.note.startsWith('发现'))) && (
              <button
                className="studio-toast btn"
                role="status"
                onClick={() => {
                  if (c.note.startsWith('发现')) c.menu = true;
                  c.error = '';
                  c.note = '';
                  c.change();
                }}
              >
                {c.error || (c.busy ? '正在同步场景…' : c.note)}
              </button>
            )
          )}
        </>,
        document.getElementById('appShell')!
      )}
    </>
  );
}
