import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { zipSync, unzipSync } from 'fflate';
import { combineVmd } from './bindings.mjs';
import { validate, resolveAsset, openStore } from './store.mjs';
import { saveMedia } from './production.mjs';

const digest = (b) => createHash('sha256').update(b).digest('hex');
const supported = /\.(pmx|vmd|png|bmp|jpe?g|webp|gif|tga|sph|spa|dds|hdr|mp3|ogg|wav|flac|m4a|aac)$/i;
const prefix = '_local/';
function safe(name) {
  if (
    typeof name !== 'string' ||
    !name ||
    name.length > 500 ||
    /[\\:<>"|?*\x00-\x1f]/.test(name) ||
    name.split('/').some((s) => !s || /[ .]$/.test(s) || /^(con|aux|nul|prn|com\d|lpt\d)(\.|$)/i.test(s))
  )
    throw Error('工程包内素材路径无效');
  return name;
}
export function localCatalog(home) {
  const root = path.join(home, 'assets');
  return fs
    .readdirSync(root)
    .filter((n) => /^bundle-[a-f0-9-]{36}$/.test(n))
    .flatMap((n) => {
      try {
        return JSON.parse(fs.readFileSync(resolveAsset(root, n + '/index.json'), 'utf8')).map((a) => {
          try {
            return { ...a, hash: digest(fs.readFileSync(resolveAsset(root, a.pmx.slice(prefix.length)))) };
          } catch {
            return { ...a, hash: '' };
          }
        });
      } catch {
        return [];
      }
    });
}
export function exportScene(home, library, { project, paths, camera }) {
  const p = validate(project),
    film = p.production;
  const all = [...p.actors, ...(p.objects ?? [])];
  if (paths.length !== all.length) throw Error('场景与贴图清单不匹配');
  const files = Object.create(null),
    lookup = Object.create(null);
  let bytes = 0;
  const add = (name, dest, texture = false) => {
    safe(name);
    safe(dest);
    if (!supported.test(name)) throw Error('不支持的素材类型');
    if (lookup[name] && (!texture || lookup[name] === dest)) return lookup[name];
    const local = name.startsWith(prefix);
    const file = resolveAsset(
      local ? path.join(home, 'assets') : library,
      local ? name.slice(prefix.length) : name
    );
    bytes += fs.statSync(file).size;
    if (bytes > 360 * 1024 * 1024) throw Error('迁移资源超过 360 MB，请拆分工程');
    files[dest] = fs.readFileSync(file);
    lookup[name] = dest;
    return dest;
  };
  const models = all.map((a, i) => {
    const name = a.asset.pmx;
    const root = path.posix.dirname(name) + '/';
    const model = add(name, 'models/' + i + '/' + path.posix.basename(name));
    if (digest(files[model]) !== a.asset.hash) throw Error('模型内容已改变，请先重新关联');
    for (const texture of paths[i]) {
      if (!texture.startsWith(root)) throw Error('模型引用了目录外贴图，请整理到模型目录');
      add(texture, path.posix.dirname(model) + '/' + texture.slice(root.length), true);
    }
    const motions = a.cuts?.map((c) => c.motion) ?? (a.motion ? [a.motion] : []);
    const clips = motions.map((m, n) => add(m.vmd, 'motions/' + i + '-' + n + '.vmd'));
    return {
      id: a.id,
      ...(a.kind ? { [a.kind]: true, attach: a.attach } : {}),
      model,
      animation: clips[0] ?? null,
      transform: { position: a.position, rotation: a.rotation, scale: a.scale },
    };
  });
  const cameraAnimation = camera ? 'camera.vmd' : null;
  if (cameraAnimation) files[cameraAnimation] = Buffer.from(camera, 'base64');
  const media = (m) => (m ? add(m.path, 'media/' + path.posix.basename(m.path)) : null);
  const assets = { models, cameraAnimation, audio: media(film?.music), hdri: media(film?.hdr) };
  const doc = {
    version: 2,
    engine: '0.78.0',
    name: p.title,
    assets,
    settings: {
      camera: (film?.switches[0]
        ? film.cameras[film.switches[0]]
        : Object.values(film?.cameras ?? {})[0]) ?? {
        target: [0, 10, 0],
        distance: 55,
        alpha: Math.PI,
        beta: Math.PI / 2,
        fov: 0.59,
      },
      background: { color: '#1d1e22', effects: [] },
      world: { color: '#e6ecf5', strength: 0.56 },
      sun: {
        color: '#fffdf8',
        strength: p.light.keyIntensity * 0.52,
        azimuth: 205,
        elevation: 42,
        softness: 0.15,
        shadow: p.light.shadowEnabled,
      },
      physics: { enabled: p.physics },
      view: { transform: 'soft', exposure: film?.exposure ?? -1.3 },
      grade: { preset: 'Neutral', intensity: 1 },
      ground: {
        enabled: p.light.shadowEnabled,
        color: '#292a30',
        size: 70,
        opacity: 0.78,
        grid: '#858998',
        gridEnabled: p.light.gridVisible,
        fade: { start: 0.2, end: 1 },
      },
      bloom: {
        enabled: !!film?.bloom,
        intensity: film?.bloom ?? 0,
        threshold: 0.7,
        scatter: 0.8,
        color: '#ffffff',
      },
      dof: { enabled: !!film?.aperture, aperture: film?.aperture || 1 },
      audio: { volume: 1 },
    },
  };
  files['scene.json'] = Buffer.from(JSON.stringify(doc));
  const hashes = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, digest(v)]));
  files['mmd-studio.json'] = Buffer.from(JSON.stringify({ project: p, lookup, hashes }));
  return zipSync(files, { level: 0 });
}

export function importScene(home, input) {
  if (input[0] !== 80 || input[1] !== 75) {
    const legacy = JSON.parse(input.toString().replace(/^\uFEFF/, ''));
    if (legacy.kind !== 'reze-design/scene-config' || legacy.version > 2) throw Error('无法识别旧场景配置');
    return { legacy };
  }
  return storeScene(home, input, readFiles(input));
}
export function readFiles(input) {
  let total = 0,
    entries = 0,
    packed = 0;
  const seen = new Set();
  const files = unzipSync(input, {
    filter: (f) => {
      if (
        ++entries > 4096 ||
        (total += f.originalSize) > 400 * 1024 * 1024 ||
        (packed += f.size) > input.length
      )
        throw Error('工程包过大');
      if (!f.compression && f.size !== f.originalSize) throw Error('工程包条目长度异常');
      if (/\.json$/i.test(f.name) && f.originalSize > 32 * 1024 * 1024) throw Error('场景描述超过 32 MB');
      if (f.name.endsWith('/')) return false;
      const name = safe(f.name).toLowerCase();
      if (seen.has(name)) throw Error('包内文件名重复');
      seen.add(name);
      return supported.test(name) || ['scene.json', 'mmd-studio.json'].includes(name);
    },
  });
  return files;
}
export function storeScene(home, input, files, onlineCharacter = '', publish = true) {
  const read = (name) => {
    const file = files[safe(name)];
    if (!(file instanceof Uint8Array)) throw Error('工程包缺少 ' + name);
    return Buffer.from(file.buffer, file.byteOffset, file.byteLength);
  };
  const doc = JSON.parse(read('scene.json').toString());
  if (![1, 2].includes(doc.version) || !Array.isArray(doc.assets?.models)) throw Error('不支持的场景版本');
  const extension = files['mmd-studio.json'] && JSON.parse(read('mmd-studio.json').toString());
  // 同一原包复用已完整落盘的素材，每次仍生成独立工程。
  const id = 'bundle-' + digest(input).slice(0, 36),
    base = prefix + id + '/data/';
  const asset = (name) => {
    read(name);
    return base + name;
  };
  const catalog = [];
  const motion = (name) => {
    if (!/\.vmd$/i.test(name)) throw Error('动作或镜头文件需要 VMD 格式');
    return asset(name);
  };
  const model = (name, character, version, actor = true) => {
    if (!/\.pmx$/i.test(name)) throw Error('当前支持直接打包的 PMX 角色，请先展开嵌套模型包');
    const a = { pmx: asset(name), hash: digest(read(name)), character, version };
    if (actor && !catalog.some((x) => x.pmx === a.pmx)) catalog.push(a);
    return a;
  };
  let result;
  if (extension) {
    const { project, lookup, hashes } = extension;
    validate(project);
    const mapped = (name) => {
      const key = lookup[name];
      if (hashes[key] !== digest(read(key))) throw Error('素材校验失败 ' + key);
      return key;
    };
    for (const key of Object.keys(hashes))
      if (digest(read(key)) !== hashes[key]) throw Error('迁移包校验失败 ' + key);
    for (const a of project.actors) {
      a.asset = model(mapped(a.asset.pmx), a.asset.character, a.asset.version);
      if (a.motion) a.motion.vmd = motion(mapped(a.motion.vmd));
      for (const cut of a.cuts ?? []) cut.motion.vmd = motion(mapped(cut.motion.vmd));
    }
    for (const o of project.objects ?? []) {
      o.asset = model(mapped(o.asset.pmx), o.asset.character, o.asset.version, false);
      if (o.motion) o.motion.vmd = motion(mapped(o.motion.vmd));
    }
    for (const field of ['hdr', 'music']) {
      const m = project.production?.[field];
      if (m) {
        const file = mapped(m.path);
        project.production[field] = {
          ...saveMedia(home, path.posix.basename(file), read(file)),
          name: m.name,
        };
      }
    }
    result = { project: validate({ ...project, id: randomUUID() }) };
  } else {
    const { assets, settings } = doc;
    const boundMotion = (m) => {
      const source = m.animation || m.morph;
      if (!source) return undefined;
      const vmd =
        m.morph && m.morph !== source
          ? openStore(home).importMotion(combineVmd(read(source), read(m.morph))).vmd
          : motion(source);
      return { name: path.posix.basename(source), vmd };
    };
    const cast = assets.models.filter((m) => !m.stage && !m.prop);
    const models = cast.map((m, i) => {
      const name =
        path.posix
          .basename(m.model)
          .replace(/\.pmx$/i, '')
          .slice(0, 64) || '演员' + i;
      return {
        id: randomUUID(),
        asset: model(
          m.model,
          onlineCharacter || name,
          onlineCharacter
            ? name
                .slice(name.indexOf(onlineCharacter) + onlineCharacter.length)
                .replace(/^[·_ -]+/, '')
                .trim() || '活动版'
            : '导入版'
        ),
        transform: m.transform,
        motion: boundMotion(m) ?? null,
      };
    });
    let hasStage = false;
    const objects = assets.models
      .filter((m) => m.stage || m.prop)
      .map((m) => {
        const name =
          path.posix
            .basename(m.model)
            .replace(/\.pmx$/i, '')
            .slice(0, 64) || '物件';
        const companion = m.stage && hasStage;
        if (m.stage) hasStage = true;
        const parent = m.attach && models[cast.findIndex((a) => a.id === m.attach.model)];
        if (m.attach && !parent) throw Error('道具未找到挂接演员');
        return {
          id: randomUUID(),
          name,
          kind: m.stage ? 'stage' : 'prop',
          ...(companion ? { companionStage: true } : {}),
          asset: model(m.model, name, '导入版', false),
          position: m.transform?.position ?? [0, 0, 0],
          rotation: m.transform?.rotation ?? [0, 0, 0],
          scale: m.transform?.scale ?? 1,
          visible: true,
          locked: false,
          motion: boundMotion(m),
          attach: parent ? { model: parent.id, bone: m.attach.bone } : undefined,
        };
      });
    if (!models.length && !objects.length) throw Error('包内没有 PMX 角色或舞台');
    const media = (n) => (n ? saveMedia(home, path.posix.basename(n), read(n)) : undefined);
    result = {
      standard: {
        title: doc.name,
        objects,
        models,
        settings: settings ?? {},
        camera: assets.cameraAnimation ? motion(assets.cameraAnimation) : undefined,
        music: media(assets.audio),
        hdr: media(assets.hdri),
      },
    };
  }
  const dest = path.join(home, 'assets', id);
  const index = JSON.stringify(publish ? catalog : []);
  if (fs.existsSync(dest)) {
    if (fs.readFileSync(resolveAsset(dest, 'index.json'), 'utf8') !== index)
      throw Error('本地迁移素材清单已改变');
    for (const [name, bytes] of Object.entries(files)) {
      if (
        supported.test(name) &&
        digest(fs.readFileSync(resolveAsset(dest, 'data/' + name))) !== digest(bytes)
      )
        throw Error('本地素材已改变 ' + name);
    }
    return result;
  }
  const temp = path.join(home, 'assets', 'loading-' + randomUUID());
  fs.mkdirSync(temp);
  try {
    for (const [name, bytes] of Object.entries(files)) {
      if (!supported.test(name)) continue;
      const target = path.join(temp, 'data', safe(name));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, bytes, { flag: 'wx' });
    }
    fs.writeFileSync(path.join(temp, 'index.json'), index, { flag: 'wx' });
    fs.renameSync(temp, dest);
    return result;
  } catch (e) {
    fs.rmSync(temp, { recursive: true, force: true });
    throw e;
  }
}
