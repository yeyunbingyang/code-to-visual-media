import { newProject, createActor } from '../engine/core/project.ts';
import { defaults } from '../engine/core/production.ts';

// 合并独立表情文件，优先使用同名的表情轨。保留动作中的骨骼、IK 及其余区段。
function splitVmd(data) {
  if (data.length < 58 || !data.toString('ascii', 0, 26).startsWith('Vocaloid Motion Data'))
    throw Error('动作文件头无效');
  const pos = 54 + data.readUInt32LE(50) * 111;
  if (pos + 4 > data.length) throw Error('骨骼轨截断');
  const end = pos + 4 + data.readUInt32LE(pos) * 23;
  if (end > data.length) throw Error('表情轨截断');
  return { pos, end };
}
export function combineVmd(main, face) {
  const a = splitVmd(main),
    b = splitVmd(face);
  const names = new Set();
  const name = (data, i) => {
    const field = data.subarray(i, i + 15);
    const end = field.indexOf(0);
    return field.toString('hex', 0, end < 0 ? 15 : end);
  };
  for (let i = b.pos + 4; i < b.end; i += 23) names.add(name(face, i));
  const kept = [];
  for (let i = a.pos + 4; i < a.end; i += 23)
    if (!names.has(name(main, i))) kept.push(main.subarray(i, i + 23));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(kept.length + face.readUInt32LE(b.pos));
  return Buffer.concat([
    main.subarray(0, a.pos),
    size,
    ...kept,
    face.subarray(b.pos + 4, b.end),
    main.subarray(a.end),
  ]);
}

// 解析器限定在当前包，素材去重不合并场景实例。
export function bindScene(doc, lookup, merge, camera, warnings = []) {
  const p = newProject();
  p.title = String(doc.name || '导入工程').slice(0, 512);
  const a = doc.assets,
    ids = new Map();
  const resolve = (kind, file) => {
    const item = lookup(kind + ':' + file);
    if (!item) throw Error('缺少同包素材：' + kind);
    return item;
  };
  const motion = (m) => {
    const source = m.animation || m.morph;
    if (!source) return null;
    const first = resolve('motion', source);
    const vmd = m.morph && m.morph !== source ? merge(first, resolve('motion', m.morph)) : first.path;
    return { name: first.name, vmd };
  };
  function place(instance, m) {
    if (m.transform) {
      for (const key of ['position', 'rotation', 'scale'])
        if (m.transform[key] != null) instance[key] = m.transform[key];
    }
    instance.visible = m.visible !== false;
  }
  for (const m of a.models.filter((m) => !m.stage && !m.prop)) {
    if (ids.has(m.id)) throw Error('演员实例标识重复');
    const actor = createActor(resolve('actor', m.model).asset, p.actors);
    place(actor, m);
    actor.motion = motion(m);
    p.actors.push(actor);
    ids.set(m.id, actor.id);
  }
  p.objects = [];
  for (const m of a.models.filter((m) => m.stage || m.prop)) {
    const kind = m.stage ? 'stage' : 'prop';
    const { asset, name } = resolve(kind, m.model);
    const o = {
      kind,
      asset,
      name: name || asset.character,
      id: crypto.randomUUID(),
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: 1,
      visible: true,
      locked: false,
    };
    if (kind === 'stage' && p.objects.some((x) => x.kind === 'stage')) o.companionStage = true;
    place(o, m);
    if (m.attach) {
      const model = ids.get(m.attach.model);
      if (model) o.attach = { model, bone: m.attach.bone };
      else warnings.push('原挂接目标不存在，保留独立物件');
    }
    if (m.animation || m.morph) o.motion = motion(m);
    p.objects.push(o);
  }
  const film = (p.production = structuredClone(defaults));
  if (a.audio) {
    const { name, path } = resolve('music', a.audio);
    film.music = { name, path };
  }
  const initial = doc.settings?.camera;
  if (initial) {
    const { distance, target, alpha, beta, fov, roll } = initial;
    film.cameras['全景'] = {
      distance,
      target,
      alpha: alpha ?? Math.PI,
      beta: beta ?? Math.PI / 2,
      fov: fov ?? 0.59,
      roll,
    };
  }
  if (a.cameraAnimation) {
    const row = lookup('camera:' + a.cameraAnimation);
    if (row?.kind === 'camera') {
      const keys = camera(row);
      if (!Object.keys(keys).length) throw Error('缺少镜头关键帧');
      film.cameras['全景'] = Object.values(keys)[0];
      film.moves = { 全景: keys };
    } else warnings.push('源镜头没有镜头关键帧，保留静态机位');
  }
  if (initial?.follow && !film.moves?.['全景'] && p.actors.length) {
    film.follow = { 全景: { model: p.actors[0].id, bone: initial.follow, origin: [0, 0, 0] } };
  }
  return p;
}
