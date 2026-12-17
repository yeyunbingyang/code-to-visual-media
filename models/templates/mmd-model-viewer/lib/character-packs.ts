import type { Asset } from '../engine/core/project';

export type PackSource = {
  id: string;
  name: string;
  cover?: string;
  coverFrame?: 'card';
  members: { paths: string[]; aliases?: string[]; portrait?: string }[];
};
type Member = {
  name: string;
  versions: Asset[];
  aliases: string[];
  portrait?: string;
  warning: string;
};
export type CharacterPack = {
  id: string;
  name: string;
  cover?: string;
  coverFrame?: 'card';
  members: Member[];
  pending: boolean;
};
const warning = /^\[(缺贴图|替代贴图)\]\s*/;
function member(versions: Asset[], source?: PackSource['members'][number]): Member {
  const name = versions[0].character;
  return {
    name: name.replace(warning, '') || '未命名角色',
    warning: warning.exec(name)?.[1] || '',
    versions,
    aliases: source?.aliases ?? [],
    portrait: source?.portrait,
  };
}

// 只认明确的包成员关系。独立发布包可以共用同一模型引用。
export function buildPacks(assets: Asset[], sources: PackSource[]): CharacterPack[] {
  const catalog = new Map(assets.map((a) => [a.pmx, a]));
  const used = new Set<string>();
  const packs: CharacterPack[] = [];
  for (const source of sources) {
    const members: Member[] = [];
    const assigned = new Set<string>();
    for (const row of source.members) {
      const versions = [...new Set(row.paths)]
        .filter((p) => !assigned.has(p))
        .map((p) => catalog.get(p))
        .filter((a): a is Asset => !!a);
      if (!versions.length) continue;
      versions.forEach((a) => {
        used.add(a.pmx);
        assigned.add(a.pmx);
      });
      members.push(member(versions, row));
    }
    if (members.length)
      packs.push({
        id: 'pack:' + source.id,
        name: source.name,
        cover: source.cover,
        coverFrame: source.coverFrame,
        members,
        pending: false,
      });
  }
  const groups = new Map<string, Asset[]>();
  for (const a of catalog.values()) {
    if (used.has(a.pmx)) continue;
    const pending = a.pmx.startsWith('_local/');
    const key = pending ? a.pmx : JSON.stringify([a.pmx.split('/')[0], a.character]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  for (const [id, versions] of groups) {
    const item = member(versions);
    packs.push({ id, name: item.name, members: [item], pending: id.startsWith('_local/') });
  }
  return packs;
}
export function searchPacks(packs: CharacterPack[], text: string) {
  const term = text.trim().toLowerCase();
  return packs.flatMap((pack) => {
    const match = term
      ? pack.members.find((m) =>
          [m.name, ...m.aliases, ...m.versions.map((a) => a.version)].some((s) =>
            s.toLowerCase().includes(term),
          ),
        )
      : undefined;
    return match || pack.name.toLowerCase().includes(term) ? [{ pack, match }] : [];
  });
}
