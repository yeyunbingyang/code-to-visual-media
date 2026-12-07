function createComponentDetails() {
  const panel = document.getElementById('componentDetails');
  const openButton = document.getElementById('openComponentDetails');
  const closeButton = document.getElementById('closeComponentDetails');
  const heading = document.getElementById('componentDetailsTitle');
  const summary = document.getElementById('componentDetailsSummary');
  const context = document.getElementById('componentDetailsContext');
  const tabs = [...panel.querySelectorAll('[role="tab"]')];
  const sections = Object.fromEntries([...panel.querySelectorAll('[role="tabpanel"]')]
    .map(section => [section.dataset.detailsSection, section]));
  const wide = matchMedia('(min-width: 1280px)');
  const openByMode = {wide:false, narrow:false, immersive:false};
  let supported = false;
  let enabled = true;
  let immersive = false;
  let mode = 'wide';
  let objectKey;
  let segmentKey;
  let activeTab = 'animation';

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function updateVisibility() {
    mode = immersive ? 'immersive' : wide.matches ? 'wide' : 'narrow';
    const available = enabled && supported;
    const open = available && openByMode[mode];
    panel.hidden = !open;
    openButton.hidden = !available || open;
    openButton.setAttribute('aria-expanded', String(open));
    document.body.dataset.detailsOpen = String(open);
    document.body.dataset.detailsDocked = String(open && mode === 'wide');
  }

  function showTab(key, focus = false) {
    if (activeTab !== key) panel.querySelector('.component-details-scroll').scrollTop = 0;
    activeTab = key;
    for (const tab of tabs) {
      const selected = tab.dataset.detailsTab === key;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
      sections[tab.dataset.detailsTab].hidden = !selected;
      if (selected && focus) tab.focus();
    }
  }

  function renderSteps(steps) {
    const list = element('ol', null, 'component-step-list');
    for (const [label, text, diagram] of steps) {
      const row = element('li', null, 'component-step');
      const copy = element('div', null, 'component-step-copy');
      copy.append(element('h3', label), element('p', text));
      const figure = element('span', null, 'component-step-diagram');
      figure.dataset.diagram = diagram;
      figure.setAttribute('aria-hidden', 'true');
      const parts = {grid:8,converge:4,diverge:4,layers:3,lift:2,turn:2,read:3,select:2};
      for (let i = 0; i < parts[diagram]; i++) figure.append(element('i'));
      row.append(copy, figure);
      list.append(row);
    }
    sections.animation.replaceChildren(list);
  }

  function renderEntries(key, entries) {
    const list = element('dl', null, 'component-details-entries');
    for (const [label, text] of entries) {
      const entry = element('div');
      entry.append(element('dt', label), element('dd', text));
      list.append(entry);
    }
    sections[key].replaceChildren(list);
  }

  function close() {
    if (panel.hidden) return false;
    openByMode[mode] = false;
    updateVisibility();
    openButton.focus({preventScroll:true});
    return true;
  }

  openButton.addEventListener('click', () => {
    openByMode[mode] = true;
    updateVisibility();
    tabs.find(tab => tab.dataset.detailsTab === activeTab).focus({preventScroll:true});
  });
  closeButton.addEventListener('click', close);
  wide.addEventListener('change', () => {
    const hadFocus = panel.contains(document.activeElement);
    updateVisibility();
    if (hadFocus && panel.hidden && !openButton.hidden) openButton.focus({preventScroll:true});
  });
  panel.addEventListener('click', event => {
    const tab = event.target.closest('[data-details-tab]');
    if (tab) showTab(tab.dataset.detailsTab);
  });
  panel.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const next = {ArrowLeft:(index+tabs.length-1)%tabs.length, ArrowRight:(index+1)%tabs.length,
      Home:0, End:tabs.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    showTab(tabs[next].dataset.detailsTab,true);
  });

  return {
    sync(isEnabled, isImmersive) {
      enabled = isEnabled;
      immersive = isImmersive;
      updateVisibility();
    },
    closeFromKeyboard(target) {
      return (mode !== 'wide' || panel.contains(target)) && close();
    },
    get inset() { return panel.hidden ? 0 : panel.offsetWidth; },
    get reserved() { return mode === 'wide' ? this.inset : 0; },
    render(parent, child, branch, observation) {
      const details = COURSE_COMPONENT_DETAILS[parent.id];
      supported = Boolean(details);
      updateVisibility();
      const key = branch?.id || child?.id || parent.id;
      if (!details || objectKey === key) return;
      objectKey = key;
      segmentKey = null;
      context.hidden = true;
      heading.textContent = branch ? child.label + ' · ' + branch.label : (child || parent).label;
      summary.textContent = branch?.desc || child?.desc || parent.desc;
      panel.querySelector('.component-details-scroll').scrollTop = 0;

      const steps = COURSE_MOTION_STEPS[child?.motion] || details.steps;
      if (branch?.id.endsWith('-base')) {
        renderSteps([['选中底座','进入该肖像的正面位置。','select'],['卡面穿过插槽','底座固定，只有卡面与衬卡高度改变。','lift'],['再次收回','插槽遮住下降后的卡面。','layers']]);
      } else if (branch?.id.endsWith('-image')) {
        renderSteps([['展开画像','从底座升起被选中的画面。','lift'],['观察画面','在平视中对照纹样、光线与材质。','read'],['返回总览','切回鸟瞰可查看同一块底板上的三幅画像。','grid']]);
      } else {
        renderSteps(steps);
      }
      renderEntries('structure', observation ? [['当前肖像',observation],...details.structure] : details.structure);
      const motionTechnology = COURSE_MOTION_TECHNOLOGY[child?.motion];
      renderEntries('technology', motionTechnology ? [motionTechnology,...details.technology] : details.technology);
      const selectedMotion = COURSE_MOTION_STEPS[child?.motion];
      renderEntries('interaction', selectedMotion
        ? [['当前演示',child.desc],...details.interaction] : details.interaction);
    },
    setSegment(index, label) {
      if (objectKey !== 'holographic-space' || segmentKey === index) return;
      segmentKey = index;
      context.hidden = false;
      context.textContent = '当前段落 · ' + label;
    }
  };
}
