import { chromium } from 'playwright-core';
import { gpuFlag } from '../server/chrome.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { observeEditor } from './physics.mjs';
import { importSpace } from '../server/space.mjs';
import { openStore } from '../server/store.mjs';
import { newProject } from '../engine/core/project.ts';
import { defaults } from '../engine/core/production.ts';

const root = process.env.MMD_TEST_HOME || 'X:/mmd-qa';
fs.mkdirSync(root, { recursive: true });
const home = fs.mkdtempSync(path.join(root, 'switch-'));
console.log(home);
const store = openStore(home);
const project = newProject();
const stage = importSpace(home, 'stage', '', Buffer.alloc(0), 'hall');
project.objects = [
  { ...stage, name: '左侧回廊', position: [-5, 0, 0] },
  { ...stage, name: '右侧回廊', position: [5, 0, 0], id: crypto.randomUUID(), companionStage: true },
];
project.production = structuredClone(defaults);
store.save({ project, session: crypto.randomUUID(), revision: null });
const port = process.env.MMD_TEST_PORT || '8897';
const env = { ...process.env, PORT: port, MMD_HOME: home, TEMP: home, TMP: home };
const service = spawn(process.execPath, ['server/start.mjs', '--no-open'], { env, windowsHide: true });
let browser;
try {
  await new Promise((resolve, reject) => {
    service.stdout.on('data', chunk => {
      if (chunk.toString().includes('工作台已启动')) resolve();
    });
    service.once('exit', () => reject(Error('独立测试服务启动失败')));
  });
  browser = await chromium.launch({channel:'chrome', env, args:[gpuFlag,'--mute-audio','--disk-cache-dir='+home+'/cache']});
  const page = await browser.newPage({viewport:{width:1440,height:850}});
  page.setDefaultTimeout(12000);
  await observeEditor(page);
  await page.goto('http://127.0.0.1:'+port);
  await page.waitForFunction(() => window.testEditor?.canEdit);
  const open = () => page.evaluate(async id => {
    const c = window.testEditor;
    await c.open(c.rows.find(r => r.kind === 'projects' && r.id === id));
    if(c.project.id !== id) throw Error(c.error);
    c.openPanel('scene');
  }, project.id);
  await open();
  await page.locator('details.space-tools summary').first().click();
  const buttons = page.getByRole('group',{name:'切换舞台'}).getByRole('button');
  await buttons.first().waitFor();
  assert.equal(await buttons.first().getAttribute('aria-pressed'),'true');
  await page.evaluate(() => {
    const c=window.testEditor;
    window.originalStages = [...c.stage.objects.values()];
    c.time=1;
    c.playing=true;
  });
  for (const [width, index] of [[1440,1],[1024,2]]) {
    await page.setViewportSize({width,height:850});
    const button = buttons.nth(index);
    await page.waitForFunction(()=>window.testEditor.time > 1);
    const before = await page.evaluate(()=>window.testEditor.time);
    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.testEditor.canEdit && !window.testEditor.dirty);
    await page.waitForFunction(t=>window.testEditor.time > t, before);
    const state = await page.evaluate(() => {
      const c=window.testEditor;
      return {time:c.time, playing:c.playing, same:[...c.stage.objects.values()].every((v,i)=>v===window.originalStages[i]),
        visible:c.project.objects.map(o=>c.stage.objects.get(o.id).model.visible)};
    });
    console.log(width,state);
    assert.ok(state.playing && state.time>1 && state.same);
    assert.deepEqual(state.visible,[index===1,index===2]);
    assert.deepEqual(store.read(project.id).project.objects.map(o=>o.visible),state.visible);
    assert.equal(await page.locator('.space-tools [data-object-id][aria-pressed=true]').getAttribute('data-object-id'),project.objects[index-1].id);
    await button.evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.waitForTimeout(350);
    await page.screenshot({path:path.join(home,width+'.png')});
  }
  await open();
  assert.deepEqual(await page.evaluate(()=>window.testEditor.project.objects.map(o=>o.visible)),[false,true]);
  await buttons.first().click();
  await page.waitForFunction(()=>window.testEditor.canEdit && !window.testEditor.dirty);
  assert.deepEqual(store.read(project.id).project.objects.map(o=>o.visible),[true,true]);
  console.log('重开与恢复组合通过');
  const other = store.read(project.id);
  other.project.title = '其他窗口';
  store.save({ ...other, session: crypto.randomUUID() });
  await buttons.nth(1).click();
  await page.waitForFunction(()=>window.testEditor.error.includes('磁盘工程已变化'));
  await page.waitForFunction(()=>window.testEditor.note.includes('恢复副本'));
  assert.equal(store.read(project.id).project.title,'其他窗口');
  const draft = store.list().find(row=>row.kind==='autosave');
  assert.deepEqual(store.read(draft.id,'autosave').project.objects.map(o=>o.visible),[true,false]);
  console.log('冲突保留恢复副本通过');
} finally {
  await browser?.close();
  service.kill();
}
