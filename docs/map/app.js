(() => {
  const data = window.PROJECT_MAP_DATA;
  if (!data) return;

  const state = {
    direction: "all",
    query: "",
    highlightedTemplateId: null,
    portStatus: new Map()
  };

  const els = {
    intentList: document.getElementById("intent-list"),
    directionTabs: document.getElementById("direction-tabs"),
    searchInput: document.getElementById("search-input"),
    resultsMeta: document.getElementById("results-meta"),
    templateGrid: document.getElementById("template-grid"),
    skillsGrid: document.getElementById("skills-grid"),
    portSummary: document.getElementById("port-summary"),
    portSummaryText: document.getElementById("port-summary-text"),
    recheckBtn: document.getElementById("recheck-ports-btn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  const ICONS = {
    external: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M11.5 4.5h4v4M15.5 4.5l-6 6M8.5 5.5H5a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1v-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    copy: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="1.6" stroke="currentColor" stroke-width="1.6"/><path d="M13 7V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    check: `<svg class="icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6 7.4-7.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };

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
        const active = state.highlightedTemplateId === item.templateId;
        return `
          <button
            type="button"
            class="intent-pill ${active ? "is-active" : ""}"
            data-intent-template="${escapeHtml(item.templateId)}"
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

  function renderTemplates() {
    const list = getFilteredTemplates();
    const total = data.templates.length;
    if (state.query.trim()) {
      els.resultsMeta.textContent = `匹配到 ${list.length} / ${total} 个模板（关键词：“${state.query.trim()}”）`;
    } else if (state.direction !== "all") {
      const dirObj = data.directions.find((d) => d.id === state.direction);
      els.resultsMeta.textContent = `当前筛选：${dirObj ? dirObj.label : state.direction} · 共 ${list.length} 个模板`;
    } else {
      els.resultsMeta.textContent = `显示全部 ${total} 个模板，按方向与常用创作流程排列`;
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
        const isHighlighted = state.highlightedTemplateId === tpl.id;
        const skillMap = new Map(data.skills.map((s) => [s.id, s]));
        const primarySkillObj = skillMap.get(tpl.primarySkill);

        const previewBtns = tpl.previewLinks
          .map(
            (link, idx) => `
            <a
              class="btn btn-sm ${isOnline && idx === 0 ? "btn-primary" : "btn-secondary"}"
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
            (prompt, idx) => `
            <div class="prompt-item">
              <p class="prompt-text">${escapeHtml(prompt)}</p>
              <button
                type="button"
                class="btn btn-sm btn-ghost btn-copy"
                data-copy-text="${escapeHtml(prompt)}"
                data-copy-label="示例提示词 ${idx + 1}"
              >
                ${ICONS.copy}
                <span>复制提示词</span>
              </button>
            </div>
          `
          )
          .join("");

        return `
          <article class="template-card ${isHighlighted ? "is-highlighted" : ""}" id="tpl-${escapeHtml(tpl.id)}">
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
                ${tpl.capabilities.map((cap) => `<li>${escapeHtml(cap)}</li>`).join("")}
              </ul>
            </div>

            <div class="card-section">
              <h4 class="card-section-title">
                <span>如何查看模板</span>
                <span class="section-note">${isOnline ? "本地服务已就绪，可直接打开" : "先运行下方命令，再打开预览"}</span>
              </h4>
              <div class="preview-actions">
                ${previewBtns}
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

            <div class="card-foot">
              <p class="prereq-note"><strong>前置条件：</strong>${escapeHtml(tpl.prerequisites)}</p>
              <a class="btn btn-sm btn-ghost" href="${escapeHtml(tpl.readmePath)}">查看模板 README</a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderSkills() {
    els.skillsGrid.innerHTML = data.skills
      .map(
        (skill) => `
        <article class="skill-card">
          <div class="skill-card-head">
            <h3 class="skill-card-name">${escapeHtml(skill.name)}</h3>
            <span class="skill-card-role">${escapeHtml(skill.role)}</span>
          </div>
          <p class="skill-card-desc">${escapeHtml(skill.whenToUse)}</p>
          <div class="skill-card-foot">
            <span>关联：${escapeHtml(skill.linkedTemplates.join(" / "))}</span>
            <a href="${escapeHtml(skill.path)}">SKILL.md</a>
          </div>
        </article>
      `
      )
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
    renderTemplates();

    await Promise.all(
      ports.map(async (port) => {
        const res = await probePort(port);
        state.portStatus.set(port, res);
      })
    );

    updatePortSummary();
    renderTemplates();
  }

  function resetFilters() {
    state.direction = "all";
    state.query = "";
    state.highlightedTemplateId = null;
    els.searchInput.value = "";
    renderDirectionTabs();
    renderIntents();
    renderTemplates();
  }

  function bindEvents() {
    els.intentList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-intent-template]");
      if (!btn) return;
      const tplId = btn.dataset.intentTemplate;
      state.direction = "all";
      state.query = "";
      els.searchInput.value = "";
      state.highlightedTemplateId = tplId;
      renderDirectionTabs();
      renderIntents();
      renderTemplates();

      const card = document.getElementById(`tpl-${tplId}`);
      if (card) {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      }
    });

    els.directionTabs.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-direction]");
      if (!tab) return;
      state.direction = tab.dataset.direction;
      state.highlightedTemplateId = null;
      renderDirectionTabs();
      renderIntents();
      renderTemplates();
    });

    els.searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      state.highlightedTemplateId = null;
      renderIntents();
      renderTemplates();
    });

    els.templateGrid.addEventListener("click", (e) => {
      const copyBtn = e.target.closest("[data-copy-text]");
      if (!copyBtn) return;
      copyText(copyBtn.dataset.copyText, copyBtn, copyBtn.dataset.copyLabel || "内容");
    });

    els.recheckBtn.addEventListener("click", () => {
      probeAllPorts();
      showToast("正在重新探测本地模板端口…");
    });

    document.addEventListener("keydown", (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        els.searchInput.focus();
        els.searchInput.select();
        return;
      }

      if (e.key === "Escape") {
        if (state.query || state.direction !== "all" || state.highlightedTemplateId) {
          resetFilters();
          showToast("已清空筛选与高亮");
        }
        if (isTyping) {
          els.searchInput.blur();
        }
        return;
      }

      if (!isTyping && e.key >= "1" && e.key <= "5") {
        const idx = Number(e.key) - 1;
        const dir = data.directions[idx];
        if (dir) {
          state.direction = dir.id;
          state.highlightedTemplateId = null;
          renderDirectionTabs();
          renderIntents();
          renderTemplates();
        }
      }
    });
  }

  renderIntents();
  renderDirectionTabs();
  renderSkills();
  bindEvents();
  probeAllPorts();
})();
