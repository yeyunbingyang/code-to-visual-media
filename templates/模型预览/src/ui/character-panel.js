export function createCharacterPanel({ onSelect }) {
  const pillBtn = document.getElementById('charPillBtn');
  const pillName = document.getElementById('pillCharName');
  const pillVer = document.getElementById('pillCharVer');
  const pillDot = document.getElementById('pillStatusDot');
  const popover = document.getElementById('charPopover');
  const popoverRoster = document.getElementById('popoverRoster');
  const drawerRoster = document.getElementById('drawerRoster');
  const catalogSummary = document.getElementById('catalogSummary');
  const statusBanner = document.getElementById('statusBanner');
  const modelNameEl = document.getElementById('modelName');
  const statVertices = document.getElementById('statVertices');
  const statBones = document.getElementById('statBones');
  const statMaterials = document.getElementById('statMaterials');
  const statMorphs = document.getElementById('statMorphs');
  const footerVertices = document.getElementById('footerVertices');
  const footerBones = document.getElementById('footerBones');
  const footerMaterials = document.getElementById('footerMaterials');

  let catalog = [];
  let activeIndex = -1;

  function setPopoverOpen(open) {
    popover.hidden = !open;
    pillBtn.setAttribute('aria-expanded', String(open));
  }

  pillBtn.addEventListener('click', () => {
    if (!catalog.length) return;
    setPopoverOpen(popover.hidden);
  });

  document.addEventListener('pointerdown', event => {
    if (popover.hidden) return;
    if (!popover.contains(event.target) && !pillBtn.contains(event.target)) {
      setPopoverOpen(false);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !popover.hidden) {
      setPopoverOpen(false);
      pillBtn.focus();
    }
  });

  function buildGroups(items) {
    const groups = new Map();
    items.forEach((item, index) => {
      if (!groups.has(item.character)) groups.set(item.character, []);
      groups.get(item.character).push({ item, index });
    });
    return groups;
  }

  function renderRosterInto(container, closeOnPick) {
    container.replaceChildren();
    const groups = buildGroups(catalog);
    for (const [character, versions] of groups.entries()) {
      const card = document.createElement('div');
      const hasActive = versions.some(v => v.index === activeIndex);
      card.className = 'char-card' + (hasActive ? ' active' : '');

      const head = document.createElement('div');
      head.className = 'char-card-head';
      const title = document.createElement('span');
      title.className = 'char-card-name';
      title.textContent = character;
      const count = document.createElement('span');
      count.className = 'char-card-count';
      count.textContent = `${versions.length} 版本`;
      head.append(title, count);

      const pills = document.createElement('div');
      pills.className = 'ver-pills';
      for (const { item, index } of versions) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ver-pill';
        btn.textContent = item.version;
        btn.setAttribute('aria-pressed', String(index === activeIndex));
        btn.addEventListener('click', () => {
          if (closeOnPick) setPopoverOpen(false);
          onSelect?.(index);
        });
        pills.append(btn);
      }

      card.append(head, pills);
      container.append(card);
    }
  }

  function renderRosters() {
    renderRosterInto(popoverRoster, true);
    renderRosterInto(drawerRoster, false);
  }

  function setCatalog(items) {
    catalog = items;
    const charCount = new Set(items.map(i => i.character)).size;
    catalogSummary.textContent = `${charCount} 角色 · ${items.length} 版本`;
    renderRosters();
  }

  function setActive(index) {
    activeIndex = index;
    const item = catalog[index];
    if (item) {
      pillName.textContent = item.character;
      pillVer.textContent = item.version;
      modelNameEl.textContent = item.label;
    }
    renderRosters();
  }

  function setStatus(message, kind = '') {
    statusBanner.textContent = message;
    statusBanner.className = 'status-banner' + (kind === 'ok' || kind === 'err' ? ` ${kind}` : '');
    pillDot.className = 'status-dot' + (kind ? ` ${kind}` : '');
  }

  function updateStats(mesh, item) {
    const geo = mesh?.geometry;
    const verts = geo?.attributes?.position?.count;
    const bones = mesh?.skeleton?.bones?.length;
    const mats = Array.isArray(mesh?.material) ? mesh.material.length : mesh?.material ? 1 : 0;
    const morphs = Object.keys(mesh?.morphTargetDictionary || {}).length;

    const vertsText = verts ? verts.toLocaleString('zh-CN') : '—';
    const bonesText = bones ? bones.toLocaleString('zh-CN') : '—';

    statVertices.textContent = vertsText;
    statBones.textContent = bonesText;
    statMaterials.textContent = String(mats);
    statMorphs.textContent = String(morphs);
    modelNameEl.textContent = item?.label || '尚未载入';

    footerVertices.textContent = `${vertsText} 顶点`;
    footerBones.textContent = `${bonesText} 骨骼`;
    footerMaterials.textContent = `${mats} 材质`;
  }

  return {
    setCatalog,
    setActive,
    setStatus,
    updateStats,
    closePopover: () => setPopoverOpen(false)
  };
}
