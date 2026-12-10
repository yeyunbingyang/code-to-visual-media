function createTemplatePreview() {
  const portal = window.COURSEWARE_PORTAL;
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="templateGalleryPreview" aria-labelledby="templateGalleryPreviewTitle">
      <header class="template-preview-header">
        <div class="template-preview-heading">
          <span class="template-preview-kicker">快速预览</span>
          <h2 id="templateGalleryPreviewTitle"></h2>
        </div>
        <form method="dialog">
          <button id="templateGalleryFullscreen" type="button" class="template-preview-button">进入完整页面 →</button>
          <button type="submit" class="template-preview-button" autofocus>关闭预览</button>
        </form>
      </header>
      <div id="templateGalleryChoices" role="group" aria-label="切换预览实例"></div>
      <div id="templateGalleryFrame"></div>
      <p id="templateGalleryStatus" role="status" hidden>正在加载实例…</p>
    </dialog>`);
  const dialog = document.getElementById('templateGalleryPreview');
  const title = document.getElementById('templateGalleryPreviewTitle');
  const choices = document.getElementById('templateGalleryChoices');
  const frameSlot = document.getElementById('templateGalleryFrame');
  const status = document.getElementById('templateGalleryStatus');
  const fullscreen = document.getElementById('templateGalleryFullscreen');
  let active;

  function openInstance({ templateId, instance, boardId, returnLabel, returnTo }) {
    const returnUrl = new URL(returnTo || window.location.href);
    if (boardId) returnUrl.hash = boardId;
    portal.openTemplatePortal(templateId, {
      params: instance.params,
      returnTo: returnUrl.href,
      returnLabel: returnLabel || '返回三维画布总览',
      returnNode: boardId
    });
  }

  function listPreviewInstances(templateId) {
    const raw = portal.listVisibleInstances(templateId) || [];
    // Prevent self-recursion when previewing spatial-canvas-engine from inside template-gallery
    if (templateId === 'spatial-canvas-engine' && document.body?.dataset?.activeSpace === 'template-gallery') {
      const filtered = raw.filter(item => item.id !== 'template-gallery');
      if (filtered.length) return filtered;
    }
    return raw;
  }

  function selectInstance(instance) {
    active.instance = instance;
    const tplTitle = portal.templates?.[active.templateId]?.title || '';
    title.textContent = tplTitle ? `${tplTitle} · ${instance.label}` : instance.label;
    for (const button of choices.querySelectorAll('button[data-instance]')) {
      button.setAttribute('aria-pressed', String(button.dataset.instance === instance.id));
    }
    frameSlot.setAttribute('aria-busy', 'true');
    status.hidden = false;
    const frame = document.createElement('iframe');
    frame.title = instance.label;
    frame.src = portal.resolveTemplateUrl(active.templateId, instance.params);
    frame.addEventListener('load', () => {
      if (frame.parentElement !== frameSlot) return;
      frameSlot.removeAttribute('aria-busy');
      status.hidden = true;
      frame.contentDocument?.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.defaultPrevented && dialog.open) dialog.close();
      });
    });
    frameSlot.replaceChildren(frame);
  }

  fullscreen.addEventListener('click', () => {
    if (active) openInstance(active);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    frameSlot.replaceChildren();
    choices.replaceChildren();
    active?.trigger?.focus({ preventScroll: true });
    active = null;
  });

  return function preview(templateId, { instanceId, boardId, trigger, returnLabel, returnTo } = {}) {
    const instances = listPreviewInstances(templateId);
    const instance = instances.find(item => item.id === instanceId)
      || instances.find(item => item.default) || instances[0];
    if (!instance) return;
    active = { templateId, instance, boardId, trigger, returnLabel, returnTo };
    if (window.parent !== window) {
      openInstance(active);
      return;
    }
    choices.hidden = false;
    const labelSpan = document.createElement('span');
    labelSpan.className = 'template-preview-choices-label';
    labelSpan.textContent = instances.length > 1 ? `切换实例（${instances.length}）` : '当前实例';
    choices.replaceChildren(labelSpan, ...instances.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'template-preview-button';
      button.dataset.instance = item.id;
      button.textContent = item.label;
      button.addEventListener('click', () => {
        if (item !== active.instance) selectInstance(item);
      });
      return button;
    }));
    selectInstance(instance);
    if (!dialog.open) dialog.showModal();
    choices.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
}
