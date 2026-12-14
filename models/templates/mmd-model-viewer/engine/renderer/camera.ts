import { Engine, Vec3 } from 'reze-engine';
import type { Instance } from './stage';

export class Camera {
  private engine: Engine;
  private canvas: HTMLCanvasElement;
  private points: { x: number; y: number; id: string }[] = [];
  private transition?: (now: number) => boolean;
  center = new Vec3(0, 9, 0);
  height = 18;
  constructor(engine: Engine, canvas: HTMLCanvasElement) {
    this.engine = engine;
    this.canvas = canvas;
    canvas.onclick = (event) => {
      const x = (event.offsetX * canvas.width) / canvas.clientWidth;
      const y = (event.offsetY * canvas.height) / canvas.clientHeight;
      const hit = this.points.toReversed().find((p) => Math.hypot(p.x - x, p.y - y) < 18);
      if (hit) this.view(hit.id);
    };
    engine.setCameraFov((34 * Math.PI) / 180);
  }
  frame(items: Instance[]) {
    const visible = items.filter((i) => i.model.visible);
    if (!visible.length) return;
    const heights = visible.map((i) => i.height * i.model.scale);
    const xs = visible.map((i) => i.model.position.x - i.offset.x * i.model.scale);
    const ys = visible.map((i, n) => i.model.position.y + heights[n] / 2);
    const zs = visible.map((i) => i.model.position.z - i.offset.z * i.model.scale);
    const mid = (a: number[]) => (Math.min(...a) + Math.max(...a)) / 2;
    this.center = new Vec3(mid(xs), mid(ys), mid(zs));
    this.height = Math.max(
      ...heights,
      ((Math.max(...xs) - Math.min(...xs) + Math.max(...heights) * 0.7) / (innerWidth / innerHeight)) * 1.12
    );
    this.view('front', true);
  }
  cancel = () => {
    this.transition = undefined;
  };
  view(key: string, immediate = false) {
    const e = this.engine,
      from = e.getCameraOrbit(),
      start = performance.now();
    const alpha =
      ({ '+x': Math.PI / 2, '-x': -Math.PI / 2, '-z': 0 } as Record<string, number>)[key] ?? Math.PI;
    const beta =
      key === 'top' || key === '+y'
        ? 0.001
        : key === '-y'
          ? Math.PI - 0.001
          : key === 'ground'
            ? 1.7
            : Math.PI / 2;
    const distance = this.height * (key === 'ground' ? 2.622 : 2.8);
    const delta = alpha - from.alpha;
    const apply = (now: number) => {
      const k = 1 - Math.pow(1 - Math.min(1, (now - start) / 380), 3);
      const mix = (a: number, b: number) => a + (b - a) * k;
      e.setCameraAlpha(from.alpha + k * Math.atan2(Math.sin(delta), Math.cos(delta)));
      e.setCameraBeta(mix(from.beta, beta));
      e.setCameraDistance(mix(from.distance, distance));
      const t = from.target,
        c = this.center;
      e.setCameraTarget(new Vec3(mix(t.x, c.x), mix(t.y, c.y), mix(t.z, c.z)));
      return k >= 1;
    };
    this.cancel();
    if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) apply(start + 400);
    else this.transition = apply;
    document
      .querySelectorAll<HTMLElement>('[data-view]')
      .forEach((btn) => btn.classList.toggle('active', btn.dataset.view === key));
  }
  update() {
    if (this.transition?.(performance.now())) this.cancel();
    const { alpha: a, beta: b } = this.engine.getCameraOrbit();
    const w = this.canvas.width,
      h = this.canvas.height;
    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    const axes = [
      [-Math.cos(a), -Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)],
      [0, Math.sin(b), Math.cos(b)],
      [-Math.sin(a), Math.cos(a) * Math.cos(b), -Math.cos(a) * Math.sin(b)],
    ];
    this.points = axes
      .flatMap(([x, y, z], i) =>
        [1, -1].map((sign) => ({
          x: w / 2 + w * 0.34 * x * sign,
          y: h / 2 - w * 0.34 * y * sign,
          z: z * sign,
          i,
          sign,
          id: (sign > 0 ? '+' : '-') + 'xyz'[i],
        }))
      )
      .sort((p, q) => p.z - q.z)
      .map((p) => {
        const color = ['#e65c5c', '#64c27b', '#5b9be6'][p.i];
        if (p.sign > 0) {
          ctx.beginPath();
          ctx.moveTo(w / 2, h / 2);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.sign > 0 ? 11.5 : 7.5, 0, 2 * Math.PI);
        ctx.fillStyle = p.sign > 0 ? color : 'rgba(130,136,150,.35)';
        ctx.fill();
        if (p.sign > 0) {
          ctx.fillStyle = '#121316';
          ctx.font = '700 12px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText('XYZ'[p.i], p.x, p.y + 4);
        }
        return p;
      });
  }
}
