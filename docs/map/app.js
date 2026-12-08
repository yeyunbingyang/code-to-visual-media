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
    directionTabs: document.getElementById("direction-tabs"),
    searchInput: document.getElementById("search-input"),
    resultsMeta: document.getElementById("results-meta"),
    templateGrid: document.getElementById("template-grid"),
    plannedSection: document.getElementById("planned-styles-section"),
    plannedCount: document.getElementById("planned-styles-count"),
    plannedGrid: document.getElementById("planned-styles-grid"),
    templateTabstrip: document.getElementById("template-tabstrip"),
    detailStage: document.getElementById("template-detail-stage"),
    skillsGrid: document.getElementById("skills-grid"),
    docQuickTabs: document.getElementById("doc-quick-tabs"),
    docBackBtn: document.getElementById("doc-back-btn"),
    docCurrentPath: document.getElementById("doc-current-path"),
    docRawLink: document.getElementById("doc-raw-link"),
    docToc: document.getElementById("doc-toc"),
    docArticle: document.getElementById("doc-article"),
    portSummary: document.getElementById("port-summary"),
    portSummaryText: document.getElementById("port-summary-text"),
    recheckBtn: document.getElementById("recheck-ports-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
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

  function buildLaunchUrl(tpl, rawUrl) {
    if (!tpl.supportsPortalReturn) return rawUrl;
    try {
      const url = new URL(rawUrl, window.location.href);
      url.searchParams.set("returnTo", window.location.href.split("#")[0]);
      url.searchParams.set("returnLabel", "返回项目总入口");
      return url.toString();
    } catch {
      return rawUrl;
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

  function getStatusMeta(tpl) {
    if (tpl.launchMode === "direct") {
      return { cls: "is-online", badgeCls: "is-direct", text: "单端口即开", online: true };
    }
    const status = state.portStatus.get(tpl.port) || "checking";
    if (status === "online") {
      return { cls: "is-online", badgeCls: "is-online", text: `运行中 · :${tpl.port}`, online: true };
    }
    if (status === "offline") {
      return { cls: "is-offline", badgeCls: "", text: `独立服务 · :${tpl.port}`, online: false };
    }
    return { cls: "is-checking", badgeCls: "", text: `检测中 · :${tpl.port}`, online: false };
  }

  function syncThemeButton() {
    if (!els.themeToggleBtn) return;
    const isDark = document.documentElement.dataset.theme === "dark";
    els.themeToggleBtn.textContent = isDark ? "切换暖纸" : "切换暗色";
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
    els.viewDocs.hidden = state.view !== "docs";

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
      switchView("detail", hash.slice("detail/".length));
    } else if (hash.startsWith("doc/")) {
      switchView("docs", decodeURIComponent(hash.slice("doc/".length)));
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

  function getFilteredTemplates() {
    const q = state.query.trim().toLowerCase();
    return data.templates.filter((tpl) => {
      if (state.direction !== "all" && tpl.direction !== state.direction) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        tpl.name,
        tpl.shortName,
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

  function getFilteredPlannedStyles() {
    const planned = Array.isArray(data.plannedStyles) ? data.plannedStyles : [];
    const q = state.query.trim().toLowerCase();
    return planned.filter((item) => {
      if (state.direction !== "all" && item.direction !== state.direction) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.name,
        item.subtitle,
        item.directionLabel,
        item.status,
        item.summary,
        ...(item.tags || [])
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderPlannedMotif(motif) {
    if (motif === "voxel") {
      return `
        <svg class="planned-motif-svg" viewBox="0 0 320 140" fill="none" aria-hidden="true">
          <rect width="320" height="140" fill="currentColor" opacity="0.04"/>
          <g stroke="currentColor" stroke-opacity="0.26" stroke-width="1.2">
            <polygon points="116,44 156,22 196,44 156,66" fill="#639a48" fill-opacity="0.72"/>
            <polygon points="116,44 156,66 156,106 116,84" fill="#7c5b3e" fill-opacity="0.74"/>
            <polygon points="196,44 156,66 156,106 196,84" fill="#5b412c" fill-opacity="0.78"/>
            <polygon points="116,44 156,66 156,75 116,53" fill="#52823b" fill-opacity="0.88"/>
            <polygon points="196,44 156,66 156,75 196,53" fill="#426b2f" fill-opacity="0.88"/>
            <polygon points="62,72 90,56 118,72 90,88" fill="#78b159" fill-opacity="0.65"/>
            <polygon points="62,72 90,88 90,116 62,100" fill="#8b6948" fill-opacity="0.65"/>
            <polygon points="118,72 90,88 90,116 118,100" fill="#664b33" fill-opacity="0.7"/>
            <polygon points="202,68 232,51 262,68 232,85" fill="#7c8791" fill-opacity="0.58"/>
            <polygon points="202,68 232,85 232,115 202,98" fill="#68727b" fill-opacity="0.62"/>
            <polygon points="262,68 232,85 232,115 262,98" fill="#525b63" fill-opacity="0.7"/>
          </g>
        </svg>
      `;
    }
    if (motif === "lego") {
      return `
        <svg class="planned-motif-svg" viewBox="0 0 320 140" fill="none" aria-hidden="true">
          <rect width="320" height="140" fill="currentColor" opacity="0.04"/>
          <g stroke="currentColor" stroke-opacity="0.25" stroke-width="1.3">
            <rect x="66" y="64" width="124" height="48" rx="4" fill="#c93b2b" fill-opacity="0.8"/>
            <rect x="78" y="52" width="22" height="12" rx="3" fill="#d94e3f" fill-opacity="0.88"/>
            <rect x="112" y="52" width="22" height="12" rx="3" fill="#d94e3f" fill-opacity="0.88"/>
            <rect x="146" y="52" width="22" height="12" rx="3" fill="#d94e3f" fill-opacity="0.88"/>
            <rect x="150" y="34" width="102" height="40" rx="4" fill="#e0a92b" fill-opacity="0.84"/>
            <rect x="164" y="23" width="20" height="11" rx="3" fill="#ebb942" fill-opacity="0.92"/>
            <rect x="194" y="23" width="20" height="11" rx="3" fill="#ebb942" fill-opacity="0.92"/>
            <rect x="224" y="23" width="20" height="11" rx="3" fill="#ebb942" fill-opacity="0.92"/>
            <rect x="196" y="74" width="66" height="38" rx="4" fill="#2c6ea3" fill-opacity="0.82"/>
          </g>
        </svg>
      `;
    }
    if (motif === "comic") {
      return `
        <svg class="planned-motif-svg" viewBox="0 0 320 140" fill="none" aria-hidden="true">
          <rect width="320" height="140" fill="currentColor" opacity="0.04"/>
          <g stroke="currentColor" stroke-width="2" stroke-opacity="0.72">
            <rect x="34" y="22" width="118" height="96" fill="currentColor" fill-opacity="0.06"/>
            <polygon points="164,22 286,22 286,70 164,82" fill="#9e2a22" fill-opacity="0.16"/>
            <polygon points="164,90 286,78 286,118 164,118" fill="#1d7a6e" fill-opacity="0.14"/>
          </g>
          <g fill="currentColor" opacity="0.28">
            <circle cx="54" cy="40" r="2.2"/><circle cx="68" cy="40" r="2.2"/><circle cx="82" cy="40" r="2.2"/>
            <circle cx="54" cy="54" r="2.2"/><circle cx="68" cy="54" r="2.2"/><circle cx="82" cy="54" r="2.2"/>
            <circle cx="54" cy="68" r="2.2"/><circle cx="68" cy="68" r="2.2"/>
          </g>
          <path d="M180 34h76a10 10 0 0 1 10 10v10a10 10 0 0 1-10 10h-46l-14 10 2-10h-18a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10Z" fill="var(--paper-surface)" stroke="currentColor" stroke-width="1.8" stroke-opacity="0.75"/>
          <path d="M196 48h44M196 55h28" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-opacity="0.6"/>
        </svg>
      `;
    }
    return `
      <svg class="planned-motif-svg" viewBox="0 0 320 140" fill="none" aria-hidden="true">
        <rect width="320" height="140" fill="currentColor" opacity="0.04"/>
        <g stroke="currentColor" stroke-opacity="0.14" stroke-width="1">
          <path d="M40 20v100M80 20v100M120 20v100M160 20v100M200 20v100M240 20v100M280 20v100"/>
          <path d="M30 40h260M30 70h260M30 100h260"/>
        </g>
        <path d="M36 96 C 72 96, 84 36, 120 36 C 156 36, 168 104, 204 104 C 240 104, 252 46, 284 46" stroke="#1d7a6e" stroke-width="2.4" fill="none"/>
        <ellipse cx="160" cy="70" rx="52" ry="18" transform="rotate(-24 160 70)" stroke="#9e2a22" stroke-width="1.6" stroke-opacity="0.75"/>
        <ellipse cx="160" cy="70" rx="52" ry="18" transform="rotate(24 160 70)" stroke="#1d7a6e" stroke-width="1.6" stroke-opacity="0.75"/>
        <circle cx="160" cy="70" r="6" fill="#9e2a22" fill-opacity="0.88"/>
        <circle cx="120" cy="36" r="3.5" fill="#1d7a6e"/>
        <circle cx="204" cy="104" r="3.5" fill="#1d7a6e"/>
      </svg>
    `;
  }

  function renderPlannedStyles() {
    if (!els.plannedSection || !els.plannedGrid) return;
    const list = getFilteredPlannedStyles();
    if (els.plannedCount) {
      els.plannedCount.textContent = String(list.length);
    }
    if (list.length === 0) {
      els.plannedSection.hidden = true;
      els.plannedGrid.innerHTML = "";
      return;
    }

    els.plannedSection.hidden = false;
    els.plannedGrid.innerHTML = list
      .map((item) => {
        return `
          <article class="planned-card" id="planned-${escapeHtml(item.id)}">
            <div class="planned-visual">
              ${renderPlannedMotif(item.motif)}
              <div class="media-top-badges">
                <span class="media-badge">${escapeHtml(item.directionLabel)}</span>
                <span class="media-badge is-planned">${escapeHtml(item.status)}</span>
              </div>
            </div>
            <div class="planned-card-body">
              <div class="card-title-row">
                <span class="card-seal is-planned" aria-hidden="true">${escapeHtml(item.seal)}</span>
                <div>
                  <h3 class="card-title">${escapeHtml(item.name)}</h3>
                  <p class="planned-subtitle">${escapeHtml(item.subtitle)}</p>
                </div>
              </div>
              <p class="card-summary">${escapeHtml(item.summary)}</p>
              <div class="tech-tags">
                ${(item.tags || []).map((tag) => `<span class="tech-tag">${escapeHtml(tag)}</span>`).join("")}
              </div>
              <div class="planned-footer">
                <span class="planned-pill">规划中 · 待建设</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderGallery() {
    const list = getFilteredTemplates();
    const plannedList = getFilteredPlannedStyles();
    const total = data.templates.length;
    if (state.query.trim()) {
      const plannedSuffix = plannedList.length ? ` · 另匹配 ${plannedList.length} 项待建设风格` : "";
      els.resultsMeta.textContent = `匹配到 ${list.length} / ${total} 套模板${plannedSuffix}（关键词：“${state.query.trim()}”）`;
    } else if (state.direction !== "all") {
      const dirObj = data.directions.find((d) => d.id === state.direction);
      els.resultsMeta.textContent = `${dirObj ? dirObj.label : state.direction} · ${list.length} 套模板${dirObj && dirObj.desc ? ` · ${dirObj.desc}` : ""}`;
    } else {
      els.resultsMeta.textContent = `共 ${total} 套模板（图片 2 · 互动网页 8 · 视频 2 · 模型 2），点击实拍图可放大`;
    }

    if (list.length === 0) {
      els.templateGrid.innerHTML = plannedList.length
        ? `
          <div class="empty-state">
            <h3>已建成模板中无匹配项</h3>
            <p>下方「待建设风格」分区中有 ${plannedList.length} 项匹配结果，或清空筛选查看全部模板。</p>
            <button type="button" class="btn btn-secondary" id="reset-filters-btn">重置筛选条件</button>
          </div>
        `
        : `
          <div class="empty-state">
            <h3>没有找到匹配的模板</h3>
            <p>可以尝试搜索 Three.js、WebGL2、FFmpeg、像素、纸艺、立体书、乐高、漫画、科研或清空当前筛选条件。</p>
            <button type="button" class="btn btn-secondary" id="reset-filters-btn">重置筛选条件</button>
          </div>
        `;
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) resetBtn.addEventListener("click", resetFilters);
      renderPlannedStyles();
      return;
    }

    els.templateGrid.innerHTML = list
      .map((tpl) => {
        const status = getStatusMeta(tpl);
        const primaryLink = tpl.previewLinks[0];
        const launchHref = buildLaunchUrl(tpl, primaryLink.url);
        const isServiceOffline = tpl.launchMode === "service" && !status.online;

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
              <div class="media-top-badges">
                <span class="media-badge">${escapeHtml(tpl.directionLabel)}</span>
                <span class="media-badge ${status.badgeCls}" data-port-badge="${tpl.port}">${escapeHtml(status.text)}</span>
              </div>
            </figure>

            <div class="card-body">
              <div class="card-title-row">
                <span class="card-seal is-${escapeHtml(tpl.direction)}" aria-hidden="true">${escapeHtml(tpl.seal)}</span>
                <h3 class="card-title">${escapeHtml(tpl.name)}</h3>
              </div>
              <p class="card-summary">${escapeHtml(tpl.summary)}</p>
              <div class="tech-tags">
                ${tpl.techStack.slice(0, 3).map((tag) => `<span class="tech-tag">${escapeHtml(tag)}</span>`).join("")}
              </div>
              <div class="card-actions">
                ${
                  isServiceOffline
                    ? `<button type="button" class="btn btn-sm btn-secondary btn-copy" style="flex:1" data-copy-text="${escapeHtml(tpl.startCommand)}" data-copy-label="${escapeHtml(tpl.shortName)}启动命令">${ICONS.copy}<span>复制启动命令</span></button>`
                    : `<a class="btn btn-sm ${tpl.launchMode === "direct" ? "btn-enter" : "btn-teal"}" href="${escapeHtml(launchHref)}" ${tpl.supportsPortalReturn ? "" : 'target="_blank" rel="noopener noreferrer"'}><span>${escapeHtml(primaryLink.label)}</span>${tpl.supportsPortalReturn ? "" : ICONS.external}</a>`
                }
                <button type="button" class="btn btn-sm btn-ghost" data-open-detail="${escapeHtml(tpl.id)}">
                  <span>精读</span>
                  ${ICONS.arrowRight}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    renderPlannedStyles();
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
          </button>
        `;
      })
      .join("");

    const idx = data.templates.findIndex((t) => t.id === state.activeTemplateId);
    const tpl = data.templates[idx >= 0 ? idx : 0];
    const prevTpl = data.templates[(idx - 1 + data.templates.length) % data.templates.length];
    const nextTpl = data.templates[(idx + 1) % data.templates.length];
    const status = getStatusMeta(tpl);
    const primarySkillObj = skillMap.get(tpl.primarySkill);

    const previewBtns = tpl.previewLinks
      .map((link, i) => {
        const href = buildLaunchUrl(tpl, link.url);
        const cls = i === 0 ? (status.online ? "btn-enter" : "btn-secondary") : "btn-secondary";
        const newTabAttr = tpl.supportsPortalReturn && i === 0 ? "" : 'target="_blank" rel="noopener noreferrer"';
        return `
          <a class="btn btn-sm ${cls}" href="${escapeHtml(href)}" ${newTabAttr}>
            <span>${escapeHtml(link.label)}</span>
            ${newTabAttr ? ICONS.external : ""}
          </a>
        `;
      })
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
              <span class="section-note">${tpl.launchMode === "direct" ? "当前单端口可直接进入，无需另启服务" : status.online ? "独立服务运行中，可直接打开" : "先运行下方命令启动独立服务"}</span>
            </h4>
            <div class="preview-actions">
              ${previewBtns}
              <a class="btn btn-sm btn-ghost" href="${escapeHtml(tpl.readmePath)}">页内阅读 README</a>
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
              <div class="card-title-row">
                <span class="card-seal is-${escapeHtml(tpl.direction)}" aria-hidden="true">${escapeHtml(tpl.seal)}</span>
                <h2 class="card-title" style="font-size:1.38rem">${escapeHtml(tpl.name)}</h2>
              </div>
              <p class="card-summary" style="margin-top:8px">${escapeHtml(tpl.summary)}</p>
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
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
              ? "浏览器在直接双击 file:// 打开页面时，会因安全策略拦截脚本读取本地 .md 文件。请运行根目录 <code>start.bat</code>，在 <code>http://127.0.0.1:8770/</code> 打开即可完整渲染全部 Markdown 文档。"
              : `请求失败（${escapeHtml(err.message)}），请确认文件路径是否存在。`
          }</p>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(docPath)}" target="_blank" rel="noopener noreferrer">直接打开原文件</a>
        </div>
      `;
    }
  }

  async function probePort(port) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1100);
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
    const serviceTemplates = data.templates.filter((t) => t.launchMode === "service");
    const directCount = data.templates.length - serviceTemplates.length;
    const ports = serviceTemplates.map((t) => t.port);
    const checking = ports.filter((p) => state.portStatus.get(p) === "checking").length;
    const online = ports.filter((p) => state.portStatus.get(p) === "online").length;
    const dot = els.portSummary.querySelector(".status-dot");

    if (checking > 0) {
      dot.className = "status-dot is-checking";
      els.portSummaryText.textContent = `${directCount} 静态即开 · 探测 ${ports.length} 独立服务中…`;
    } else if (online > 0) {
      dot.className = "status-dot is-online";
      els.portSummaryText.textContent = `${directCount} 静态即开 · ${online}/${ports.length} 独立服务在线`;
    } else {
      dot.className = "status-dot is-online";
      els.portSummaryText.textContent = `${directCount} 静态即开 · 0/${ports.length} 独立服务在线`;
    }
  }

  async function probeServicePorts() {
    const ports = data.templates.filter((t) => t.launchMode === "service").map((t) => t.port);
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

    els.themeToggleBtn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "paper" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("spatial-course-style", next === "dark" ? "dark" : "atelier");
      } catch {}
      syncThemeButton();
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
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
        });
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
        if (prev) openMarkdownDoc(prev, { pushHistory: false, updateView: true });
      });
    }

    els.recheckBtn.addEventListener("click", () => {
      probeServicePorts();
      showToast("正在重新探测独立服务端口…");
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
        if (isTyping) els.searchInput.blur();
        return;
      }

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        if (state.view !== "gallery") switchView("gallery");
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

  syncThemeButton();
  renderDirectionTabs();
  renderSkills();
  bindEvents();
  applyHash();
  probeServicePorts();
})();
