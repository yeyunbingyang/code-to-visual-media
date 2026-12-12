/* Courseware Shared · 风格分类 / 模板集 / 实例管理后台 */
(function (global) {
  'use strict';

  function createCoursewareAdmin(options = {}) {
    const portal = global.COURSEWARE_PORTAL;
    if (!portal) return null;

    let dialog = document.getElementById('coursewareAdminDialog');
    if (!dialog) {
      document.body.insertAdjacentHTML('beforeend', `
        <dialog id="coursewareAdminDialog" aria-labelledby="cwAdminHeading">
          <header class="cw-admin-head">
            <div class="cw-admin-tabs" role="tablist" aria-label="后台管理分区">
              <button type="button" class="cw-admin-tab" role="tab" data-tab="styles" aria-selected="true">风格分类</button>
              <button type="button" class="cw-admin-tab" role="tab" data-tab="sets" aria-selected="false">模板集</button>
              <button type="button" class="cw-admin-tab" role="tab" data-tab="instances" aria-selected="false">实例管理</button>
            </div>
            <div class="cw-admin-head-actions">
              <span class="cw-admin-status" id="cwAdminStatus" role="status"></span>
              <button type="button" class="cw-admin-btn" id="cwAdminClose">关闭</button>
            </div>
          </header>
          <div class="cw-admin-body" id="cwAdminBody"></div>
        </dialog>
      `);
      dialog = document.getElementById('coursewareAdminDialog');
    }

    const body = document.getElementById('cwAdminBody');
    const statusEl = document.getElementById('cwAdminStatus');
    const closeBtn = document.getElementById('cwAdminClose');
    const tabButtons = [...dialog.querySelectorAll('.cw-admin-tab')];
    let activeTab = 'styles';
    let lastTrigger = null;
    let editingSetId = null;

    function flashStatus(text) {
      statusEl.textContent = text;
      clearTimeout(flashStatus._timer);
      flashStatus._timer = setTimeout(() => {
        statusEl.textContent = '';
      }, 2600);
    }

    function syncTopNavState(isOpen) {
      document.querySelectorAll('.space-overview-tab[data-admin-tab]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(isOpen && btn.dataset.adminTab === activeTab));
      });
    }

    function openTemplateAction(templateId, instanceId) {
      if (typeof options.onFocusTemplate === 'function') {
        dialog.close();
        options.onFocusTemplate(templateId, instanceId);
        return;
      }
      const inst = portal.listVisibleInstances(templateId).find(item => item.id === instanceId)
        || portal.listVisibleInstances(templateId)[0];
      portal.openTemplatePortal(templateId, {
        params: inst?.params || {},
        returnTo: global.location.href,
        returnLabel: '返回总览'
      });
    }

    function renderStylesTab() {
      const taxonomy = portal.getStyleTaxonomy();
      body.innerHTML = `
        <div class="cw-admin-lead">
          <div>
            <h2 id="cwAdminHeading">风格分类总览</h2>
            <p>按视觉材质与空间交互形态浏览全部 ${Object.keys(portal.templates).length} 个已建成模板，点击可直接聚焦或打开。</p>
          </div>
        </div>
        <div class="cw-style-grid">
          ${taxonomy.map(cat => `
            <section class="cw-style-card">
              <div class="cw-style-head">
                <span class="cw-style-title">
                  <span class="cw-style-dot" style="background:${cat.accent}"></span>
                  ${cat.label}
                </span>
                <span class="cw-style-count">${cat.templates.length} 个模板</span>
              </div>
              <p class="cw-style-desc">${cat.description}</p>
              <div class="cw-mini-list">
                ${cat.templates.map(tpl => {
                  const visibleCount = portal.listVisibleInstances(tpl.id).length;
                  return `
                    <div class="cw-mini-item">
                      <div>
                        <strong>${tpl.title}</strong>
                        <small>${tpl.subtitle} · ${visibleCount} 个可见实例</small>
                      </div>
                      <button type="button" class="cw-admin-btn" data-open-tpl="${tpl.id}">定位查看</button>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          `).join('')}
        </div>
      `;
      body.querySelectorAll('[data-open-tpl]').forEach(btn => {
        btn.addEventListener('click', () => openTemplateAction(btn.dataset.openTpl));
      });
    }

    function renderSetsTab() {
      const sets = portal.listTemplateSets();
      const allTemplates = Object.values(portal.templates);
      const editing = sets.find(s => s.id === editingSetId) || null;
      body.innerHTML = `
        <div class="cw-admin-lead">
          <div>
            <h2 id="cwAdminHeading">模板集编组管理</h2>
            <p>按教学主题或项目场景组合模板合集，支持自定义新建与编辑（本地持久化保存）。</p>
          </div>
        </div>
        <div class="cw-sets-layout">
          <div class="cw-set-cards">
            ${sets.map(set => `
              <article class="cw-set-card">
                <div class="cw-style-head">
                  <strong style="font-size:15px">${set.name}</strong>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="cw-admin-btn" data-edit-set="${set.id}">编辑</button>
                    <button type="button" class="cw-admin-btn danger" data-del-set="${set.id}">删除</button>
                  </div>
                </div>
                <p class="cw-style-desc">${set.description || '自定义模板合集'}</p>
                <div class="cw-set-chips">
                  ${set.templateIds.map(id => {
                    const tpl = portal.templates[id];
                    return tpl ? `<button type="button" class="cw-chip-btn" data-open-tpl="${tpl.id}">${tpl.title}</button>` : '';
                  }).join('')}
                </div>
              </article>
            `).join('')}
          </div>
          <form class="cw-set-form" id="cwSetForm">
            <h3>${editing ? '编辑模板集' : '新建模板集'}</h3>
            <label class="cw-field">模板集名称
              <input type="text" name="name" required placeholder="例如：科学可视化专题集" value="${editing ? editing.name : ''}">
            </label>
            <label class="cw-field">说明
              <textarea name="description" rows="2" placeholder="描述适用课程或展示场景">${editing ? editing.description : ''}</textarea>
            </label>
            <div class="cw-field">包含模板
              <div class="cw-check-grid">
                ${allTemplates.map(tpl => `
                  <label class="cw-check-item">
                    <input type="checkbox" name="templateIds" value="${tpl.id}" ${editing?.templateIds.includes(tpl.id) ? 'checked' : ''}>
                    <span>${tpl.title}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <button type="submit" class="cw-admin-btn primary">${editing ? '保存修改' : '创建模板集'}</button>
              ${editing ? '<button type="button" class="cw-admin-btn" id="cwSetCancel">取消编辑</button>' : ''}
            </div>
          </form>
        </div>
      `;
      body.querySelectorAll('[data-open-tpl]').forEach(btn => {
        btn.addEventListener('click', () => openTemplateAction(btn.dataset.openTpl));
      });
      body.querySelectorAll('[data-edit-set]').forEach(btn => {
        btn.addEventListener('click', () => {
          editingSetId = btn.dataset.editSet;
          renderSetsTab();
        });
      });
      body.querySelectorAll('[data-del-set]').forEach(btn => {
        btn.addEventListener('click', () => {
          portal.deleteTemplateSet(btn.dataset.delSet);
          if (editingSetId === btn.dataset.delSet) editingSetId = null;
          flashStatus('已删除模板集');
          renderSetsTab();
        });
      });
      const form = document.getElementById('cwSetForm');
      form?.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(form);
        portal.saveTemplateSet({
          id: editingSetId || undefined,
          name: fd.get('name'),
          description: fd.get('description'),
          templateIds: fd.getAll('templateIds')
        });
        editingSetId = null;
        flashStatus('模板集已保存');
        renderSetsTab();
      });
      document.getElementById('cwSetCancel')?.addEventListener('click', () => {
        editingSetId = null;
        renderSetsTab();
      });
    }

    function renderInstancesTab() {
      const allTemplates = Object.values(portal.templates);
      body.innerHTML = `
        <div class="cw-admin-lead">
          <div>
            <h2 id="cwAdminHeading">实例管理后台</h2>
            <p>控制各模板实例的显隐、默认启动项与显示名称，变更实时同步至 2D/3D 总览。</p>
          </div>
          <div class="cw-inst-toolbar">
            <button type="button" class="cw-admin-btn" id="cwExportJson">导出配置 JSON</button>
            <button type="button" class="cw-admin-btn" id="cwImportJson">导入配置</button>
            <button type="button" class="cw-admin-btn danger" id="cwResetAdmin">恢复默认</button>
          </div>
        </div>
        <div class="cw-inst-groups">
          ${allTemplates.map(tpl => {
            const instances = portal.listVisibleInstances(tpl.id, { includeHidden: true, includeExperimental: true });
            return `
              <section class="cw-inst-group">
                <div class="cw-inst-group-head">
                  <div>
                    <strong>${tpl.title}</strong>
                    <span style="margin-left:8px;font-size:12px;color:var(--admin-muted)">${tpl.categoryLabel} · ${instances.length} 个实例</span>
                  </div>
                  <button type="button" class="cw-admin-btn" data-open-tpl="${tpl.id}">在画布中定位</button>
                </div>
                <table class="cw-inst-table">
                  <thead>
                    <tr>
                      <th>实例 ID</th>
                      <th>显示名称</th>
                      <th>状态</th>
                      <th>默认入口</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${instances.map(inst => `
                      <tr>
                        <td><code>${inst.id}</code></td>
                        <td>
                          <input class="cw-inst-input" type="text" value="${inst.label}" data-label-tpl="${tpl.id}" data-label-inst="${inst.id}" aria-label="实例名称">
                        </td>
                        <td>
                          <span class="cw-status-pill ${inst.hiddenByAdmin ? 'is-hidden' : ''}">
                            ${inst.hiddenByAdmin ? '已隐藏' : (inst.status || 'stable')}
                          </span>
                        </td>
                        <td>
                          <input type="radio" name="def-${tpl.id}" ${inst.default ? 'checked' : ''} data-def-tpl="${tpl.id}" data-def-inst="${inst.id}" aria-label="设为默认实例">
                        </td>
                        <td style="display:flex;gap:6px;flex-wrap:wrap">
                          <button type="button" class="cw-admin-btn" data-toggle-tpl="${tpl.id}" data-toggle-inst="${inst.id}" data-hidden="${inst.hiddenByAdmin}">
                            ${inst.hiddenByAdmin ? '恢复显示' : '隐藏'}
                          </button>
                          <button type="button" class="cw-admin-btn primary" data-run-tpl="${tpl.id}" data-run-inst="${inst.id}">打开</button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </section>
            `;
          }).join('')}
        </div>
      `;

      body.querySelectorAll('[data-open-tpl]').forEach(btn => {
        btn.addEventListener('click', () => openTemplateAction(btn.dataset.openTpl));
      });
      body.querySelectorAll('[data-run-tpl]').forEach(btn => {
        btn.addEventListener('click', () => {
          const inst = portal.listVisibleInstances(btn.dataset.runTpl, { includeHidden: true })
            .find(item => item.id === btn.dataset.runInst);
          portal.openTemplatePortal(btn.dataset.runTpl, {
            params: inst?.params || {},
            returnTo: global.location.href,
            returnLabel: '返回总览'
          });
        });
      });
      body.querySelectorAll('[data-def-tpl]').forEach(radio => {
        radio.addEventListener('change', () => {
          portal.updateInstanceConfig(radio.dataset.defTpl, radio.dataset.defInst, { default: true });
          flashStatus('默认入口已更新');
        });
      });
      body.querySelectorAll('[data-toggle-tpl]').forEach(btn => {
        btn.addEventListener('click', () => {
          const currentlyHidden = btn.dataset.hidden === 'true';
          portal.updateInstanceConfig(btn.dataset.toggleTpl, btn.dataset.toggleInst, { hidden: !currentlyHidden });
          flashStatus(currentlyHidden ? '已恢复显示' : '已隐藏实例');
          renderInstancesTab();
        });
      });
      body.querySelectorAll('[data-label-tpl]').forEach(input => {
        input.addEventListener('change', () => {
          portal.updateInstanceConfig(input.dataset.labelTpl, input.dataset.labelInst, { label: input.value.trim() });
          flashStatus('实例名称已保存');
        });
      });
      document.getElementById('cwExportJson')?.addEventListener('click', () => {
        const blob = new Blob([portal.exportAdminJson()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'courseware-admin-config.json';
        a.click();
        URL.revokeObjectURL(a.href);
        flashStatus('已导出配置 JSON');
      });
      document.getElementById('cwImportJson')?.addEventListener('click', () => {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = 'application/json';
        picker.addEventListener('change', async () => {
          const file = picker.files?.[0];
          if (!file) return;
          try {
            portal.importAdminJson(await file.text());
            flashStatus('配置已导入并生效');
            renderInstancesTab();
          } catch {
            flashStatus('导入失败：JSON 格式无效');
          }
        });
        picker.click();
      });
      document.getElementById('cwResetAdmin')?.addEventListener('click', () => {
        portal.resetAdminState();
        flashStatus('已恢复默认实例配置');
        renderInstancesTab();
      });
    }

    function renderActiveTab() {
      tabButtons.forEach(btn => btn.setAttribute('aria-selected', String(btn.dataset.tab === activeTab)));
      syncTopNavState(dialog.open);
      if (activeTab === 'styles') renderStylesTab();
      else if (activeTab === 'sets') renderSetsTab();
      else renderInstancesTab();
    }

    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        renderActiveTab();
      });
    });

    closeBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      syncTopNavState(false);
      lastTrigger?.focus({ preventScroll: true });
      lastTrigger = null;
    });

    const api = {
      open(tab = 'styles', trigger = null) {
        activeTab = ['styles', 'sets', 'instances'].includes(tab) ? tab : 'styles';
        lastTrigger = trigger;
        if (!dialog.open) dialog.showModal();
        renderActiveTab();
      },
      close() {
        if (dialog.open) dialog.close();
      }
    };
    global.COURSEWARE_ADMIN = api;
    return api;
  }

  global.createCoursewareAdmin = createCoursewareAdmin;
})(window);
