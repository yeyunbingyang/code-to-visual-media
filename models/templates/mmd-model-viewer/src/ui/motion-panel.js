const SPEEDS = [0.25, 0.5, 1.0, 1.5];

const PLAY_SVG = '<path d="M4.8 3.2 13 8l-8.2 4.8V3.2Z"/>';
const PAUSE_SVG = '<rect x="4" y="3.2" width="2.8" height="9.6" rx="0.8"/><rect x="9.2" y="3.2" width="2.8" height="9.6" rx="0.8"/>';

function formatTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return `${mins}:${rem}`;
}

export function createMotionPanel({ motionPlayer, isBoneEditing }) {
  const searchInput = document.getElementById('motionSearch');
  const countMeta = document.getElementById('motionCountMeta');
  const listEl = document.getElementById('motionList');
  const statusEl = document.getElementById('motionStatus');

  const transportBar = document.getElementById('transportBar');
  const transportToggle = document.getElementById('transportToggle');
  const playBtn = document.getElementById('transportPlayBtn');
  const playIcon = document.getElementById('transportPlayIcon');
  const prevBtn = document.getElementById('prevMotionBtn');
  const nextBtn = document.getElementById('nextMotionBtn');
  const nameEl = document.getElementById('transportMotionName');
  const curTimeEl = document.getElementById('transportCurTime');
  const durTimeEl = document.getElementById('transportDurTime');
  const scrubber = document.getElementById('transportScrubber');
  const speedBtn = document.getElementById('transportSpeedBtn');
  const loopBtn = document.getElementById('transportLoopBtn');

  const importBtn = document.getElementById('importVmdBtn');
  const fileInput = document.getElementById('vmdFileInput');

  let motions = [];
  let activeIndex = 0;
  let speedIdx = 2; // 1.0x
  let loopEnabled = true;
  let hasModel = false;
  let durationCache = new Map();

  function renderList() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = motions
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.name.toLowerCase().includes(query));

    countMeta.textContent = String(filtered.length);
    listEl.replaceChildren();

    for (const { item, idx } of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'motion-item' + (idx === activeIndex ? ' active' : '');
      btn.setAttribute('role', 'listitem');

      const left = document.createElement('span');
      left.className = 'motion-item-left';
      const dot = document.createElement('span');
      dot.className = 'motion-dot';
      const label = document.createElement('span');
      label.className = 'motion-name';
      label.textContent = item.name;
      left.append(dot, label);

      const meta = document.createElement('span');
      meta.className = 'motion-meta';
      const cachedDur = durationCache.get(item.vmd || item.objectUrl);
      meta.textContent = cachedDur ? `${cachedDur.toFixed(1)}s` : item.isLocal ? '本地 VMD' : 'VMD';

      btn.append(left, meta);
      btn.addEventListener('click', () => selectMotion(idx, true));
      listEl.append(btn);
    }

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'morph-empty';
      empty.textContent = motions.length ? '没有匹配的动作。' : '暂无通用动作，可点击顶部「导入」试播本地 VMD。';
      listEl.append(empty);
    }
  }

  function selectMotion(index, autoPlay = false) {
    if (!motions[index]) return;
    activeIndex = index;
    const motion = motions[index];
    nameEl.textContent = motion.name;
    renderList();
    if (!hasModel || isBoneEditing()) return;
    if (autoPlay) {
      motionPlayer.loadAndPlay(motion, true);
    } else {
      motionPlayer.setMotion(motion);
    }
  }

  function stepMotion(delta) {
    if (!motions.length) return;
    const next = activeIndex < 0 ? (delta > 0 ? 0 : motions.length - 1) :
      (activeIndex + delta + motions.length) % motions.length;
    selectMotion(next, true);
  }

  playBtn.addEventListener('click', () => motionPlayer.toggle());
  prevBtn.addEventListener('click', () => stepMotion(-1));
  nextBtn.addEventListener('click', () => stepMotion(1));

  scrubber.addEventListener('input', () => {
    const val = Number(scrubber.value);
    if (motionPlayer.seek(val) !== false) curTimeEl.textContent = formatTime(val);
  });

  speedBtn.addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    const rate = SPEEDS[speedIdx];
    speedBtn.textContent = `${rate.toFixed(rate % 1 === 0 ? 1 : 2)}x`.replace('.00x', '.0x');
    motionPlayer.setTimeScale(rate);
  });

  loopBtn.addEventListener('click', () => {
    loopEnabled = !loopEnabled;
    loopBtn.classList.toggle('active', loopEnabled);
    motionPlayer.setLoop(loopEnabled);
  });

  transportToggle.addEventListener('change', () => {
    transportBar.hidden = !transportToggle.checked;
  });

  searchInput.addEventListener('input', renderList);

  importBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (motionPlayer.importFile) {
      motionPlayer.importFile(file);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.vmd$/i, '');
    const customMotion = { name: cleanName, objectUrl, isLocal: true };
    motions.unshift(customMotion);
    selectMotion(0, true);
  });

  function setMotions(items) {
    motions = items.slice();
    activeIndex = 0;
    nameEl.textContent = motions[0]?.name || '暂无动作';
    renderList();
  }

  function setModelReady(ready) {
    hasModel = ready;
    if (ready && motions[activeIndex] && !isBoneEditing()) {
      motionPlayer.setMotion(motions[activeIndex]);
    }
  }

  function syncPlayerState(state) {
    if (typeof state.loopEnabled === 'boolean') {
      loopEnabled = state.loopEnabled;
      loopBtn.classList.toggle('active', loopEnabled);
    }
    const disabled = !state.hasMotion || isBoneEditing();
    playBtn.disabled = disabled;
    prevBtn.disabled = !hasModel || motions.length <= 1 || isBoneEditing();
    nextBtn.disabled = !hasModel || motions.length <= 1 || isBoneEditing();
    scrubber.disabled = !state.hasAction || !state.duration || isBoneEditing();

    playIcon.innerHTML = state.isPlaying ? PAUSE_SVG : PLAY_SVG;
    statusEl.textContent = state.statusText;
    if (state.motionName) nameEl.textContent = state.motionName;

    if (state.duration > 0) {
      const cur = motions[activeIndex];
      const duration = state.clipDuration ?? state.duration;
      if (cur && duration > 0) durationCache.set(cur.vmd || cur.objectUrl, duration);
      scrubber.max = String(state.duration);
      scrubber.value = String(state.currentTime);
      curTimeEl.textContent = formatTime(state.currentTime);
      durTimeEl.textContent = formatTime(state.duration);
      renderList();
    } else {
      scrubber.max = '1';
      scrubber.value = '0';
      curTimeEl.textContent = '0:00.0';
      durTimeEl.textContent = '0:00.0';
    }
  }

  function syncTick({ currentTime, duration }) {
    if (!duration) return;
    scrubber.max = String(duration);
    scrubber.value = String(currentTime);
    curTimeEl.textContent = formatTime(currentTime);
    durTimeEl.textContent = formatTime(duration);
  }

  return {
    selectForActor(motion, ready) {
      hasModel = ready;
      activeIndex = motions.findIndex(item => item.vmd === motion?.vmd);
      if (motion && activeIndex < 0) {
        motions.unshift(motion);
        activeIndex = 0;
      }
      if (!motion) activeIndex = -1;
      nameEl.textContent = motion?.name || '待机';
      renderList();
    },
    setMotions,
    setModelReady,
    syncPlayerState,
    syncTick,
    getActiveMotion: () => motions[activeIndex] || null
  };
}
