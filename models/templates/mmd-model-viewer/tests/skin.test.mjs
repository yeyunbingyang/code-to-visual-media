import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import adapt from '../scripts/reze-gizmo.cjs';
import { defaults } from '../engine/core/production.ts';

test('颈部和身体按完整材质名匹配皮肤，保留饰品和显式映射', () => {
  const resourcePath = 'node_modules/reze-engine/dist/engine.js';
  const source = adapt.call({ resourcePath }, fs.readFileSync(resourcePath, 'utf8'));
  const rules = source.slice(source.indexOf('const PRESET_NAME_HINTS'), source.indexOf('const PRESET_GROUP_INFO'));
  const resolve = new Function(rules + '\nreturn resolvePreset')();
  for (const name of ['首', '身体', '脖子', '颈部', 'Neck.001']) assert.equal(resolve(name), 'body', name);
  for (const name of ['首饰', '颈饰', '身体装饰', 'necklace']) assert.notEqual(resolve(name), 'body', name);
  assert.equal(resolve('脸'), 'face');
  assert.equal(resolve('首', { cloth_smooth: ['首'] }), 'cloth_smooth');
});

test('默认影棚曝光降低至 -1.3 EV', () => assert.equal(defaults.exposure, -1.3));
