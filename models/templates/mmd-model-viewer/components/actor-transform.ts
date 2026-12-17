import type { Controller } from '../engine/core/controller';
import type { Actor, Triple } from '../engine/core/project';

type Mode = 'w' | 'e' | 'r';
type Handle = { axis: number; x: number; y: number };
type Drag = {
  id: number;
  actor: Actor;
  preview: Actor;
  handle?: Handle;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  units: number;
  alpha: number;
};

export function bindActorTransform(c: Controller, signal: AbortSignal, blocked: () => boolean) {
  const { stage } = c,
    { canvas, engine } = stage;
  const hud = document.createElement('div');
  hud.id = 'actorTransform';
  hud.style.cssText =
    'position:absolute;left:0;top:0;pointer-events:none;width:180px;height:180px;display:none';
  canvas.after(hud);
  signal.addEventListener('abort', () => hud.remove());
  let mode: Mode = 'w',
    active = '',
    drag: Drag | undefined;
  let handles: Handle[] = [],
    cx = 0,
    cy = 0,
    signature = '';
  const enabled = () =>
    c.canEdit &&
    !c.playing &&
    !c.menu &&
    !c.ask &&
    !c.pending &&
    !c.monitor &&
    !c.photography &&
    !blocked() &&
    !document.querySelector('dialog[open]');
  const editable = () =>
    enabled() && c.actor?.visible && !c.actor.locked && c.instance?.model.drawn && c.instance;
  function draw() {
    const instance = editable();
    const actor = drag?.preview ?? c.actor;
    if (!instance || !actor || actor.id !== active) {
      hud.style.display = 'none';
      handles = [];
      return;
    }
    const [x, y, z] = actor.position;
    const p = engine.worldToScreen({ x, y: y + instance.height * actor.scale * 0.32, z });
    if (!p) {
      hud.style.display = 'none';
      handles = [];
      return;
    }
    cx = p.x;
    cy = p.y;
    hud.style.display = 'block';
    hud.style.transform = `translate(${cx - 90}px,${cy - 90}px)`;
    const { alpha: a, beta: b } = engine.getCameraOrbit();
    const key = [a, b, mode].join('/');
    if (signature === key && handles.length) return;
    signature = key;
    hud.dataset.mode = mode;
    const axes = [
      [-Math.cos(a), Math.sin(a) * Math.cos(b)],
      [0, -Math.sin(b)],
      [Math.sin(a), Math.cos(a) * Math.cos(b)],
    ];
    // 正对镜头的轴没有足够投影长度，给它一个可拖动的斜向端点。
    handles = [];
    axes.forEach(([u, v], axis) => {
      if (Math.hypot(u, v) < 0.25) [u, v] = [-0.68, 0.73];
      const factor = 64 / Math.max(0.85, Math.hypot(u, v));
      let x = u * factor,
        y = v * factor;
      if (handles.some((h) => Math.hypot(h.x - x, h.y - y) < 30)) {
        x = 44;
        y = 46;
        if (handles.some((h) => Math.hypot(h.x - x, h.y - y) < 30)) x = -44;
      }
      handles.push({ axis, x, y });
    });
    const lines = handles
      .map(({ axis, x, y }) => {
        const color = ['#fa8276', '#85d499', '#80baff'][axis];
        return `<path d="M0 0 L${x} ${y}" stroke="${color}" stroke-width="2.5"/>
        <circle cx="${x}" cy="${y}" r="10" fill="#191a1e" stroke="${color}" stroke-width="2"/>
        <text x="${x}" y="${y + 4}" fill="${color}">${'XYZ'[axis]}</text>`;
      })
      .join('');
    const label = { w: '移动', e: '旋转', r: '缩放' }[mode];
    hud.innerHTML = `<svg width="180" height="180" viewBox="-90 -90 180 180" style="font:bold 12px sans-serif;text-anchor:middle;filter:drop-shadow(0 1px 2px #111)">
      ${mode === 'w' ? lines : mode === 'e' ? '<circle r="43" stroke="#dfc37f" fill="none" stroke-width="2"/>' : '<rect x="-32" y="-32" width="64" height="64" fill="none" stroke="#dfc37f" stroke-width="2"/>'}
      <rect x="-20" y="-10" width="40" height="20" rx="7" fill="#dfc37f"/><text y="4" fill="#191a1e">${label}</text></svg>`;
  }
  function finish(commit: boolean) {
    const d = drag;
    if (!d) return;
    drag = undefined;
    if (canvas.hasPointerCapture(d.id)) canvas.releasePointerCapture(d.id);
    const current = c.project.actors.find((a) => a.id === d.actor.id);
    const instance = stage.items.get(d.actor.id);
    if (commit && editable() && d.actor === c.actor && d.preview !== d.actor) {
      const { position, rotation, scale } = d.preview;
      c.update({ position, rotation, scale }, '调整演员变换');
    } else if (instance && current && d.preview !== d.actor) stage.place(instance, current);
  }
  canvas.addEventListener(
    'pointerdown',
    (ev) => {
      if (
        !enabled() ||
        drag ||
        ev.button !== 0 ||
        !ev.isPrimary ||
        ev.pointerType === 'touch' ||
        ev.altKey ||
        ev.ctrlKey ||
        ev.metaKey
      )
        return;
      const x = ev.offsetX,
        y = ev.offsetY;
      const radius = Math.hypot(x - cx, y - cy);
      const onHud = handles.length && active === c.selected && editable();
      const handle =
        onHud && mode === 'w' ? handles.find((h) => Math.hypot(x - cx - h.x, y - cy - h.y) < 14) : undefined;
      const grip =
        onHud &&
        (handle ||
          radius < 13 ||
          (mode === 'e' && Math.abs(radius - 43) < 7) ||
          (mode === 'r' && Math.abs(Math.max(Math.abs(x - cx), Math.abs(y - cy)) - 32) < 7));
      let actor = c.actor;
      if (!grip) {
        const hit = engine.pickMaterial(x, y);
        actor = c.project.actors.find(
          (a) => a.visible && hit && stage.items.get(a.id)?.key === hit.modelName,
        );
        if (!actor) {
          active = '';
          return;
        }
      }
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (actor && actor.id !== c.selected) {
        c.select(actor.id);
        mode = 'w';
      }
      active = c.selected;
      const instance = editable();
      if (!instance || !c.actor || c.history.inTransaction) return;
      stage.camera.cancel();
      const [px, py, pz] = c.actor.position;
      const p = engine.worldToScreen({ x: px, y: py + instance.height * c.actor.scale * 0.5, z: pz });
      if (!p) return;
      const units = (2 * p.depth * Math.tan(engine.getCameraFov() / 2)) / canvas.clientHeight;
      drag = {
        id: ev.pointerId,
        actor: c.actor,
        preview: c.actor,
        handle,
        startX: ev.clientX,
        startY: ev.clientY,
        dx: 0,
        dy: 0,
        units,
        alpha: engine.getCameraAlpha(),
      };
      canvas.setPointerCapture(ev.pointerId);
    },
    { signal, capture: true },
  );
  canvas.addEventListener(
    'pointermove',
    (ev) => {
      const d = drag;
      if (!d || d.id !== ev.pointerId) return;
      const instance = editable();
      if (!instance || c.actor !== d.actor) return finish(false);
      const speed = ev.shiftKey ? 0.1 : 1;
      d.dx += (ev.clientX - d.startX) * speed;
      d.dy += (ev.clientY - d.startY) * speed;
      d.startX = ev.clientX;
      d.startY = ev.clientY;
      const { dx, dy, units, alpha, handle, actor } = d;
      const next = { ...actor };
      if (mode === 'r') next.scale = Math.max(0.01, actor.scale * Math.exp((dx - dy) / 180));
      else if (mode === 'e')
        next.rotation = [actor.rotation[0], actor.rotation[1] + dx * 0.5, actor.rotation[2]];
      else {
        const pos: Triple = [...actor.position];
        if (handle) {
          const { x, y, axis } = handle;
          pos[axis] += ((dx * x + dy * y) * units) / Math.hypot(x, y);
        } else {
          pos[0] += (-dx * Math.cos(alpha) + dy * Math.sin(alpha)) * units;
          pos[2] += (dx * Math.sin(alpha) + dy * Math.cos(alpha)) * units;
        }
        next.position = pos;
      }
      // 只预览模型根变换，松手才经控制器写入工程和撤销栈。
      d.preview = next;
      stage.place(instance, next);
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    canvas.addEventListener(
      type,
      (ev) => {
        if (ev.pointerId === drag?.id) finish(type === 'pointerup');
      },
      { signal },
    );
  window.addEventListener('blur', () => finish(false), { signal });
  return {
    draw,
    get dragging() {
      return !!drag;
    },
    actorShortcut(ev: KeyboardEvent, copy: boolean) {
      const target = ev.target;
      if (drag || !enabled() || c.history.inTransaction) return;
      const fromViewport = (target === document.body || target === canvas) && active === c.selected && editable();
      const fromList =
        target instanceof HTMLButtonElement &&
        target.dataset.actorId === c.selected &&
        target.getAttribute('aria-pressed') === 'true';
      if (!fromViewport && !fromList) return;
      ev.preventDefault();
      if (ev.repeat) return;
      if (!copy) {
        active = '';
        c.removeActor();
        return;
      }
      const source = c.selected;
      void c.duplicateActor().then((id) => {
        if (!id || id !== c.selected || signal.aborted) return;
        if (fromViewport && active === source) active = id;
      });
    },
    key(k: string) {
      if (drag) {
        if (k === 'escape') finish(false);
        return true;
      }
      if (k === 'escape') active = '';
      if ((k !== 'w' && k !== 'e' && k !== 'r') || !editable()) return false;
      mode = k;
      active = c.selected;
      draw();
      return true;
    },
  };
}
