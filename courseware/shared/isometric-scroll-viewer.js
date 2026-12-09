(() => {
  'use strict';
  const T = window.THREE;
  const data = window.ISOMETRIC_SCROLL_VIEW_DATA;
  if (!T || !data || !window.createIsometricScrollEngine) return;

  window.COURSEWARE_PORTAL?.mountReturnButton(document.getElementById('topLeftPlaque'));

  const actTitle = document.getElementById('actTitle');
  const actMeta = document.getElementById('actMeta');
  const actDesc = document.getElementById('actDesc');
  const actInd = document.getElementById('actIndicator');
  const btnPrev = document.getElementById('btnPrevAct');
  const btnNext = document.getElementById('btnNextAct');
  const btnTour = document.getElementById('btnAutoTour');
  const hsCard = document.getElementById('hotspotCard');

  const engine = window.createIsometricScrollEngine({
    THREE: T,
    stage: document.getElementById('stage'),
    data,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)'),
    onActChange(idx, act) {
      actTitle.textContent = act.title;
      actMeta.textContent = act.meta;
      actDesc.textContent = act.desc;
      actInd.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(data.acts.length).padStart(2, '0')}`;
      btnPrev.disabled = idx === 0;
      btnNext.disabled = idx === data.acts.length - 1;
    },
    onHotspotSelect(hs) {
      document.getElementById('hsTitle').textContent = hs.title;
      document.getElementById('hsBody').textContent = hs.body;
      hsCard.hidden = false;
    }
  });

  document.getElementById('hsClose').addEventListener('click', () => { hsCard.hidden = true; });
  document.getElementById('btnOverview').addEventListener('click', () => { stopTour(); engine.setAutoRotate?.(false); document.getElementById('btnAutoRot').setAttribute('aria-pressed', 'false'); engine.goToAct(0); });
  const btnAutoRot = document.getElementById('btnAutoRot');
  document.getElementById('btnRotL').addEventListener('click', () => { engine.rotateBy?.(-Math.PI * 0.25); btnAutoRot.setAttribute('aria-pressed', 'false'); });
  document.getElementById('btnRotR').addEventListener('click', () => { engine.rotateBy?.(Math.PI * 0.25); btnAutoRot.setAttribute('aria-pressed', 'false'); });
  btnAutoRot.addEventListener('click', () => {
    const next = !(engine.isAutoRotate && engine.isAutoRotate());
    engine.setAutoRotate?.(next);
    btnAutoRot.setAttribute('aria-pressed', String(next));
  });
  const btnFreeOrbit = document.getElementById('btnFreeOrbit');
  btnFreeOrbit.addEventListener('click', () => {
    const next = !(engine.isFreeOrbit && engine.isFreeOrbit());
    engine.setFreeOrbit?.(next);
    btnFreeOrbit.setAttribute('aria-pressed', String(next));
  });
  function activateView(mode) {
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
    engine.setViewMode(mode);
  }
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => activateView(btn.dataset.view));
  });
  document.getElementById('todSelect').addEventListener('change', e => {
    engine.setTimeOfDay(e.target.value);
    document.documentElement.dataset.theme = e.target.value === 'dusk' ? 'dark' : '';
  });
  let roofsVisible = true;
  document.getElementById('btnRoof').addEventListener('click', e => {
    roofsVisible = !roofsVisible;
    engine.setRoofVisible(roofsVisible);
    e.currentTarget.setAttribute('aria-pressed', String(!roofsVisible));
  });
  if (engine.hasPostFX && engine.hasPostFX()) {
    const btnPost = document.getElementById('btnPostFX');
    btnPost.hidden = false;
    let postOn = engine.isPostFXEnabled ? engine.isPostFXEnabled() : true;
    btnPost.setAttribute('aria-pressed', String(postOn));
    btnPost.addEventListener('click', () => {
      postOn = !postOn;
      engine.setPostFXEnabled(postOn);
      btnPost.setAttribute('aria-pressed', String(postOn));
    });
  }

  let tourTimer = null;
  function stopTour() {
    if (tourTimer) { clearInterval(tourTimer); tourTimer = null; }
    btnTour.querySelector('.btn-label').textContent = '自动游览';
  }
  btnPrev.addEventListener('click', () => { stopTour(); engine.goToAct(engine.getCurrentAct() - 1); });
  btnNext.addEventListener('click', () => { stopTour(); engine.goToAct(engine.getCurrentAct() + 1); });
  btnTour.addEventListener('click', () => {
    if (tourTimer) { stopTour(); return; }
    btnTour.querySelector('.btn-label').textContent = '暂停游览';
    tourTimer = setInterval(() => engine.goToAct((engine.getCurrentAct() + 1) % data.acts.length), 3600);
  });

  window.addEventListener('keydown', e => {
    if (e.target instanceof Element && e.target.closest('select, input, textarea, [contenteditable]')) return;
    if (e.key === '0') engine.goToAct(0);
    else if (e.key === '3') activateView('bird');
    else if (e.key === '2') activateView('ground');
    else if (e.key === '1') activateView('front');
    else if (e.key === 'q' || e.key === 'Q') { engine.rotateBy?.(-Math.PI * 0.25); btnAutoRot.setAttribute('aria-pressed', 'false'); }
    else if (e.key === 'e' || e.key === 'E') { engine.rotateBy?.(Math.PI * 0.25); btnAutoRot.setAttribute('aria-pressed', 'false'); }
    else if (e.key === 'ArrowRight') { stopTour(); engine.goToAct(engine.getCurrentAct() + 1); }
    else if (e.key === 'ArrowLeft') { stopTour(); engine.goToAct(engine.getCurrentAct() - 1); }
    else if (e.key === 'Escape') hsCard.hidden = true;
  });

  window.IsometricScrollApp = { engine };
})();
