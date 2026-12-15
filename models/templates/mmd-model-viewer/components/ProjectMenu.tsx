import { useEffect, useRef } from 'react';
import type { Controller } from '../engine/core/controller';
import { History } from './Scene';
import { Exchange } from './Production';

export default function ProjectMenu({ c }: { c: Controller }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (
        !box.current?.contains(event.target as Node) &&
        !(event.target as Element).closest('#utilInfoBtn')
      ) {
        c.menu = false;
        c.change();
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [c]);
  return (
    <aside ref={box} className="project-menu" aria-label="工程管理">
      <div className="block-head">
        <b className="block-title">
          {c.project.title}
          {c.dirty ? ' *' : ''}
        </b>
        <button
          className="panel-close-btn"
          aria-label="关闭工程菜单"
          onClick={() => {
            c.menu = false;
            c.change();
          }}
        >
          ×
        </button>
      </div>
      <div className="btn-row">
        <button className="btn" disabled={!c.canEdit} onClick={() => void c.open()}>
          新建
        </button>
        <button className="btn soft-gold" disabled={!c.canEdit} onClick={() => void c.save()}>
          保存
        </button>
        <button className="btn" disabled={!c.canEdit} onClick={() => void c.save(true)}>
          另存为
        </button>
      </div>
      <History c={c} />
      <Exchange c={c} />
      <small role="status">{c.note || 'Ctrl+S 保存工程'}</small>
      <b className="block-title">打开工程与恢复副本</b>
      <div className="recent-projects">
        {!c.rows.length && <small>还没有本地工程</small>}
        {c.rows.map((row) => (
          <button
            key={row.kind + row.id}
            disabled={!c.canEdit || row.invalid}
            className="project-row"
            onClick={() => void c.open(row)}
          >
            <span>{row.title}</span>
            <small>
              {{ projects: '工程', autosave: '自动恢复', backup: '上次备份' }[row.kind]} ·{' '}
              {new Date(row.time).toLocaleString('zh-CN')}
            </small>
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button className="btn" onClick={() => c.openPanel('display')}>
          显示与结构
        </button>
        <a className="btn" href="/?classic" target="_blank" rel="noreferrer">
          兼容展厅
        </a>
      </div>
      <footer>
        <a href="https://github.com/AmyangXYZ/reze-design" target="_blank" rel="noreferrer">
          Based on Reze Design by AmyangXYZ
        </a>
        <br />
        非官方修改版，不由 AmyangXYZ 维护。
        <br />
        <a href="/reze-design-LICENSE.txt" target="_blank">
          AGPL-3.0+
        </a>{' '}
        ·{' '}
        <a href="/reze-design-NOTICE.txt" target="_blank">
          附加声明
        </a>{' '}
        ·{' '}
        <a href="/reze-engine-LICENSE.txt" target="_blank">
          引擎 MIT
        </a>
        <br />
        对应源码位于本地 mmd-model-viewer 目录。
      </footer>
    </aside>
  );
}
