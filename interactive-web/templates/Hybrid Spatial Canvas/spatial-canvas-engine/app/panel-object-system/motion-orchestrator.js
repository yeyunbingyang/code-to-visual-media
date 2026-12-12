/* Spatial Canvas Engine · Panel Object System · Zero-Dependency Interruptible Multi-Track Motion Orchestrator */
(function(global) {
'use strict';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const EXPAND_MODE_META = [
  { id: 'spatial-branch', label: '空间分支展开', desc: '父面板保持锚点，子面板沿 3D 连线路径展开' },
  { id: 'in-place', label: '就地展开', desc: '子面板从父面板前缘滑出，父面板轻微后退保留标题' },
  { id: 'focus-reading', label: '聚焦阅读', desc: '父面板缩放退至左后侧上下文位，子面板居中主视区' },
  { id: 'side-by-side', label: '并列对照', desc: '父面板与子面板左右并列展开，便于对照讲解' }
];

function createMotionOrchestrator({ reducedMotion = false } = {}) {
  const tracks = new Map(); // trackName -> Array<tween>
  let isReduced = !!reducedMotion;

  function setReducedMotion(flag) {
    isReduced = !!flag;
  }

  function cancelTrack(trackName) {
    tracks.delete(trackName);
  }

  function cancelAll() {
    tracks.clear();
  }

  function schedule(trackName, { delay = 0, duration = 560, easing = easeOutCubic, onStart, onUpdate, onComplete }) {
    if (isReduced || duration <= 0) {
      if (onStart) onStart();
      if (onUpdate) onUpdate(1);
      if (onComplete) onComplete();
      return;
    }
    if (!tracks.has(trackName)) tracks.set(trackName, []);
    tracks.get(trackName).push({
      startAt: performance.now() + delay,
      duration,
      easing,
      started: false,
      onStart,
      onUpdate,
      onComplete
    });
  }

  function advance(now) {
    for (const [name, list] of tracks.entries()) {
      const remaining = [];
      for (const tw of list) {
        if (now < tw.startAt) {
          remaining.push(tw);
          continue;
        }
        if (!tw.started) {
          tw.started = true;
          if (tw.onStart) tw.onStart();
        }
        const raw = Math.min(1, (now - tw.startAt) / tw.duration);
        const eased = tw.easing(raw);
        if (tw.onUpdate) tw.onUpdate(eased);
        if (raw < 1) {
          remaining.push(tw);
        } else if (tw.onComplete) {
          tw.onComplete();
        }
      }
      if (remaining.length) tracks.set(name, remaining);
      else tracks.delete(name);
    }
  }

  /**
   * Compute target transforms for parent-child choreography without mutating canonical base positions.
   */
  function applyExpandChoreography(baseTargets, currentPanel, panelsById, expandMode) {
    const result = new Map();
    baseTargets.forEach((tr, id) => {
      result.set(id, {
        position: [tr.position[0], tr.position[1], tr.position[2]],
        scale: tr.scale || 1,
        opacity: 1,
        state: 'idle'
      });
    });

    if (!currentPanel) return result;
    const curTr = result.get(currentPanel.id);
    if (curTr) curTr.state = 'selected';

    if (!currentPanel.parentId) return result;

    // Collect full ancestor chain so every parent stays visible as context anchor
    const ancestors = new Set();
    let ptr = panelsById[currentPanel.parentId];
    while (ptr) {
      ancestors.add(ptr.id);
      ptr = ptr.parentId ? panelsById[ptr.parentId] : null;
    }

    const parent = panelsById[currentPanel.parentId];
    const pBase = result.get(parent.id);
    const cBase = result.get(currentPanel.id);
    if (!pBase || !cBase) return result;

    // Dim non-related panels gently while preserving ancestors & siblings
    result.forEach((tr, id) => {
      if (id === currentPanel.id) {
        tr.state = 'child-active';
        tr.opacity = 1;
      } else if (ancestors.has(id)) {
        tr.state = 'opening-child';
        tr.opacity = 0.96;
      } else if (panelsById[id]?.parentId === currentPanel.parentId) {
        tr.state = 'related';
        tr.opacity = 0.68;
      } else {
        tr.state = 'dimmed';
        tr.opacity = 0.42;
      }
    });

    const mode = expandMode || currentPanel.expandMode || 'spatial-branch';
    if (mode === 'in-place') {
      pBase.position = [pBase.position[0], pBase.position[1] - 0.02, pBase.position[2] - 0.6];
      pBase.scale = 0.94;
      cBase.position = [pBase.position[0] + 1.1, pBase.position[1] + 0.55, pBase.position[2] + 3.2];
      cBase.scale = 1.08;
    } else if (mode === 'focus-reading') {
      pBase.position = [pBase.position[0] - 5.4, pBase.position[1], pBase.position[2] - 2.6];
      pBase.scale = 0.78;
      cBase.position = [pBase.position[0] + 5.8, pBase.position[1] + 0.65, pBase.position[2] + 2.8];
      cBase.scale = 1.16;
    } else if (mode === 'side-by-side') {
      const midX = pBase.position[0];
      const midZ = pBase.position[2] + 1.4;
      const offset = (parent.size.width + currentPanel.size.width) * 0.28 + 1.2;
      pBase.position = [midX - offset, pBase.position[1] + 0.12, midZ];
      pBase.scale = 0.98;
      cBase.position = [midX + offset, pBase.position[1] + 0.22, midZ];
      cBase.scale = 1.04;
    } else {
      // spatial-branch: keep parent anchored, elevate child along its 3D branch coordinate
      cBase.position = [cBase.position[0], cBase.position[1] + 0.36, cBase.position[2]];
      cBase.scale = 1.08;
    }

    return result;
  }

  return {
    EXPAND_MODE_META,
    easeOutCubic,
    easeInOutCubic,
    setReducedMotion,
    isReduced: () => isReduced,
    cancelTrack,
    cancelAll,
    schedule,
    advance,
    applyExpandChoreography
  };
}

global.PanelMotionOrchestrator = {
  createMotionOrchestrator,
  EXPAND_MODE_META
};
})(window);
