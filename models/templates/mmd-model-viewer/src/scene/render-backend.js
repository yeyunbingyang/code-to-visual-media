// Three.js 面向 +Z，MMD 面向 -Z。只在渲染边界转换坐标，保留展厅的手势和轴球。
export function orbitFromCamera(camera, target) {
  const x = camera.position.x - target.x;
  const y = camera.position.y - target.y;
  const z = camera.position.z - target.z;
  const distance = Math.max(0.001, Math.hypot(x, y, z));
  const beta = Math.acos(Math.max(-1, Math.min(1, y / distance)));
  return {
    target: { x: target.x, y: target.y, z: -target.z },
    alpha: Math.atan2(x, -z),
    beta: Math.max(0.0001, Math.min(Math.PI - 0.0001, beta)),
    distance, fov: camera.fov * Math.PI / 180
  };
}

export function createRenderBackend({ viewport, stage, rig, player, editor, faceWindow, faceImage }) {
  const toggle = document.getElementById('rezeToggle');
  const physics = document.getElementById('physicsToggle');
  const status = document.getElementById('engineStatus');
  const hint = document.getElementById('engineHint');
  const classic = new URLSearchParams(location.search).has('classic');
  toggle.disabled = classic || !navigator.gpu;
  toggle.checked = !toggle.disabled;
  if (classic) {
    toggle.closest('label').style.display = 'none';
    physics.closest('label').style.display = 'none';
  }

  let gpu, selected, loaded, motion, failure, busy = false, active = false;
  let checkAt = 0;

  function release() {
    const previous = gpu;
    gpu = loaded = motion = null;
    active = false;
    previous?.dispose();
  }

  function fail(error, reason = '渲染初始化或资源加载失败') {
    console.warn('Reze 渲染不可用，已切回展厅兼容模式。', error);
    failure = `${reason}，已使用兼容模式。可重新开启 WebGPU 重试。`;
    active = false;
    gpu?.show(false);
    if (!busy) release();
  }

  // 串行执行引擎写操作。切换角色或动作时，旧任务完成后只加载最新选择。
  async function prepare(source) {
    busy = true;
    const target = selected;
    try {
      if (!gpu) {
        const { createRezeStage } = await import('./reze-stage.js');
        gpu = await createRezeStage(viewport, () => fail(new Error('WebGPU 设备连接中断'), 'WebGPU 设备连接中断'));
      }
      if (target !== selected || !toggle.checked) return;
      if (target !== loaded) {
        loaded = motion = null;
        await gpu.load(target);
        loaded = target;
      }
      if (selected !== target || player.getFrame().source !== source) return;
      if (source !== motion) {
        await gpu.setMotion(source);
        motion = source;
      }
      gpu.check();
    } catch (error) {
      if (target === selected && (source === player.getFrame().source || !loaded)) fail(error);
      else release();
    } finally {
      busy = false;
      if (!toggle.checked || failure || !selected) release();
    }
  }

  function select(data) {
    selected = data;
    active = false;
    gpu?.show(false);
    if (!busy && gpu && loaded) {
      gpu.clearModel();
      loaded = motion = null;
    }
  }

  function render() {
    const state = stage.getState();
    const frame = player.getFrame();
    let message = '';
    if (classic) message = '独立兼容展厅仅使用 Three.js，工程编辑请返回主入口。';
    else if (toggle.disabled) message = '当前浏览器未提供 WebGPU，正在使用兼容模式。';
    else if (!toggle.checked) message = '已选择 Three.js 兼容模式。';
    else if (failure) message = failure;
    else if (!selected) message = '等待角色载入。';
    else if (editor.isOpen()) message = '编辑骨骼时使用兼容模式，关闭编辑后自动返回。';
    else if (busy || loaded !== selected || motion !== frame.source) {
      message = '正在准备 WebGPU，期间仍可操作。';
      if (!busy) prepare(frame.source);
    }

    if (!message) {
      try {
        gpu.draw(orbitFromCamera(rig.camera, rig.controls.target), state, stage.scene.background.image, frame, physics.checked,
          faceWindow.hidden ? null : faceImage.getBoundingClientRect());
        if (performance.now() >= checkAt) {
          gpu.check();
          checkAt = performance.now() + 1500;
        }
      } catch (error) {
        fail(error);
        message = failure;
      }
    }
    active = !message;
    gpu?.show(active);
    if (!active) stage.renderer.render(stage.scene, rig.camera);
    rig.renderFace(stage.scene, faceWindow, faceImage, editor.guides);
    const label = active ? 'Reze · WebGPU' : 'Three.js · WebGL';
    if (status.textContent !== label) status.textContent = label;
    if (hint.textContent !== message) hint.textContent = message;
    if (hint.hidden !== !message) hint.hidden = !message;
    if (physics.disabled !== !active) physics.disabled = !active;
  }

  toggle.addEventListener('change', () => {
    if (toggle.checked) failure = null;
    else if (!busy) release();
  });

  return {
    select, render,
    capture() {
      if (active) {
        try { return gpu.capture(); } catch (error) { fail(error); }
      }
      return stage.captureSnapshot(rig.camera, editor.guides);
    }
  };
}
