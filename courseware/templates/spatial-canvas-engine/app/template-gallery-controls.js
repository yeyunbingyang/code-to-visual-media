function createTemplateGalleryControls() {
  const portal = window.COURSEWARE_PORTAL;
  const panel = document.getElementById('templateGalleryActions');
  const dialog = document.getElementById('templateGalleryPreview');
  const previewTitle = document.getElementById('templateGalleryPreviewTitle');
  const frameSlot = document.getElementById('templateGalleryFrame');
  let activeBoard;

  dialog.addEventListener('close', () => frameSlot.replaceChildren());

  function button(label, action) {
    const node = document.createElement('button');
    node.className = 'tool-btn';
    node.type = 'button';
    node.textContent = label;
    node.addEventListener('click', action);
    return node;
  }

  function openInstance(board, instance) {
    const returnUrl = new URL(window.location.href);
    returnUrl.hash = board.id;
    portal.openTemplatePortal(board.id, {
      params: instance.params,
      returnTo: returnUrl.href,
      returnLabel: '返回三维画布总览',
      returnNode: board.id
    });
  }

  function preview(board, instance) {
    if (dialog.open) return;
    previewTitle.textContent = instance.label;
    const frame = document.createElement('iframe');
    frame.title = instance.label;
    frame.src = portal.resolveTemplateUrl(board.id, instance.params);
    frameSlot.replaceChildren(frame);
    dialog.showModal();
  }

  return function update(board, visible) {
    panel.hidden = !visible || !board;
    if (!board || board === activeBoard) return;
    activeBoard = board;
    const title = document.createElement('h2');
    title.textContent = board.title;
    const category = document.createElement('p');
    category.textContent = board.categoryLabel;
    const thumb = document.createElement('img');
    thumb.src = board.thumb;
    thumb.alt = '';
    const label = document.createElement('label');
    label.textContent = '预览实例';
    const select = document.createElement('select');
    select.id = 'templateGalleryInstance';
    label.htmlFor = select.id;
    const direct = document.createElement('div');
    direct.className = 'template-gallery-buttons';
    for (const instance of board.instances) {
      const option = new Option(instance.label, instance.id, instance.default, instance.default);
      select.add(option);
      direct.append(button(instance.label, () => openInstance(board, instance)));
    }
    const selectedInstance = () => board.instances[select.selectedIndex];
    const actions = document.createElement('div');
    actions.className = 'template-gallery-buttons';
    if (window.parent === window) {
      actions.append(button('画布内实时预览', () => preview(board, selectedInstance())));
    }
    actions.append(button('钻入全屏', () => openInstance(board, selectedInstance())));
    panel.replaceChildren(title, category, thumb, direct, label, select, actions);
  };
}
