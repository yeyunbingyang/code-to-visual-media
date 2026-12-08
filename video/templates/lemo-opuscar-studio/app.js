(() => {
  const IMAGE_GEN_SLUGS = new Set(["manga-panels", "text-flash-cuts", "comic-history"]);
  const EXCLUDED_POSTER_SLUGS = new Set(["living-screencast"]);

  const state = {
    catalog: [],
    filtered: [],
    category: "ALL",
    query: "",
    pureCodeOnly: false,
    selectedSlug: null,
  };

  const el = {
    searchInput: document.getElementById("search-input"),
    searchClear: document.getElementById("search-clear"),
    categoryPills: document.getElementById("category-pills"),
    filterPureCode: document.getElementById("filter-pure-code"),
    resultCount: document.getElementById("result-count"),
    styleGrid: document.getElementById("style-grid"),
    emptyState: document.getElementById("empty-state"),
    resetFilters: document.getElementById("reset-filters"),

    detailNum: document.getElementById("detail-num"),
    detailCn: document.getElementById("detail-cn"),
    detailEn: document.getElementById("detail-en"),
    detailSlug: document.getElementById("detail-slug"),
    detailImgFlag: document.getElementById("detail-img-flag"),
    detailPoster: document.getElementById("detail-poster"),
    detailPlaceholder: document.getElementById("detail-placeholder"),
    placeholderTitle: document.getElementById("placeholder-title"),
    detailCat: document.getElementById("detail-cat"),
    btnZoom: document.getElementById("btn-zoom"),
    detailLineCn: document.getElementById("detail-line-cn"),
    detailLineEn: document.getElementById("detail-line-en"),
    detailFilm: document.getElementById("detail-film"),
    detailDur: document.getElementById("detail-dur"),
    detailUses: document.getElementById("detail-uses"),
    linkOfficial: document.getElementById("link-official"),

    inTopic: document.getElementById("in-topic"),
    inDur: document.getElementById("in-dur"),
    inSize: document.getElementById("in-size"),
    inOutdir: document.getElementById("in-outdir"),
    chkStoryboard: document.getElementById("chk-storyboard"),
    chkVoice: document.getElementById("chk-voice"),
    chkMusic: document.getElementById("chk-music"),
    promptOutput: document.getElementById("prompt-output"),
    btnCopyPrompt: document.getElementById("btn-copy-prompt"),
    btnCopySetup: document.getElementById("btn-copy-setup"),

    lightbox: document.getElementById("lightbox"),
    lightboxBackdrop: document.getElementById("lightbox-backdrop"),
    lightboxClose: document.getElementById("lightbox-close"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCap: document.getElementById("lightbox-cap"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2200);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`已复制${label}`);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(`已复制${label}`);
    }
  }

  function posterUrl(slug) {
    return `./assets/posters/${slug}-poster.webp`;
  }

  function renderCategories() {
    const counts = new Map();
    for (const item of state.catalog) {
      counts.set(item.cat, (counts.get(item.cat) || 0) + 1);
    }

    const frag = document.createDocumentFragment();
    const makePill = (id, label, count) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-pill" + (state.category === id ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(state.category === id));
      btn.innerHTML = `<span>${label}</span><span class="pill-count">${count}</span>`;
      btn.addEventListener("click", () => {
        state.category = id;
        applyFilters();
      });
      return btn;
    };

    frag.appendChild(makePill("ALL", "全部风格", state.catalog.length));
    for (const [cat, count] of counts.entries()) {
      frag.appendChild(makePill(cat, cat, count));
    }

    el.categoryPills.innerHTML = "";
    el.categoryPills.appendChild(frag);
  }

  function applyFilters() {
    const q = state.query.trim().toLowerCase();
    state.filtered = state.catalog.filter((item) => {
      if (state.category !== "ALL" && item.cat !== state.category) return false;
      if (state.pureCodeOnly && IMAGE_GEN_SLUGS.has(item.slug)) return false;
      if (!q) return true;
      const haystack = [
        item.num,
        item.slug,
        item.cn,
        item.en,
        item.cat,
        item.cat_en,
        item.film,
        item.film_cn,
        item.line,
        item.line_cn,
        ...(item.uses || []),
        ...(item.aka || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    el.resultCount.textContent = `${state.filtered.length} / ${state.catalog.length}`;
    el.searchClear.hidden = state.query.length === 0;
    renderCategories();
    renderGrid();

    if (state.filtered.length > 0) {
      const stillVisible = state.filtered.some((x) => x.slug === state.selectedSlug);
      selectStyle(stillVisible ? state.selectedSlug : state.filtered[0].slug, false);
    }
  }

  function renderGrid() {
    el.styleGrid.innerHTML = "";
    el.emptyState.hidden = state.filtered.length > 0;
    if (state.filtered.length === 0) return;

    const frag = document.createDocumentFragment();
    for (const item of state.filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "style-card" + (item.slug === state.selectedSlug ? " is-selected" : "");
      btn.dataset.slug = item.slug;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(item.slug === state.selectedSlug));

      const hasImg = !EXCLUDED_POSTER_SLUGS.has(item.slug);
      const needsGen = IMAGE_GEN_SLUGS.has(item.slug);

      btn.innerHTML = `
        <div class="card-thumb">
          ${
            hasImg
              ? `<img src="${posterUrl(item.slug)}" alt="${item.cn}（${item.en}）" loading="lazy">`
              : `<div class="card-thumb-fallback"><strong>${item.cn}</strong><span>按许可省略第三方角色图</span></div>`
          }
          <span class="card-num">#${item.num}</span>
          ${needsGen ? `<span class="card-flag" title="需外部生图工具">✦</span>` : ""}
        </div>
        <div class="card-body">
          <div class="card-title">${item.cn}</div>
          <div class="card-en">${item.en}</div>
          <div class="card-foot">
            <span class="card-cat">${item.cat}</span>
            <span>${item.dur ? `${item.dur}s` : ""}</span>
          </div>
        </div>
      `;

      btn.addEventListener("click", () => selectStyle(item.slug, false));
      frag.appendChild(btn);
    }
    el.styleGrid.appendChild(frag);
  }

  function getSelectedItem() {
    return state.catalog.find((x) => x.slug === state.selectedSlug) || state.catalog[0];
  }

  function selectStyle(slug, scrollIntoView = false) {
    state.selectedSlug = slug;
    const item = getSelectedItem();
    if (!item) return;

    for (const card of el.styleGrid.querySelectorAll(".style-card")) {
      const active = card.dataset.slug === slug;
      card.classList.toggle("is-selected", active);
      card.setAttribute("aria-selected", String(active));
      if (active && scrollIntoView) {
        card.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }

    el.detailNum.textContent = `#${item.num}`;
    el.detailCn.textContent = item.cn;
    el.detailEn.textContent = item.en;
    el.detailSlug.textContent = item.slug;
    el.detailImgFlag.hidden = !IMAGE_GEN_SLUGS.has(item.slug);

    const hasImg = !EXCLUDED_POSTER_SLUGS.has(item.slug);
    el.detailPoster.hidden = !hasImg;
    el.detailPlaceholder.hidden = hasImg;
    el.btnZoom.hidden = !hasImg;
    if (hasImg) {
      el.detailPoster.src = posterUrl(item.slug);
      el.detailPoster.alt = `${item.cn}（${item.en}）官方样片海报`;
    } else {
      el.placeholderTitle.textContent = `${item.cn} · ${item.en}`;
    }

    el.detailCat.textContent = `${item.cat} · ${item.cat_en}`;
    el.detailLineCn.textContent = item.line_cn || item.line || "";
    el.detailLineEn.textContent = item.line || "";
    el.detailFilm.textContent = item.film_cn ? `《${item.film_cn}》(${item.film})` : item.film || "—";
    el.detailDur.textContent = `${item.dur ? `${item.dur} 秒` : "—"} · ${item.cat}`;

    el.detailUses.innerHTML = "";
    for (const u of item.uses || []) {
      const span = document.createElement("span");
      span.className = "use-tag";
      span.textContent = u;
      el.detailUses.appendChild(span);
    }

    el.linkOfficial.href = `https://lemomo-ai.github.io/lemo-opuscar/zh/styles/${item.slug}/`;
    if (el.inOutdir.value.startsWith("D:\\films\\opuscar-")) {
      el.inOutdir.value = `D:\\films\\opuscar-${item.slug}`;
    }

    updatePrompt();
  }

  function updatePrompt() {
    const item = getSelectedItem();
    if (!item) return;

    const topic = el.inTopic.value.trim() || "请补充你的短片主题";
    const dur = el.inDur.value;
    const size = el.inSize.value;
    const outdir = el.inOutdir.value.trim() || `D:\\films\\opuscar-${item.slug}`;
    const opts = [];
    if (el.chkStoryboard.checked) opts.push("先输出关键镜头分镜（Storyboard）供我确认");
    if (el.chkVoice.checked) opts.push("加入中文旁白配音");
    if (el.chkMusic.checked) opts.push("加入匹配节奏的原创配乐");
    if (IMAGE_GEN_SLUGS.has(item.slug)) opts.push("（注意：该风格标有 ✦，需外部生图工具配合）");

    const prompt = [
      `使用 lemo-opuscar 技能，采用「${item.cn} / ${item.en}」（slug: ${item.slug}）风格，制作一支约 ${dur} 秒的纯代码短片。`,
      `主题：${topic}`,
      `画幅：${size}；工程与最终成片全部输出到仓库外目录：${outdir}`,
      opts.length ? `要求：${opts.join("；")}。` : "",
    ]
      .filter(Boolean)
      .join("\n");

    el.promptOutput.textContent = prompt;
  }

  function openLightbox() {
    const item = getSelectedItem();
    if (!item || EXCLUDED_POSTER_SLUGS.has(item.slug)) return;
    el.lightboxImg.src = posterUrl(item.slug);
    el.lightboxCap.textContent = `#${item.num} ${item.cn} · ${item.en} — 样片《${item.film_cn || item.film}》`;
    el.lightbox.hidden = false;
  }

  function closeLightbox() {
    el.lightbox.hidden = true;
  }

  function bindEvents() {
    el.searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      applyFilters();
    });

    el.searchClear.addEventListener("click", () => {
      state.query = "";
      el.searchInput.value = "";
      applyFilters();
      el.searchInput.focus();
    });

    el.filterPureCode.addEventListener("change", (e) => {
      state.pureCodeOnly = e.target.checked;
      applyFilters();
    });

    el.resetFilters.addEventListener("click", () => {
      state.category = "ALL";
      state.query = "";
      state.pureCodeOnly = false;
      el.searchInput.value = "";
      el.filterPureCode.checked = false;
      applyFilters();
    });

    for (const input of [
      el.inTopic,
      el.inDur,
      el.inSize,
      el.inOutdir,
      el.chkStoryboard,
      el.chkVoice,
      el.chkMusic,
    ]) {
      input.addEventListener("input", updatePrompt);
      input.addEventListener("change", updatePrompt);
    }

    el.btnCopyPrompt.addEventListener("click", () => {
      copyText(el.promptOutput.textContent, "导演提示词");
    });

    el.btnCopySetup.addEventListener("click", () => {
      const tiers = [];
      if (el.chkVoice.checked) tiers.push("voice");
      if (el.chkMusic.checked) tiers.push("music");
      const cmd = [
        "sh .agents/skills/lemo-opuscar/scripts/setup.sh",
        `sh .agents/skills/lemo-opuscar/scripts/setup.sh deps${tiers.length ? " " + tiers.join(" ") : ""}`,
      ].join("\n");
      copyText(cmd, "环境初始化命令");
    });

    el.btnZoom.addEventListener("click", openLightbox);
    el.detailPoster.addEventListener("click", openLightbox);
    el.lightboxBackdrop.addEventListener("click", closeLightbox);
    el.lightboxClose.addEventListener("click", closeLightbox);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.lightbox.hidden) {
        closeLightbox();
        return;
      }
      const tag = document.activeElement?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "/" && !inInput) {
        e.preventDefault();
        el.searchInput.focus();
        el.searchInput.select();
        return;
      }
      if (!inInput && (e.key === "ArrowRight" || e.key === "ArrowLeft") && state.filtered.length > 0) {
        const idx = state.filtered.findIndex((x) => x.slug === state.selectedSlug);
        const delta = e.key === "ArrowRight" ? 1 : -1;
        const next = (idx + delta + state.filtered.length) % state.filtered.length;
        selectStyle(state.filtered[next].slug, true);
      }
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch("./data/catalog.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.catalog = await res.json();
      state.selectedSlug = state.catalog[0]?.slug || null;
      applyFilters();
    } catch (err) {
      el.styleGrid.innerHTML = `<div class="empty-state">加载 catalog.json 失败：${err.message}。请通过本地 HTTP 服务（start.bat）打开本页。</div>`;
    }
  }

  init();
})();
