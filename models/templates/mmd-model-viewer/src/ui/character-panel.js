const AVATAR_CACHE_KEY = 'mmd_avatar_cache_v1';
const RECENT_CACHE_KEY = 'mmd_recent_chars_v1';

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function createCharacterPanel({ onSelect, onOpenModelPanel }) {
  const topTrigger = document.getElementById('topCharTrigger');
  const topAvatar = document.getElementById('topCharAvatar');
  const topName = document.getElementById('topCharName');
  const topVer = document.getElementById('topCharVer');

  const searchInput = document.getElementById('charSearch');
  const recentStrip = document.getElementById('recentStrip');
  const recentAvatars = document.getElementById('recentAvatars');
  const versionStrip = document.getElementById('versionStrip');
  const versionStripLabel = document.getElementById('versionStripLabel');
  const versionPills = document.getElementById('versionPills');
  const avatarGrid = document.getElementById('avatarGrid');
  const statusBanner = document.getElementById('statusBanner');

  const modelNameEl = document.getElementById('modelName');
  const statVertices = document.getElementById('statVertices');
  const statBones = document.getElementById('statBones');
  const statMaterials = document.getElementById('statMaterials');
  const statMorphs = document.getElementById('statMorphs');

  const avatarCache = readJsonStorage(AVATAR_CACHE_KEY, {});
  let recentChars = readJsonStorage(RECENT_CACHE_KEY, []);
  let catalog = [];
  let groups = [];
  let activeIndex = -1;

  topTrigger.addEventListener('click', () => onOpenModelPanel?.());

  function getAvatarForItem(item) {
    if (!item) return null;
    if (item.avatar) return item.avatar;
    return avatarCache[item.pmx] || null;
  }

  function getAvatarForGroup(group) {
    for (const entry of group.versions) {
      const hit = getAvatarForItem(entry.item);
      if (hit) return hit;
    }
    return null;
  }

  function renderAvatarContent(container, label, dataUrl) {
    container.replaceChildren();
    if (dataUrl) {
      const img = document.createElement('img');
      img.src = dataUrl;
      img.alt = label;
      container.append(img);
    } else {
      container.textContent = label.slice(0, 1);
    }
  }

  function renderTopPill() {
    const item = catalog[activeIndex];
    if (!item) {
      topName.textContent = '选择角色';
      topVer.textContent = '';
      topAvatar.textContent = '3D';
      return;
    }
    topName.textContent = item.character;
    topVer.textContent = item.version;
    renderAvatarContent(topAvatar, item.character, getAvatarForItem(item));
  }

  function renderRecent() {
    const valid = recentChars
      .map(name => groups.find(g => g.character === name))
      .filter(Boolean)
      .slice(0, 5);
    if (!valid.length) {
      recentStrip.hidden = true;
      return;
    }
    recentStrip.hidden = false;
    recentAvatars.replaceChildren();
    const activeChar = catalog[activeIndex]?.character;
    for (const group of valid) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recent-dot-btn' + (group.character === activeChar ? ' active' : '');
      btn.title = group.character;
      renderAvatarContent(btn, group.character, getAvatarForGroup(group));
      btn.addEventListener('click', () => onSelect?.(group.versions[0].index));
      recentAvatars.append(btn);
    }
  }

  function renderVersionStrip() {
    const activeItem = catalog[activeIndex];
    const group = groups.find(g => g.character === activeItem?.character);
    if (!group || group.versions.length <= 1) {
      versionStrip.hidden = true;
      return;
    }
    versionStrip.hidden = false;
    versionStripLabel.textContent = `${group.character} · 版本`;
    versionPills.replaceChildren();
    for (const { item, index } of group.versions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ver-pill';
      btn.textContent = item.version;
      btn.setAttribute('aria-pressed', String(index === activeIndex));
      btn.addEventListener('click', () => onSelect?.(index));
      versionPills.append(btn);
    }
  }

  function renderGrid() {
    const query = searchInput.value.trim().toLowerCase();
    const activeChar = catalog[activeIndex]?.character;
    const filtered = groups.filter(
      g =>
        g.character.toLowerCase().includes(query) ||
        g.versions.some(v => v.item.version.toLowerCase().includes(query))
    );

    avatarGrid.replaceChildren();
    for (const group of filtered) {
      const isSelected = group.character === activeChar;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'avatar-card' + (isSelected ? ' active' : '');
      card.setAttribute('role', 'listitem');
      card.title = `${group.character}（${group.versions.map(v => v.item.version).join(' / ')}）`;

      const thumb = document.createElement('span');
      thumb.className = 'avatar-thumb';
      renderAvatarContent(thumb, group.character, getAvatarForGroup(group));

      const name = document.createElement('span');
      name.className = 'avatar-name';
      name.textContent = group.character;

      card.append(thumb, name);

      if (group.versions.length > 1) {
        const badge = document.createElement('span');
        badge.className = 'avatar-badge';
        badge.textContent = String(group.versions.length);
        card.append(badge);
      }

      card.addEventListener('click', () => {
        if (isSelected && group.versions.length > 1) {
          const curVerIdx = group.versions.findIndex(v => v.index === activeIndex);
          const next = group.versions[(curVerIdx + 1) % group.versions.length];
          onSelect?.(next.index);
        } else {
          onSelect?.(group.versions[0].index);
        }
      });

      avatarGrid.append(card);
    }

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'morph-empty';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = '没有匹配的角色。';
      avatarGrid.append(empty);
    }
  }

  if (avatarGrid) searchInput.addEventListener('input', renderGrid);

  function setCatalog(items) {
    catalog = items;
    if (!avatarGrid) return;
    const map = new Map();
    items.forEach((item, index) => {
      if (!map.has(item.character)) {
        map.set(item.character, { character: item.character, versions: [] });
      }
      map.get(item.character).versions.push({ item, index });
    });
    groups = [...map.values()];
    renderGrid();
    renderRecent();
  }

  function setActive(index) {
    activeIndex = index;
    const item = catalog[index];
    if (item) {
      recentChars = [item.character, ...recentChars.filter(c => c !== item.character)].slice(0, 6);
      writeJsonStorage(RECENT_CACHE_KEY, recentChars);
      modelNameEl.textContent = item.label;
    }
    renderTopPill();
    if (!avatarGrid) return;
    renderRecent();
    renderVersionStrip();
    renderGrid();
  }

  function setAvatar(pmxPath, dataUrl) {
    if (!pmxPath || !dataUrl) return;
    avatarCache[pmxPath] = dataUrl;
    writeJsonStorage(AVATAR_CACHE_KEY, avatarCache);
    renderTopPill();
    if (!avatarGrid) return;
    renderRecent();
    renderGrid();
  }

  function setStatus(message, kind = '') {
    statusBanner.textContent = message;
    statusBanner.className = 'status-banner' + (kind === 'ok' || kind === 'err' ? ` ${kind}` : '');
  }

  function updateStats(mesh, item) {
    const geo = mesh?.geometry;
    const verts = geo?.attributes?.position?.count;
    const bones = mesh?.skeleton?.bones?.length;
    const mats = Array.isArray(mesh?.material) ? mesh.material.length : mesh?.material ? 1 : 0;
    const morphs = Object.keys(mesh?.morphTargetDictionary || {}).length;

    statVertices.textContent = verts ? verts.toLocaleString('zh-CN') : '—';
    statBones.textContent = bones ? bones.toLocaleString('zh-CN') : '—';
    statMaterials.textContent = String(mats);
    statMorphs.textContent = String(morphs);
    modelNameEl.textContent = item?.label || '尚未载入';
  }

  return {
    setCatalog,
    setActive,
    setAvatar,
    setStatus,
    updateStats,
    getActiveItem: () => catalog[activeIndex] || null
  };
}
