import { VMDLoader, VMDWriter } from 'reze-engine';
import type { Controller } from '../core/controller';
import { request } from '../core/controller';
import { type Asset, type Actor, type Motion, type Project, newProject, createActor } from '../core/project';
import { cameraNames, defaults, globalLight, type Shot, type Production, type Media } from '../core/production';
import { pose } from './studio';
import { modelUrl } from './stage';

export function readCamera(data: ArrayBuffer) {
  const frames = VMDLoader.loadCameraFromBuffer(data);
  if (!frames.length || frames.length > 36001) throw Error('需要包含镜头轨的 VMD，最多 36001 个键');
  const keys: Record<number, Shot> = {};
  for (const f of frames) {
    const { target: t, rotation: r } = f;
    const interpolation = f.interpolation && Array.from(f.interpolation);
    if (
      f.frame > 36000 ||
      ![t.x, t.y, t.z, r.x, r.y, r.z].every((x) => Number.isFinite(x) && Math.abs(x) <= 100000) ||
      !(f.distance <= -0.001 && f.distance >= -100000) ||
      !(f.fov > 0 && f.fov < 180) ||
      interpolation?.some((x) => x > 127)
    )
      throw Error('镜头超出范围，请使用 20 分钟内、负距离、有效视场角的 VMD');
    keys[f.frame] = {
      target: [t.x, t.y, t.z],
      alpha: Math.PI - r.y,
      beta: r.x + Math.PI / 2,
      roll: r.z,
      distance: -f.distance,
      fov: (f.fov * Math.PI) / 180,
      interpolation,
    };
  }
  return keys;
}
export async function cameraTrack(c: Controller) {
  const p = c.film;
  const names = Object.keys(p.cameras);
  if (!names.length) return;
  const follows = Object.keys(p.follow ?? {}).length > 0;
  const moving = Object.values(p.moves ?? {}).some((t) => Object.keys(t).length > 1);
  const write = (frames: Parameters<VMDWriter['writeCamera']>[0]) => new VMDWriter().writeCamera(frames);
  // 单条独立镜头原样保留稀疏曲线。多机合成和骨骼跟随按 MMD 帧率烘焙。
  if (!follows && names.length === 1 && moving) {
    return write(
      Object.entries(p.moves![names[0]]).map(([f, s]) => ({
        ...pose(s),
        frame: +f,
        fov: (s.fov * 180) / Math.PI,
        interpolation: s.interpolation ? Uint8Array.from(s.interpolation) : undefined,
      }))
    );
  }
  const times = new Set([0]);
  let end = p.seconds * 30;
  for (const f of Object.keys(p.switches).map(Number)) {
    times.add(Math.max(0, f - 1));
    times.add(f);
    end = Math.max(end, f);
  }
  if (follows || moving) {
    for (const t of Object.values(p.moves ?? {})) for (const f in t) end = Math.max(end, +f);
    if (end > 36000) throw Error('合成镜头超过 20 分钟');
    for (let n = 0; n <= end; n++) times.add(n);
  }
  const frames = [];
  if (follows) {
    if (!c.canEdit || c.missing.size) throw Error('请先补齐跟随目标');
    c.exporting = true;
    c.playing = false;
    c.cancelOutput = new AbortController();
    c.stage.replay.invalidate();
    c.refreshTime();
  }
  try {
    for (const frame of [...times].sort((a, b) => a - b)) {
      if (follows) {
        if (frame % 20 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
        c.cancelOutput!.signal.throwIfAborted();
        c.stage.evaluate(frame / 30, c.loop, false);
      }
      const s = c.stage.studio.sample(frame / 30)!;
      frames.push({ ...s, frame, fov: (s.fov * 180) / Math.PI });
    }
    return write(frames);
  } finally {
    if (follows) {
      c.exporting = false;
      c.cancelOutput = undefined;
      c.stage.replay.invalidate();
      c.refreshTime();
    }
  }
}
export async function pack(c: Controller) {
  const title = c.project.title;
  if ((!c.stage.items.size && !c.stage.objects.size) || c.missing.size)
    throw Error('请先补齐场景素材、动作及贴图');
  const paths = [
    ...c.project.actors.map((a) => c.stage.items.get(a.id)!.texturePaths),
    ...(c.project.objects ?? []).map((o) => c.stage.objects.get(o.id)!.texturePaths),
  ];
  const track = await cameraTrack(c);
  let raw = '';
  if (track) for (const b of new Uint8Array(track)) raw += String.fromCharCode(b);
  const response = await fetch('/api/exchange/export', {
    method: 'POST',
    body: JSON.stringify({ project: c.project, paths, camera: raw ? btoa(raw) : undefined }),
  });
  if (!response.ok) throw Error((await response.json()).error);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await response.blob());
  link.download = title + '.reze.zip';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
type Settings = {
  camera?: Shot;
  view?: { exposure?: number };
  physics?: { enabled?: boolean };
  ground?: { gridEnabled?: boolean };
  sun?: { shadow?: boolean };
  bloom?: { enabled: boolean; intensity: number };
  dof?: { enabled: boolean; aperture: number };
};
type Standard = {
  title: string;
  objects: Project['objects'];
  models: {
    id: string;
    asset: Asset;
    motion: Motion | null;
    transform?: Pick<Actor, 'position' | 'rotation' | 'scale'>;
  }[];
  settings: Settings;
  camera?: string;
  music?: Media;
  hdr?: Media;
};
function adapt(project: Project, settings: Settings, media?: Standard) {
  const p: Production = {
    ...defaults,
    cameras: {},
    switches: {},
    music: media?.music ?? project.production?.music,
    hdr: media?.hdr ?? project.production?.hdr,
    exposure: settings.view?.exposure ?? defaults.exposure,
    bloom: settings.bloom?.enabled ? settings.bloom.intensity : 0,
    aperture: settings.dof?.enabled ? settings.dof.aperture : 0,
  };
  if (settings.camera) {
    const { distance, alpha, beta, target, fov, roll } = settings.camera;
    p.cameras['全景'] = {
      distance,
      target,
      alpha: alpha ?? Math.PI,
      beta: beta ?? Math.PI / 2,
      fov: fov ?? 0.59,
      roll,
    };
  }
  project.production = p;
  project.physics = settings.physics?.enabled ?? false;
  project.light.gridVisible = settings.ground?.gridEnabled ?? false;
  project.light.shadowEnabled = settings.sun?.shadow ?? true;
  return p;
}
export async function unpack(c: Controller, file: File) {
  const original = c.project;
  const result = await request<{
    standard?: Standard;
    project?: Project;
    legacy?: { name: string; settings: Settings; camera?: Shot };
  }>('/api/exchange/import', file);
  let project = result.project;
  let note = '已从迁移包恢复原工程，保存后生成独立副本';
  if (result.legacy) {
    const l = result.legacy;
    project = structuredClone(original);
    adapt(project, { ...l.settings, camera: l.camera });
    project.id = crypto.randomUUID();
    project.title = l.name || '旧配置';
    note = '旧配置仅应用机位和基础影棚。请重新关联模型、动作及音乐';
  }
  if (result.standard) {
    const s = result.standard;
    project = newProject();
    project.title = s.title || '导入场景';
    project.objects = s.objects;
    for (const item of s.models) {
      const a = createActor(item.asset, project.actors);
      a.id = item.id;
      if (item.transform) {
        a.position = item.transform.position;
        a.rotation = item.transform.rotation;
        a.scale = item.transform.scale;
      }
      a.motion = item.motion;
      project.actors.push(a);
    }
    const film = adapt(project, s.settings, s);
    if (s.camera) {
      const keys = readCamera(await (await fetch(modelUrl(s.camera))).arrayBuffer());
      const entries = Object.entries(keys);
      const ids = entries.map(([, v]) => JSON.stringify({ ...v, interpolation: undefined }));
      const unique = [...new Set(ids)];
      // 仅相邻帧的突变可还原为固定机位切点。两键推拉也必须保留为连续镜头。
      const fixed =
        unique.length <= 3 &&
        entries.every(([f], i) => !i || ids[i] === ids[i - 1] || +f === +entries[i - 1][0] + 1);
      film.cameras = {};
      if (fixed) {
        entries.forEach(([f, s], i) => {
          const name = cameraNames[unique.indexOf(ids[i])];
          film.cameras[name] = s;
          if (!i || ids[i] !== ids[i - 1]) film.switches[+f] = name;
        });
      } else {
        film.cameras['全景'] = entries[0][1];
        film.moves = { 全景: keys };
      }
    }
    note = '标准场景已导入。已读取舞台、道具与合成镜头，自定义材质和特效需重设';
  }
  if (!project) throw Error('缺少可打开的工程');
  if (project.production) project.production = globalLight(project.production);
  // 先让服务端验证，另存为新的工程。任何失败均保留原窗口的工程。
  const saved = await request<{ revision: string }>(
    '/api/projects',
    JSON.stringify({ project, revision: null, session: crypto.randomUUID() })
  );
  await c.refresh();
  const row = c.rows.find((r) => r.kind === 'projects' && r.id === project!.id);
  if (c.project !== original || !c.canEdit || c.pending) {
    c.note = '已保存导入副本，当前工程已变化，请在工程菜单中打开副本';
    c.change();
    return;
  }
  if (row && saved.revision) await c.open(row);
  if (c.project.id === project.id) {
    c.note = note;
    c.menu = true;
    c.change();
  }
}
