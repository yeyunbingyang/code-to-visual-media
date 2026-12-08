(() => {
  const data = window.PROJECT_MAP_DATA;
  if (!data) return;

  const state = {
    view: "gallery",
    direction: "all",
    query: "",
    activeTemplateId: data.templates[0].id,
    activeDocPath: "docs/PROJECT_MAP.md",
    docHistory: [],
    portStatus: new Map()
  };

  const QUICK_DOCS = [
    { label: "项目地图", path: "docs/PROJECT_MAP.md" },
    { label: "仓库总览", path: "README.md" },
    { label: "制作方法论", path: "docs/METHODOLOGY.md" },
    { label: "协作规则", path: "AGENTS.md" }
  ];

  const els = {
    viewTabs: document.getElementById("view-tabs"),
    viewGallery: document.getElementById("view-gallery"),
    viewDetail: document.getElementById("view-detail"),
    viewSkills: document.getElementById("view-skills"),
    viewDocs: document.getElementById("view-docs"),
    docQuickTabs: document.getElementById("doc-quick-tabs"),
    docBackBtn: document.getElementById("doc-back-btn"),
    docCurrentPath: document.getElementById("doc-current-path"),
    docRawLink: document.getElementById("doc-raw-link"),
    docToc: document.getElementById("doc-toc"),
    docArticle: document.getElementById("doc-article"),
    intentList: document.getElementById("intent-list"),
    directionTabs: document.getElementById("direction-tabs"),
    searchInput: document.getElementById("search-input"),
    resultsMeta: document.getElementById("results-meta"),
    templateGrid: document.getElementById("template-grid"),
    templateTabstrip: document.getElementById("template-tabstrip"),
    detailStage: document.getElementById("template-detail-stage"),
    skillsGrid: document.getElementById("skills-grid"),
    portSummary: document.getElementById("port-summary"),
    portSummaryText: document.getElementById("port-summary-text"),
    recheckBtn: document.getElementById("recheck-ports-btn"),
    lightbox: document.getElementById("lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCaption: document.getElementById("lightbox-caption"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  const ICONS = {
    external: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M11.5 4.5h4v4M15.5 4.5l-6 6M8.5 5.5H5a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1v-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    copy: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="1.6" stroke="currentColor" stroke-width="1.6"/><path d="M13 7V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    check: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6 7.4-7.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowRight: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };

  const skillMap = new Map(data.skills.map((s) => [s.id, s]));

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2200);
  }

  async function copyText(text, buttonEl, label) {
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
    }

    if (ok) {
      const originalHtml = buttonEl.innerHTML;
      buttonEl.classList.add("is-copied");
      buttonEl.innerHTML = `${ICONS.check}<span>已复制</span>`;
      showToast(`已复制${label}`);
      setTimeout(() => {
        buttonEl.classList.remove("is-copied");
        buttonEl.innerHTML = originalHtml;
      }, 1500);
    } else {
      showToast("复制失败，请手动选中文本复制");
    }
  }

  function openLightbox(src, caption) {
    els.lightboxImg.src = src;
    els.lightboxImg.alt = caption;
    els.lightboxCaption.textContent = caption;
    els.lightbox.hidden = false;
  }

  function closeLightbox() {
    els.lightbox.hidden = true;
  }

  function getStatusMeta(port) {
    const status = state.portStatus.get(port) || "checking";
    if (status === "online") {
      return { cls: "is-online", text: `运行中 · :${port}` };
    }
    if (status === "offline") {
      return { cls: "is-offline", text: `未启动 · :${port}` };
    }
    return { cls: "is-checking", text: `检测中 · :${port}` };
  }

  function switchView(viewName, param) {
    state.view = viewName;
    if (viewName === "detail" && param && data.templates.some((t) => t.id === param)) {
      state.activeTemplateId = param;
    }
    if (viewName === "docs" && param) {
      openMarkdownDoc(param, { pushHistory: false, updateView: false });
    }

    els.viewTabs.querySelectorAll(".view-tab").forEach((tab) => {
      tab.setAttribute("aria-selected", tab.dataset.view === state.view ? "true" : "false");
    });

    els.viewGallery.hidden = state.view !== "gallery";
    els.viewDetail.hidden = state.view !== "detail";
    els.viewSkills.hidden = state.view !== "skills";
    if (els.viewDocs) {
      els.viewDocs.hidden = state.view !== "docs";
    }

    if (state.view === "detail") {
      renderDetailView();
    } else if (state.view === "gallery") {
      renderGallery();
    } else if (state.view === "docs") {
      renderDocQuickTabs();
      loadMarkdownDoc(state.activeDocPath);
    }

    const nextHash =
      state.view === "detail"
        ? `#detail/${state.activeTemplateId}`
        : state.view === "skills"
          ? "#skills"
          : state.view === "docs"
            ? `#doc/${state.activeDocPath}`
            : "#gallery";
    if (window.location.hash !== nextHash) {
      history.replaceState(null, "", nextHash);
    }
  }

  function applyHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash.startsWith("detail/")) {
      const id = hash.slice("detail/".length);
      switchView("detail", id);
    } else if (hash.startsWith("doc/")) {
      const docPath = decodeURIComponent(hash.slice("doc/".length));
      switchView("docs", docPath);
    } else if (hash === "docs") {
      switchView("docs");
    } else if (hash === "skills") {
      switchView("skills");
    } else if (hash === "detail") {
      switchView("detail");
    } else {
      switchView("gallery");
    }
  }

  function renderDocQuickTabs() {
    if (!els.docQuickTabs) return;
    els.docQuickTabs.innerHTML = QUICK_DOCS.map((doc) => {
      const active = state.activeDocPath === doc.path;
      return `
        <button
          type="button"
          role="tab"
          class="filter-tab"
          aria-selected="${active ? "true" : "false"}"
          data-md-doc="${escapeHtml(doc.path)}"
        >
          <span>${escapeHtml(doc.label)}</span>
        </button>
      `;
    }).join("");
  }

  function openMarkdownDoc(docPath, options = {}) {
    const { pushHistory = true, updateView = true } = options;
    const clean = String(docPath || "docs/PROJECT_MAP.md").split("#")[0].replace(/^\.\//, "");
    if (pushHistory && state.activeDocPath && state.activeDocPath !== clean) {
      state.docHistory.push(state.activeDocPath);
      if (state.docHistory.length > 20) state.docHistory.shift();
    }
    state.activeDocPath = clean;
    if (els.docBackBtn) {
      els.docBackBtn.hidden = state.docHistory.length === 0;
    }
    if (updateView) {
      switchView("docs");
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    }
  }

  async function loadMarkdownDoc(docPath) {
    if (!els.docArticle || !window.MarkdownViewer) return;
    els.docCurrentPath.textContent = docPath;
    els.docRawLink.href = docPath;
    if (els.docBackBtn) {
      els.docBackBtn.hidden = state.docHistory.length === 0;
    }
    els.docArticle.innerHTML = `<p class="md-loading">正在加载并渲染 <code>${escapeHtml(docPath)}</code>…</p>`;
    els.docToc.innerHTML = "";

    try {
      const res = await fetch(docPath, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const raw = await res.text();
      const { html, headings } = window.MarkdownViewer.renderMarkdown(raw, docPath);
      els.docArticle.innerHTML = html;

      if (headings.length > 0) {
        els.docToc.innerHTML = `
          <div class="doc-toc-title">本页目录</div>
          <nav class="doc-toc-list">
            ${headings
              .map(
                (h) =>
                  `<a class="doc-toc-link is-l${h.level}" href="#${escapeHtml(h.id)}" data-toc-target="${escapeHtml(h.id)}">${escapeHtml(h.text)}</a>`
              )
              .join("")}
          </nav>
        `;
      } else {
        els.docToc.innerHTML = `<div class="doc-toc-title">本页目录</div><p class="section-note">当前文档无二级标题</p>`;
      }
    } catch (err) {
      const isFileProto = window.location.protocol === "file:";
      els.docArticle.innerHTML = `
        <div class="md-error">
          <h3>无法直接读取 <code>${escapeHtml(docPath)}</code></h3>
          <p>${
            isFileProto
              ? "浏览器在直接双击 file:// 打开页面时，会因本地安全策略拦截脚本读取同目录 .md 文件。请运行仓库根目录的 <code>start.bat</code>，在 <code>http://127.0.0.1:8770/</code> 下打开即可完整渲染所有 Markdown 文档。"
              : `请求失败（${escapeHtml(err.message)}），请确认文件路径是否存在。`
          }</p>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(docPath)}" target="_blank" rel="noopener noreferrer">直接打开原文件</a>
        </div>
      `;
    }
  }

  function getFilteredTemplates() {
    const q = state.query.trim().toLowerCase();
    return data.templates.filter((tpl) => {
      if (state.direction !== "all" && tpl.direction !== state.direction) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        tpl.name,
        tpl.slug,
        tpl.directionLabel,
        String(tpl.port),
        tpl.summary,
        tpl.techSummary,
        ...tpl.techStack,
        ...tpl.capabilities,
        tpl.primarySkill,
        ...tpl.companionSkills,
        ...tpl.prompts,
        tpl.prerequisites
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderIntents() {
    els.intentList.innerHTML = data.intents
      .map((item) => {
        const tpl = data.templates.find((t) => t.id === item.templateId);
        return `
          <button
            type="button"
            class="intent-pill"
            data-open-detail="${escapeHtml(item.templateId)}"
          >
            <span>${escapeHtml(item.label)}</span>
            ${tpl && tpl.port ? `<span class="intent-pill-port">:${tpl.port}</span>` : ""}
          </button>
        `;
      })
      .join("");
  }

  function renderDirectionTabs() {
    els.directionTabs.innerHTML = data.directions
      .map((dir) => {
        const count =
          dir.id === "all"
            ? data.templates.length
            : data.templates.filter((t) => t.direction === dir.id).length;
        const selected = state.direction === dir.id;
        return `
          <button
            type="button"
            role="tab"
            class="filter-tab"
            aria-selected="${selected ? "true" : "false"}"
            data-direction="${escapeHtml(dir.id)}"
          >
            <span>${escapeHtml(dir.label)}</span>
            <span class="filter-count">${count}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderGallery() {
    const list = getFilteredTemplates();
    const total = data.templates.length;
    if (state.query.trim()) {
      els.resultsMeta.textContent = `匹配到 ${list.length} / ${total} 个模板（关键词：“${state.query.trim()}”）`;
    } else if (state.direction !== "all") {
      const dirObj = data.directions.find((d) => d.id === state.direction);
      els.resultsMeta.textContent = `当前筛选：${dirObj ? dirObj.label : state.direction} · 共 ${list.length} 个模板`;
    } else {
      els.resultsMeta.textContent = `显示全部 ${total} 个模板，点击示例图可放大，点击「进入精读」可查看完整技能提示词`;
    }

    if (list.length === 0) {
      els.templateGrid.innerHTML = `
        <div class="empty-state">
          <h3>没有找到匹配的模板</h3>
          <p>可以尝试搜索 Three.js、WebGL2、FFmpeg、SVG、PMX 或清空当前筛选条件。</p>
          <button type="button" class="btn btn-secondary" id="reset-filters-btn">重置筛选条件</button>
        </div>
      `;
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", resetFilters);
      }
      return;
    }

    els.templateGrid.innerHTML = list
      .map((tpl) => {
        const status = getStatusMeta(tpl.port);
        const isOnline = state.portStatus.get(tpl.port) === "online";
        const primaryLink = tpl.previewLinks[0];
        const primarySkillObj = skillMap.get(tpl.primarySkill);

        return `
          <article class="template-card" id="tpl-${escapeHtml(tpl.id)}">
            <figure class="card-media">
              <button
                type="button"
                class="card-media-btn"
                data-lightbox-src="${escapeHtml(tpl.previewImage)}"
                data-lightbox-caption="${escapeHtml(`${tpl.name} · ${tpl.previewCaption}`)}"
                aria-label="放大查看 ${escapeHtml(tpl.name)} 示例图"
              >
                <img src="${escapeHtml(tpl.previewImage)}" alt="${escapeHtml(tpl.previewCaption)}">
              </button>
              <div class="card-media-overlay">
                <span class="media-caption-chip">${escapeHtml(tpl.previewCaption)}</span>
              </div>
            </figure>

            <div class="card-body">
              <div class="card-top">
                <div class="card-title-group">
                  <div class="card-badges">
                    <span class="dir-badge is-${escapeHtml(tpl.direction)}">${escapeHtml(tpl.directionLabel)}</span>
                    <span class="slug-tag">${escapeHtml(tpl.slug)}</span>
                  </div>
                  <h3 class="card-title">${escapeHtml(tpl.name)}</h3>
                  <p class="card-summary">${escapeHtml(tpl.summary)}</p>
                </div>
                <div class="status-pill ${status.cls}" data-port-badge="${tpl.port}">
                  <span class="status-dot" aria-hidden="true"></span>
                  <span>${escapeHtml(status.text)}</span>
                </div>
              </div>

              <div class="card-section">
                <h4 class="card-section-title">技术说明与采用的能力</h4>
                <div class="tech-tags">
                  ${tpl.techStack.map((tag) => `<span class="tech-tag">${escapeHtml(tag)}</span>`).join("")}
                </div>
                <p class="tech-summary">${escapeHtml(tpl.techSummary)}</p>
                <ul class="cap-list">
                  ${tpl.capabilities.slice(0, 3).map((cap) => `<li>${escapeHtml(cap)}</li>`).join("")}
                </ul>
              </div>

              <div class="card-section">
                <div class="command-row">
                  <code class="command-code">${escapeHtml(tpl.startCommand)}</code>
                  <button
                    type="button"
                    class="btn btn-sm btn-ghost btn-copy"
                    data-copy-text="${escapeHtml(tpl.startCommand)}"
                    data-copy-label="启动命令"
                  >
                    ${ICONS.copy}
                    <span>复制命令</span>
                  </button>
                </div>
              </div>

              <div class="card-foot">
                <div class="skill-line" style="margin-bottom:0">
                  <span>主技能：</span>
                  <a class="skill-chip is-primary" href="${escapeHtml(primarySkillObj ? primarySkillObj.path : "#")}">${escapeHtml(tpl.primarySkill)}</a>
                </div>
                <div class="preview-actions" style="margin-bottom:0">
                  <a
                    class="btn btn-sm ${isOnline ? "btn-primary" : "btn-secondary"}"
                    href="${escapeHtml(primaryLink.url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>${escapeHtml(primaryLink.label)}</span>
                    ${ICONS.external}
                  </a>
                  <button
                    type="button"
                    class="btn btn-sm btn-ghost"
                    data-open-detail="${escapeHtml(tpl.id)}"
                  >
                    <span>精读与提示词</span>
                    ${ICONS.arrowRight}
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderDetailView() {
    els.templateTabstrip.innerHTML = data.templates
      .map((tpl) => {
        const selected = tpl.id === state.activeTemplateId;
        return `
          <button
            type="button"
            role="tab"
            class="tpl-tab"
            aria-selected="${selected ? "true" : "false"}"
            data-select-template="${escapeHtml(tpl.id)}"
          >
            <span class="dir-dot is-${escapeHtml(tpl.direction)}" aria-hidden="true"></span>
            <span>${escapeHtml(tpl.shortName)}</span>
            <span class="tpl-tab-port">:${tpl.port}</span>
          </button>
        `;
      })
      .join("");

    const idx = data.templates.findIndex((t) => t.id === state.activeTemplateId);
    const tpl = data.templates[idx >= 0 ? idx : 0];
    const prevTpl = data.templates[(idx - 1 + data.templates.length) % data.templates.length];
    const nextTpl = data.templates[(idx + 1) % data.templates.length];
    const status = getStatusMeta(tpl.port);
    const isOnline = state.portStatus.get(tpl.port) === "online";
    const primarySkillObj = skillMap.get(tpl.primarySkill);

    const previewBtns = tpl.previewLinks
      .map(
        (link, i) => `
        <a
          class="btn btn-sm ${isOnline && i === 0 ? "btn-primary" : "btn-secondary"}"
          href="${escapeHtml(link.url)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>${escapeHtml(link.label)}</span>
          ${ICONS.external}
        </a>
      `
      )
      .join("");

    const companionChips = tpl.companionSkills
      .map((skillId) => {
        const s = skillMap.get(skillId);
        return `<a class="skill-chip is-secondary" href="${escapeHtml(s ? s.path : "#")}">${escapeHtml(skillId)}</a>`;
      })
      .join("");

    const promptItems = tpl.prompts
      .map(
        (prompt, i) => `
        <div class="prompt-item">
          <p class="prompt-text">${escapeHtml(prompt)}</p>
          <button
            type="button"
            class="btn btn-sm btn-ghost btn-copy"
            data-copy-text="${escapeHtml(prompt)}"
            data-copy-label="示例提示词 ${i + 1}"
          >
            ${ICONS.copy}
            <span>复制提示词</span>
          </button>
        </div>
      `
      )
      .join("");

    els.detailStage.innerHTML = `
      <article class="detail-card">
        <div class="detail-visual-col">
          <figure class="detail-figure">
            <button
              type="button"
              class="detail-figure-btn"
              data-lightbox-src="${escapeHtml(tpl.previewImage)}"
              data-lightbox-caption="${escapeHtml(`${tpl.name} · ${tpl.previewCaption}`)}"
              aria-label="放大查看 ${escapeHtml(tpl.name)} 示例图"
            >
              <img src="${escapeHtml(tpl.previewImage)}" alt="${escapeHtml(tpl.previewCaption)}">
            </button>
            <figcaption>
              <span>${escapeHtml(tpl.previewCaption)}</span>
              <span>点击放大</span>
            </figcaption>
          </figure>

          <div class="card-section" style="border-top:0;padding-top:0">
            <h4 class="card-section-title">
              <span>如何查看模板</span>
              <span class="section-note">${isOnline ? "本地服务已就绪，可直接打开" : "先运行下方命令，再打开预览"}</span>
            </h4>
            <div class="preview-actions">
              ${previewBtns}
              <a class="btn btn-sm btn-ghost" href="${escapeHtml(tpl.readmePath)}">查看模板 README</a>
            </div>
            <div class="command-row">
              <code class="command-code">${escapeHtml(tpl.startCommand)}</code>
              <button
                type="button"
                class="btn btn-sm btn-ghost btn-copy"
                data-copy-text="${escapeHtml(tpl.startCommand)}"
                data-copy-label="启动命令"
              >
                ${ICONS.copy}
                <span>复制命令</span>
              </button>
            </div>
          </div>

          <div class="card-section">
            <p class="prereq-note"><strong>前置条件与边界：</strong>${escapeHtml(tpl.prerequisites)}</p>
          </div>
        </div>

        <div class="detail-info-col">
          <div class="card-top">
            <div class="card-title-group">
              <div class="card-badges">
                <span class="dir-badge is-${escapeHtml(tpl.direction)}">${escapeHtml(tpl.directionLabel)}</span>
                <span class="slug-tag">${escapeHtml(tpl.slug)}</span>
              </div>
              <h2 class="card-title" style="font-size:1.45rem">${escapeHtml(tpl.name)}</h2>
              <p class="card-summary">${escapeHtml(tpl.summary)}</p>
            </div>
            <div class="status-pill ${status.cls}" data-port-badge="${tpl.port}">
              <span class="status-dot" aria-hidden="true"></span>
              <span>${escapeHtml(status.text)}</span>
            </div>
          </div>

          <div class="card-section">
            <h4 class="card-section-title">技术说明与采用的能力</h4>
            <div class="tech-tags">
              ${tpl.techStack.map((tag) => `<span class="tech-tag">${escapeHtml(tag)}</span>`).join("")}
            </div>
            <p class="tech-summary">${escapeHtml(tpl.techSummary)}</p>
            <ul class="cap-list">
              ${tpl.capabilities.map((cap) => `<li>${escapeHtml(cap)}</li>`).join("")}
            </ul>
          </div>

          <div class="card-section">
            <h4 class="card-section-title">如何用技能创建新媒体效果</h4>
            <div class="skill-line">
              <span>主用技能：</span>
              <a class="skill-chip is-primary" href="${escapeHtml(primarySkillObj ? primarySkillObj.path : "#")}">${escapeHtml(tpl.primarySkill)}</a>
              ${companionChips ? `<span>配套：</span>${companionChips}` : ""}
            </div>
            <div class="prompt-list">
              ${promptItems}
            </div>
          </div>
        </div>
      </article>

      <div class="detail-pager">
        <button type="button" class="btn btn-secondary btn-sm" data-select-template="${escapeHtml(prevTpl.id)}">
          ← 上一个：${escapeHtml(prevTpl.name)}
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-select-template="${escapeHtml(nextTpl.id)}">
          下一个：${escapeHtml(nextTpl.name)} →
        </button>
      </div>
    `;
  }

  function renderSkills() {
    els.skillsGrid.innerHTML = data.skills
      .map((skill) => {
        const linkedHtml =
          skill.linkedTemplates.length > 0
            ? skill.linkedTemplates
                .map((id) => {
                  const t = data.templates.find((item) => item.id === id);
                  return `<button type="button" class="link-btn" data-open-detail="${escapeHtml(id)}">${escapeHtml(t ? t.shortName : id)}</button>`;
                })
                .join(" · ")
            : "全仓库通用";

        return `
          <article class="skill-card">
            <div class="skill-card-head">
              <h3 class="skill-card-name">${escapeHtml(skill.name)}</h3>
              <span class="skill-card-role">${escapeHtml(skill.role)}</span>
            </div>
            <p class="skill-card-desc">${escapeHtml(skill.whenToUse)}</p>
            <div class="skill-card-foot">
              <div class="skill-links-row"><span>关联：</span>${linkedHtml}</div>
              <a href="${escapeHtml(skill.path)}">SKILL.md</a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  async function probePort(port) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    try {
      await fetch(`http://127.0.0.1:${port}/`, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal
      });
      return "online";
    } catch {
      return "offline";
    } finally {
      clearTimeout(timer);
    }
  }

  function updatePortSummary() {
    const ports = data.templates.map((t) => t.port).filter(Boolean);
    const checking = ports.filter((p) => state.portStatus.get(p) === "checking").length;
    const online = ports.filter((p) => state.portStatus.get(p) === "online").length;
    const dot = els.portSummary.querySelector(".status-dot");

    if (checking > 0) {
      dot.className = "status-dot is-checking";
      els.portSummaryText.textContent = `正在探测 ${ports.length} 个本地端口…`;
    } else if (online > 0) {
      dot.className = "status-dot is-online";
      els.portSummaryText.textContent = `${online} / ${ports.length} 个模板服务运行中`;
    } else {
      dot.className = "status-dot is-offline";
      els.portSummaryText.textContent = `0 / ${ports.length} 个模板运行中（可复制命令启动）`;
    }
  }

  async function probeAllPorts() {
    const ports = data.templates.map((t) => t.port).filter(Boolean);
    ports.forEach((p) => state.portStatus.set(p, "checking"));
    updatePortSummary();
    if (state.view === "gallery") renderGallery();
    if (state.view === "detail") renderDetailView();

    await Promise.all(
      ports.map(async (port) => {
        const res = await probePort(port);
        state.portStatus.set(port, res);
      })
    );

    updatePortSummary();
    if (state.view === "gallery") renderGallery();
    if (state.view === "detail") renderDetailView();
  }

  function resetFilters() {
    state.direction = "all";
    state.query = "";
    els.searchInput.value = "";
    renderDirectionTabs();
    renderGallery();
  }

  function bindEvents() {
    els.viewTabs.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-view]");
      if (!tab) return;
      switchView(tab.dataset.view);
    });

    els.directionTabs.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-direction]");
      if (!tab) return;
      state.direction = tab.dataset.direction;
      renderDirectionTabs();
      renderGallery();
    });

    els.searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderGallery();
    });

    document.addEventListener("click", (e) => {
      const copyBtn = e.target.closest("[data-copy-text]");
      if (copyBtn) {
        copyText(copyBtn.dataset.copyText, copyBtn, copyBtn.dataset.copyLabel || "内容");
        return;
      }

      const openDetailBtn = e.target.closest("[data-open-detail]");
      if (openDetailBtn) {
        switchView("detail", openDetailBtn.dataset.openDetail);
        window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        return;
      }

      const selectTplBtn = e.target.closest("[data-select-template]");
      if (selectTplBtn) {
        switchView("detail", selectTplBtn.dataset.selectTemplate);
        return;
      }

      const lbBtn = e.target.closest("[data-lightbox-src]");
      if (lbBtn) {
        openLightbox(lbBtn.dataset.lightboxSrc, lbBtn.dataset.lightboxCaption || "");
        return;
      }

      if (e.target.closest("[data-close-lightbox]")) {
        closeLightbox();
        return;
      }

      const tocLink = e.target.closest("[data-toc-target]");
      if (tocLink) {
        e.preventDefault();
        const targetEl = document.getElementById(tocLink.dataset.tocTarget);
        if (targetEl) {
          targetEl.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start"
          });
        }
        return;
      }

      const mdTrigger = e.target.closest("[data-md-doc]");
      if (mdTrigger) {
        e.preventDefault();
        openMarkdownDoc(mdTrigger.dataset.mdDoc);
        return;
      }

      const anchor = e.target.closest("a[href]");
      if (anchor && anchor.id !== "doc-raw-link") {
        const href = anchor.getAttribute("href") || "";
        if (/\.md(?:#.*)?$/i.test(href) && !/^https?:\/\//i.test(href)) {
          e.preventDefault();
          openMarkdownDoc(href);
        }
      }
    });

    if (els.docBackBtn) {
      els.docBackBtn.addEventListener("click", () => {
        const prev = state.docHistory.pop();
        if (prev) {
          openMarkdownDoc(prev, { pushHistory: false, updateView: true });
        }
      });
    }

    els.recheckBtn.addEventListener("click", () => {
      probeAllPorts();
      showToast("正在重新探测本地模板端口…");
    });

    window.addEventListener("hashchange", applyHash);

    document.addEventListener("keydown", (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";

      if (e.key === "Escape") {
        if (!els.lightbox.hidden) {
          closeLightbox();
          return;
        }
        if (state.view === "gallery" && (state.query || state.direction !== "all")) {
          resetFilters();
          showToast("已清空筛选条件");
        }
        if (isTyping) {
          els.searchInput.blur();
        }
        return;
      }

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        if (state.view !== "gallery") {
          switchView("gallery");
        }
        els.searchInput.focus();
        els.searchInput.select();
        return;
      }

      if (!isTyping && state.view === "detail" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        const idx = data.templates.findIndex((t) => t.id === state.activeTemplateId);
        const delta = e.key === "ArrowRight" ? 1 : -1;
        const next = data.templates[(idx + delta + data.templates.length) % data.templates.length];
        switchView("detail", next.id);
      }
    });
  }

  renderIntents();
  renderDirectionTabs();
  renderSkills();
  bindEvents();
  applyHash();
  probeAllPorts();
})();
