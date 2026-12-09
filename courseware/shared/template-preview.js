function createTemplatePreview() {
  const portal = window.COURSEWARE_PORTAL;
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="templateGalleryPreview" aria-labelledby="templateGalleryPreviewTitle">
      <header class="template-preview-header">
        <h2 id="templateGalleryPreviewTitle"></h2>
        <form method="dialog">
          <button id="templateGalleryFullscreen" type="button" class="template-preview-button">进入全屏</button>
          <button type="submit" class="template-preview-button" autofocus>关闭预览</button>
        </form>
      </header>
      <div id="templateGalleryChoices" role="group" aria-label="切换预览实例" hidden></div>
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

  function selectInstance(instance) {
    active.instance = instance;
    title.textContent = instance.label;
    for (const button of choices.children) {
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
    const instances = portal.listVisibleInstances(templateId);
    const instance = instances.find(item => item.id === instanceId)
      || instances.find(item => item.default) || instances[0];
    if (!instance) return;
    active = { templateId, instance, boardId, trigger, returnLabel, returnTo };
    if (window.parent !== window) {
      openInstance(active);
      return;
    }
    choices.hidden = instances.length < 2;
    choices.replaceChildren(...instances.map(item => {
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
