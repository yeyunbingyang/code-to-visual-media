import path from 'node:path';
import { createHash } from 'node:crypto';
import {
  CylinderGeometry,
  TorusGeometry,
  Vector3,
  Matrix4,
  Quaternion,
  Matrix3,
  BufferGeometry,
  BufferAttribute,
} from 'three';
import { writePmxDocument } from '../node_modules/reze-engine/dist/pmx-document.js';
import { readFiles, storeScene } from './exchange.mjs';

// 仅在本机导入时展开静态几何，所有场景统一由 Reze 渲染。
function builder(files) {
  const vertices = [],
    indices = [],
    materials = [],
    textures = [];
  const add = (g, matrix, color, texture, name) => {
    if (vertices.length + g.attributes.position.count > 1000000 || materials.length >= 2048)
      throw Error('场景过大，请简化至百万顶点以内');
    if (!g.attributes.normal) g.computeVertexNormals();
    const { position, normal, uv } = g.attributes;
    const start = vertices.length,
      normalMatrix = new Matrix3().getNormalMatrix(matrix);
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix);
      const n = new Vector3().fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      if (![p.x, p.y, p.z, n.x, n.y, n.z].every(Number.isFinite)) throw Error('场景坐标无效');
      vertices.push({
        position: [p.x, p.y, -p.z],
        normal: [n.x, n.y, -n.z],
        uv: uv ? [uv.getX(i), uv.getY(i)] : [0, 0],
        additionalUv: [],
        weightType: 0,
        bones: [0],
        weights: [],
        edgeScale: 0,
      });
    }
    const count = g.index?.count ?? position.count,
      at = (i) => start + (g.index ? g.index.getX(i) : i);
    if (count % 3 || count + indices.length > 6000000) throw Error('场景三角面数量无效');
    const flip = matrix.determinant() > 0;
    for (let i = 0; i < count; i += 3) indices.push(at(i), at(i + (flip ? 2 : 1)), at(i + (flip ? 1 : 2)));
    if (texture && !textures.includes(texture)) textures.push(texture);
    materials.push({
      name: name || '材质' + materials.length,
      nameEn: '',
      diffuse: color,
      specular: [0.15, 0.58, 1],
      specularPower: 0,
      ambient: color.slice(0, 3),
      drawFlags: 15,
      edgeColor: [0, 0, 0, 1],
      edgeSize: 0,
      textureIndex: textures.indexOf(texture),
      sphereIndex: -1,
      sphereMode: 0,
      toonShared: 1,
      toonIndex: 0,
      memo: '',
      indexCount: count,
    });
  };
  return {
    add,
    finish() {
      if (!indices.length) throw Error('没有可绘制的三角面');
      files['scene.pmx'] = Buffer.from(
        writePmxDocument({
          version: 2,
          globals: {
            encoding: 0,
            additionalUvCount: 0,
            vertexIndexSize: 4,
            textureIndexSize: 4,
            materialIndexSize: 4,
            boneIndexSize: 1,
            morphIndexSize: 1,
            rigidbodyIndexSize: 1,
            extra: [],
          },
          name: '场景',
          nameEn: 'Scene',
          comment: '',
          commentEn: '',
          vertices,
          indices: Uint32Array.from(indices),
          materials,
          textures,
          bones: [
            {
              name: '全ての親',
              nameEn: 'Root',
              position: [0, 0, 0],
              parentIndex: -1,
              layer: 0,
              flags: 30,
              tailPosition: [0, 1, 0],
            },
          ],
          morphs: [],
          displayFrames: [],
          rigidbodies: [],
          joints: [],
          trailing: null,
        })
      );
    },
  };
}

function sample(id, add) {
  const stone = [0.1, 0.2, 0.24, 1],
    gold = [0.92, 0.61, 0.25, 1],
    jade = [0.18, 0.44, 0.46, 1],
    light = [1, 0.88, 0.53, 1];
  const cylinder = (r, h, x, y, z, color, n = 64) =>
    add(new CylinderGeometry(r, r, h, n), new Matrix4().makeTranslation(x, y, z), color);
  const ring = (r, d, y, z, color, flat = false) =>
    add(
      new TorusGeometry(r, d, 10, 96),
      new Matrix4().makeRotationX(flat ? Math.PI / 2 : 0).setPosition(0, y, z),
      color
    );
  if (id === 'lamp') {
    ring(0.44, 0.055, -0.44, 0, gold);
    cylinder(0.64, 1.46, 0, -1.6, 0, light, 8);
    for (const y of [-0.85, -2.35]) cylinder(0.76, 0.16, 0, y, 0, gold, 8);
    for (let i = 0; i < 8; i++)
      cylinder(
        0.042,
        1.5,
        0.64 * Math.sin((i * Math.PI) / 4),
        -1.6,
        0.64 * Math.cos((i * Math.PI) / 4),
        stone,
        6
      );
    cylinder(0.24, 0.35, 0, -2.56, 0, jade, 8);
  } else {
    cylinder(26, 1, 0, -1.5, 0, stone);
    cylinder(23, 1, 0, -0.51, 0, jade);
    cylinder(20, 0.18, 0, -0.09, 0, stone);
    for (const r of [18.8, 19.4, 22.7]) ring(r, 0.065, 0, 0, gold, true);
    for (const r of [10.4, 11.1]) ring(r, 0.14, 11, -15, gold);
    for (let i = -4; i <= 4; i++) {
      if (!i) continue;
      const a = i * 0.34,
        x = 21 * Math.sin(a),
        z = -21 * Math.cos(a),
        h = 25 - Math.abs(i) * 2;
      cylinder(0.74, h, x, h / 2, z, stone, 12);
      for (const y of [0.5, 1.2, h - 1, h]) cylinder(0.94, 0.28, x, y, z, gold, 12);
      cylinder(0.46, 1.6, x, h + 0.8, z, light, 12);
    }
  }
}

// 只解析内嵌 BIN，不解析外部 URI。遵循 Reze 的 12.5 单位/米和 PMX 左手坐标。
function glb(b, files, add) {
  const fail = () => {
    throw Error('需要静态 GLB 2.0，使用内嵌贴图和未压缩三角面');
  };
  if (
    b.length < 28 ||
    b.readUInt32LE() !== 0x46546c67 ||
    b.readUInt32LE(4) !== 2 ||
    b.readUInt32LE(8) !== b.length ||
    b.readUInt32LE(16) !== 0x4e4f534a
  )
    fail();
  const end = 20 + b.readUInt32LE(12);
  if (
    end + 8 > b.length ||
    end > 16777216 ||
    b.readUInt32LE(end + 4) !== 0x004e4942 ||
    b.readUInt32LE(end) !== b.length - end - 8
  )
    fail();
  const g = JSON.parse(b.toString('utf8', 20, end)),
    bin = b.subarray(end + 8);
  if (
    g.asset?.version !== '2.0' ||
    g.buffers?.length !== 1 ||
    g.buffers[0].uri ||
    g.animations?.length ||
    g.skins?.length ||
    g.extensionsRequired?.length
  )
    fail();
  const uint = (n) => Number.isSafeInteger(n) && n >= 0;
  function view(i) {
    const v = g.bufferViews[i],
      offset = v.byteOffset ?? 0;
    if (v.buffer !== 0 || !uint(offset) || !uint(v.byteLength) || offset + v.byteLength > bin.length) fail();
    return bin.subarray(offset, offset + v.byteLength);
  }
  function attribute(i, size) {
    const a = g.accessors[i],
      buf = view(a.bufferView);
    const info = {
      5120: [1, 'getInt8'],
      5121: [1, 'getUint8'],
      5122: [2, 'getInt16'],
      5123: [2, 'getUint16'],
      5125: [4, 'getUint32'],
      5126: [4, 'getFloat32'],
    }[a.componentType];
    if (
      !info ||
      a.sparse ||
      a.type !== [null, 'SCALAR', 'VEC2', 'VEC3'][size] ||
      !uint(a.count) ||
      a.count > (size === 1 ? 6000000 : 1000000)
    )
      fail();
    const [bytes, method] = info,
      stride = g.bufferViews[a.bufferView].byteStride ?? bytes * size,
      offset = a.byteOffset ?? 0;
    if (
      !uint(stride) ||
      stride < bytes * size ||
      !uint(offset) ||
      offset + (a.count - 1) * stride + size * bytes > buf.length
    )
      fail();
    const data = new DataView(buf.buffer, buf.byteOffset, buf.length);
    const values = size === 1 ? new Uint32Array(a.count) : new Float32Array(a.count * size);
    if (size === 1 && (![5121, 5123, 5125].includes(a.componentType) || a.normalized)) fail();
    for (let j = 0; j < a.count; j++)
      for (let d = 0; d < size; d++) {
        const value = data[method](offset + j * stride + d * bytes, true);
        values[j * size + d] = a.normalized
          ? Math.max(-1, value / (2 ** (bytes * 8 - (method.includes('Uint') ? 0 : 1)) - 1))
          : value;
      }
    return new BufferAttribute(values, size);
  }
  const seen = new Set();
  function visit(i, parent, depth) {
    if (depth > 128 || seen.has(i)) fail();
    seen.add(i);
    const n = g.nodes[i],
      m = n.matrix
        ? new Matrix4().fromArray(n.matrix)
        : new Matrix4().compose(
            new Vector3(...(n.translation ?? [0, 0, 0])),
            new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
            new Vector3(...(n.scale ?? [1, 1, 1]))
          );
    m.premultiply(parent);
    if (n.mesh !== undefined)
      for (const p of g.meshes[n.mesh].primitives) {
        if ((p.mode ?? 4) !== 4 || p.targets || p.extensions?.KHR_draco_mesh_compression) fail();
        const geo = new BufferGeometry(),
          a = p.attributes;
        const positions = attribute(a.POSITION, 3);
        geo.setAttribute('position', positions);
        if (a.NORMAL !== undefined) geo.setAttribute('normal', attribute(a.NORMAL, 3));
        if (p.indices !== undefined) {
          const index = attribute(p.indices, 1);
          if (index.array.some((v) => v >= positions.count)) fail();
          geo.setIndex(index);
        }
        const mat = g.materials?.[p.material],
          pbr = mat?.pbrMetallicRoughness,
          tex = pbr?.baseColorTexture;
        let file;
        if (tex) {
          const src = g.textures[tex.index].source,
            img = g.images[src],
            ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[img.mimeType];
          if (!ext || img.uri || !uint(src) || tex.extensions) fail();
          file = 'image-' + src + '.' + ext;
          files[file] = view(img.bufferView);
          geo.setAttribute('uv', attribute(a['TEXCOORD_' + (tex.texCoord ?? 0)], 2));
        }
        for (const v of Object.values(geo.attributes)) if (v.count !== positions.count) fail();
        const color = pbr?.baseColorFactor ?? [1, 1, 1, 1];
        if (!Array.isArray(color) || color.length !== 4 || !color.every(Number.isFinite)) fail();
        add(
          geo,
          m,
          (mat?.alphaMode ?? 'OPAQUE') === 'OPAQUE' ? [...color.slice(0, 3), 1] : color,
          file,
          mat?.name
        );
      }
    for (const child of n.children ?? []) visit(child, m, depth + 1);
  }
  for (const i of g.scenes[g.scene ?? 0].nodes) visit(i, new Matrix4().makeScale(12.5, 12.5, 12.5), 0);
}

export function importSpace(home, kind, name, input, preset) {
  if (!['stage', 'prop'].includes(kind)) throw Error('请选择舞台或道具');
  const files = /\.zip$/i.test(name) && !preset ? readFiles(input) : Object.create(null);
  if (preset || /\.glb$/i.test(name)) {
    const { add, finish } = builder(files);
    if (preset) {
      if (preset !== (kind === 'stage' ? 'hall' : 'lamp')) throw Error('未知示例');
      sample(preset, add);
    } else glb(input, files, add);
    finish();
  } else if (/\.pmx$/i.test(name)) files['scene.pmx'] = input;
  const list = Object.keys(files).filter((k) => /\.pmx$/i.test(k));
  if (list.length !== 1 || Buffer.from(files[list[0]].subarray(0, 4)).toString() !== 'PMX ')
    throw Error('请载入 GLB、PMX 或只含一份 PMX 和配套贴图的 ZIP');
  delete files['mmd-studio.json'];
  files['scene.json'] = Buffer.from(
    JSON.stringify({ version: 2, assets: { models: [{ model: list[0], [kind]: true }] } })
  );
  const hash = createHash('sha256');
  for (const [key, value] of Object.entries(files))
    hash.update(JSON.stringify([key, value.length])).update(value);
  const object = storeScene(home, hash.digest(), files).standard.objects[0];
  object.name = preset
    ? kind === 'stage'
      ? '金环回廊'
      : '手提灯'
    : path.parse(name).name.trim().slice(0, 64) || object.name;
  if (preset === 'lamp') object.position = [-5, 10, 0];
  return object;
}
