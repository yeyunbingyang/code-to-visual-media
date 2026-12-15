import { Vec3, VMDWriter, type AnimationClip } from 'reze-engine';
import type { Controller } from '../core/controller';
import type { Actor, Triple } from '../core/project';
import { radians, angles } from './animation';
import { moveKey, record } from '../core/timeline';

function toClip(actor: Actor) {
  const clip: AnimationClip = { boneTracks: new Map(), morphTracks: new Map(), frameCount: 0 };
  // Reze 的 VMD 读写器使用 0 至 127 的整数控制点，工程内部保留浮点坐标。
  const point = (x: number, y: number) => ({ x: Math.round(x * 127), y: Math.round(y * 127) });
  const line = [
    { x: 20, y: 20 },
    { x: 107, y: 107 },
  ];
  const linear = { rotation: line, translationX: line, translationY: line, translationZ: line };
  for (const [time, pose] of Object.entries(actor.keys)) {
    const frame = Number(time);
    clip.frameCount = Math.max(clip.frameCount, frame);
    for (const [boneName, value] of Object.entries(pose)) {
      const track = clip.boneTracks.get(boneName) ?? [];
      const prev = track.at(-1);
      // VMD 把区间曲线存在右端，保持段在终点前补一帧。
      const curve = prev && actor.curves?.keys?.[prev.frame];
      if (prev && curve === 'hold' && frame > prev.frame + 1)
        track.push({ ...prev, frame: frame - 1, interpolation: linear });
      const rotation = Array.isArray(curve) ? [point(curve[0], curve[1]), point(curve[2], curve[3])] : line;
      track.push({
        boneName,
        frame,
        rotation: radians(value),
        translation: new Vec3(0, 0, 0),
        interpolation: { ...linear, rotation },
      });
      clip.boneTracks.set(boneName, track);
    }
  }
  return clip;
}

export function bindBones(c: Controller, notify: () => void) {
  const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
  const select = $('boneSelect'),
    frame = $('boneFrame'),
    timeline = $('boneTimeline'),
    keys = $('boneKeys');
  const axes = ['X', 'Y', 'Z'].map((axis) => $('bone' + axis));
  const stage = c.stage,
    e = stage.engine;
  let editing = false;
  function current(name: string): Triple {
    const i = c.instance!;
    const idx = i.skeleton.bones.findIndex((b) => b.name === name);
    return c.draft.keys?.[name] ?? (idx < 0 ? [0, 0, 0] : angles(i.model.getBoneLocalRotation(idx)));
  }
  function update() {
    if (!editing || !c.instance) return;
    if (document.activeElement !== frame) frame.value = String(c.frame);
    timeline.value = String(c.frame);
    const values = current(select.value);
    axes.forEach((a, n) => {
      if (document.activeElement !== a) a.value = String(values[n]);
    });
  }
  function selectBone(name: string) {
    if (!c.instance) return;
    select.value = name;
    e.setSelectedBone(c.instance.key, name);
    update();
  }
  function setAngles(value: Triple, finish = true) {
    if (!editing || !select.value || !value.every(Number.isFinite)) return;
    c.preview({ keys: { [select.value]: value } }, finish);
  }
  function refresh() {
    const times = Object.keys(c.actor?.keys ?? {});
    frame.max = String(c.maxFrame);
    keys.replaceChildren(...times.map((n) => new Option('第 ' + n + ' 帧', n)));
    timeline.max = String(Math.max(150, c.frame, Math.round(c.duration * 30), ...times.map(Number)));
    $('boneStatus').textContent = '已记录 ' + times.length + ' 帧 · 点击关节可旋转';
  }
  function toggle(open: boolean) {
    const i = c.instance;
    editing = Boolean(open && i && !c.actor?.locked);

    $('boneEditor').hidden = !editing;
    $('editBones').textContent = editing ? '结束骨骼编辑' : '开启骨骼编辑';
    $('editBones').setAttribute('aria-expanded', String(editing));
    e.setGizmoEnabled(editing);
    e.setBoneOverlay(editing ? i!.key : null);
    if (editing && i) {
      c.playing = false;
      c.lane = 'keys';
      select.replaceChildren(...[...i.bones].map((n) => new Option(n, n)));
      if (i.bones.has('頭')) select.value = '頭';
      refresh();
      selectBone(select.value);
    } else e.setSelectedBone(null, null);
    notify();
  }
  $('editBones').onclick = () => toggle(!editing);
  stage.canvas.addEventListener('click', (event) => {
    if (!editing) return;
    const hit = e.pickBone(event.offsetX, event.offsetY, { modelName: c.instance!.key });
    if (hit) selectBone(hit.boneName);
  });
  stage.onDrag = (event) => {
    if (event.kind === 'rotate' && editing && event.phase !== 'start') {
      setAngles(angles(event.localRotation), event.phase === 'end');
    }
  };
  select.onchange = () => selectBone(select.value);
  axes.forEach((a) => (a.onchange = () => setAngles(axes.map((input) => input.valueAsNumber) as Triple)));
  for (const input of [frame, timeline, keys])
    input.oninput = () => {
      if (input.value === '') return;
      c.seek(Number(input.value));
      if (c.ask) input.value = String(c.frame);
    };
  c.recordCurrent = () => {
    if (!c.actor || !c.instance || !c.canEdit || c.actor.locked || (c.seeking && !c.pending)) return;
    c.playing = false;
    if (c.pending) c.commitDraft();
    else if (c.lane === 'expressions') {
      const i = c.instance;
      const name = i.animation.selectedExpression || i.animation.tracks.expressions.keys().next().value;
      if (!name || !i.names.includes(name)) return c.fail('请先在表情面板选择表情');
      const value = i.model.getMorphWeights()[i.names.indexOf(name)];
      c.update(
        record(c.actor, c.frame, { expressions: { [name]: Math.max(0, Math.min(1, value)) } }),
        '记录表情帧'
      );
    } else {
      const name = editing ? select.value : c.instance.bones.has('頭') ? '頭' : [...c.instance.bones][0];
      if (!name) return;
      c.lane = 'keys';
      c.update(record(c.actor, c.frame, { keys: { [name]: current(name) } }), '记录骨骼帧');
    }
    refresh();
    notify();
  };
  $('saveBoneFrame').onclick = () => {
    c.lane = 'keys';
    c.recordCurrent();
  };
  function remove() {
    if (!c.actor || c.guard(remove)) return;
    const pose = { ...c.actor.keys[c.frame] };
    if (!pose[select.value]) {
      $('boneStatus').textContent = '当前帧没有所选骨骼的记录';
      return;
    }
    delete pose[select.value];
    c.update(
      Object.keys(pose).length
        ? { keys: { ...c.actor.keys, [c.frame]: pose } }
        : moveKey(c.actor, 'keys', c.frame),
      '删除骨骼帧'
    );
    refresh();
    notify();
  }
  $('deleteBoneFrame').onclick = remove;
  $('previewBoneMotion').onclick = () => $('transportPlayBtn').click();
  $('exportBoneMotion').onclick = () => {
    const clip = toClip(c.actor!);
    if (!clip.boneTracks.size) return c.fail('请先记录骨骼帧');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([new VMDWriter().write(clip)]));
    link.download = c.actor!.name + '.vmd';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  return {
    isOpen: () => editing,
    close() {
      if (editing) toggle(false);
    },
    update,
    refresh,
  };
}
