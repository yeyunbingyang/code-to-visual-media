import test from 'node:test';
import assert from 'node:assert/strict';
import { PreviewQuality } from '../engine/core/preview.ts';
function preview() {
  const quality = new PreviewQuality();
  const canvas = { clientWidth: 1920, clientHeight: 1080, width: 1920, height: 1080 };
  const calls = [];
  const engine = {
    setRenderSize(w, h) {
      calls.push([w, h]);
      canvas.width = w ?? 1920;
      canvas.height = h ?? 1080;
    },
  };
  const frame = (t, playing = true) => quality.update(t, playing, canvas, engine, 1);
  return { quality, canvas, calls, frame };
}
test('默认画质持续低帧也不能降档', () => {
  const p = preview();
  for (let i = 1; i <= 100; i++) p.frame(i * 100);
  assert.deepEqual(p.calls, []);
});
test('手动开启才缩小，暂停恢复原尺寸，跨工程保留选择，新运行重置', () => {
  const p = preview();
  p.quality.smooth = true;
  p.frame(1);
  p.frame(1300);
  assert.equal(p.canvas.width, 960);
  p.frame(1301, false);
  assert.equal(p.canvas.width, 1920);
  assert.equal(p.quality.smooth, true);
  assert.equal(preview().quality.smooth, false);
  p.frame(1400);
  p.frame(2800);
  p.quality.smooth = false;
  p.frame(2801);
  assert.equal(p.canvas.width, 1920);
});
