function createVisualLessons(definition, layout, hooks, sample) {
  const [id, sceneId, title, , summary] = definition;
  const { library, combinations, animations } = window.SPATIAL_VISUAL_LESSONS;
  const isLibrary = id === 'visual-library';
  const isCombination = id === 'visual-combinations';
  const groups = isLibrary ? library : isCombination ? [['', title, combinations]] : animations;
  const surface = document.createElement('section');
  surface.className = 'spatial-panel-surface visual-lessons';
  surface.dataset.lesson = id;
  surface.inert = true;
  surface.setAttribute('aria-labelledby', sceneId + 'Title');
  surface.innerHTML = '<header><h2></h2><p></p></header><div class="visual-lesson-body"></div>';
  const frontDock = document.createElement('div');
  frontDock.className = 'lesson-front-dock';
  frontDock.hidden = true;
  document.body.append(frontDock);
  const heading = surface.querySelector('h2');
  heading.id = sceneId + 'Title';
  heading.textContent = title;
  const subtitle = surface.querySelector('header p');
  const body = surface.querySelector('.visual-lesson-body');
  document.body.append(surface);
  const project = createPanelProjection(surface, layout);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const instances = new Map();
  const groupId = group => id + '-' + group[0];
  const itemId = (group, entry) => isCombination ? id + '-' + entry[0] : groupId(group) + '-' + entry[0];
  const entries = groups.flatMap(group => group[2].map(entry => [group, entry]));
  const duration = 1450;
  let active = false;
  let visible = null;
  let key = '';
  let tick = 0;
  let mode = 'bird';
  let riseAt = 0;
  let frontInstance = null;

  function addChoice(parent, label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = action;
    parent.append(button);
    return button;
  }

  function menu(group, interactive) {
    const list = document.createElement('div');
    list.className = 'visual-menu';
    const selections = group ? [group] : groups;
    for (const item of selections) {
      const section = document.createElement('section');
      const name = document.createElement('h3');
      name.textContent = isCombination ? '按讲解顺序选择' : item[1];
      section.append(name);
      const rows = document.createElement('div');
      rows.className = 'visual-menu-rows';
      for (const entry of item[2]) {
        if (!interactive) {
          const label = document.createElement('span');
          label.textContent = entry[1];
          rows.append(label);
        } else {
          const button = addChoice(rows, entry[1], () => {
            if (!isCombination && hooks.selection().child !== groupId(item)) hooks.selectChild(groupId(item));
            if (isCombination) hooks.selectChild(itemId(item, entry));
            else hooks.selectBranch(itemId(item, entry));
            body.querySelector('.visual-back')?.focus();
          });
          button.dataset.visualItem = itemId(item, entry);
        }
      }
      section.append(rows);
      list.append(section);
    }
    return list;
  }

  function create(group, entry) {
    const [effect, name, typeOrDescription, descriptionOrType, stages] = entry;
    const type = isLibrary ? effect : isCombination ? descriptionOrType : typeOrDescription;
    const description = isCombination || isLibrary ? typeOrDescription : descriptionOrType;
    const stageNames = stages || ['初态', '变化过程', '完成状态'];
    const hasPlayback = !isLibrary;
    const instance = { time: 0, playing: false, manual: false, cameraEngaged: false, element: document.createElement('div') };
    const element = instance.element;
    element.className = 'visual-detail';
    element.dataset.component = type;
    element.dataset.effect = hasPlayback ? effect : '';
    const bar = document.createElement('div');
    bar.className = 'visual-detail-heading';
    const nameElement = document.createElement('h3');
    nameElement.textContent = name;
    const back = addChoice(bar, isCombination ? '全部组合' : '返回' + group[1], () => {
      if (isCombination) hooks.selectParent(id);
      else hooks.selectChild(groupId(group));
      body.querySelector('[data-visual-item="' + itemId(group, entry) + '"]')?.focus();
    });
    instance.back = back;
    back.className = 'visual-back';
    bar.prepend(nameElement);
    const canvas = document.createElement('div');
    canvas.className = 'visual-demo';
    element.append(bar, canvas);
    const hasCode = isCombination && effect === 'flow';
    const componentHost = hasCode ? document.createElement('div') : canvas;
    const spatialConfig = window.SPATIAL_VISUAL_LESSONS.spatial?.[type];
    if (spatialConfig && hooks.spatial) {
      instance.spatial = createSpatialLessonObjects(componentHost, surface, layout, spatialConfig, {
        ...hooks.spatial, type, samples: sample.samples, effect: hasPlayback ? effect : '',
        pause: () => { instance.playing = false; }
      });
    }
    const update = instance.spatial ? null : VisualComponents.mount(componentHost, type, sample, hasPlayback ? effect : '');
    let status, previous, next, play, code;
    if (hasCode) {
      const codeHost = document.createElement('div');
      codeHost.className = 'visual-flow-code';
      canvas.classList.add('visual-flow-demo');
      canvas.append(componentHost, codeHost);
      code = VisualComponents.mount(codeHost, 'code', sample, 'flow');
    }
    const lastStep = stageNames.length - 1;
    const end = (lastStep + 1) * duration;
    const camera = isCombination && effect === 'camera';
    const isLoop = effect === 'loop';

    function cameraStep(stage) {
      if (!camera) return;
      if (stage === 0 && instance.cameraEngaged || stage === 3) {
        hooks.camera('restore');
        instance.cameraEngaged = false;
      } else if ((stage === 1 || stage === 2) && !instance.cameraEngaged) {
        hooks.camera('focus');
        instance.cameraEngaged = true;
      }
    }

    instance.stop = restore => {
      instance.playing = false;
      if (instance.spatial) {
        instance.spatial.setActive(false);
        hooks.spatial.report('');
      }
      if (effect === 'dim') document.body.style.removeProperty('--visual-backdrop-light');
      if (restore && instance.cameraEngaged) {
        hooks.camera(restore);
        instance.cameraEngaged = false;
      }
    };
    let previousStage;
    let previousFrame;
    instance.render = (delta, view, rise, refresh = false) => {
      if (reduced.matches && instance.playing) {
        instance.playing = false;
        instance.manual = true;
      }
      if (instance.playing) {
        instance.time += delta;
        if (instance.time >= end) {
          instance.time = isLoop ? instance.time % end : end;
          instance.playing = isLoop;
        }
      }
      const stage = Math.min(lastStep, Math.floor(instance.time / duration));
      const stepProgress = Math.min(1, (instance.time - stage * duration) / duration);
      let progress = Math.min(1, instance.time / end);
      if ((reduced.matches || instance.manual) && hasPlayback) progress = stage / lastStep;
      const frame = {
        effect: hasPlayback ? effect : '', stage, progress, mode: view, rise,
        stepProgress: reduced.matches || instance.manual ? (stage === 0 ? 0 : 1) : stepProgress
      };
      if (previousStage !== stage) cameraStep(stage);
      previousStage = stage;
      element.dataset.step = String(stage);
      const frameKey = [stage, Math.round(progress * 100), Math.round(frame.stepProgress * 100), view, Math.round(rise * 40)].join();
      if (instance.spatial) instance.spatial.draw(frame);
      if (refresh || frameKey !== previousFrame) {
        update?.(frame);
        code?.(frame);
        if (effect === 'dim') document.body.style.setProperty('--visual-backdrop-light', 1 - progress * .42);
        previousFrame = frameKey;
      }
      if (hasPlayback) {
        const label = (stage + 1) + ' / ' + stageNames.length + ' · ' + stageNames[stage];
        if (status.textContent !== label) status.textContent = label;
        previous.disabled = stage === 0;
        next.disabled = stage === lastStep;
        play.textContent = instance.playing ? '暂停' : reduced.matches ? '查看下一步' : '播放';
        play.disabled = reduced.matches && stage === lastStep;
      }
    };
    if (hasPlayback) {
      const footer = document.createElement('footer');
      footer.className = 'visual-playback';
      status = document.createElement('output');
      status.setAttribute('aria-live', 'polite');
      const buttons = document.createElement('div');
      const redraw = () => instance.render(0, mode, mode === 'bird' ? 0 : 1);
      const step = direction => {
        instance.playing = false;
        instance.manual = true;
        instance.time = Math.max(0, Math.min(lastStep, Number(element.dataset.step) + direction)) * duration;
        redraw();
      };
      previous = addChoice(buttons, '上一步', () => step(-1));
      play = addChoice(buttons, '播放', () => {
        if (reduced.matches) {
          step(1);
          return;
        }
        if (instance.time >= end) instance.time = 0;
        instance.manual = false;
        instance.playing = !instance.playing;
        if (instance.playing) cameraStep(Math.min(lastStep, Math.floor(instance.time / duration)));
        redraw();
      });
      next = addChoice(buttons, '下一步', () => step(1));
      addChoice(buttons, '重播', () => {
        instance.spatial?.replay();
        instance.time = 0;
        instance.manual = false;
        instance.playing = !reduced.matches;
        redraw();
      });
      footer.append(status, buttons);
      const footerSlot = document.createElement('div');
      footerSlot.append(footer);
      element.append(footerSlot);
      instance.footer = footer;
      instance.footerSlot = footerSlot;
    }
    instance.title = name;
    instance.description = description;
    return instance;
  }

  function dockFront(next) {
    if (frontInstance === next) return;
    if (frontInstance) {
      frontInstance.spatial.dockControls(null);
      if (frontInstance.footer) {
        frontInstance.footerSlot.append(frontInstance.footer);
        frontInstance.footerSlot.style.minHeight = '';
      }
    }
    frontDock.replaceChildren();
    frontDock.hidden = !next;
    surface.toggleAttribute('data-spatial-front', !!next);
    frontInstance = next;
    if (!next) return;
    const label = document.createElement('strong');
    label.textContent = next.title;
    frontDock.append(label);
    addChoice(frontDock, '返回', () => next.back.click());
    next.spatial.dockControls(frontDock);
    if (next.footer) {
      next.footerSlot.style.minHeight = next.footer.offsetHeight + 'px';
      frontDock.append(next.footer);
    }
  }

  function select(current, child, branch, preserveFocus = false) {
    const nextActive = current === id;
    const nextKey = nextActive ? branch || child || 'overview' : 'inactive';
    if (nextKey === key && nextActive === active) return;
    const hadFocus = surface.contains(document.activeElement);
    const previousActive = active;
    dockFront(null);
    visible?.stop(!nextActive ? (preserveFocus ? 'release' : 'restore') : 'restore');
    key = nextKey;
    active = nextActive;
    surface.inert = !active;
    visible = null;
    const match = active && entries.find(([group, entry]) => itemId(group, entry) === key);
    if (match) {
      if (!instances.has(key)) instances.set(key, create(...match));
      visible = instances.get(key);
      subtitle.textContent = visible.description;
      body.replaceChildren(visible.element);
      visible.spatial?.setActive(true);
      visible.render(0, mode, mode === 'bird' ? 0 : 1, true);
    } else {
      subtitle.textContent = summary;
      body.replaceChildren(menu(active && groups.find(group => groupId(group) === key), active));
    }
    if (hadFocus && active && previousActive) body.querySelector('button')?.focus({ preventScroll: true });
  }

  function render(camera, renderer, now, view) {
    if (view !== mode) {
      visible?.spatial?.cancel();
      mode = view;
      riseAt = now;
    }
    const delta = tick ? Math.min(75, now - tick) : 0;
    tick = now;
    surface.toggleAttribute('data-spatial-view', !!visible?.spatial && mode !== 'bird');
    dockFront(mode === 'front' && visible?.spatial ? visible : null);
    if (visible) {
      const rise = mode === 'bird' ? 0 : reduced.matches ? 1 : Math.min(1, (now - riseAt) / 950);
      visible.render(delta, mode, rise);
    }
    project(camera, renderer);
  }

  select(null);
  return { select, render, getSpatial: () => visible?.spatial };
}
