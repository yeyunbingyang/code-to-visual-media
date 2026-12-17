import type { Production } from './production';
export type Triple = [number, number, number];
export type Asset = { pmx: string; character: string; version: string; hash: string };
export type Motion = { name: string; vmd: string; legLength?: number };
export type Pose = Record<string, Triple>;
export type Cut = { motion: Motion; frames: number; from: number; to: number; fade: number };
export type Curve = 'linear' | 'hold' | [number, number, number, number];
export type Lane = 'keys' | 'expressions';
export type Expression = Record<string, number>;
export type Draft = { keys?: Pose; expressions?: Expression };
export type Actor = {
  voice?: import('../audio/voice').Voice;
  mouthEdits?: string[];
  id: string;
  name: string;
  asset: Asset;
  position: Triple;
  rotation: Triple;
  scale: number;
  visible: boolean;
  locked: boolean;
  motion: Motion | null;
  cuts?: Cut[];
  expressions?: Record<number, Expression>;
  curves?: Partial<Record<Lane, Record<number, Curve>>>;
  keys: Record<number, Pose>;
  morphs: Record<string, number>;
  finishes?: Record<string, 'warm' | 'cool' | 'matte' | 'silver'>;
};
export type Anchor = { model: string; bone: string };
export type SceneObject = Pick<
  Actor,
  'id' | 'name' | 'asset' | 'position' | 'rotation' | 'scale' | 'locked' | 'visible'
> & {
  kind: 'stage' | 'prop';
  companionStage?: boolean;
  attach?: Anchor;
  motion?: Motion;
};
export type Project = {
  objects?: SceneObject[];
  version: 1;
  id: string;
  title: string;
  actors: Actor[];
  light: {
    presetId: string;
    keyIntensity: number;
    rimIntensity: number;
    gridVisible: boolean;
    shadowEnabled: boolean;
  };
  physics: boolean;
  loop?: boolean;
  production?: Production;
};

export function createActor(asset: Asset, others: Actor[] = []): Actor {
  const position: Triple = [0, 0, 0];
  while (others.some((a) => Math.abs(a.position[0] - position[0]) < 6)) {
    position[0] = position[0] > 0 ? -position[0] : 11 - position[0];
  }
  return {
    id: crypto.randomUUID(),
    name: asset.character,
    asset,
    position,
    rotation: [0, 0, 0],
    scale: 1,
    visible: true,
    locked: false,
    motion: null,
    keys: {},
    morphs: {},
  };
}

export function newProject(asset?: Asset): Project {
  return {
    version: 1,
    id: crypto.randomUUID(),
    title: '未命名工程',
    actors: asset ? [createActor(asset)] : [],
    physics: false,
    light: {
      presetId: 'studio-dark',
      keyIntensity: 1.9,
      rimIntensity: 0.88,
      gridVisible: false,
      shadowEnabled: true,
    },
  };
}

export function cloneActor(actor: Actor, actors: Actor[]): Actor {
  // 保留纵深和高度，从原演员向两侧找最近的空位，等距时优先正 X。
  const [x, y, z] = actor.position;
  const intervals = actors.map((other) => {
    const gap = 5.5 * (actor.scale + other.scale);
    return { left: other.position[0] - gap, right: other.position[0] + gap };
  });
  let left = x, right = x;
  for (const slot of intervals.sort((a, b) => a.left - b.left)) {
    if (slot.left < right && right < slot.right) right = slot.right;
  }
  for (const slot of intervals.sort((a, b) => b.right - a.right)) {
    if (slot.left < left && left < slot.right) left = slot.left;
  }
  return {
    ...structuredClone(actor),
    id: crypto.randomUUID(),
    position: [right - x <= x - left + 1e-9 ? right : left, y, z],
    visible: true,
    locked: false,
    name: actor.name.slice(0, 60) + ' 副本',
  };
}

// 换角前生成差异。原始记录随工程保留，换回原模型时可以继续编辑。
export function unmapped(actor: Actor, bones: Set<string>, morphs: Set<string>) {
  const missing = new Set<string>();
  for (const pose of Object.values(actor.keys))
    for (const name of Object.keys(pose)) if (!bones.has(name)) missing.add('骨骼 ' + name);
  for (const name of Object.keys(actor.morphs)) if (!morphs.has(name)) missing.add('表情 ' + name);
  for (const weights of Object.values(actor.expressions ?? {}))
    for (const name of Object.keys(weights)) if (!morphs.has(name)) missing.add('表情 ' + name);
  for (const values of Object.values(actor.voice?.keys ?? {}))
    for (const name of Object.keys(values)) if (!morphs.has(name)) missing.add('口型 ' + name);
  return [...missing];
}
export function placeMaterial(list: SceneObject[], item: SceneObject): SceneObject[] {
  const index = item.kind === 'stage' ? list.findIndex((o) => o.kind === 'stage') : -1;
  return index < 0 ? [...list, item] : list.map((o, i) => (i === index ? item : o));
}

// 组合模式保留各自的空间变换，只恢复同包舞台的可见性。
export function switchStages(list: SceneObject[], target: string | null): SceneObject[] {
  if (target !== null && !list.some((o) => o.kind === 'stage' && o.id === target))
    throw Error('目标舞台不存在');
  return list.map((o) => {
    if (o.kind !== 'stage') return o;
    const visible = target === null || o.id === target;
    if (visible === o.visible) return o;
    if (o.locked) throw Error('请先解锁需要切换的舞台');
    return { ...o, visible };
  });
}
