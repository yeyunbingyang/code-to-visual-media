/* Spatial Canvas Engine · Isolated Multi-Space Registry & Curatorial Dropdown Switcher */
(function(global){
'use strict';

const SPACE_PROGRESS_PREFIX = 'spatial-space-progress:';

const SPACES = [
  {
    id: 'default',
    seal: '展',
    title: '三维空间展厅（四面板总览）',
    shortTitle: '三维空间展厅',
    subtitle: '幻境肖像 · 动效 · 全息屏 · 力学立体书',
    tag: '四面板展厅',
    accent: '#9e2a22',
    accentSoft: 'rgba(158, 42, 34, 0.10)',
    thumb: '../../../shared/thumbnails/spatial-hall.jpg',
    getConfig: () => global.SPATIAL_COURSEWARE_CONFIG
  },
  {
    id: 'panel-network',
    seal: '网',
    title: '三维面板连线控制模板',
    shortTitle: '面板连线模板',
    subtitle: '8 组织模型 · 5 套连线风格 · 4 父子联动 · 5 经典图形',
    tag: '多模型连线',
    accent: '#1d7a6e',
    accentSoft: 'rgba(29, 122, 110, 0.12)',
    thumb: '../../../shared/thumbnails/panel-network.jpg',
    getConfig: () => global.PANEL_NETWORK_COURSEWARE_CONFIG
  },
  {
    id: 'template-gallery',
    seal: '览',
    title: '全模板三维画布总览',
    shortTitle: '三维空间',
    subtitle: '按分类浏览展板、实时预览与实例直达',
    tag: '模板总览',
    accent: '#1d7a6e',
    accentSoft: 'rgba(29, 122, 110, 0.12)',
    thumb: '../../../shared/thumbnails/spatial-hall.jpg',
    getConfig: () => global.TEMPLATE_GALLERY_COURSEWARE_CONFIG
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
  return 'template-gallery';
}

function getSpaceById(id) {
  return SPACES.find(s => s.id === id) || SPACES[0];
}

function buildSpaceUrl(spaceId) {
  const url = new URL(global.location.href);
  if (spaceId === 'template-gallery') {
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
  const activeSpace = getSpaceById(activeId);
  document.documentElement.dataset.activeSpace = activeId;
  document.body.dataset.activeSpace = activeId;

  // Clean up any legacy rail or existing dropdown menu
  document.getElementById('spaceRail')?.remove();
  document.getElementById('spaceRailPreview')?.remove();
  document.getElementById('spaceSwitcherMenu')?.remove();

  const brandEl = document.querySelector('#courseToolbar .brand');
  if (!brandEl) return;

  // Tiangong Ancient-Architecture 3-Color SVG set (Vermilion #9e2a22 / Celadon #1d7a6e / Gold #b88b3a / Ink #181a19)
  const NAV_SVGS = {
    brand: '<svg viewBox="0 0 20 20" fill="none"><path d="M2.5 8.5Q6 6.2 10 3.2q4 3 7.5 5.3" stroke="#f6dfa4" stroke-width="1.55" stroke-linecap="round"/><path d="M4.5 9.2h11M6 9.2v5.4M10 9.2v5.4M14 9.2v5.4M3.8 14.8h12.4" stroke="#fffaf0" stroke-width="1.35" stroke-linecap="round"/><circle cx="10" cy="6.2" r="1.2" fill="#f6dfa4"/></svg>',
    overview3d: '<svg viewBox="0 0 18 18" fill="none"><path d="M9 2.2 15 5.5v6.8L9 15.8 3 12.3V5.5Z" fill="rgba(214,178,103,0.22)" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 2.2 15 5.5 9 8.8 3 5.5Z" fill="rgba(158,42,34,0.28)" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M9 8.8v7" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="5.5" r="1.1" fill="#d6b267"/></svg>',
    overview2d: '<svg viewBox="0 0 18 18" fill="none"><rect x="2.6" y="2.6" width="5.2" height="5.2" fill="#efe8da" stroke="#181a19" stroke-width="1.35"/><rect x="10.2" y="2.6" width="5.2" height="5.2" fill="rgba(158,42,34,0.18)" stroke="#9e2a22" stroke-width="1.35"/><rect x="2.6" y="10.2" width="5.2" height="5.2" fill="rgba(29,122,110,0.18)" stroke="#1d7a6e" stroke-width="1.35"/><rect x="10.2" y="10.2" width="5.2" height="5.2" fill="rgba(184,139,58,0.20)" stroke="#b88b3a" stroke-width="1.35"/></svg>',
    styles: '<svg viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="6" fill="#fcf9f2" stroke="#181a19" stroke-width="1.35"/><circle cx="6.8" cy="7.6" r="1.25" fill="#9e2a22"/><circle cx="10.4" cy="6.6" r="1.2" fill="#1d7a6e"/><circle cx="11.2" cy="10.4" r="1.2" fill="#b88b3a"/></svg>',
    sets: '<svg viewBox="0 0 18 18" fill="none"><rect x="3.5" y="3.2" width="11" height="3.8" fill="rgba(29,122,110,0.16)" stroke="#1d7a6e" stroke-width="1.35"/><rect x="2.4" y="6.8" width="13.2" height="7.8" fill="#fcf9f2" stroke="#181a19" stroke-width="1.35"/><path d="M6.6 10.7h4.8" stroke="#9e2a22" stroke-width="1.7"/></svg>',
    instances: '<svg viewBox="0 0 18 18" fill="none"><path d="M3 5.5h12M3 9h12M3 12.5h12" stroke="#565a57" stroke-width="1.4"/><circle cx="6.5" cy="5.5" r="1.9" fill="#fcf9f2" stroke="#9e2a22" stroke-width="1.4"/><circle cx="11.5" cy="9" r="1.9" fill="#fcf9f2" stroke="#1d7a6e" stroke-width="1.4"/><circle cx="7.5" cy="12.5" r="1.9" fill="#fcf9f2" stroke="#b88b3a" stroke-width="1.4"/></svg>'
  };

  // Upgrade the top-left brand into a clean curatorial / plush dropdown trigger
  const trigger = document.createElement('button');
  trigger.id = 'spaceSwitcherBtn';
  trigger.type = 'button';
  trigger.className = 'brand space-switcher-btn';
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'spaceSwitcherMenu');
  trigger.setAttribute('title', '切换独立三维空间（Alt+S）');
  trigger.innerHTML = `
    <span class="brand-mark" aria-hidden="true">${NAV_SVGS.brand}</span>
    <span class="brand-name">${activeSpace.shortTitle}</span>
    <span class="space-switcher-caret" aria-hidden="true">
      <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.25 7 8.75l3.5-3.5"/></svg>
    </span>
  `;
  brandEl.replaceWith(trigger);
  const overviewSwitch = document.createElement('nav');
  overviewSwitch.className = 'space-overview-switch';
  overviewSwitch.setAttribute('aria-label', '模板总览与管理');
  const catalogUrl = global.COURSEWARE_PORTAL.resolveCatalogUrl();
  for (const [label, href, isCurrent, iconKey] of [
    ['3D 总览', buildSpaceUrl('template-gallery'), activeId === 'template-gallery', 'overview3d'],
    ['2D 总览', catalogUrl, false, 'overview2d']
  ]) {
    const link = document.createElement('a');
    link.href = href;
    link.innerHTML = `<span class="ui-ico" aria-hidden="true">${NAV_SVGS[iconKey]}</span><span>${label}</span>`;
    if (isCurrent) link.setAttribute('aria-current', 'page');
    overviewSwitch.appendChild(link);
  }
  for (const [tabId, label] of [
    ['styles', '风格分类'],
    ['sets', '模板集'],
    ['instances', '实例管理']
  ]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'space-overview-tab';
    btn.dataset.adminTab = tabId;
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = `<span class="ui-ico" aria-hidden="true">${NAV_SVGS[tabId]}</span><span>${label}</span>`;
    btn.addEventListener('click', () => {
      if (global.COURSEWARE_ADMIN?.open) {
        global.COURSEWARE_ADMIN.open(tabId, btn);
      } else {
        const target = new URL(catalogUrl);
        target.hash = `admin=${tabId}`;
        global.location.href = target.href;
      }
    });
    overviewSwitch.appendChild(btn);
  }
  trigger.after(overviewSwitch);

  // Build refined curatorial dropdown menu
  const menu = document.createElement('div');
  menu.id = 'spaceSwitcherMenu';
  menu.className = 'space-switcher-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', '三维空间与模板目录');
  menu.hidden = true;

  function renderMenuItems() {
    menu.innerHTML = '';
    const header = document.createElement('div');
    header.className = 'space-menu-head';
    header.innerHTML = '<span>独立三维空间</span><span class="space-menu-kbd">Alt + S</span>';
    menu.appendChild(header);

    const list = document.createElement('div');
    list.className = 'space-menu-list';

    SPACES.forEach(space => {
      const isActive = space.id === activeId;
      const prog = readSpaceProgress(space.id);
      const progText = prog && prog.label ? `上次停留：${prog.label}` : (isActive ? '当前运行中 · 场景独立隔离' : '点击进入独立三维空间');

      const row = document.createElement('div');
      row.className = 'space-menu-row' + (isActive ? ' is-active' : '');

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'space-menu-item';
      if (isActive) mainBtn.setAttribute('aria-current', 'page');
      mainBtn.dataset.spaceId = space.id;

      const thumb = document.createElement('span');
      thumb.className = 'space-menu-thumb';
      const img = document.createElement('img');
      img.src = space.thumb;
      img.alt = '';
      img.loading = 'lazy';
      thumb.appendChild(img);

      const copy = document.createElement('span');
      copy.className = 'space-menu-copy';
      copy.innerHTML = `
        <span class="space-menu-title-row">
          <span class="space-menu-seal">${space.seal}</span>
          <strong>${space.title}</strong>
          ${isActive ? '<span class="space-menu-current">当前</span>' : `<span class="space-menu-tag">${space.tag}</span>`}
        </span>
        <span class="space-menu-sub">${space.subtitle}</span>
        <span class="space-menu-prog">${progText}</span>
      `;

      mainBtn.append(thumb, copy);
      mainBtn.addEventListener('click', () => {
        closeMenu();
        if (!isActive) navigateToSpace(space.id);
      });

      const newWinBtn = document.createElement('button');
      newWinBtn.type = 'button';
      newWinBtn.className = 'space-menu-newwin';
      newWinBtn.setAttribute('title', `在新窗口打开「${space.title}」`);
      newWinBtn.setAttribute('aria-label', `在新窗口打开${space.title}`);
      newWinBtn.innerHTML = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"><path d="M8.5 2.5h3v3"/><path d="M6.5 7.5 11.5 2.5"/><path d="M10.5 7.8v3.7h-8v-8h3.7"/></svg>';
      newWinBtn.addEventListener('click', e => {
        e.stopPropagation();
        closeMenu();
        navigateToSpace(space.id, { newWindow: true });
      });

      row.append(mainBtn, newWinBtn);
      list.appendChild(row);
    });

    menu.appendChild(list);

    const overviewLink = document.createElement('a');
    overviewLink.className = 'space-overview-link';
    overviewLink.href = catalogUrl;
    overviewLink.textContent = '全模板2D画布总览';
    menu.appendChild(overviewLink);
  }

  function positionMenu() {
    const rect = trigger.getBoundingClientRect();
    const topPos = Math.round(rect.bottom + 8);
    const leftPos = Math.max(10, Math.round(rect.left - 7));
    menu.style.top = `${topPos}px`;
    menu.style.setProperty('--space-menu-top', `${topPos}px`);
    menu.style.left = `${leftPos}px`;
  }

  function openMenu() {
    renderMenuItems();
    positionMenu();
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
  }

  function closeMenu(returnFocus = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger.focus();
  }

  trigger.addEventListener('click', e => {
    e.stopPropagation();
    if (menu.hidden) openMenu();
    else closeMenu();
  });

  document.addEventListener('click', e => {
    if (!menu.hidden && !menu.contains(e.target) && !trigger.contains(e.target)) {
      closeMenu();
    }
  });

  global.addEventListener('resize', () => {
    if (!menu.hidden) positionMenu();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      e.stopPropagation();
      closeMenu(true);
    }
    if (e.altKey && (e.key === 's' || e.key === 'S')) {
      if (document.getElementById('templateGalleryPreview')?.open) return;
      e.preventDefault();
      if (menu.hidden) {
        openMenu();
        menu.querySelector('.space-menu-item')?.focus();
      } else {
        closeMenu(true);
      }
    }
  });

  document.body.appendChild(menu);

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
