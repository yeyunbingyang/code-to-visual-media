import { Euler, Group, MathUtils, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

const joints = {
  '全ての親': '全身',
  '下半身': '骨盆',
  '上半身': '上身',
  '上半身1': '胸部',
  '上半身2': '上胸',
  '首': '颈部',
  '頭': '头部',
  '両目': '双眼',
  '左肩': '左肩',
  '左腕': '左上臂',
  '左ひじ': '左肘',
  '左手首': '左手腕',
  '右肩': '右肩',
  '右腕': '右上臂',
  '右ひじ': '右肘',
  '右手首': '右手腕',
  '左足': '左大腿',
  '左ひざ': '左膝',
  '左足首': '左脚踝',
  '右足': '右大腿',
  '右ひざ': '右膝',
  '右足首': '右脚踝'
};

const fps = 30;
const euler = new Euler();
const rotation = new Quaternion();
const get = id => document.getElementById(id);
const orderedFrames = frames => [...frames.keys()].sort((a, b) => a - b);

export function createBoneEditor(scene, camera, canvas, orbit, onEditingChange) {
  const panel = get('boneEditor');
  const toggle = get('editBones');
  const boneSelect = get('boneSelect');
  const angles = ['boneX', 'boneY', 'boneZ'].map(get);
  const frameInput = get('boneFrame');
  const timeline = get('boneTimeline');
  const keys = get('boneKeys');
  const status = get('boneStatus');
  const save = get('saveBoneFrame');
  const remove = get('deleteBoneFrame');
  const preview = get('previewBoneMotion');
  const exportButton = get('exportBoneMotion');

  const drafts = new Map();
  const gizmo = new TransformControls(camera, canvas);
  gizmo.setMode('rotate');
  gizmo.setSpace('local');
  gizmo.setSize(0.48);
  gizmo.enabled = false;

  const guides = new Group();
  guides.add(gizmo);
  scene.add(guides);

  const dotGeometry = new SphereGeometry(1, 12, 8);
  const dotMaterial = new MeshBasicMaterial({ color: 0x4b89b8, depthTest: false, depthWrite: false });
  const selectedMaterial = new MeshBasicMaterial({ color: 0xd85a36, depthTest: false, depthWrite: false });
  const projected = new Vector3();
  const dragStart = new Quaternion();

  let mesh = null;
  let bones = [];
  let markers = [];
  let tracks = new Map();
  let rest = [];
  let frame = 0;
  let lastFrame = 0;
  let playback = null;
  let clickStart = null;

  const selection = () => Number(boneSelect.value);
  const selectedTrack = () => tracks.get(bones[selection()]?.name);

  function rotationAt(bone, index, time) {
    const track = tracks.get(bone.name);
    if (!track?.size) return rest[index];
    const times = orderedFrames(track);
    const right = times.findIndex(t => t >= time);
    if (right === -1) return track.get(times.at(-1));
    const end = times[right];
    if (time === end) return track.get(end);
    const start = times[right - 1] ?? 0;
    const before = track.get(start) ?? rest[index];
    return before.clone().slerp(track.get(end), (time - start) / (end - start));
  }

  function apply(time) {
    bones.forEach((bone, index) => bone.quaternion.copy(rotationAt(bone, index, time)));
    mesh.updateMatrixWorld(true);
  }

  function updateMarkers() {
    const visible = !panel.hidden && playback === null;
    const pixelScale = (2 * Math.tan(MathUtils.degToRad(camera.fov / 2))) / Math.max(canvas.clientHeight, 1);
    markers.forEach((marker, index) => {
      marker.visible = visible;
      if (!visible) return;
      bones[index].getWorldPosition(marker.position);
      const selected = index === selection();
      marker.material = selected ? selectedMaterial : dotMaterial;
      marker.scale.setScalar(pixelScale * marker.position.distanceTo(camera.position) * (selected ? 5.8 : 4.2));
    });
  }

  function syncAngles() {
    const index = selection();
    if (!bones[index]) return;
    rotation.copy(rest[index]).invert().multiply(bones[index].quaternion);
    euler.setFromQuaternion(rotation);
    [euler.x, euler.y, euler.z].forEach((value, i) => {
      angles[i].value = String(Math.round(MathUtils.radToDeg(value) * 10) / 10);
    });
  }

  function sync(message) {
    const track = selectedTrack();
    const times = track ? orderedFrames(track) : [];
    lastFrame = Math.max(0, ...[...tracks.values()].map(item => orderedFrames(item).at(-1) ?? 0));
    const count = [...tracks.values()].reduce((sum, item) => sum + item.size, 0);
    frameInput.value = String(frame);
    timeline.max = String(Math.max(150, lastFrame, frame));
    timeline.value = String(frame);
    keys.replaceChildren(
      new Option(times.length ? '跳转到关键帧' : '该骨骼暂无关键帧', ''),
      ...times.map(value => new Option(`第 ${value} 帧`, String(value)))
    );
    keys.value = track?.has(frame) ? String(frame) : '';
    preview.textContent = playback === null ? '预览' : '停止预览';
    const blocked = playback !== null || gizmo.dragging;
    for (const control of [boneSelect, ...angles, frameInput, timeline, keys, save]) {
      control.disabled = blocked;
    }
    remove.disabled = blocked || !track?.has(frame);
    preview.disabled = gizmo.dragging || !count;
    exportButton.disabled = blocked || !count;
    syncAngles();
    status.textContent =
      message ?? (count ? `${times.length} 个骨骼关键帧，共 ${count} 条记录` : '旋转骨骼后会自动记录当前帧。');
  }

  function attachSelection() {
    const bone = bones[selection()];
    const editable = !panel.hidden && playback === null && !!bone;
    gizmo.enabled = editable;
    if (editable) gizmo.attach(bone);
    else gizmo.detach();
    updateMarkers();
  }

  function seek(value) {
    if (!mesh || panel.hidden || playback !== null) return;
    frame = MathUtils.clamp(Math.round(Number(value) || 0), 0, 18000);
    apply(frame);
    sync();
  }

  function recordBone(bone) {
    if (!tracks.has(bone.name)) tracks.set(bone.name, new Map());
    tracks.get(bone.name).set(frame, bone.quaternion.clone());
  }

  function recordSelection() {
    recordBone(bones[selection()]);
    sync(`已记录第 ${frame} 帧的${joints[bones[selection()].name]}。`);
  }

  function cancelDrag() {
    if (!gizmo.dragging) return;
    gizmo.reset();
    gizmo.pointerUp({ button: 0 });
  }

  function setOpen(open, notify) {
    if (open && !bones.length) return;
    cancelDrag();
    clickStart = null;
    panel.hidden = !open;
    toggle.textContent = open ? '退出骨骼编辑' : '编辑骨骼';
    toggle.setAttribute('aria-expanded', String(open));
    playback = null;
    if (notify) onEditingChange?.(open);
    if (open) {
      apply(frame);
      sync();
    } else if (mesh) {
      mesh.pose();
      mesh.updateMatrixWorld(true);
    }
    attachSelection();
  }

  function selectBone(index) {
    boneSelect.value = String(index);
    attachSelection();
    sync();
  }

  gizmo.addEventListener('dragging-changed', event => {
    orbit.enabled = !event.value;
    sync();
  });
  gizmo.addEventListener('mouseDown', () => dragStart.copy(gizmo.object.quaternion));
  gizmo.addEventListener('objectChange', () => {
    mesh.updateMatrixWorld(true);
    syncAngles();
  });
  gizmo.addEventListener('mouseUp', () => {
    if (gizmo.object.quaternion.angleTo(dragStart) > 1e-5) recordSelection();
  });

  canvas.addEventListener('pointerdown', event => {
    if (panel.hidden || playback !== null || event.button !== 0) return;
    clickStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', event => {
    const start = clickStart;
    clickStart = null;
    if (
      !start ||
      start.id !== event.pointerId ||
      panel.hidden ||
      playback !== null ||
      Math.hypot(start.x - event.clientX, start.y - event.clientY) > 5
    ) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    let nearest = -1;
    let distance = 12;
    let depth = Infinity;
    markers.forEach((marker, index) => {
      if (!marker.visible) return;
      projected.copy(marker.position).project(camera);
      if (projected.z < -1 || projected.z > 1) return;
      const x = rect.left + ((1 + projected.x) * rect.width) / 2;
      const y = rect.top + ((1 - projected.y) * rect.height) / 2;
      const offset = Math.hypot(event.clientX - x, event.clientY - y);
      if (offset < distance || (offset === distance && projected.z < depth)) {
        nearest = index;
        distance = offset;
        depth = projected.z;
      }
    });
    if (nearest !== -1) selectBone(nearest);
  });
  canvas.addEventListener('pointercancel', () => {
    clickStart = null;
    cancelDrag();
  });

  toggle.addEventListener('click', () => setOpen(panel.hidden, true));
  boneSelect.addEventListener('change', () => selectBone(selection()));
  for (const input of angles) {
    input.addEventListener('change', () => {
      const index = selection();
      const values = angles.map(field => MathUtils.degToRad(MathUtils.clamp(Number(field.value) || 0, -180, 180)));
      bones[index].quaternion.copy(rest[index]).multiply(rotation.setFromEuler(euler.set(...values)));
      mesh.updateMatrixWorld(true);
      recordSelection();
    });
  }
  frameInput.addEventListener('change', () => seek(frameInput.value));
  timeline.addEventListener('input', () => seek(timeline.value));
  keys.addEventListener('change', () => {
    if (keys.value !== '') seek(keys.value);
  });
  save.addEventListener('click', () => {
    bones.forEach(recordBone);
    sync(`已记录第 ${frame} 帧的完整姿势。`);
  });
  remove.addEventListener('click', () => {
    selectedTrack()?.delete(frame);
    apply(frame);
    sync(`已删除第 ${frame} 帧的${joints[bones[selection()].name]}。`);
  });
  preview.addEventListener('click', () => {
    if (playback !== null) {
      playback = null;
      seek(frame);
    } else {
      playback = 0;
      frame = 0;
      apply(0);
      sync('正在预览已记录的动作。');
    }
    attachSelection();
  });
  exportButton.addEventListener('click', () => {
    try {
      downloadVmd(tracks, bones, rest);
      sync('已导出 VMD。');
    } catch (error) {
      sync('导出失败：' + error.message);
    }
  });

  return {
    guides,
    isOpen: () => !panel.hidden,
    hasBones: () => bones.length > 0,
    toggleOpen: () => setOpen(panel.hidden, true),
    setModel(model, id) {
      if (!panel.hidden) setOpen(false, false);
      markers.forEach(marker => guides.remove(marker));
      mesh = model;
      bones = Object.keys(joints)
        .map(name => mesh?.skeleton?.getBoneByName(name))
        .filter(Boolean);
      rest = bones.map(bone => bone.quaternion.clone());
      toggle.disabled = !bones.length;
      markers = bones.map(() => {
        const marker = new Mesh(dotGeometry, dotMaterial);
        marker.visible = false;
        marker.renderOrder = 10;
        guides.add(marker);
        return marker;
      });
      if (!model) return;
      if (!drafts.has(id)) drafts.set(id, new Map());
      tracks = drafts.get(id);
      frame = 0;
      boneSelect.replaceChildren(...bones.map((bone, index) => new Option(joints[bone.name], String(index))));
    },
    update(delta) {
      if (panel.hidden) return;
      if (playback !== null) {
        playback = Math.min(lastFrame, playback + delta * fps);
        frame = Math.floor(playback);
        apply(playback);
        frameInput.value = String(frame);
        timeline.value = String(frame);
        if (playback === lastFrame) {
          playback = null;
          attachSelection();
          sync('预览结束。');
        }
      }
      updateMarkers();
    }
  };
}

function encodeBoneNames(bones) {
  const decoder = new TextDecoder('shift_jis', { fatal: true });
  const required = new Set(bones.flatMap(bone => [...bone.name]));
  const codes = new Map();
  function add(bytes) {
    try {
      const text = decoder.decode(Uint8Array.from(bytes));
      if (required.has(text)) codes.set(text, bytes);
    } catch {
      // skip invalid Shift-JIS pair
    }
  }
  for (let byte = 0x20; byte <= 0x7e; byte++) add([byte]);
  for (let byte = 0xa1; byte <= 0xdf; byte++) add([byte]);
  for (let lead = 0x81; lead <= 0xfc; lead++) {
    if (lead >= 0xa0 && lead <= 0xdf) continue;
    for (let tail = 0x40; tail <= 0xfc; tail++) add([lead, tail]);
  }
  return bones.map(bone => {
    const bytes = [...bone.name].flatMap(char => {
      if (!codes.has(char)) throw new Error('骨骼名无法写入 VMD：' + bone.name);
      return codes.get(char);
    });
    if (bytes.length > 15) throw new Error('骨骼名超过 VMD 长度限制：' + bone.name);
    return bytes;
  });
}

function downloadVmd(tracks, bones, rest) {
  const active = bones.flatMap((bone, index) => {
    const track = tracks.get(bone.name);
    if (!track?.size) return [];
    const keys = new Map(track);
    if (!keys.has(0)) keys.set(0, rest[index]);
    return [{ bone, index, keys }];
  });
  const count = active.reduce((sum, entry) => sum + entry.keys.size, 0);
  const bytes = new Uint8Array(54 + 111 * count + 20);
  const view = new DataView(bytes.buffer);
  const names = encodeBoneNames(active.map(entry => entry.bone));
  const text = new TextEncoder();
  bytes.set(text.encode('Vocaloid Motion Data 0002'));
  bytes.set(text.encode('Bone motion'), 30);
  view.setUint32(50, count, true);
  let offset = 54;
  active.forEach(({ index, keys }, nameIndex) => {
    for (const frame of orderedFrames(keys)) {
      bytes.set(names[nameIndex], offset);
      view.setUint32(offset + 15, frame, true);
      const q = rest[index].clone().invert().multiply(keys.get(frame)).normalize();
      [-q.x, -q.y, q.z, q.w].forEach((value, axis) => view.setFloat32(offset + 31 + axis * 4, value, true));
      for (let block = 0; block < 4; block++) {
        bytes.set([20, 20, 20, 20, 20, 20, 20, 20, 107, 107, 107, 107, 107, 107, 107, 107], offset + 47 + 16 * block);
      }
      offset += 111;
    }
  });
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '骨骼编辑动作.vmd';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
