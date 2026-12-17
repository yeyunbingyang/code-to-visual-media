import { bindActorTransform } from './actor-transform';
import { createCharacterPanel } from '../src/ui/character-panel.js';
import { createStagePanel } from '../src/ui/stage-panel.js';
import { createMorphPanel } from '../src/ui/morph-panel.js';
import { createMotionPanel } from '../src/ui/motion-panel.js';
import { modelUrl, presetFor, Stage } from '../engine/renderer/stage';
import { bindBones } from '../engine/renderer/bones';
import { Controller, request } from '../engine/core/controller';
import { FPS, lerp, sample, sampleFrame } from '../engine/core/timeline';
import type { Motion, Project } from '../engine/core/project';

const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
const all = (selector: string) => document.querySelectorAll<HTMLElement>(selector);

export async function bind(c: Controller, signal: AbortSignal) {
  const stage = (c.stage = new Stage());
  const audio = new Audio();
  const stop = () => {
    audio.pause();
    c.playing = false;
    c.cancelOutput?.abort();
  };
  const lost = () => {
    stop();
    c.ready = false;
    c.fail('WebGPU 设备已断开，已尝试保存恢复副本，请重新加载');
    $('engineStatus').textContent = '设备已断开';
    void c.saveDraft();
  };
  await stage.init(lost);
  if (signal.aborted) {
    stage.dispose();
    return;
  }
  signal.addEventListener('abort', () => stage.dispose());
  $('engineStatus').textContent = 'Reze · WebGPU';
  $('engineHint').textContent = '主画面、特写与骨骼编辑共用同一场景。';
  const shell = $('appShell');
  let open = true;
  const show = (yes: boolean) => {
    open = yes;
    shell.classList.toggle('panel-collapsed', !yes);
    $('leftPanel').inert = !yes;
    all('[data-module]').forEach((b) =>
      b.classList.toggle('active', yes && b.dataset.module === (c.panel === 'scene' ? 'model' : c.panel))
    );
  };
  c.openPanel = (panel) => {
    c.panel = panel;
    c.menu = false;
    all('.panel-view').forEach((view) => (view.hidden = view.id !== 'view-' + panel));
    show(true);
    c.change();
  };
  all('[data-module]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const mod = btn.dataset.module!;
        if (open && mod === c.panel) show(false);
        else c.openPanel(mod);
      })
  );
  $('panelCloseBtn').onclick = () => show(false);
  $('utilInfoBtn').onclick = () => {
    c.menu = !c.menu;
    c.change();
    if (c.menu) void c.refresh().catch(c.fail);
  };
  const light = (patch: Partial<Project['light']>) =>
    c.edit({ light: { ...c.project.light, ...patch } }, '调整影棚');
  const lights = createStagePanel({
    getState: () => ({ ...c.project.light, preset: presetFor(c.project.light.presetId) }),
    applyPreset: (presetId: string) => {
      const { keyIntensity, rimIntensity } = presetFor(presetId);
      light({ presetId, keyIntensity, rimIntensity });
    },
    setGridVisible: (gridVisible: boolean) => light({ gridVisible }),
    setKeyIntensity: (keyIntensity: number) => light({ keyIntensity }),
    setRimIntensity: (rimIntensity: number) => light({ rimIntensity }),
    setGroundShadow: (shadowEnabled: boolean) => light({ shadowEnabled }),
  });
  for (const id of ['keyLightSlider', 'rimLightSlider']) {
    const input = $(id);
    input.onpointerdown = () => c.history.begin('调整灯光');
    input.onpointerup =
      input.onpointercancel =
      input.onlostpointercapture =
        () => {
          c.history.end();
          c.change();
        };
  }
  $('physicsToggle').disabled = false;
  $('physicsToggle').onchange = () => {
    c.edit({ physics: $('physicsToggle').checked }, '切换物理');
    $('physicsToggle').checked = c.project.physics;
  };
  const chars = createCharacterPanel({
    onSelect: (index: number) => void c.choose(c.catalog[index]),
    onOpenModelPanel: () => c.openPanel('model'),
  });
  const face = $('faceWindow'),
    pip = document.createElement('canvas');
  pip.width = pip.height = 384;
  $('faceImage').append(pip);
  const canFace = () => Boolean(c.instance?.bones.has('頭') && c.actor?.visible);
  function faceSync() {
    face.hidden =
      !canFace() || shell.classList.contains('zen-mode') || !(morph.isFaceOpen() || morph.isFaceHover());
    $('quickFaceBtn').disabled = !canFace();
    $('quickFaceBtn').classList.toggle('active', !face.hidden);
    morph.syncToggleButton(!face.hidden);
  }
  const morph = createMorphPanel({
    getCurrentMesh: () => c.instance,
    hasFaceRig: canFace,
    onFaceStateChange: faceSync,
  });
  $('closeFace').onclick = () => morph.setFaceOpen(false);
  $('quickFaceBtn').onclick = () => morph.setFaceOpen(face.hidden);
  const bones = bindBones(c, playerState);
  c.beforeChange = bones.close;
  const transform = bindActorTransform(c, signal, () => bones.isOpen() || shell.classList.contains('zen-mode'));
  let replaying = false;
  function setPending(pending: boolean) {
    if (c.seeking !== pending) {
      c.seeking = pending;
      c.change();
    }
    replaying = pending;
    $('shutterBtn').disabled = $('quickSnapBtn').disabled = pending;
  }
  const player = {
    toggle() {
      if (!c.canEdit || c.guard(() => player.toggle())) return;
      if (!c.duration && c.motions[0]) return void c.motion(c.motions[0]);
      if (c.time >= c.duration) c.time = 0;
      c.playing = !c.playing;
      playerState();
    },
    loadAndPlay: (m: Motion) => {
      if (c.pending) motions.selectForActor(c.actor?.motion, !!c.instance && !c.actor?.locked);
      void c.motion(m);
    },
    seek(t: number) {
      if (c.exporting) return false;
      if (c.guard(() => player.seek(t))) {
        playerState();
        return false;
      }
      c.time = t;
      setPending(true);
      playerState();
    },
    setTimeScale(rate: number) {
      c.speed = rate;
      c.change();
    },
    setLoop(value: boolean) {
      c.edit({ loop: value }, '调整动作循环');
      playerState();
    },
    async importFile(file: File) {
      try {
        if (!c.actor || c.actor.locked || !c.canEdit) return c.fail('请先选中可编辑的演员');
        const id = c.selected;
        const { vmd } = await request<{ vmd: string }>(
          '/api/motions?name=' + encodeURIComponent(file.name),
          file
        );
        if (c.selected === id) {
          await c.refreshMaterials();
          if (c.selected !== id) return;
          const motion = { name: file.name.replace(/\.vmd$/i, ''), vmd };
          if (c.timeline) await c.append(motion);
          else await c.motion(motion);
        }
      } catch (err) {
        c.fail(err);
      }
    },
  };
  const motions = createMotionPanel({ motionPlayer: player, isBoneEditing: () => false });
  c.refreshTime = playerState;
  c.seek = (frame) => {
    if (!Number.isFinite(frame) || c.guard(() => c.seek(frame))) return;
    c.playing = false;
    player.seek(Math.max(0, Math.min(c.maxFrame, Math.round(frame))) / FPS);
  };
  function playerState() {
    if (bones.isOpen()) bones.refresh();
    c.change();
    motions.syncPlayerState({
      loopEnabled: c.loop,
      hasMotion: !!c.instance && (!!c.motions.length || !!c.duration),
      hasAction: c.duration > 0,
      duration: c.duration,
      clipDuration: (c.instance?.animation.sources[0]?.frameCount ?? 0) / FPS,
      currentTime: c.time,
      isPlaying: c.playing,
      statusText:
        bones.isOpen() && !c.playing
          ? '正在编辑骨骼'
          : c.playing
            ? '正在播放'
            : c.duration
              ? '已暂停'
              : '选择动作开始播放',
      motionName: c.actor?.motion?.name,
    });
  }
  let library: typeof c.catalog = [];
  const avatars = new Set<string>();
  c.sync = () => {
    if (library !== c.catalog) {
      library = c.catalog;
      chars.setCatalog(library.map((a) => ({ ...a, label: a.character + ' · ' + a.version })));
      motions.setMotions(c.motions);
    }
    const a = c.actor,
      i = c.instance;
    const idx = c.catalog.findIndex((item) => item.pmx === a?.asset.pmx);
    chars.setActive(idx);
    const label = a ? a.asset.character + ' · ' + a.asset.version : '';
    chars.updateStats(i, { label });
    const missing = c.missing.get(c.selected);
    chars.setStatus(
      missing || (i ? label + ' 已载入，模型与贴图读取完成。' : '选择角色加入场景'),
      missing ? 'err' : i ? 'ok' : ''
    );
    $('emptyOverlay').hidden = true;
    $('editBones').disabled = !i || !!a?.locked || !a?.visible;
    $('motionList').inert = !i || !!a?.locked;
    $('importVmdBtn').disabled = !i || !!a?.locked;
    $('morphControls').inert = !!a?.locked;
    $('physicsToggle').checked = c.project.physics;
    lights.syncUI();
    if (i) {
      Object.assign(i, {
        onExpression: (name: string | null, value: number, finish = true) => {
          if (name) {
            i.animation.selectedExpression = name;
            c.preview({ expressions: { [name]: value } }, finish);
          }
        },
        onHoverExpression: (name: string | null) => {
          const layer = i.animation;
          const prev = Object.keys(layer.hover)[0];
          if ((prev ?? null) === name) return;
          layer.hover = name ? { [name]: 1 } : {};
          const weights = sample(layer.tracks.expressions, sampleFrame(c.time), lerp);
          for (const key of [prev, name]) {
            if (!key) continue;
            const type = i.model.getMorphing().morphs[i.names.indexOf(key)]?.type;
            if (type !== 1 || layer.motionMorphs.has(key)) stage.replay.invalidate();
            i.model.setMorphWeight(
              key,
              layer.hover[key] ?? layer.draft.expressions?.[key] ?? weights[key] ?? a?.morphs[key] ?? 0
            );
          }
          if (stage.engine.getPhysicsEnabled()) stage.engine.refreshStudioMorphs(i.key);
        },
      });
      morph.build(i);
    } else morph.reset();
    faceSync();
    motions.selectForActor(a?.motion, Boolean(i && !a?.locked));
    playerState();
  };
  function observe() {
    if (!c.monitor || c.exporting) return;
    c.monitor = false;
    stage.studio.camera(c.time, false);
    c.change();
  }
  stage.canvas.addEventListener('pointerdown', observe, { signal });
  stage.canvas.addEventListener('wheel', observe, { signal });
  $('axisGizmoCanvas').addEventListener('pointerdown', observe, { signal });
  all('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        observe();
        stage.camera.view(b.dataset.view!);
      })
  );
  $('utilResetBtn').onclick = () => {
    observe();
    stage.camera.frame([...stage.items.values()]);
  };
  $('utilFullBtn').onclick = () =>
    void (document.fullscreenElement ? document.exitFullscreen() : shell.requestFullscreen()).catch(c.fail);
  function zen() {
    shell.classList.toggle('zen-mode');
    c.menu = false;
    c.change();
    faceSync();
  }
  $('utilZenBtn').onclick = $('zenRestoreBtn').onclick = zen;
  $('quickSnapBtn').onclick = () => {
    c.menu = false;
    c.photography = !c.photography;
    c.change();
  };
  let capturePending = false;
  // 视口快门包含当前预览，不移动时间也不写轨道。成片导出单独确认未记录的修改。
  $('shutterBtn').onclick = () => {
    if (!c.instance || replaying || !c.canEdit) return;
    capturePending = true;
  };
  function capture() {
    capturePending = false;
    const a = document.createElement('a');
    a.href = stage.capture();
    a.download = (c.actor?.name || '场景') + '-' + Date.now() + '.png';
    a.click();
    $('captureFlash').classList.add('active');
    setTimeout(() => $('captureFlash').classList.remove('active'), 90);
  }
  document.addEventListener(
    'keydown',
    (ev) => {
      if (c.exporting) {
        if (ev.key === 'Escape') c.cancelOutput?.abort();
        return;
      }
      if ((ev.target as HTMLElement)?.closest?.('.pack-dialog') ||
        (ev.target as HTMLElement)?.closest?.('#packShelf') && !ev.ctrlKey && !ev.metaKey) return;
      if (ev.key === 'Escape') {
        if (transform.key('escape')) return;
        if (!c.ask) c.photography = false;
        c.menu = false;
        c.change();
        return;
      }
      if (
        c.ask ||
        (ev.target as HTMLElement)?.matches(
          'input:not([type=checkbox]):not([type=range]),textarea,select,[contenteditable]'
        )
      )
        return;
      if (ev.key === ' ' && (ev.target as HTMLElement)?.matches('input')) return;
      const k = ev.key.toLowerCase();
      const duplicate = ev.ctrlKey && k === 'd';
      if (duplicate || (!ev.ctrlKey && ev.key === 'Delete')) {
        if (ev.defaultPrevented || ev.isComposing || ev.getModifierState('AltGraph') ||
          ev.altKey || ev.metaKey || ev.shiftKey) return;
        transform.actorShortcut(ev, duplicate);
        return;
      }
      if (!ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.isComposing && transform.key(k)) {
        ev.preventDefault();
        return;
      }
      if (transform.dragging) return;
      if (ev.ctrlKey || ev.metaKey) {
        if (!['s', 'z', 'y'].includes(k)) return;
        ev.preventDefault();
        if (k === 's') void c.save(ev.shiftKey);
        else c.undo(k === 'y' || ev.shiftKey);
        return;
      }
      if (c.menu || ev.altKey) return;
      if (['1', '2', '3'].includes(k)) {
        observe();
        stage.camera.view(['front', 'ground', 'top'][Number(k) - 1]);
      }

      if (k === 'f') $('quickFaceBtn').click();
      if (k === 'h') zen();
      if (k === ' ') {
        ev.preventDefault();
        player.toggle();
      }
      if (k === 'tab' && (ev.target === document.body || ev.target === stage.canvas)) {
        ev.preventDefault();
        show(!open);
      }
    },
    { signal }
  );
  window.addEventListener(
    'beforeunload',
    (event) => {
      if (c.dirty || c.pending) {
        event.preventDefault();
        event.returnValue = true;
      }
    },
    { signal }
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) void c.saveDraft();
    },
    { signal }
  );
  await c.boot();
  let track = '';
  let musicCursor = -1;
  signal.addEventListener('abort', () => {
    audio.pause();
    audio.removeAttribute('src');
  });
  function syncMusic(following: boolean) {
    const path = c.film.music?.path ?? '';
    if (path !== track) {
      audio.pause();
      track = path;
      if (track) audio.src = modelUrl(track);
      else audio.removeAttribute('src');
    }
    if (!track || !c.playing || c.exporting || replaying || c.time >= audio.duration) {
      audio.pause();
      return;
    }
    if (!following || audio.paused) audio.currentTime = c.time;
    musicCursor = c.time;
    if (audio.playbackRate !== c.speed) audio.playbackRate = c.speed;
    if (audio.paused)
      void audio.play().catch(() => {
        if (c.playing) {
          c.playing = false;
          playerState();
          c.fail('音轨不可播放，请重新选择音乐');
        }
      });
  }
  let lastPip = 0,
    reportAt = 0;
  const render = (now: number) => {
    if (signal.aborted || !c.ready) return;
    if (c.exporting) {
      transform.draw();
      audio.pause();
      requestAnimationFrame(render);
      return;
    }
    try {
      let following = false;
      if (!replaying && c.playing && c.duration) {
        // 连续预览按实际音频时间取姿势。低帧率时不能每帧把播放器拖回工程游标。
        following = !audio.paused && !audio.ended && track === c.film.music?.path && musicCursor === c.time;
        if (c.advance(now, c.duration, following ? audio.currentTime : undefined)) {
          following = false;
          stage.replay.invalidate();
        }
        if (!c.playing) playerState();
        motions.syncTick({ currentTime: c.time, duration: c.duration });
      }
      // 长距离回跳分批执行。中间帧不绘制，拖动改变目标后直接以最新位置为准。
      // 连续播放时的短追帧不受重演预算限制，避免高倍速下每次超时都重置时钟。
      const continuous =
        !replaying && c.playing && stage.replay.isShortAdvance(c.time, following && !audio.seeking);
      const deadline = continuous ? Infinity : performance.now() + 16;
      const ready = stage.evaluate(c.time, c.loop, bones.isOpen(), deadline);
      if (!ready || replaying) {
        setPending(!ready);
        if (replaying) {
          audio.pause();
          $('motionStatus').textContent = '正在重演物理';
          requestAnimationFrame(render);
          return;
        }
        c.reanchor();
        playerState();
      }
      syncMusic(following);
      stage.preview(now, c.playing && !capturePending && !bones.isOpen());
      stage.studio.evaluate(c.project.light, c.time, c.lighting);
      const i = c.instance;
      const avatar = i?.asset.pmx;
      if (i && avatar && canFace() && (!avatars.has(avatar) || (!face.hidden && now - lastPip > 50))) {
        // 首次采样前先更新骨骼世界矩阵，避免将尚未定位的地面截作头像。
        if (!avatars.has(avatar)) stage.draw();
        stage.studio.camera(c.time, false);
        stage.face(i, pip);
        lastPip = now;
        if (!avatars.has(avatar)) {
          const thumb = document.createElement('canvas');
          thumb.width = thumb.height = 128;
          thumb.getContext('2d')!.drawImage(pip, 0, 0, 128, 128);
          const image = thumb.toDataURL();
          chars.setAvatar(avatar, image);
          c.portraits.set(avatar, image);
          c.change();
          avatars.add(avatar);
        }
      }
      stage.studio.camera(c.time, c.monitor, c.proposed, c.shotName);
      stage.draw();
      if (capturePending) capture();
      if (i && c.panel === 'morph') morph.syncWeight(i.model.getMorphWeights());
      bones.update();
      transform.draw();
      c.tick();
      if (now >= reportAt) {
        reportAt = now + 800;
        const error = stage.engine.gpuReport().errors[0];
        if (error) throw Error(error.message);
        $('engineStatus').dataset.instances = String(stage.engine.getModelNames().length);
      }
      requestAnimationFrame(render);
    } catch (err) {
      stop();
      c.ready = false;
      c.fail(err);
      void c.saveDraft();
    }
  };
  requestAnimationFrame(render);
}
