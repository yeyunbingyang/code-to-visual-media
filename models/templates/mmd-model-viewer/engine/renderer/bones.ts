import { Quat, Vec3, VMDWriter, type AnimationClip } from 'reze-engine';
import type { Controller } from '../core/controller';
import type { Pose, Triple } from '../core/project';
import { radians } from './stage';

function toClip(keys: Record<number, Pose>) {
  const clip: AnimationClip = { boneTracks: new Map(), morphTracks: new Map(), frameCount: 0 };
  const line = [
    { x: 20 / 127, y: 20 / 127 },
    { x: 107 / 127, y: 107 / 127 },
  ];
  const interpolation = { rotation: line, translationX: line, translationY: line, translationZ: line };
  for (const [time, pose] of Object.entries(keys)) {
    const frame = Number(time);
    clip.frameCount = Math.max(clip.frameCount, frame);
    for (const [boneName, angles] of Object.entries(pose)) {
      const track = clip.boneTracks.get(boneName) ?? [];
      track.push({
        boneName,
        frame,
        rotation: radians(angles),
        translation: new Vec3(0, 0, 0),
        interpolation,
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
  let editing = false,
    playing = false,
    time = 0,
    pose: Pose = {};
  function selectBone(name: string) {
    const i = c.instance;
    if (!i) return;
    select.value = name;
    e.setSelectedBone(i.key, name);
    const angles = pose[name] || [0, 0, 0];
    axes.forEach((a, n) => (a.value = String(angles[n])));
  }
  function setAngles(angles: Triple) {
    if (!editing || !select.value || !c.canEdit) return;
    playing = false;
    pose[select.value] = angles;
    c.instance!.model.rotateBones({ [select.value]: radians(angles) }, 0);
    selectBone(select.value);
  }
  function sample(t: number) {
    const actor = c.actor,
      i = c.instance;
    if (!actor || !i) return;
    time = Math.min(18000, Math.max(0, t));
    frame.value = timeline.value = String(Math.floor(time));
    const clip = toClip(actor.keys);
    pose = {};
    i.model.resetAllBones();
    const rotations: Record<string, Quat> = {};
    for (const [name, track] of clip.boneTracks) {
      const right = track.findIndex((k) => k.frame >= time);
      const a = right < 0 ? track[track.length - 1] : track[Math.max(0, right - 1)],
        b = track[right] ?? a;
      const q =
        a === b ? a.rotation : Quat.slerp(a.rotation, b.rotation, (time - a.frame) / (b.frame - a.frame));
      rotations[name] = q;
      const v = Quat.toEulerOrder(q, 'XYZ');
      pose[name] = [v.x, v.y, v.z].map((x) => Math.round((x * 18000) / Math.PI) / 100) as Triple;
    }
    i.model.rotateBones(rotations, 0);
    selectBone(select.value);
  }
  function refresh() {
    const times = Object.keys(c.actor?.keys ?? {});
    keys.replaceChildren(...times.map((n) => new Option('第 ' + n + ' 帧', n)));
    timeline.max = String(Math.max(150, ...times.map(Number)));
    $('boneStatus').textContent = '已记录 ' + times.length + ' 帧 · 点击关节可旋转';
  }
  function toggle(open: boolean) {
    const i = c.instance;
    editing = Boolean(open && i && !c.actor?.locked);
    playing = false;
    $('boneEditor').hidden = !editing;
    $('editBones').textContent = editing ? '结束骨骼编辑' : '开启骨骼编辑';
    $('editBones').setAttribute('aria-expanded', String(editing));
    e.setGizmoEnabled(editing);
    e.setBoneOverlay(editing ? i!.key : null);
    if (editing && i) {
      c.playing = false;
      i.model.clearBlendPose();
      select.replaceChildren(...[...i.bones].map((n) => new Option(n, n)));
      if (i.bones.has('頭')) select.value = '頭';
      refresh();
      sample(0);
    } else {
      e.setSelectedBone(null, null);
      if (i) {
        i.model.resetAllBones();
        if (i.motion) i.model.setBlendPose([i.clip]);
      }
    }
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
      const v = Quat.toEulerOrder(event.localRotation, 'XYZ');
      setAngles([v.x, v.y, v.z].map((x) => Math.round((x * 1800) / Math.PI) / 10) as Triple);
    }
  };
  select.onchange = () => selectBone(select.value);
  axes.forEach((a) => (a.onchange = () => setAngles(axes.map((input) => Number(input.value)) as Triple)));
  for (const input of [frame, timeline, keys])
    input.oninput = () => {
      playing = false;
      sample(Number(input.value));
    };
  $('saveBoneFrame').onclick = () => {
    if (!Object.keys(pose).length) setAngles([0, 0, 0]);
    c.update({ keys: { ...c.actor!.keys, [Math.floor(time)]: { ...pose } } }, '记录骨骼帧');
    refresh();
  };
  $('deleteBoneFrame').onclick = () => {
    const next = { ...c.actor!.keys };
    const index = Math.floor(time);
    if (!next[index]?.[select.value]) {
      $('boneStatus').textContent = '当前帧没有所选骨骼的记录';
      return;
    }
    next[index] = { ...next[index] };
    delete next[index][select.value];
    if (!Object.keys(next[index]).length) delete next[index];
    c.update({ keys: next }, '删除骨骼帧');
    refresh();
    sample(time);
  };
  $('previewBoneMotion').onclick = () => {
    playing = !playing;
    if (playing) sample(0);
  };
  $('exportBoneMotion').onclick = () => {
    const clip = toClip(c.actor!.keys);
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
    update(dt: number) {
      if (!playing) return;
      const end = Math.max(0, ...Object.keys(c.actor!.keys).map(Number));
      sample(Math.min(end, time + dt * 30));
      if (time >= end) playing = false;
    },
  };
}
