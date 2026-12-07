/* Spatial Canvas Engine · Isolated Multi-Space Registry & Scheme B Left Rail */
(function(global){
'use strict';

const SPACE_PROGRESS_PREFIX = 'spatial-space-progress:';

const SPACES = [
  {
    id: 'default',
    seal: '展',
    title: '综合展厅',
    subtitle: '幻境肖像 · 动效 · 全息屏 · 力学立体书',
    tag: '四面板展厅',
    accent: '#1c6b5a',
    accentSoft: '#e2f0eb',
    thumb: './docs/images/spatial-template/01-overview.webp',
    getConfig: () => global.SPATIAL_COURSEWARE_CONFIG
  },
  {
    id: 'liberation-war',
    seal: '战',
    title: '解放战争 · 1945—1948',
    subtitle: '完整中国 3D 拼图沙盘 · 16 节点推演',
    tag: '3D 历史地图',
    accent: '#9e2a22',
    accentSoft: '#f9e7e4',
    thumb: './assets/liberation-war/maps/east_asia_base.webp',
    getConfig: () => global.LIBERATION_WAR_COURSEWARE_CONFIG
  }
];

function getActiveSpaceId() {
  try {
    const params = new URLSearchParams(global.location.search);
    const requested = params.get('space');
    if (requested && SPACES.some(s => s.id === requested)) {
      return requested;
    }
  } catch {}
  return 'default';
}

function getSpaceById(id) {
  return SPACES.find(s => s.id === id) || SPACES[0];
}

function buildSpaceUrl(spaceId) {
  const url = new URL(global.location.href);
  if (spaceId === 'default') {
    url.searchParams.delete('space');
  } else {
    url.searchParams.set('space', spaceId);
  }
  return url.toString();
}

function readSpaceProgress(spaceId) {
  try {
    const raw = localStorage.getItem(SPACE_PROGRESS_PREFIX + spaceId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSpaceProgress(spaceId, data) {
  try {
    localStorage.setItem(SPACE_PROGRESS_PREFIX + spaceId, JSON.stringify({
      ...data,
      updatedAt: Date.now()
    }));
  } catch {}
}

function createCurtain() {
  let curtain = document.getElementById('spaceTransitionCurtain');
  if (!curtain) {
    curtain = document.createElement('div');
    curtain.id = 'spaceTransitionCurtain';
    curtain.className = 'space-transition-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<div class="space-curtain-card"><span class="space-curtain-seal"></span><strong class="space-curtain-title"></strong><span class="space-curtain-sub">正在启动独立三维空间</span></div>';
    document.body.appendChild(curtain);
  }
  return curtain;
}

function navigateToSpace(spaceId, options = {}) {
  const target = getSpaceById(spaceId);
  const url = buildSpaceUrl(target.id);
  if (options.newWindow) {
    global.open(url, '_blank', 'noopener');
    return;
  }
  if (target.id === getActiveSpaceId() && !options.forceReload) return;

  const reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    global.location.href = url;
    return;
  }

  const curtain = createCurtain();
  const seal = curtain.querySelector('.space-curtain-seal');
  const title = curtain.querySelector('.space-curtain-title');
  if (seal) {
    seal.textContent = target.seal;
    seal.style.background = target.accent;
  }
  if (title) title.textContent = target.title;
  curtain.classList.add('is-visible');
  setTimeout(() => {
    global.location.href = url;
  }, 200);
}

function mountSpaceRail() {
  const activeId = getActiveSpaceId();
  document.documentElement.dataset.activeSpace = activeId;
  document.body.dataset.activeSpace = activeId;

  const existing = document.getElementById('spaceRail');
  if (existing) existing.remove();

  const rail = document.createElement('nav');
  rail.id = 'spaceRail';
  rail.className = 'space-rail';
  rail.setAttribute('aria-label', '独立三维空间切换');

  const head = document.createElement('div');
  head.className = 'space-rail-head';
  head.textContent = '空间';
  rail.appendChild(head);

  const list = document.createElement('div');
  list.className = 'space-rail-list';
  list.setAttribute('role', 'list');

  const preview = document.createElement('div');
  preview.id = 'spaceRailPreview';
  preview.className = 'space-rail-preview';
  preview.hidden = true;
  preview.setAttribute('role', 'region');
  preview.setAttribute('aria-label', '空间预览');

  let hideTimer = null;
  let hoveredSpaceId = null;

  function clearHideTimer() {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  function scheduleHide() {
    clearHideTimer();
    hideTimer = setTimeout(() => {
      preview.hidden = true;
      hoveredSpaceId = null;
    }, 180);
  }

  function showPreview(space, anchorBtn) {
    clearHideTimer();
    hoveredSpaceId = space.id;
    const isActive = space.id === activeId;
    const prog = readSpaceProgress(space.id);
    const progText = prog && prog.label ? `上次停留：${prog.label}` : (isActive ? '当前运行中 · 场景完全隔离' : '点击立即启动独立三维空间');

    preview.innerHTML = '';
    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'space-preview-thumb';
    const img = document.createElement('img');
    img.src = space.thumb;
    img.alt = space.title;
    img.loading = 'lazy';
    thumbWrap.appendChild(img);

    const copy = document.createElement('div');
    copy.className = 'space-preview-copy';
    const h = document.createElement('strong');
    h.textContent = space.title;
    h.style.color = isActive ? space.accent : '';
    const sub = document.createElement('p');
    sub.textContent = space.subtitle;
    const meta = document.createElement('div');
    meta.className = 'space-preview-meta';
    const badge = document.createElement('span');
    badge.className = 'space-preview-badge';
    badge.textContent = isActive ? '运行中 · 隔离' : space.tag;
    if (isActive) {
      badge.style.background = space.accentSoft;
      badge.style.color = space.accent;
    }
    const progEl = document.createElement('span');
    progEl.className = 'space-preview-progress';
    progEl.textContent = progText;
    meta.append(badge, progEl);

    const actions = document.createElement('div');
    actions.className = 'space-preview-actions';
    const launchBtn = document.createElement('button');
    launchBtn.type = 'button';
    launchBtn.className = 'space-preview-btn primary';
    launchBtn.textContent = isActive ? '当前空间' : '进入此空间';
    launchBtn.disabled = isActive;
    launchBtn.style.setProperty('--space-btn-accent', space.accent);
    launchBtn.addEventListener('click', () => navigateToSpace(space.id));

    const newWinBtn = document.createElement('button');
    newWinBtn.type = 'button';
    newWinBtn.className = 'space-preview-btn';
    newWinBtn.textContent = '新窗口打开';
    newWinBtn.addEventListener('click', () => navigateToSpace(space.id, { newWindow: true }));

    actions.append(launchBtn, newWinBtn);
    copy.append(h, sub, meta, actions);
    preview.append(thumbWrap, copy);

    const rect = anchorBtn.getBoundingClientRect();
    const topPos = Math.max(14, Math.min(global.innerHeight - 168, rect.top - 8));
    preview.style.top = `${Math.round(topPos)}px`;
    preview.hidden = false;
  }

  SPACES.forEach(space => {
    const isActive = space.id === activeId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'space-rail-btn' + (isActive ? ' is-active' : '');
    btn.dataset.spaceId = space.id;
    btn.setAttribute('aria-label', `${space.title}（${isActive ? '当前空间' : '点击切换'}）`);
    if (isActive) btn.setAttribute('aria-current', 'page');
    btn.style.setProperty('--space-accent', space.accent);
    btn.style.setProperty('--space-accent-soft', space.accentSoft);
    btn.innerHTML = `<span class="space-rail-seal">${space.seal}</span>`;

    btn.addEventListener('click', () => {
      if (!isActive) {
        navigateToSpace(space.id);
      } else {
        showPreview(space, btn);
      }
    });
    btn.addEventListener('mouseenter', () => showPreview(space, btn));
    btn.addEventListener('focus', () => showPreview(space, btn));
    btn.addEventListener('mouseleave', scheduleHide);
    btn.addEventListener('blur', e => {
      if (!preview.contains(e.relatedTarget)) scheduleHide();
    });

    list.appendChild(btn);
  });

  preview.addEventListener('mouseenter', clearHideTimer);
  preview.addEventListener('mouseleave', scheduleHide);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !preview.hidden) {
      preview.hidden = true;
      hoveredSpaceId = null;
    }
    if (e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      const nextIndex = (SPACES.findIndex(s => s.id === activeId) + 1) % SPACES.length;
      const nextSpace = SPACES[nextIndex];
      const nextBtn = rail.querySelector(`[data-space-id="${nextSpace.id}"]`);
      if (nextBtn) {
        nextBtn.focus();
        showPreview(nextSpace, nextBtn);
      }
    }
  });

  rail.appendChild(list);
  document.body.append(rail, preview);

  // Fade out arrival curtain if present
  requestAnimationFrame(() => {
    const curtain = document.getElementById('spaceTransitionCurtain');
    if (curtain) curtain.classList.remove('is-visible');
  });
}

global.SPATIAL_SPACE_REGISTRY = {
  spaces: SPACES,
  getActiveSpaceId,
  getActiveSpace: () => getSpaceById(getActiveSpaceId()),
  getActiveConfig: () => getSpaceById(getActiveSpaceId()).getConfig(),
  buildSpaceUrl,
  navigateToSpace,
  readSpaceProgress,
  saveSpaceProgress,
  mountSpaceRail
};
})(window);
