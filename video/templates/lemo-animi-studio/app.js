(() => {
  const state = {
    styles: [],
    defaultOutputRoot: "",
    activeIndex: 0,
    activeAssetIndex: 0,
    mode: "video",
    checkerOn: false,
  };

  const els = {
    styleGrid: document.getElementById("style-grid"),
    tabVideo: document.getElementById("tab-video"),
    tabCw: document.getElementById("tab-courseware"),
    panelVideo: document.getElementById("panel-video"),
    panelCw: document.getElementById("panel-courseware"),
    activeNum: document.getElementById("active-num"),
    activeName: document.getElementById("active-name"),
    activeEn: document.getElementById("active-en"),
    activeLine: document.getElementById("active-line"),
    stageFrame: document.getElementById("stage-frame"),
    stageImg: document.getElementById("stage-img"),
    stageBadge: document.getElementById("stage-badge"),
    assetCount: document.getElementById("asset-count"),
    assetThumbs: document.getElementById("asset-thumbs"),
    btnChecker: document.getElementById("btn-checker"),
    btnZoom: document.getElementById("btn-zoom"),
    specPalette: document.getElementById("spec-palette"),
    specLight: document.getElementById("spec-light"),
    specCamera: document.getElementById("spec-camera"),
    specMusic: document.getElementById("spec-music"),
    videoGoodFor: document.getElementById("video-good-for"),
    initForm: document.getElementById("init-form"),
    fName: document.getElementById("f-name"),
    fDur: document.getElementById("f-dur"),
    fSize: document.getElementById("f-size"),
    fLang: document.getElementById("f-lang"),
    fOut: document.getElementById("f-out"),
    btnInit: document.getElementById("btn-init"),
    initResult: document.getElementById("init-result"),
    cwMaterialTitle: document.getElementById("cw-material-title"),
    cwTip: document.getElementById("cw-tip"),
    cwScenarios: document.getElementById("cw-scenarios"),
    pathStyleMd: document.getElementById("path-style-md"),
    pathStyleJson: document.getElementById("path-style-json"),
    pathPrompts: document.getElementById("path-prompts"),
    pathPrimaryRef: document.getElementById("path-primary-ref"),
    cwPromptBox: document.getElementById("cw-prompt-box"),
    btnCopyCw: document.getElementById("btn-copy-cw"),
    copyStatus: document.getElementById("copy-status"),
    lightbox: document.getElementById("lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCap: document.getElementById("lightbox-cap"),
    lightboxClose: document.getElementById("lightbox-close"),
  };

  function currentStyle() {
    return state.styles[state.activeIndex];
  }

  function pickDefaultAssetIndex(style) {
    if (!style || !style.gallery.length) return 0;
    if (state.mode === "courseware") {
      const idx = style.gallery.findIndex((g) => g.rel === style.courseware.primary_ref);
      if (idx >= 0) return idx;
      const cwIdx = style.gallery.findIndex((g) => g.usage === "courseware" || g.usage === "both");
      if (cwIdx >= 0) return cwIdx;
    }
    return 0;
  }

  function renderStyleGrid() {
    els.styleGrid.innerHTML = "";
    state.styles.forEach((style, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "style-tile" + (index === state.activeIndex ? " is-active" : "");
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(index === state.activeIndex));
      btn.innerHTML = `
        <div class="tile-thumb"><img src="${style.thumb}" alt="${style.name}" loading="lazy"></div>
        <div class="tile-meta">
          <span class="tile-name">${style.name}</span>
          <span class="tile-num">${String(index + 1).padStart(2, "0")}</span>
        </div>
      `;
      btn.addEventListener("click", () => selectStyle(index));
      els.styleGrid.appendChild(btn);
    });
  }

  function renderStageAsset() {
    const style = currentStyle();
    if (!style || !style.gallery.length) return;
    const asset = style.gallery[state.activeAssetIndex] || style.gallery[0];
    els.stageImg.src = asset.url;
    els.stageImg.alt = `${style.name} - ${asset.label}`;
    els.stageBadge.textContent = `${asset.label} · ${asset.rel}`;
    const autoChecker = asset.kind === "transparent";
    state.checkerOn = autoChecker;
    els.stageFrame.classList.toggle("is-checker", state.checkerOn);
    els.btnChecker.classList.toggle("is-on", state.checkerOn);

    els.assetThumbs.querySelectorAll(".asset-chip").forEach((chip, i) => {
      chip.classList.toggle("is-active", i === state.activeAssetIndex);
    });
  }

  function renderActiveStyle() {
    const style = currentStyle();
    if (!style) return;

    els.activeNum.textContent = String(state.activeIndex + 1).padStart(2, "0");
    els.activeName.textContent = style.name;
    els.activeEn.textContent = style.en;
    els.activeLine.textContent = style.line;

    els.assetCount.textContent = `共 ${style.gallery.length} 张参考图`;
    els.assetThumbs.innerHTML = "";
    style.gallery.forEach((asset, idx) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "asset-chip" + (idx === state.activeAssetIndex ? " is-active" : "");
      chip.innerHTML = `
        <img src="${asset.url}" alt="${asset.label}" loading="lazy">
        <span>${asset.label}</span>
      `;
      chip.addEventListener("click", () => {
        state.activeAssetIndex = idx;
        renderStageAsset();
      });
      els.assetThumbs.appendChild(chip);
    });

    renderStageAsset();

    els.specPalette.textContent = style.best.palette || "—";
    els.specLight.textContent = style.best.light || "—";
    els.specCamera.textContent = style.best.camera || "—";
    const bpmText = Array.isArray(style.music.bpm) && style.music.bpm.length
      ? ` · ${style.music.bpm.join("–")} BPM`
      : "";
    els.specMusic.textContent = `一拍${style.preset.on}格（on ${style.preset.on}s）${bpmText} · ${style.music.desc || "真实乐器采样配乐"}`;

    els.videoGoodFor.innerHTML = "";
    (style.good_for || []).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      els.videoGoodFor.appendChild(li);
    });

    if (!els.fName.dataset.userEdited) {
      els.fName.value = `demo-${style.id}`;
    }
    if (state.defaultOutputRoot) {
      els.fOut.placeholder = `${state.defaultOutputRoot}\\${els.fName.value || `demo-${style.id}`}`;
    }

    // Courseware panel
    els.cwMaterialTitle.textContent = `${style.courseware.material}（${style.id}）`;
    els.cwTip.textContent = style.courseware.tip;
    els.cwScenarios.innerHTML = "";
    style.courseware.scenarios.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      els.cwScenarios.appendChild(li);
    });

    els.pathStyleMd.textContent = style.paths.styleMd;
    els.pathStyleJson.textContent = style.paths.styleJson;
    els.pathPrompts.textContent = style.paths.promptsDir;
    els.pathPrimaryRef.textContent = style.paths.primaryRef;
    els.cwPromptBox.value =
      `请参考 ${style.paths.styleMd} 与 ${style.paths.primaryRef} 的「${style.courseware.material}」质感规范，` +
      `为当前交互式课件制作一组风格一致的三维道具/角色贴图与表面底纹，保持统一色温与柔和阴影。`;
    els.copyStatus.textContent = "";
  }

  function selectStyle(index) {
    state.activeIndex = (index + state.styles.length) % state.styles.length;
    state.activeAssetIndex = pickDefaultAssetIndex(currentStyle());
    renderStyleGrid();
    renderActiveStyle();
  }

  function setMode(mode) {
    state.mode = mode;
    const isVideo = mode === "video";
    document.body.classList.toggle("mode-courseware", !isVideo);
    els.tabVideo.classList.toggle("is-active", isVideo);
    els.tabVideo.setAttribute("aria-selected", String(isVideo));
    els.tabCw.classList.toggle("is-active", !isVideo);
    els.tabCw.setAttribute("aria-selected", String(!isVideo));
    els.panelVideo.hidden = !isVideo;
    els.panelCw.hidden = isVideo;
    state.activeAssetIndex = pickDefaultAssetIndex(currentStyle());
    renderActiveStyle();
  }

  function openLightbox() {
    const style = currentStyle();
    if (!style || !style.gallery.length) return;
    const asset = style.gallery[state.activeAssetIndex] || style.gallery[0];
    els.lightboxImg.src = asset.url;
    els.lightboxCap.textContent = `${style.name}（${style.en}） · ${asset.label} (${asset.rel})`;
    els.lightbox.hidden = false;
  }

  function closeLightbox() {
    els.lightbox.hidden = true;
  }

  els.tabVideo.addEventListener("click", () => setMode("video"));
  els.tabCw.addEventListener("click", () => setMode("courseware"));

  els.btnChecker.addEventListener("click", () => {
    state.checkerOn = !state.checkerOn;
    els.stageFrame.classList.toggle("is-checker", state.checkerOn);
    els.btnChecker.classList.toggle("is-on", state.checkerOn);
  });

  els.btnZoom.addEventListener("click", openLightbox);
  els.stageFrame.addEventListener("click", openLightbox);
  els.lightboxClose.addEventListener("click", closeLightbox);
  els.lightbox.addEventListener("click", (e) => {
    if (e.target === els.lightbox) closeLightbox();
  });

  els.fName.addEventListener("input", () => {
    els.fName.dataset.userEdited = "1";
  });

  els.initForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const style = currentStyle();
    if (!style) return;
    els.btnInit.disabled = true;
    els.btnInit.textContent = "正在初始化…";
    els.initResult.hidden = true;

    try {
      const resp = await fetch("/api/init-film", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          style: style.id,
          name: els.fName.value.trim(),
          dur: Number(els.fDur.value),
          size: els.fSize.value,
          lang: els.fLang.value,
          outputDir: els.fOut.value.trim(),
        }),
      });
      const data = await resp.json();
      els.initResult.hidden = false;
      if (!resp.ok || !data.ok) {
        els.initResult.className = "result-box is-err";
        els.initResult.textContent = `初始化失败：${data.error || "未知错误"}`;
      } else {
        els.initResult.className = "result-box is-ok";
        els.initResult.innerHTML =
          `<strong>工程已创建：</strong><code>${data.outputDir}</code><br>` +
          `<strong>生成目录：</strong>${data.files.join(" / ")}<br>` +
          `<strong>可直接发给 Agent：</strong><br><code>${data.promptHint}</code>`;
      }
    } catch (err) {
      els.initResult.hidden = false;
      els.initResult.className = "result-box is-err";
      els.initResult.textContent = `请求本地服务失败：${err.message}`;
    } finally {
      els.btnInit.disabled = false;
      els.btnInit.textContent = "一键初始化影片工程";
    }
  });

  els.btnCopyCw.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.cwPromptBox.value);
      els.copyStatus.textContent = "已复制指令";
    } catch {
      els.cwPromptBox.select();
      document.execCommand("copy");
      els.copyStatus.textContent = "已复制指令";
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.lightbox.hidden) {
      closeLightbox();
      return;
    }
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (e.key >= "1" && e.key <= "8") {
      const idx = Number(e.key) - 1;
      if (idx < state.styles.length) selectStyle(idx);
    } else if (e.key === "ArrowRight") {
      selectStyle(state.activeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      selectStyle(state.activeIndex - 1);
    }
  });

  async function boot() {
    try {
      const resp = await fetch("/api/styles");
      const data = await resp.json();
      if (!data.ok || !data.styles.length) {
        throw new Error("未读取到风格数据");
      }
      state.styles = data.styles;
      state.defaultOutputRoot = data.defaultOutputRoot || "";
      renderStyleGrid();
      selectStyle(0);
    } catch (err) {
      els.activeName.textContent = "加载失败";
      els.activeLine.textContent = `请通过 scripts/start.bat 启动本地预览服务：${err.message}`;
    }
  }

  boot();
})();
