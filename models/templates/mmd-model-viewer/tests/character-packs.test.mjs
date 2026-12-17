import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPacks, searchPacks } from '../lib/character-packs.ts';
const model = (pmx, character, version = '原版') => ({ pmx, character, version, hash: '1'.repeat(64) });
const assets = [
  model('a/a.pmx', '成员甲'),
  model('a/b.pmx', '成员甲', '礼服'),
  model('b/c.pmx', '成员乙'),
  model('_local/c/c.pmx', '成员乙'),
  model('_local/d/d.pmx', '[缺贴图] 成员丙'),
];
const source = {
  id: 'demo',
  name: '套装甲',
  members: [{ paths: ['a/a.pmx', 'a/b.pmx'], aliases: ['小甲'] }, { paths: ['b/c.pmx'] }],
};
test('同包多成员、同成员多版本，未确认项不按同名合并', () => {
  const list = buildPacks(assets, [source]);
  assert.equal(list.length, 3);
  assert.deepEqual(
    list[0].members.map((m) => m.versions.length),
    [2, 1],
  );
  assert.equal(list[1].pending, true);
  assert.equal(list[2].name, '成员丙');
  assert.equal(list[2].members[0].warning, '缺贴图');
  assert.equal(assets[4].character, '[缺贴图] 成员丙');
});
test('版本、别名或成员搜索定位所属包，独立包卡保留', () => {
  const list = buildPacks(assets, [source, { ...source, id: 'second', name: '套装乙' }]);
  for (const query of ['礼服', '小甲', '成员甲']) {
    const hits = searchPacks(list, query);
    assert.equal(hits.length, 2);
    assert.equal(hits[0].match.name, '成员甲');
  }
  assert.equal(searchPacks(list, '不存在').length, 0);
});
test('清单缺失时保留内置目录版本，空包不产生虚假成员', () => {
  const list = buildPacks(assets, [{ id: 'x', name: '空', members: [{ paths: ['missing'] }] }]);
  assert.equal(list.length, 4);
  assert.equal(list[0].members[0].versions.length, 2);
});
test('同包重复成员记录只出现一次', () => {
  const list = buildPacks(assets, [{ ...source, members: [...source.members, source.members[0]] }]);
  assert.equal(list[0].members.length, 2);
});
