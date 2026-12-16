import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { mkdir, unlink } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { archive } from './download.mjs';
import { parseWork } from './catalog.mjs';

export const games = { 原神: '680828836', 绝区零: '352588796', 崩铁: '516827875', 鸣潮: '811099367' };
// 只接受随版本核实过的活动文件，禁止将用户输入作为请求地址。
export const official = [
  {
    url: 'https://activity.hdslb.com/blackboard/static/20240828/d32c2bb79f59192cb072d7bf79b61c6d/V7DJQSjd34.zip',
    game: '原神',
    name: '基尼奇',
    textureAliases: { 'hair_s.bmp': 'spa/hair_s.bmp' },
    page: 'https://www.bilibili.com/blackboard/era/7eX5dopGNqU68rKB.html',
    id: 'z2pYW55X6nbu',
    cover: '/cover/uploads/works/covers/20240926/93235ff9e6d063300bb96788bbbb409d.jpg',
    sha256: '031d74733fa2185e4c852d988e66b90cbac35fad83e8927bdb02c0de36ab3500',
    bytes: 7452942,
  },
  {
    url: 'https://jssz-boss.hdslb.com/activity_admin_upload/10613/11875/11876/3.1蕾米埃尔.zip',
    game: '绝区零',
    name: '蕾米埃尔',
    page: 'https://www.bilibili.com/blackboard/era/HoE2VOOCWCoNS6pq.html',
    id: 'RnQfAOj9GWJ2',
    cover: '/cover/uploads/works/covers/20260729/84904669e38daecb4357c713e6dfb372.jpg',
    sha256: 'b882b599f828d116426d89730b851f4a701b5ef5aa30c0fb985924aa0a2dce8b',
    bytes: 122651357,
  },
  {
    url: 'https://activity.hdslb.com/blackboard/static/20230425/952f7c986d30869651e51a154c9fc2bc/YD2dl93Doi.zip',
    game: '崩铁',
    name: '布洛妮娅',
    page: 'https://www.bilibili.com/blackboard/activity-DC3ncGXBYU.html',
    id: 'JeXKhs3UppyD',
    cover: '/cover/uploads/works/covers/20230209/44e55c6cbcf063c48efa816792719eda.jpg',
    sha256: '3296d6faf4e3752e9cf6d051111d8e9db47a38ae44df658395d80b172f4b4a6b',
    bytes: 6587412,
  },
  {
    url: 'https://jssz-boss.hdslb.com/activity_admin_upload/10613/11875/11876/鸣潮_秧秧玄翎.rar',
    game: '鸣潮',
    name: '秧秧·玄翎',
    page: 'https://www.bilibili.com/blackboard/era/Y0kleJmjaAGJd6QB.html',
    id: '6hbu89GSLwXJ',
    cover: '/cover/uploads/works/covers/20260626/99daf31b292f71f1c920276799b5dcfc.jpg',
    sha256: 'ac2acc6ed117003137cac6efa164383324dd03963afb8423ba56b49fdbd1bb01',
    bytes: 29073223,
  },
  {
    url: 'https://jssz-boss.hdslb.com/activity_admin_upload/10613/11875/11876/鸣潮_穗穗.rar',
    game: '鸣潮',
    name: '穗穗',
    page: 'https://www.bilibili.com/blackboard/era/Y0kleJmjaAGJd6QB.html',
    id: 'yWfVjbooQFQ1',
    cover: '/cover/uploads/works/covers/20260629/44ee3a661aaf893b88b8b5d1cae7a505.jpg',
    sha256: 'c6ecc97ca3dcbd05db875fb968a8c6adb218ff9f8ab65faf47e6484cf9c76b66',
    bytes: 25780725,
  },
].map((w) => ({
  ...w,
  kind: 'model',
  author: w.game,
  uid: games[w.game],
  format: w.url.slice(-3).toUpperCase(),
  source: '活动直链',
  alternate: 'https://www.aplaybox.com/details/model/' + w.id,
}));
export function resolveWork(url) {
  return official.find((w) => w.url === url || encodeURI(w.url) === url) || parseWork(url);
}
export function gamePackages(game, keyword = '') {
  if (!Object.hasOwn(games, game)) throw Error('未知游戏');
  return official.filter((w) => w.game === game && w.name.includes(keyword));
}
export async function downloadOfficial(root, w, report, signal, get = fetch) {
  if (!official.includes(w)) throw Error('未收录的活动包');
  const folder = join(root, '模型', w.game);
  await mkdir(folder, { recursive: true });
  const part = join(folder, randomUUID() + '.part');
  try {
    const response = await get(w.url, {
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(600000)]),
    });
    if (!response.ok || !response.body) throw Error('活动源不可用，请尝试模之屋');
    let received = 0;
    const hash = createHash('sha256');
    await pipeline(
      response.body,
      async function* (chunks) {
        for await (const chunk of chunks) {
          received += chunk.length;
          if (received > w.bytes) throw Error('活动包大小校验未通过');
          hash.update(chunk);
          report('活动直链 · ' + Math.floor((received * 100) / w.bytes) + '%', { received, total: w.bytes });
          yield chunk;
        }
      },
      createWriteStream(part, { flags: 'wx' }),
      { signal }
    );
    if (received !== w.bytes || hash.digest('hex') !== w.sha256)
      throw Error('活动包校验未通过，请检查来源版本');
    signal.throwIfAborted();
    return await archive(part, folder, w.name + w.url.slice(-4));
  } finally {
    await unlink(part).catch(() => {});
  }
}
