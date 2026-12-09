(() => {
  const data = window.PROJECT_MAP_DATA;
  if (!data) return;

  const guidesMap = window.PROJECT_PRODUCTION_GUIDES || {};
  const skillMap = new Map(data.skills.map((s) => [s.id, s]));

  const CLUSTER_COLORS = {
    images: "#e0845c",
    courseware: "#5fd3c2",
    video: "#e8b45a",
    models: "#7eaef5",
    skills: "#b392f0"
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildClusters() {
    const byDir = (dirId) => data.templates.filter((t) => t.direction === dirId);
    return [
      {
        id: "courseware",
        label: "互动网页",
        en: "Courseware",
        count: byDir("courseware").length,
        meta: `${byDir("courseware").length} 套三维/像素交互`,
        color: CLUSTER_COLORS.courseware,
        graphPos: { x: 50, y: 20 },
        items: byDir("courseware").map((t) => ({ kind: "template", id: t.id, data: t }))
      },
      {
        id: "images",
        label: "图片与图形",
        en: "Images",
        count: byDir("images").length,
        meta: `像素画 · WebGL2 光照`,
        color: CLUSTER_COLORS.images,
        graphPos: { x: 18, y: 44 },
        items: byDir("images").map((t) => ({ kind: "template", id: t.id, data: t }))
      },
      {
        id: "video",
        label: "代码视频场景",
        en: "Video",
        count: byDir("video").length,
        meta: `定格动画 · 99 风格短片`,
        color: CLUSTER_COLORS.video,
        graphPos: { x: 81, y: 44 },
        items: byDir("video").map((t) => ({ kind: "template", id: t.id, data: t }))
      },
      {
        id: "models",
        label: "3D 模型与展厅",
        en: "3D Models",
        count: byDir("models").length,
        meta: `MMD 展厅 · 3D 分镜`,
        color: CLUSTER_COLORS.models,
        graphPos: { x: 24, y: 71 },
        items: byDir("models").map((t) => ({ kind: "template", id: t.id, data: t }))
      },
      {
        id: "skills",
        label: "技能与待建设",
        en: "Skills & Roadmap",
        count: data.skills.length + (data.plannedStyles || []).length,
        meta: `${data.skills.length} 技能 · ${(data.plannedStyles || []).length} 规划`,
        color: CLUSTER_COLORS.skills,
        graphPos: { x: 76, y: 71 },
        items: [
          ...data.skills.map((s) => ({ kind: "skill", id: s.id, data: s })),
          ...(data.plannedStyles || []).map((p) => ({ kind: "planned", id: p.id, data: p }))
        ]
      }
    ];
  }

  function countTotalConnections() {
    let links = 0;
    data.templates.forEach((t) => {
      links += 1 + (t.companionSkills || []).length + (t.techStack || []).length;
      const g = guidesMap[t.id];
      if (g && g.files) links += g.files.length;
    });
    return links;
  }

  /* ── Real 3D Three.js Neural Core Stage ────────────────────────── */
  class ThreeNeuralStage {
    constructor(canvas) {
      this.canvas = canvas;
      this.mode = "workspace"; // "graph" | "workspace"
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.rafId = 0;
      this.clock = 0;
      this.targetCoreX = -4.2;
      this.currentCoreX = -4.2;
      this.targetScale = 0.88;
      this.currentScale = 0.88;
      this.mouseX = 0;
      this.mouseY = 0;
      this.isWebGL = false;
      this.init();
    }

    init() {
      if (!this.canvas || typeof window.THREE === "undefined") {
        this.initFallback2D();
        return;
      }
      try {
        const THREE = window.THREE;
        this.renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          alpha: true,
          antialias: true,
          powerPreference: "high-performance"
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
        this.camera.position.set(0, 0, 11.5);

        this.root = new THREE.Group();
        this.scene.add(this.root);

        // 1. Inner glowing ember core (golden-amber)
        const innerGeo = new THREE.IcosahedronGeometry(0.95, 1);
        const innerMat = new THREE.MeshBasicMaterial({
          color: 0xffb347,
          wireframe: true,
          transparent: true,
          opacity: 0.78
        });
        this.innerCore = new THREE.Mesh(innerGeo, innerMat);
        this.root.add(this.innerCore);

        const emberGeo = new THREE.SphereGeometry(0.56, 20, 20);
        const emberMat = new THREE.MeshBasicMaterial({
          color: 0xffd27d,
          transparent: true,
          opacity: 0.88
        });
        this.emberSphere = new THREE.Mesh(emberGeo, emberMat);
        this.root.add(this.emberSphere);

        // 2. Outer neural geodesic mesh
        const outerGeo = new THREE.IcosahedronGeometry(2.05, 2);
        const outerWire = new THREE.WireframeGeometry(outerGeo);
        this.outerMat = new THREE.LineBasicMaterial({
          color: 0x9ab0c7,
          transparent: true,
          opacity: 0.24
        });
        this.outerShell = new THREE.LineSegments(outerWire, this.outerMat);
        this.root.add(this.outerShell);

        // 3. Orbiting constellation particles (3D spherical shell + ambient stars)
        const pCount = 260;
        const pPos = new Float32Array(pCount * 3);
        const pCol = new Float32Array(pCount * 3);
        const cGold = new THREE.Color(0xf6bd60);
        const cCyan = new THREE.Color(0x6ee7d8);
        const cViolet = new THREE.Color(0xa694ff);

        for (let i = 0; i < pCount; i++) {
          const r = i < 160 ? 1.4 + Math.random() * 1.45 : 3.2 + Math.random() * 4.8;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
          pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
          pPos[i * 3 + 2] = r * Math.cos(phi);

          const c = i % 3 === 0 ? cGold : i % 3 === 1 ? cCyan : cViolet;
          pCol[i * 3] = c.r;
          pCol[i * 3 + 1] = c.g;
          pCol[i * 3 + 2] = c.b;
        }

        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
        pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
        const pMat = new THREE.PointsMaterial({
          size: 0.085,
          vertexColors: true,
          transparent: true,
          opacity: 0.85
        });
        this.particles = new THREE.Points(pGeo, pMat);
        this.root.add(this.particles);

        // 4. Orbital rings
        const ringGeo = new THREE.TorusGeometry(2.55, 0.012, 8, 96);
        this.ringMat = new THREE.MeshBasicMaterial({
          color: 0x6ee7d8,
          transparent: true,
          opacity: 0.22
        });
        this.ring1 = new THREE.Mesh(ringGeo, this.ringMat);
        this.ring1.rotation.x = Math.PI * 0.42;
        this.ring1.rotation.y = 0.25;
        this.root.add(this.ring1);

        const ring2Geo = new THREE.TorusGeometry(1.75, 0.01, 8, 72);
        this.ring2Mat = new THREE.MeshBasicMaterial({
          color: 0xf6bd60,
          transparent: true,
          opacity: 0.28
        });
        this.ring2 = new THREE.Mesh(ring2Geo, this.ring2Mat);
        this.ring2.rotation.x = -Math.PI * 0.34;
        this.ring2.rotation.z = 0.5;
        this.root.add(this.ring2);

        this.isWebGL = true;
        this.resize();
        this.syncTheme();
        this.renderOnce();
        if (!this.reducedMotion) this.startLoop();
      } catch {
        this.initFallback2D();
      }
    }

    initFallback2D() {
      this.isWebGL = false;
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      this.resize();
      this.renderOnce();
    }

    setMode(mode) {
      this.mode = mode;
      this.updateTargets();
      if (this.reducedMotion) {
        this.currentCoreX = this.targetCoreX;
        this.currentScale = this.targetScale;
        this.renderOnce();
      }
    }

    updateTargets() {
      const w = this.canvas ? this.canvas.clientWidth || window.innerWidth : window.innerWidth;
      const h = Math.max(1, this.canvas ? this.canvas.clientHeight || window.innerHeight : window.innerHeight);
      const aspect = Math.max(1, w / h);
      const halfH = Math.tan((44 * Math.PI) / 360) * 11.5;
      const halfW = halfH * aspect;
      if (this.mode === "graph") {
        this.targetCoreX = 0;
        this.targetScale = w < 1024 ? 0.85 : 1.06;
      } else {
        // Place 3D core cleanly in the far-left open column (x ≈ 7.5%–8.5% of viewport)
        this.targetCoreX = -halfW * (w < 1100 ? 0.85 : 0.83);
        this.targetScale = w < 1100 ? 0.52 : 0.66;
      }
    }

    syncTheme() {
      if (!this.isWebGL) {
        this.renderOnce();
        return;
      }
      const isDark = document.documentElement.dataset.theme !== "paper";
      this.outerMat.color.setHex(isDark ? 0x9ab0c7 : 0x3f5458);
      this.outerMat.opacity = isDark ? 0.24 : 0.28;
      this.ringMat.color.setHex(isDark ? 0x6ee7d8 : 0x1d7a6e);
      this.ring2Mat.color.setHex(isDark ? 0xf6bd60 : 0x9e2a22);
      this.emberSphere.material.color.setHex(isDark ? 0xffd27d : 0xc4432f);
      this.innerCore.material.color.setHex(isDark ? 0xffb347 : 0x9e2a22);
      if (this.reducedMotion) this.renderOnce();
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (this.isWebGL && this.renderer && this.camera) {
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.updateTargets();
        this.renderOnce();
      } else if (this.ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.renderOnce();
      }
    }

    getCoreScreenPoint() {
      if (!this.canvas) return { x: 110, y: 320 };
      const rect = this.canvas.getBoundingClientRect();
      if (this.mode === "graph") {
        return { x: rect.width * 0.5, y: rect.height * 0.48 };
      }
      if (this.isWebGL && this.camera && this.root) {
        const v = new window.THREE.Vector3(this.currentCoreX, this.root.position.y, 0);
        v.project(this.camera);
        return {
          x: (v.x * 0.5 + 0.5) * rect.width,
          y: (-v.y * 0.5 + 0.5) * rect.height
        };
      }
      return { x: Math.max(76, rect.width * 0.085), y: rect.height * 0.5 };
    }

    renderOnce() {
      if (this.isWebGL && this.renderer && this.scene && this.camera) {
        this.root.position.x = this.currentCoreX;
        this.root.position.y = this.mode === "graph" ? 0.25 : 0;
        this.root.scale.setScalar(this.currentScale);
        this.renderer.render(this.scene, this.camera);
      } else if (this.ctx) {
        const rect = this.canvas.getBoundingClientRect();
        this.ctx.clearRect(0, 0, rect.width, rect.height);
        const pt = this.getCoreScreenPoint();
        const grad = this.ctx.createRadialGradient(pt.x, pt.y, 8, pt.x, pt.y, 90);
        grad.addColorStop(0, "rgba(255, 210, 125, 0.95)");
        grad.addColorStop(0.4, "rgba(232, 160, 72, 0.36)");
        grad.addColorStop(1, "rgba(232, 160, 72, 0)");
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(pt.x, pt.y, 90, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    startLoop() {
      const tick = () => {
        this.rafId = requestAnimationFrame(tick);
        if (!this.isWebGL || document.hidden) return;
        this.clock += 0.008;
        this.currentCoreX += (this.targetCoreX - this.currentCoreX) * 0.09;
        this.currentScale += (this.targetScale - this.currentScale) * 0.09;

        this.innerCore.rotation.y = this.clock * 1.1;
        this.innerCore.rotation.x = this.clock * 0.55;
        this.outerShell.rotation.y = -this.clock * 0.42 + this.mouseX * 0.25;
        this.outerShell.rotation.x = this.clock * 0.22 + this.mouseY * 0.18;
        this.particles.rotation.y = this.clock * 0.18;
        this.ring1.rotation.z = this.clock * 0.35;
        this.ring2.rotation.y = -this.clock * 0.48;

        const pulse = 1 + Math.sin(this.clock * 2.4) * 0.06;
        this.emberSphere.scale.setScalar(pulse);
        this.renderOnce();
      };
      tick();
    }
  }

  /* ── Neural Portal Controller ──────────────────────────────────── */
  function initNeuralPortal(hooks) {
    const shell = document.getElementById("neural-shell");
    if (!shell) return null;

    const clusters = buildClusters();
    const totalConnections = countTotalConnections();

    const nState = {
      mode: "workspace", // "workspace" | "graph"
      activeClusterId: "video",
      activeItemKind: "template",
      activeItemId: "lemo-animi-studio",
      hoveredItemId: null,
      inspectorTab: "overview", // "overview" | "techmap" | "files" | "links"
      graphQuery: "",
      graphAnalysisOpen: false,
      inspectorQuery: ""
    };

    const dom = {
      shell,
      canvas: document.getElementById("neural-3d-canvas"),
      svg: document.getElementById("neural-wires-svg"),
      breadcrumb: document.getElementById("neural-breadcrumb"),
      graphStage: document.getElementById("neural-graph-stage"),
      graphNodes: document.getElementById("neural-graph-nodes"),
      graphAnalysis: document.getElementById("neural-graph-analysis"),
      graphQueryInput: document.getElementById("neural-graph-query"),
      graphStats: document.getElementById("neural-graph-stats"),
      workspaceStage: document.getElementById("neural-workspace-stage"),
      clusterList: document.getElementById("neural-cluster-list"),
      itemList: document.getElementById("neural-item-list"),
      inspector: document.getElementById("neural-inspector")
    };

    const stage3d = new ThreeNeuralStage(dom.canvas);

    function getActiveCluster() {
      return clusters.find((c) => c.id === nState.activeClusterId) || clusters[0];
    }

    function getActiveItem() {
      const cluster = getActiveCluster();
      const found = cluster.items.find((it) => it.kind === nState.activeItemKind && it.id === nState.activeItemId);
      return found || cluster.items[0];
    }

    function selectTemplate(tplId) {
      const tpl = data.templates.find((t) => t.id === tplId);
      if (!tpl) return;
      nState.activeClusterId = tpl.direction;
      nState.activeItemKind = "template";
      nState.activeItemId = tpl.id;
      nState.mode = "workspace";
      renderAll();
    }

    function selectSkill(skillId) {
      const sk = data.skills.find((s) => s.id === skillId);
      if (!sk) return;
      nState.activeClusterId = "skills";
      nState.activeItemKind = "skill";
      nState.activeItemId = sk.id;
      nState.mode = "workspace";
      renderAll();
    }

    function selectCluster(clusterId, openWorkspace = true) {
      const cluster = clusters.find((c) => c.id === clusterId);
      if (!cluster) return;
      nState.activeClusterId = cluster.id;
      const first = cluster.items[0];
      if (first) {
        nState.activeItemKind = first.kind;
        nState.activeItemId = first.id;
      }
      if (openWorkspace) nState.mode = "workspace";
      renderAll();
    }

    function setMode(mode) {
      nState.mode = mode === "graph" ? "graph" : "workspace";
      stage3d.setMode(nState.mode);
      renderAll();
    }

    function renderBreadcrumb() {
      const cluster = getActiveCluster();
      const item = getActiveItem();
      const itemTitle = item ? (item.data.name || item.id) : "";
      if (nState.mode === "graph") {
        dom.breadcrumb.innerHTML = `
          <span class="crumb-pill is-static">神经星图总览 · 4 大方向 ${data.templates.length} 套模板 · ${data.skills.length} 项技能</span>
        `;
        return;
      }
      dom.breadcrumb.innerHTML = `
        <button type="button" class="crumb-pill" data-neural-mode="graph">
          <span>‹ 星图总览</span>
          <span class="crumb-sep">/</span>
          <span>${escapeHtml(cluster.label)}</span>
          <span class="crumb-sep">/</span>
          <strong>${escapeHtml(itemTitle)}</strong>
        </button>
      `;
    }

    function renderGraphView() {
      dom.graphStage.hidden = nState.mode !== "graph";
      dom.workspaceStage.hidden = nState.mode !== "workspace";

      if (nState.mode !== "graph") return;

      dom.graphNodes.innerHTML = clusters
        .map(
          (c) => `
          <button
            type="button"
            class="graph-cluster-node"
            data-graph-cluster="${escapeHtml(c.id)}"
            style="left:${c.graphPos.x}%;top:${c.graphPos.y}%;--cluster-accent:${c.color}"
          >
            <span class="jelly-crest" aria-hidden="true">
              <svg viewBox="0 0 88 52" fill="none">
                <path d="M12 34C14 14 28 6 44 6C60 6 74 14 76 34" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.55"/>
                <path d="M22 34C24 19 33 12 44 12C55 12 64 19 66 34" stroke="currentColor" stroke-width="1" stroke-opacity="0.4"/>
                <path d="M28 34C27 42 23 47 20 50M39 34C39 42 37 47 36 51M50 34C50 42 52 47 54 51M60 34C62 42 66 47 69 50" stroke="currentColor" stroke-width="1" stroke-opacity="0.45" stroke-linecap="round"/>
                <circle cx="44" cy="22" r="4" fill="currentColor" fill-opacity="0.85"/>
                <circle cx="31" cy="26" r="2" fill="currentColor" fill-opacity="0.6"/>
                <circle cx="57" cy="26" r="2" fill="currentColor" fill-opacity="0.6"/>
              </svg>
            </span>
            <span class="graph-cluster-card">
              <span class="gc-top">
                <span class="gc-dot"></span>
                <strong class="gc-count">${c.count}</strong>
              </span>
              <span class="gc-name">${escapeHtml(c.label)} <small>${escapeHtml(c.en)}</small></span>
              <span class="gc-meta">${escapeHtml(c.meta)}</span>
            </span>
          </button>
        `
        )
        .join("");

      dom.graphStats.innerHTML = `
        <div class="gstat"><span>模板节点</span><strong>${data.templates.length}</strong></div>
        <div class="gstat"><span>项目技能</span><strong>${data.skills.length}</strong></div>
        <div class="gstat"><span>技术连接</span><strong class="is-accent">${totalConnections}</strong></div>
        <div class="gstat"><span>待建设</span><strong>${(data.plannedStyles || []).length}</strong></div>
      `;

      renderGraphAnalysis();
    }

    function queryGraphItems(rawQuery) {
      const q = String(rawQuery || "").trim().toLowerCase();
      const results = [];
      data.templates.forEach((tpl) => {
        const g = guidesMap[tpl.id];
        const blob = [
          tpl.name, tpl.shortName, tpl.slug, tpl.directionLabel, tpl.summary,
          tpl.techSummary, tpl.primarySkill, ...(tpl.techStack || []),
          ...(tpl.capabilities || []),
          ...(g ? [g.outputScope, ...(g.files || []).map((f) => `${f.path} ${f.role}`), ...(g.techMap || []).map((m) => `${m.title} ${(m.items || []).join(" ")}`)] : [])
        ].join(" ").toLowerCase();
        if (!q || blob.includes(q)) {
          const linkCount = 1 + (tpl.companionSkills || []).length + (tpl.techStack || []).length + (g && g.files ? g.files.length : 0);
          results.push({ kind: "template", id: tpl.id, title: tpl.name, sub: `${tpl.directionLabel} · ${tpl.primarySkill}`, score: linkCount });
        }
      });
      data.skills.forEach((sk) => {
        const blob = `${sk.name} ${sk.role} ${sk.whenToUse}`.toLowerCase();
        if (q && blob.includes(q)) {
          results.push({ kind: "skill", id: sk.id, title: `技能：${sk.name}`, sub: sk.role, score: (sk.linkedTemplates || []).length + 4 });
        }
      });
      results.sort((a, b) => b.score - a.score);
      return results;
    }

    function renderGraphAnalysis() {
      if (!dom.graphAnalysis) return;
      if (!nState.graphAnalysisOpen) {
        dom.graphAnalysis.hidden = true;
        return;
      }
      dom.graphAnalysis.hidden = false;
      const matches = queryGraphItems(nState.graphQuery).slice(0, 8);
      const topTech = ["Three.js", "WebGL2", "FFmpeg", "Python", "Canvas 2D", "lemo-animi", "papercraft", "pixelcore"];

      dom.graphAnalysis.innerHTML = `
        <div class="ga-head">
          <span>✦ 图谱分析 · 本地规则检索</span>
          <button type="button" class="ga-close" data-close-analysis aria-label="关闭分析">×</button>
        </div>
        <div class="ga-section">
          <div class="ga-label">${nState.graphQuery ? `匹配结果（“${escapeHtml(nState.graphQuery)}”）` : "连接最密的核心制作模板"}</div>
          <div class="ga-chips">
            ${
              matches.length
                ? matches
                    .map(
                      (m) => `
                    <button type="button" class="ga-item-chip" data-jump-kind="${m.kind}" data-jump-id="${escapeHtml(m.id)}">
                      <strong>${escapeHtml(m.title)}</strong>
                      <span>${escapeHtml(m.sub)} · ${m.score} 条连接</span>
                    </button>`
                    )
                    .join("")
                : `<p class="ga-empty">未匹配到节点，试试搜索 Three.js、film.py、纸艺、像素或定格动画。</p>`
            }
          </div>
        </div>
        <div class="ga-section">
          <div class="ga-label">高频技术与技能节点</div>
          <div class="ga-tags">
            ${topTech.map((t) => `<button type="button" class="ga-tag-btn" data-graph-preset="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
          </div>
        </div>
      `;
    }

    function renderWorkspace() {
      if (nState.mode !== "workspace") return;
      const activeCluster = getActiveCluster();
      const activeItem = getActiveItem();

      // Left column: 5 category cluster cards
      dom.clusterList.innerHTML = clusters
        .map((c) => {
          const isActive = c.id === activeCluster.id;
          return `
            <button
              type="button"
              class="n-cluster-card ${isActive ? "is-active" : ""}"
              data-select-cluster="${escapeHtml(c.id)}"
              style="--cluster-accent:${c.color}"
              aria-pressed="${isActive ? "true" : "false"}"
            >
              <span class="n-cluster-mini-orb" aria-hidden="true"></span>
              <span class="n-cluster-body">
                <span class="n-cluster-top">
                  <span class="n-cluster-dot"></span>
                  <strong>${c.count}</strong>
                </span>
                <span class="n-cluster-name">${escapeHtml(c.label)} <small>${escapeHtml(c.en)}</small></span>
                <span class="n-cluster-meta">${escapeHtml(c.meta)}</span>
              </span>
            </button>
          `;
        })
        .join("");

      // Center column: fanned item rows
      dom.itemList.innerHTML = activeCluster.items
        .map((it) => {
          const isActive = activeItem && it.kind === activeItem.kind && it.id === activeItem.id;
          if (it.kind === "template") {
            const tpl = it.data;
            const status = hooks.getStatusMeta(tpl);
            const g = guidesMap[tpl.id];
            const fileCount = g && g.files ? g.files.length : 0;
            return `
              <button
                type="button"
                class="n-item-row ${isActive ? "is-active" : ""}"
                data-select-item-kind="template"
                data-select-item-id="${escapeHtml(tpl.id)}"
              >
                <span class="n-item-node-dot" aria-hidden="true"></span>
                <span class="n-item-copy">
                  <span class="n-item-title">${escapeHtml(tpl.name)}</span>
                  <span class="n-item-meta">
                    <span class="n-meta-badge ${status.online ? "is-online" : ""}">${escapeHtml(status.text)}</span>
                    <span>技能 ${escapeHtml(tpl.primarySkill)}</span>
                    <span>文件 ${fileCount}</span>
                  </span>
                </span>
              </button>
            `;
          }
          if (it.kind === "skill") {
            const sk = it.data;
            return `
              <button
                type="button"
                class="n-item-row ${isActive ? "is-active" : ""}"
                data-select-item-kind="skill"
                data-select-item-id="${escapeHtml(sk.id)}"
              >
                <span class="n-item-node-dot" aria-hidden="true"></span>
                <span class="n-item-copy">
                  <span class="n-item-title">${escapeHtml(sk.name)}</span>
                  <span class="n-item-meta">
                    <span class="n-meta-badge is-skill">技能</span>
                    <span>${escapeHtml(sk.role)}</span>
                  </span>
                </span>
              </button>
            `;
          }
          const pl = it.data;
          return `
            <button
              type="button"
              class="n-item-row ${isActive ? "is-active" : ""}"
              data-select-item-kind="planned"
              data-select-item-id="${escapeHtml(pl.id)}"
            >
              <span class="n-item-node-dot" aria-hidden="true"></span>
              <span class="n-item-copy">
                <span class="n-item-title">${escapeHtml(pl.name)}</span>
                <span class="n-item-meta">
                  <span class="n-meta-badge is-planned">待建设</span>
                  <span>${escapeHtml(pl.subtitle)}</span>
                </span>
              </span>
            </button>
          `;
        })
        .join("");

      renderInspector(activeItem);
    }

    function renderInspector(item) {
      if (!item) return;
      if (item.kind === "template") {
        renderTemplateInspector(item.data);
      } else if (item.kind === "skill") {
        renderSkillInspector(item.data);
      } else {
        renderPlannedInspector(item.data);
      }
    }

    function renderTemplateInspector(tpl) {
      const status = hooks.getStatusMeta(tpl);
      const guide = guidesMap[tpl.id];
      const primaryLink = tpl.previewLinks[0];
      const launchHref = hooks.buildLaunchUrl(tpl, primaryLink.url);
      const isServiceOffline = tpl.launchMode === "service" && !status.online;
      const primarySkillObj = skillMap.get(tpl.primarySkill);
      const siblings = data.templates.filter((t) => t.direction === tpl.direction && t.id !== tpl.id);

      const fileListText = guide && guide.files
        ? guide.files.map((f) => `- [${f.tag}] ${f.path} — ${f.role}`).join("\n")
        : "";

      let tabBody = "";
      if (nState.inspectorTab === "overview") {
        tabBody = `
          <div class="ins-metrics">
            <div class="ins-metric"><span>方向</span><strong>${escapeHtml(tpl.directionLabel)}</strong></div>
            <div class="ins-metric"><span>主用技能</span><strong>${escapeHtml(tpl.primarySkill)}</strong></div>
            <div class="ins-metric"><span>制作文件</span><strong>${guide && guide.files ? guide.files.length : 0} 项</strong></div>
            <div class="ins-metric"><span>端口模式</span><strong>${tpl.launchMode === "direct" ? "单端口 :8770" : `独立 :${tpl.port}`}</strong></div>
          </div>

          <div class="ins-block">
            <div class="ins-block-title">核心能力与技术栈</div>
            <div class="ins-tags">
              ${tpl.techStack.map((t) => `<span class="ins-tag">${escapeHtml(t)}</span>`).join("")}
            </div>
            <p class="ins-p">${escapeHtml(tpl.techSummary)}</p>
            <ul class="ins-list">
              ${tpl.capabilities.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
            </ul>
          </div>

          <div class="ins-block">
            <div class="ins-block-title">启动命令与输出边界</div>
            <div class="ins-cmd-row">
              <code>${escapeHtml(tpl.startCommand)}</code>
              <button type="button" class="ins-mini-btn" data-copy-text="${escapeHtml(tpl.startCommand)}" data-copy-label="启动命令">复制</button>
            </div>
            ${guide ? `<p class="ins-note">${escapeHtml(guide.outputScope)}</p>` : ""}
          </div>
        `;
      } else if (nState.inspectorTab === "techmap") {
        tabBody = `
          <div class="ins-block">
            <div class="ins-block-title">四阶段技术地图（数据 → 渲染 → 控制 → 验收）</div>
            <div class="ins-tech-stages">
              ${(guide?.techMap || [])
                .map(
                  (node) => `
                  <div class="ins-stage">
                    <div class="ins-stage-head">
                      <span class="ins-stage-idx">${escapeHtml(node.stage)}</span>
                      <strong>${escapeHtml(node.title)}</strong>
                    </div>
                    <ul>
                      ${(node.items || []).map((i) => `<li>${escapeHtml(i)}</li>`).join("")}
                    </ul>
                  </div>`
                )
                .join("")}
            </div>
          </div>
        `;
      } else if (nState.inspectorTab === "files") {
        tabBody = `
          <div class="ins-block">
            <div class="ins-block-head">
              <span class="ins-block-title">相关制作文件清单</span>
              <button type="button" class="ins-mini-btn" data-copy-text="${escapeHtml(fileListText)}" data-copy-label="制作文件清单">复制清单</button>
            </div>
            <div class="ins-files">
              ${(guide?.files || [])
                .map(
                  (f) => `
                  <div class="ins-file-row">
                    <span class="ins-file-tag">${escapeHtml(f.tag)}</span>
                    <div class="ins-file-info">
                      <code>${escapeHtml(f.path)}</code>
                      <span>${escapeHtml(f.role)}</span>
                    </div>
                  </div>`
                )
                .join("")}
            </div>
          </div>

          <div class="ins-block">
            <div class="ins-block-title">标准制作流程</div>
            <ol class="ins-steps">
              ${(guide?.steps || [])
                .map((s) => `<li><strong>${escapeHtml(s.title)}</strong><p>${escapeHtml(s.detail)}</p></li>`)
                .join("")}
            </ol>
          </div>

          <div class="ins-block">
            <div class="ins-block-title">验收红线</div>
            <ul class="ins-list is-accept">
              ${(guide?.acceptance || []).map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      } else {
        tabBody = `
          <div class="ins-block">
            <div class="ins-block-title">双向链接 · 关联技能与同方向制作</div>
            <div class="ins-backlinks">
              <button type="button" class="ins-link-pill is-primary" data-jump-kind="skill" data-jump-id="${escapeHtml(tpl.primarySkill)}">
                主用技能：${escapeHtml(tpl.primarySkill)}
              </button>
              ${(tpl.companionSkills || [])
                .map((s) => `<button type="button" class="ins-link-pill" data-jump-kind="skill" data-jump-id="${escapeHtml(s)}">配套：${escapeHtml(s)}</button>`)
                .join("")}
              ${siblings
                .map((sib) => `<button type="button" class="ins-link-pill" data-jump-kind="template" data-jump-id="${escapeHtml(sib.id)}">${escapeHtml(sib.shortName)}</button>`)
                .join("")}
            </div>
            <div class="ins-doc-links">
              <a class="ins-mini-btn" href="${escapeHtml(tpl.readmePath)}">页内阅读 README</a>
              ${primarySkillObj ? `<a class="ins-mini-btn" href="${escapeHtml(primarySkillObj.path)}">阅读 SKILL.md</a>` : ""}
              <button type="button" class="ins-mini-btn" data-open-classic-detail="${escapeHtml(tpl.id)}">宽屏展开精读</button>
            </div>
          </div>

          <div class="ins-block">
            <div class="ins-block-title">可复制 Agent 示例提示词</div>
            <div class="ins-prompts">
              ${(tpl.prompts || [])
                .map(
                  (p, i) => `
                  <div class="ins-prompt">
                    <p>${escapeHtml(p)}</p>
                    <button type="button" class="ins-mini-btn" data-copy-text="${escapeHtml(p)}" data-copy-label="示例提示词 ${i + 1}">复制提示词</button>
                  </div>`
                )
                .join("")}
            </div>
          </div>
        `;
      }

      dom.inspector.innerHTML = `
        <div class="ins-scroll">
          <div class="ins-head">
            <div class="ins-head-copy">
              <div class="ins-head-meta">
                <span class="ins-dir-pill" style="--cluster-accent:${CLUSTER_COLORS[tpl.direction] || "#6ee7d8"}">${escapeHtml(tpl.directionLabel)}</span>
                <span class="ins-status ${status.online ? "is-online" : ""}" data-port-badge="${tpl.port}">${escapeHtml(status.text)}</span>
              </div>
              <h2 class="ins-title">${escapeHtml(tpl.name)}</h2>
              <p class="ins-summary">${escapeHtml(tpl.summary)}</p>
            </div>
            <button
              type="button"
              class="ins-thumb-btn"
              data-lightbox-src="${escapeHtml(tpl.previewImage)}"
              data-lightbox-caption="${escapeHtml(`${tpl.name} · ${tpl.previewCaption}`)}"
              aria-label="放大查看 ${escapeHtml(tpl.name)} 实拍图"
            >
              <img src="${escapeHtml(tpl.previewImage)}" alt="${escapeHtml(tpl.previewCaption)}">
            </button>
          </div>

          <div class="ins-cta-row">
            ${
              isServiceOffline
                ? `<button type="button" class="ins-cta is-primary" data-copy-text="${escapeHtml(tpl.startCommand)}" data-copy-label="启动命令">复制启动命令</button>`
                : `<a class="ins-cta is-primary" href="${escapeHtml(launchHref)}" ${tpl.supportsPortalReturn ? "" : 'target="_blank" rel="noopener noreferrer"'}>${escapeHtml(primaryLink.label)}</a>`
            }
            <button type="button" class="ins-cta" data-export-guide-html="${escapeHtml(tpl.id)}">导出独立 HTML</button>
            <a class="ins-cta" href="${escapeHtml(tpl.readmePath)}">README</a>
          </div>

          <div class="ins-tabs" role="tablist" aria-label="检查器分区">
            <button type="button" role="tab" class="ins-tab" data-ins-tab="overview" aria-selected="${nState.inspectorTab === "overview"}">概览</button>
            <button type="button" role="tab" class="ins-tab" data-ins-tab="techmap" aria-selected="${nState.inspectorTab === "techmap"}">技术地图</button>
            <button type="button" role="tab" class="ins-tab" data-ins-tab="files" aria-selected="${nState.inspectorTab === "files"}">文件与流程</button>
            <button type="button" role="tab" class="ins-tab" data-ins-tab="links" aria-selected="${nState.inspectorTab === "links"}">双链提示词</button>
          </div>

          <div class="ins-body">
            ${tabBody}
          </div>
        </div>

        <div class="ins-footer-search">
          <input
            type="search"
            id="neural-inspector-search"
            placeholder="快速跳转其他模板或搜索文件（如 film.py / Three.js）…"
            value="${escapeHtml(nState.inspectorQuery)}"
            autocomplete="off"
          >
          <button type="button" class="ins-search-go" data-inspector-search-go aria-label="在星图分析中搜索">→</button>
        </div>
      `;
    }

    function renderSkillInspector(sk) {
      const linked = (sk.linkedTemplates || [])
        .map((id) => data.templates.find((t) => t.id === id))
        .filter(Boolean);
      dom.inspector.innerHTML = `
        <div class="ins-scroll">
          <div class="ins-head">
            <div class="ins-head-copy">
              <div class="ins-head-meta">
                <span class="ins-dir-pill" style="--cluster-accent:${CLUSTER_COLORS.skills}">项目 Agent 技能</span>
                <span class="ins-status is-online">${escapeHtml(sk.role)}</span>
              </div>
              <h2 class="ins-title">${escapeHtml(sk.name)}</h2>
              <p class="ins-summary">${escapeHtml(sk.whenToUse)}</p>
            </div>
          </div>

          <div class="ins-cta-row">
            <a class="ins-cta is-primary" href="${escapeHtml(sk.path)}">页内阅读 SKILL.md</a>
            <button type="button" class="ins-cta" data-copy-text="${escapeHtml(sk.path)}" data-copy-label="技能路径">复制路径</button>
          </div>

          <div class="ins-body">
            <div class="ins-block">
              <div class="ins-block-title">关联视觉模板（点击跳转）</div>
              <div class="ins-backlinks">
                ${
                  linked.length
                    ? linked.map((t) => `<button type="button" class="ins-link-pill is-primary" data-jump-kind="template" data-jump-id="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`).join("")
                    : `<span class="ins-note">全仓库通用技能，适用于全部 4 大方向与模板。</span>`
                }
              </div>
            </div>
          </div>
        </div>

        <div class="ins-footer-search">
          <input type="search" id="neural-inspector-search" placeholder="搜索模板或技能…" autocomplete="off">
          <button type="button" class="ins-search-go" data-inspector-search-go aria-label="搜索">→</button>
        </div>
      `;
    }

    function renderPlannedInspector(pl) {
      dom.inspector.innerHTML = `
        <div class="ins-scroll">
          <div class="ins-head">
            <div class="ins-head-copy">
              <div class="ins-head-meta">
                <span class="ins-dir-pill" style="--cluster-accent:#e8b45a">待建设规划</span>
                <span class="ins-status">${escapeHtml(pl.directionLabel)}</span>
              </div>
              <h2 class="ins-title">${escapeHtml(pl.name)}</h2>
              <p class="ins-summary">${escapeHtml(pl.summary)}</p>
            </div>
          </div>

          <div class="ins-body">
            <div class="ins-block">
              <div class="ins-block-title">规划技术特征</div>
              <div class="ins-tags">
                ${(pl.tags || []).map((t) => `<span class="ins-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
              <p class="ins-note">后续落地时，将同步补充模板工程、Agent 技能与制作说明/技术地图数据。</p>
            </div>
          </div>
        </div>
        <div class="ins-footer-search">
          <input type="search" id="neural-inspector-search" placeholder="搜索已有模板…" autocomplete="off">
          <button type="button" class="ins-search-go" data-inspector-search-go aria-label="搜索">→</button>
        </div>
      `;
    }

    /* ── SVG Bézier Filament Renderer ────────────────────────────── */
    function drawWires() {
      if (!dom.svg || dom.shell.hidden) return;
      const rect = dom.shell.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      dom.svg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
      const corePt = stage3d.getCoreScreenPoint();
      const paths = [];
      const activeCluster = getActiveCluster();
      const activeColor = activeCluster ? activeCluster.color : "#8ea2ff";

      if (nState.mode === "graph") {
        const nodes = dom.graphNodes.querySelectorAll("[data-graph-cluster]");
        nodes.forEach((nodeEl) => {
          const cid = nodeEl.dataset.graphCluster;
          const cObj = clusters.find((c) => c.id === cid);
          const nRect = nodeEl.getBoundingClientRect();
          const tx = nRect.left - rect.left + nRect.width * 0.5;
          const ty = nRect.top - rect.top + 28;
          const mx = (corePt.x + tx) * 0.5;
          const my = (corePt.y + ty) * 0.5 + (ty < corePt.y ? -26 : 26);
          const d = `M ${corePt.x.toFixed(1)} ${corePt.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
          const col = cObj ? cObj.color : "#6ee7d8";
          paths.push(`<path d="${d}" class="wire-glow" style="stroke:${col}"/>`);
          paths.push(`<path d="${d}" class="wire-core" style="stroke:${col}"/>`);
        });
      } else {
        // Workspace mode: Core -> 5 cluster cards -> center item rows
        const clusterEls = dom.clusterList.querySelectorAll("[data-select-cluster]");
        let activeClusterEl = null;

        clusterEls.forEach((cEl) => {
          const cid = cEl.dataset.selectCluster;
          const isAct = cid === nState.activeClusterId;
          if (isAct) activeClusterEl = cEl;
          const cRect = cEl.getBoundingClientRect();
          const tx = cRect.left - rect.left + 8;
          const ty = cRect.top - rect.top + cRect.height * 0.5;
          const dx = Math.max(40, (tx - corePt.x) * 0.55);
          const d = `M ${corePt.x.toFixed(1)} ${corePt.y.toFixed(1)} C ${(corePt.x + dx).toFixed(1)} ${corePt.y.toFixed(1)}, ${(tx - dx * 0.6).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
          if (isAct) {
            paths.push(`<path d="${d}" class="wire-glow is-active" style="stroke:${activeColor}"/>`);
            paths.push(`<path d="${d}" class="wire-core is-active" style="stroke:${activeColor}"/>`);
          } else {
            paths.push(`<path d="${d}" class="wire-muted"/>`);
          }
        });

        if (activeClusterEl) {
          const acRect = activeClusterEl.getBoundingClientRect();
          const sx = acRect.right - rect.left;
          const sy = acRect.top - rect.top + acRect.height * 0.5;
          const itemEls = dom.itemList.querySelectorAll(".n-item-row");
          itemEls.forEach((iEl) => {
            const iRect = iEl.getBoundingClientRect();
            const tx = iRect.left - rect.left + 6;
            const ty = iRect.top - rect.top + iRect.height * 0.5;
            const span = Math.max(60, tx - sx);
            const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${(sx + span * 0.48).toFixed(1)} ${sy.toFixed(1)}, ${(tx - span * 0.48).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
            const isItemAct = iEl.classList.contains("is-active") || iEl.dataset.selectItemId === nState.hoveredItemId;
            if (isItemAct) {
              paths.push(`<path d="${d}" class="wire-glow is-active" style="stroke:${activeColor}"/>`);
              paths.push(`<path d="${d}" class="wire-core is-active" style="stroke:${activeColor}"/>`);
            } else {
              paths.push(`<path d="${d}" class="wire-muted"/>`);
            }
          });
        }
      }

      dom.svg.innerHTML = paths.join("");
    }

    function renderAll() {
      renderBreadcrumb();
      renderGraphView();
      renderWorkspace();
      requestAnimationFrame(() => {
        stage3d.resize();
        drawWires();
      });
    }

    // Event bindings
    shell.addEventListener("click", (e) => {
      const modeBtn = e.target.closest("[data-neural-mode]");
      if (modeBtn) {
        setMode(modeBtn.dataset.neuralMode);
        hooks.onModeChange?.(nState.mode);
        return;
      }

      const graphClusterBtn = e.target.closest("[data-graph-cluster]");
      if (graphClusterBtn) {
        selectCluster(graphClusterBtn.dataset.graphCluster, true);
        hooks.onModeChange?.("workspace");
        return;
      }

      const clusterBtn = e.target.closest("[data-select-cluster]");
      if (clusterBtn) {
        selectCluster(clusterBtn.dataset.selectCluster, true);
        return;
      }

      const itemBtn = e.target.closest("[data-select-item-id]");
      if (itemBtn) {
        nState.activeItemKind = itemBtn.dataset.selectItemKind;
        nState.activeItemId = itemBtn.dataset.selectItemId;
        renderWorkspace();
        renderBreadcrumb();
        requestAnimationFrame(drawWires);
        return;
      }

      const insTab = e.target.closest("[data-ins-tab]");
      if (insTab) {
        nState.inspectorTab = insTab.dataset.insTab;
        renderInspector(getActiveItem());
        return;
      }

      const jumpBtn = e.target.closest("[data-jump-id]");
      if (jumpBtn) {
        nState.graphAnalysisOpen = false;
        if (jumpBtn.dataset.jumpKind === "skill") {
          selectSkill(jumpBtn.dataset.jumpId);
        } else {
          selectTemplate(jumpBtn.dataset.jumpId);
        }
        hooks.onModeChange?.("workspace");
        return;
      }

      const presetBtn = e.target.closest("[data-graph-preset]");
      if (presetBtn) {
        nState.graphQuery = presetBtn.dataset.graphPreset;
        if (dom.graphQueryInput) dom.graphQueryInput.value = nState.graphQuery;
        nState.graphAnalysisOpen = true;
        renderGraphAnalysis();
        return;
      }

      if (e.target.closest("[data-close-analysis]")) {
        nState.graphAnalysisOpen = false;
        renderGraphAnalysis();
        return;
      }

      if (e.target.closest("[data-inspector-search-go]")) {
        const inp = document.getElementById("neural-inspector-search");
        const q = inp ? inp.value.trim() : "";
        nState.graphQuery = q;
        if (dom.graphQueryInput) dom.graphQueryInput.value = q;
        nState.graphAnalysisOpen = true;
        setMode("graph");
        hooks.onModeChange?.("graph");
        return;
      }

      const classicDetailBtn = e.target.closest("[data-open-classic-detail]");
      if (classicDetailBtn) {
        hooks.openClassicDetail?.(classicDetailBtn.dataset.openClassicDetail);
      }
    });

    shell.addEventListener("mouseover", (e) => {
      const row = e.target.closest(".n-item-row");
      const nextId = row ? row.dataset.selectItemId : null;
      if (nextId !== nState.hoveredItemId) {
        nState.hoveredItemId = nextId;
        drawWires();
      }
    });

    shell.addEventListener("mouseleave", () => {
      if (nState.hoveredItemId) {
        nState.hoveredItemId = null;
        drawWires();
      }
    });

    if (dom.graphQueryInput) {
      dom.graphQueryInput.addEventListener("input", (e) => {
        nState.graphQuery = e.target.value;
        nState.graphAnalysisOpen = true;
        renderGraphAnalysis();
      });
      dom.graphQueryInput.addEventListener("focus", () => {
        nState.graphAnalysisOpen = true;
        renderGraphAnalysis();
      });
    }

    shell.addEventListener("keydown", (e) => {
      if (e.target && e.target.id === "neural-inspector-search" && e.key === "Enter") {
        e.preventDefault();
        const q = e.target.value.trim();
        nState.graphQuery = q;
        if (dom.graphQueryInput) dom.graphQueryInput.value = q;
        nState.graphAnalysisOpen = true;
        setMode("graph");
        hooks.onModeChange?.("graph");
      }
    });

    dom.itemList.addEventListener("scroll", drawWires, { passive: true });
    window.addEventListener("resize", () => {
      stage3d.resize();
      drawWires();
    });

    shell.addEventListener("pointermove", (e) => {
      const rect = shell.getBoundingClientRect();
      stage3d.mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      stage3d.mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    });

    renderAll();

    return {
      setMode,
      selectTemplate,
      selectSkill,
      getActiveTemplateId: () => (nState.activeItemKind === "template" ? nState.activeItemId : data.templates[0].id),
      syncTheme: () => {
        stage3d.syncTheme();
        drawWires();
      },
      refresh: () => {
        renderAll();
      },
      refreshStatus: () => {
        if (nState.mode === "workspace") {
          renderWorkspace();
          requestAnimationFrame(drawWires);
        }
      },
      stepItem: (delta) => {
        if (nState.mode !== "workspace") return;
        const cluster = getActiveCluster();
        const idx = cluster.items.findIndex((it) => it.kind === nState.activeItemKind && it.id === nState.activeItemId);
        const next = cluster.items[(idx + delta + cluster.items.length) % cluster.items.length];
        if (next) {
          nState.activeItemKind = next.kind;
          nState.activeItemId = next.id;
          renderWorkspace();
          renderBreadcrumb();
          requestAnimationFrame(drawWires);
        }
      }
    };
  }

  window.initNeuralPortal = initNeuralPortal;
})();
