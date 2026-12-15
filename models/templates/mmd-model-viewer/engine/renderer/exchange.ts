import { VMDLoader, VMDWriter } from 'reze-engine';
import type { Controller } from '../core/controller';
import { request } from '../core/controller';
import { type Asset, type Actor, type Motion, type Project, newProject, createActor } from '../core/project';
import { cameraNames, defaults, shotAt, type Shot, type Production, type Media } from '../core/production';
import { pose } from './studio';
import { modelUrl } from './stage';

function cameraTrack(p: Production) {
  if (!Object.keys(p.cameras).length) return;
  const times = new Set([0]);
  for (const k of Object.keys(p.switches).map(Number)) {
    times.add(Math.max(0, k - 1));
    times.add(k);
  }
  const frames = [...times]
    .sort((a, b) => a - b)
    .map((frame) => {
      const s = pose(p.cameras[shotAt(p, frame / 30)]);
      return { ...s, frame, fov: (s.fov * 180) / Math.PI };
    });
  const bytes = new Uint8Array(new VMDWriter().writeCamera(frames));
  let raw = '';
  for (const b of bytes) raw += String.fromCharCode(b);
  return btoa(raw);
}
export async function pack(c: Controller) {
  const title = c.project.title;
  if (!c.project.actors.length || c.missing.size) throw Error('请先补齐演员、动作及贴图');
  const paths = c.project.actors.map((a) => c.stage.items.get(a.id)!.texturePaths);
  const response = await fetch('/api/exchange/export', {
    method: 'POST',
    body: JSON.stringify({ project: c.project, paths, camera: cameraTrack(c.film) }),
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
  models: {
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
    for (const item of s.models) {
      const a = createActor(item.asset, project.actors);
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
      const frames = VMDLoader.loadCameraFromBuffer(await (await fetch(modelUrl(s.camera))).arrayBuffer());
      const byShot = new Map<string, string>();
      for (const f of frames) {
        const { target: t, rotation: r } = f;
        const shot: Shot = {
          target: [t.x, t.y, t.z],
          alpha: Math.PI - r.y,
          beta: r.x + Math.PI / 2,
          roll: r.z,
          distance: -f.distance,
          fov: (f.fov * Math.PI) / 180,
        };
        const id = JSON.stringify(shot);
        if (!byShot.has(id)) byShot.set(id, cameraNames[byShot.size]);
        if (byShot.size > 3) break;
        const name = byShot.get(id)!;
        film.cameras[name] = shot;
        if (!Object.keys(film.switches).length || shotAt(film, f.frame / 30) !== name)
          film.switches[f.frame] = name;
      }
      if (byShot.size > 3) {
        film.switches = {};
        film.cameras = s.settings.camera ? { 全景: s.settings.camera } : {};
      }
    }
    note = '标准场景已导入。仅还原基础动作、影棚和最多三个固定机位，连续运镜、自定义材质和特效需重设';
  }
  if (!project) throw Error('缺少可打开的工程');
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
