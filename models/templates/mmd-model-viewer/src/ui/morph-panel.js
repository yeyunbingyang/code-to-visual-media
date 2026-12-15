const MORPH_LABELS = {
  'にこり': '舒展眉',
  '悲し': '悲伤眉',
  '怒り': '皱眉',
  '前': '眉毛前移',
  '上': '抬眉',
  '下': '压眉',
  '真面目': '严肃眉',
  '困る': '苦恼眉',
  'にっこり': '放松眉',
  'はばたき幅大': '大幅振翼',
  'はばたき幅小': '小幅振翼',
  'はばたき速度': '振翼速度',
  '翼初期角度': '翅膀初始角度',
  'まばたき': '眨眼',
  '笑い': '笑眼',
  'びっくり': '惊讶睁眼',
  'ウィンク': '单眼眨',
  'ウィンク２': '单眼眨 2',
  'ｳｨﾝｸ２右': '右眼眨 2',
  'じと目': '半眯眼',
  '怒り目２': '锐利眼神',
  '怒り目': '生气眼神',
  '悲しむ': '悲伤眼神',
  '眼角下': '眼角下垂',
  '下眼上': '抬下眼睑',
  '喜び': '喜悦眼神',
  'ｷﾘｯ': '锐利眼神',
  'あ': '啊口型',
  'い': '衣口型',
  'う': '乌口型',
  'え': '诶口型',
  'お': '哦口型',
  'ワ': '张嘴笑',
  '歯上': '牙齿上移',
  '歯下': '牙齿下移',
  '口上': '嘴巴上移',
  '口下': '嘴巴下移',
  '口右': '嘴巴右移',
  '口左': '嘴巴左移',
  '口横広げ': '横向拉宽嘴巴',
  '口横狭め': '横向收窄嘴巴',
  '口角下げ': '压低嘴角',
  '口角上げ': '抬起嘴角',
  '□': '方形张口',
  'あ2': '啊口型 2',
  'ワ2': '张嘴笑 2',
  'え2': '诶口型 2',
  'にやり': '得意笑',
  'ワ２': '张嘴笑 2',
  '披风消': '隐藏披风',
  '隐藏面纱': '隐藏面纱'
};

export function morphLabel(name) {
  if (Object.hasOwn(MORPH_LABELS, name)) return MORPH_LABELS[name];
  const side = name.at(-1);
  const base = name.slice(0, -1);
  if ((side === '左' || side === '右') && Object.hasOwn(MORPH_LABELS, base)) {
    if (base === 'ウィンク' || base === 'ウィンク２') {
      return `${side}眼眨${base.endsWith('２') ? ' 2' : ''}`;
    }
    return `${side}侧${MORPH_LABELS[base]}`;
  }
  return name;
}

export function createMorphPanel({ getCurrentMesh, hasFaceRig, onFaceStateChange }) {
  const host = document.getElementById('morphControls');
  const faceBadge = document.getElementById('faceBadge');

  let faceOpen = false;
  let faceHover = false;
  let toggleFaceBtn = null;

  function notifyFace(activeLabel, pct) {
    if (activeLabel) {
      faceBadge.textContent = `${activeLabel} · ${pct}%`;
      faceBadge.hidden = false;
    } else {
      faceBadge.hidden = true;
    }
    onFaceStateChange?.({ faceOpen, faceHover });
  }

  function syncToggleButton(isWindowOpen) {
    if (!toggleFaceBtn) return;
    toggleFaceBtn.textContent = isWindowOpen ? '隐藏特写' : '显示特写';
    toggleFaceBtn.setAttribute('aria-expanded', String(isWindowOpen));
  }

  function setFaceOpen(open) {
    faceOpen = Boolean(open);
    if (!open) faceHover = false;
    onFaceStateChange?.({ faceOpen, faceHover });
  }

  function reset() {
    faceHover = false;
    faceBadge.hidden = true;
    toggleFaceBtn = null;
    host.replaceChildren();
    const empty = document.createElement('div');
    empty.className = 'morph-empty';
    empty.textContent = '载入角色后显示表情控制。';
    host.append(empty);
    onFaceStateChange?.({ faceOpen, faceHover });
  }

  let syncWeight = () => {};
  function build(mesh) {
    syncWeight = () => {};
    host.replaceChildren();
    toggleFaceBtn = null;
    faceHover = false;

    const entries = Object.entries(mesh?.morphTargetDictionary || {}).map(([name, index]) => ({
      name,
      index,
      label: morphLabel(name)
    }));
    const influences = mesh?.onHoverExpression ? mesh.morphTargetInfluences.slice() : mesh?.morphTargetInfluences || [];

    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'morph-empty';
      empty.textContent = '该模型没有可用的 Morph 表情目标。';
      host.append(empty);
      notifyFace(null, 0);
      return;
    }

    const top = document.createElement('div');
    top.className = 'morph-top';

    const head = document.createElement('div');
    head.className = 'block-head';
    const title = document.createElement('h2');
    title.className = 'block-title';
    title.textContent = '表情列表';
    const count = document.createElement('span');
    count.className = 'block-meta';
    count.textContent = `${entries.length} 项`;
    head.append(title, count);

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'field-input';
    search.placeholder = '搜索表情（中文或原名）…';
    search.setAttribute('aria-label', '搜索表情');
    top.append(head, search);

    const list = document.createElement('div');
    list.className = 'morph-scroll';
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', '选择表情，悬停可临时预览');

    const footer = document.createElement('div');
    footer.className = 'morph-pinned-footer';

    const strengthHead = document.createElement('div');
    strengthHead.className = 'morph-strength-head';
    const strengthLabel = document.createElement('span');
    strengthLabel.textContent = '未选择表情';
    const strengthPct = document.createElement('span');
    strengthPct.className = 'morph-strength-pct';
    strengthPct.textContent = '0%';
    strengthHead.append(strengthLabel, strengthPct);

    const range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.max = '1';
    range.step = '0.01';
    range.value = '0';
    range.disabled = true;
    range.setAttribute('aria-label', '所选表情强度');

    const actions = document.createElement('div');
    actions.className = 'btn-row';
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn';
    clearBtn.textContent = '清除表情';

    const faceToggle = document.createElement('button');
    faceToggle.type = 'button';
    faceToggle.id = 'toggleFace';
    faceToggle.className = 'btn soft-gold';
    faceToggle.setAttribute('aria-controls', 'faceWindow');
    faceToggle.disabled = !hasFaceRig();
    toggleFaceBtn = faceToggle;

    actions.append(clearBtn, faceToggle);
    footer.append(strengthHead, range, actions);

    let selected = entries.find(entry=>entry.name===mesh.animation?.selectedExpression) || entries.find(entry => influences[entry.index] > 0) || null;
    if (selected) {
      range.value = String(influences[selected.index]);
      range.disabled = false;
    }
    let hovered = null;
    syncWeight = weights => {
      if (!selected || hovered || range.matches(':active')) return;
      const value = Math.round(weights[selected.index] * 100) / 100;
      if(Number(range.value) !== value) {
        range.value = String(value);
        updateSelectionUI();
      }
    };

    function applyExpression() {
      influences.fill(0);
      let badgeLabel = null;
      let badgePct = 0;

      if (hovered) {
        influences[hovered.index] = 1;
        badgeLabel = hovered.label;
        badgePct = 100;
      } else if (selected) {
        const val = Number(range.value);
        influences[selected.index] = val;
        badgeLabel = selected.label;
        badgePct = Math.round(val * 100);
      }

      faceHover = Boolean(hovered);
      mesh.onHoverExpression?.(hovered?.name ?? null);
      notifyFace(badgeLabel, badgePct);
    }

    function updateSelectionUI() {
      const pct = Math.round(Number(range.value) * 100);
      strengthLabel.textContent = selected ? `当前强度 · ${selected.label}` : '未选择表情';
      strengthPct.textContent = selected ? `${pct}%` : '0%';

      for (const btn of list.querySelectorAll('.morph-row-btn')) {
        const idx = Number(btn.dataset.index);
        const isSel = selected?.index === idx;
        btn.setAttribute('aria-pressed', String(isSel));
        const meta = btn.querySelector('.morph-row-meta');
        if (meta) {
          meta.textContent = isSel ? `${pct}%` : btn.dataset.rawName;
        }
      }
      applyExpression();
    }

    function preview(entry) {
      if (getCurrentMesh() !== mesh) return;
      hovered = entry;
      applyExpression();
    }

    function drawList() {
      hovered = null;
      const query = search.value.trim().toLowerCase();
      const matches = entries.filter(
        entry => entry.label.toLowerCase().includes(query) || entry.name.toLowerCase().includes(query)
      );
      count.textContent = query ? `${matches.length} / ${entries.length}` : `${entries.length} 项`;
      list.replaceChildren();

      for (const entry of matches) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'morph-row-btn';
        btn.dataset.index = String(entry.index);
        btn.dataset.rawName = entry.name === entry.label ? '' : entry.name;
        btn.title = entry.label === entry.name ? entry.label : `${entry.label}（${entry.name}）`;

        const left = document.createElement('span');
        left.className = 'morph-row-label';
        left.textContent = entry.label;

        const right = document.createElement('span');
        right.className = 'morph-row-meta';
        right.textContent = entry.name === entry.label ? '' : entry.name;

        btn.append(left, right);

        btn.addEventListener('pointerenter', event => {
          if (event.pointerType !== 'touch') preview(entry);
        });
        btn.addEventListener('pointerleave', () => {
          if (hovered === entry) preview(null);
        });
        btn.addEventListener('focus', () => {
          if (btn.matches(':focus-visible')) preview(entry);
        });
        btn.addEventListener('blur', () => {
          if (hovered === entry) preview(null);
        });
        btn.addEventListener('click', () => {
          if (getCurrentMesh() !== mesh) return;
          selected = entry;
          hovered = null;
          range.value = '1';
          range.disabled = false;
          faceOpen = true;
          updateSelectionUI();
          mesh.onExpression?.(selected.name, 1);
        });
        list.append(btn);
      }

      if (!matches.length) {
        const empty = document.createElement('div');
        empty.className = 'morph-empty';
        empty.textContent = '没有匹配的表情。';
        list.append(empty);
      }
      updateSelectionUI();
    }

    list.addEventListener('pointerleave', () => preview(null));
    search.addEventListener('input', drawList);
    range.addEventListener('input', () => {
      hovered = null;
      updateSelectionUI();
      if (selected) mesh.onExpression?.(selected.name, Number(range.value), false);
    });
    range.addEventListener('change', () => {
      if (selected) mesh.onExpression?.(selected.name, Number(range.value));
    });
    clearBtn.addEventListener('click', () => {
      const name = selected?.name;
      selected = null;
      hovered = null;
      range.value = '0';
      range.disabled = true;
      updateSelectionUI();
      mesh.onExpression?.(name ?? null, 0);
    });
    faceToggle.addEventListener('click', () => {
      faceOpen = !faceOpen;
      hovered = null;
      applyExpression();
    });

    host.append(top, list, footer);
    drawList();
  }

  return {
    syncWeight: weights => syncWeight(weights),
    build,
    reset,
    setFaceOpen,
    syncToggleButton,
    isFaceOpen: () => faceOpen,
    isFaceHover: () => faceHover
  };
}
