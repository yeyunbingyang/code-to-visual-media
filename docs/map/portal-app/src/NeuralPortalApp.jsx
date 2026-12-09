import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import NebulaCanvas from "./NebulaCanvas.jsx";
import LiveStagePanel from "./LiveStagePanel.jsx";

const CLUSTER_COLORS = {
  images: "#38bdf8",
  courseware: "#67e8f9",
  video: "#60a5fa",
  models: "#818cf8",
  skills: "#93c5fd"
};

function buildClusters(data) {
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
      meta: "像素画 · WebGL2 光照",
      color: CLUSTER_COLORS.images,
      graphPos: { x: 18, y: 44 },
      items: byDir("images").map((t) => ({ kind: "template", id: t.id, data: t }))
    },
    {
      id: "video",
      label: "代码视频场景",
      en: "Video",
      count: byDir("video").length,
      meta: "定格动画 · 99 风格短片",
      color: CLUSTER_COLORS.video,
      graphPos: { x: 81, y: 44 },
      items: byDir("video").map((t) => ({ kind: "template", id: t.id, data: t }))
    },
    {
      id: "models",
      label: "3D 模型与展厅",
      en: "3D Models",
      count: byDir("models").length,
      meta: "MMD 展厅 · 3D 分镜",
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

export default function NeuralPortalApp({ data, guidesMap, bridgeHooks }) {
  const clusters = useMemo(() => buildClusters(data), [data]);
  const skillMap = useMemo(() => new Map(data.skills.map((s) => [s.id, s])), [data]);
  const totalConnections = useMemo(() => {
    let links = 0;
    data.templates.forEach((t) => {
      links += 1 + (t.companionSkills || []).length + (t.techStack || []).length;
      const g = guidesMap[t.id];
      if (g?.files) links += g.files.length;
    });
    return links;
  }, [data, guidesMap]);

  const [mode, setMode] = useState("workspace"); // "workspace" | "graph" | "live"
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  const [activeClusterId, setActiveClusterId] = useState("courseware");
  const [activeItemKind, setActiveItemKind] = useState("template");
  const [activeItemId, setActiveItemId] = useState(data.templates.find((t) => t.direction === "courseware")?.id || data.templates[0].id);
  const [hoveredItemId, setHoveredItemId] = useState(null);
  const [inspectorTab, setInspectorTab] = useState("overview"); // "live" | "overview" | "techmap" | "files" | "links"
  const [graphQuery, setGraphQuery] = useState("");
  const [graphAnalysisOpen, setGraphAnalysisOpen] = useState(false);
  const [inspectorQuery, setInspectorQuery] = useState("");
  const [liveFilterDir, setLiveFilterDir] = useState("all");
  const [liveSearch, setLiveSearch] = useState("");
  const [liveRailCollapsed, setLiveRailCollapsed] = useState(false);
  const [portalServerAvailable, setPortalServerAvailable] = useState(false);
  const [serviceStatusMap, setServiceStatusMap] = useState({});
  const [startingServiceId, setStartingServiceId] = useState(null);
  const [wirePaths, setWirePaths] = useState([]);
  const [svgSize, setSvgSize] = useState({ w: 1440, h: 840 });

  const shellRef = useRef(null);
  const corePointRef = useRef({ x: 118, y: 420 });
  const clusterRefs = useRef(new Map());
  const itemRefs = useRef(new Map());
  const graphNodeRefs = useRef(new Map());

  const activeCluster = useMemo(
    () => clusters.find((c) => c.id === activeClusterId) || clusters[0],
    [clusters, activeClusterId]
  );

  const activeItem = useMemo(() => {
    const found = activeCluster.items.find((it) => it.kind === activeItemKind && it.id === activeItemId);
    return found || activeCluster.items[0];
  }, [activeCluster, activeItemKind, activeItemId]);

  const activeTemplate = useMemo(() => {
    if (activeItem?.kind === "template") return activeItem.data;
    return data.templates.find((t) => t.id === activeItemId) || data.templates[0];
  }, [activeItem, activeItemId, data.templates]);

  const getStatusMeta = useCallback(
    (tpl) => {
      if (tpl.launchMode === "direct") {
        return { online: true, status: "online", text: "单端口即开" };
      }
      const srv = serviceStatusMap[tpl.id];
      if (srv?.status === "online") {
        return { online: true, status: "online", text: `运行中 · :${tpl.port}` };
      }
      if (startingServiceId === tpl.id || srv?.status === "starting") {
        return { online: false, status: "starting", text: `启动中 · :${tpl.port}` };
      }
      const fallback = bridgeHooks.getStatusMeta?.(tpl);
      if (fallback?.online) {
        return { online: true, status: "online", text: fallback.text };
      }
      return { online: false, status: "offline", text: `独立服务 · :${tpl.port}` };
    },
    [serviceStatusMap, startingServiceId, bridgeHooks]
  );

  const fetchPortalServices = useCallback(async () => {
    try {
      const res = await fetch("/api/services/status", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json?.portalServer && json.services) {
        setPortalServerAvailable(true);
        setServiceStatusMap(json.services);
      }
    } catch {
      setPortalServerAvailable(false);
    }
  }, []);

  useEffect(() => {
    fetchPortalServices();
  }, [fetchPortalServices]);

  const handleStartService = useCallback(
    async (tplId) => {
      setStartingServiceId(tplId);
      bridgeHooks.showToast?.("正在后台拉起工作台服务，请稍候…");
      try {
        const res = await fetch("/api/services/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: tplId })
        });
        const json = await res.json();
        if (json?.ok) {
          setServiceStatusMap((prev) => ({
            ...prev,
            [tplId]: { status: "online", port: json.port, url: json.url }
          }));
          bridgeHooks.showToast?.("服务已启动，已直接嵌入当前舞台");
          bridgeHooks.onServiceStarted?.();
        } else {
          bridgeHooks.showToast?.(json?.error || "服务启动失败，请检查本地环境");
        }
      } catch {
        bridgeHooks.showToast?.("未能连接统一入口服务，请通过根目录 start.bat 启动");
      } finally {
        setStartingServiceId(null);
      }
    },
    [bridgeHooks]
  );

  const computeWires = useCallback(() => {
    const shellEl = shellRef.current;
    if (!shellEl) return;
    const rect = shellEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    setSvgSize({ w: rect.width, h: rect.height });
    const corePt = corePointRef.current;
    const nextPaths = [];
    const activeColor = activeCluster?.color || "#5fd3c2";

    if (mode === "graph") {
      clusters.forEach((c) => {
        const el = graphNodeRefs.current.get(c.id);
        if (!el) return;
        const nRect = el.getBoundingClientRect();
        const tx = nRect.left - rect.left + nRect.width * 0.5;
        const ty = nRect.top - rect.top + 28;
        const mx = (corePt.x + tx) * 0.5;
        const my = (corePt.y + ty) * 0.5 + (ty < corePt.y ? -26 : 26);
        const d = `M ${corePt.x.toFixed(1)} ${corePt.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
        nextPaths.push({ key: `g-glow-${c.id}`, d, cls: "wire-glow", color: c.color });
        nextPaths.push({ key: `g-core-${c.id}`, d, cls: "wire-core", color: c.color });
        nextPaths.push({ key: `g-pulse-${c.id}`, d, cls: "wire-pulse", color: c.color });
      });
    } else if (mode === "workspace") {
      let activeClusterEl = null;
      clusters.forEach((c) => {
        const cEl = clusterRefs.current.get(c.id);
        if (!cEl) return;
        const isAct = c.id === activeClusterId;
        if (isAct) activeClusterEl = cEl;
        const cRect = cEl.getBoundingClientRect();
        const tx = cRect.left - rect.left + 8;
        const ty = cRect.top - rect.top + cRect.height * 0.5;
        const dx = Math.max(40, (tx - corePt.x) * 0.55);
        const d = `M ${corePt.x.toFixed(1)} ${corePt.y.toFixed(1)} C ${(corePt.x + dx).toFixed(1)} ${corePt.y.toFixed(1)}, ${(tx - dx * 0.6).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
        if (isAct) {
          nextPaths.push({ key: `c-glow-${c.id}`, d, cls: "wire-glow is-active", color: activeColor });
          nextPaths.push({ key: `c-core-${c.id}`, d, cls: "wire-core is-active", color: activeColor });
          nextPaths.push({ key: `c-pulse-${c.id}`, d, cls: "wire-pulse", color: activeColor });
        } else {
          nextPaths.push({ key: `c-m-${c.id}`, d, cls: "wire-muted" });
        }
      });

      if (activeClusterEl) {
        const acRect = activeClusterEl.getBoundingClientRect();
        const sx = acRect.right - rect.left;
        const sy = acRect.top - rect.top + acRect.height * 0.5;
        activeCluster.items.forEach((it) => {
          const iEl = itemRefs.current.get(`${it.kind}:${it.id}`);
          if (!iEl) return;
          const iRect = iEl.getBoundingClientRect();
          const tx = iRect.left - rect.left + 6;
          const ty = iRect.top - rect.top + iRect.height * 0.5;
          const span = Math.max(60, tx - sx);
          const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${(sx + span * 0.48).toFixed(1)} ${sy.toFixed(1)}, ${(tx - span * 0.48).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
          const isAct = (it.kind === activeItemKind && it.id === activeItemId) || it.id === hoveredItemId;
          if (isAct) {
            nextPaths.push({ key: `i-glow-${it.id}`, d, cls: "wire-glow is-active", color: activeColor });
            nextPaths.push({ key: `i-core-${it.id}`, d, cls: "wire-core is-active", color: activeColor });
            nextPaths.push({ key: `i-pulse-${it.id}`, d, cls: "wire-pulse", color: activeColor });
          } else {
            nextPaths.push({ key: `i-m-${it.id}`, d, cls: "wire-muted" });
          }
        });
      }
    }

    setWirePaths(nextPaths);
  }, [mode, clusters, activeCluster, activeClusterId, activeItemKind, activeItemId, hoveredItemId]);

  useEffect(() => {
    const id = requestAnimationFrame(computeWires);
    window.addEventListener("resize", computeWires);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", computeWires);
    };
  }, [computeWires]);

  const handleCorePointChange = useCallback(
    (pt) => {
      corePointRef.current = pt;
      computeWires();
    },
    [computeWires]
  );

  const selectCluster = useCallback(
    (clusterId, targetMode = "workspace") => {
      const c = clusters.find((item) => item.id === clusterId);
      if (!c) return;
      setActiveClusterId(c.id);
      if (c.items[0]) {
        setActiveItemKind(c.items[0].kind);
        setActiveItemId(c.items[0].id);
      }
      setMode(targetMode);
      bridgeHooks.onModeChange?.(targetMode);
    },
    [clusters, bridgeHooks]
  );

  const jumpToTemplate = useCallback(
    (tplId, openLive = false) => {
      const tpl = data.templates.find((t) => t.id === tplId);
      if (!tpl) return;
      setActiveClusterId(tpl.direction);
      setActiveItemKind("template");
      setActiveItemId(tpl.id);
      setGraphAnalysisOpen(false);
      const nextMode = openLive ? "live" : "workspace";
      setMode(nextMode);
      bridgeHooks.onModeChange?.(nextMode);
    },
    [data.templates, bridgeHooks]
  );

  const jumpToSkill = useCallback(
    (skillId) => {
      setActiveClusterId("skills");
      setActiveItemKind("skill");
      setActiveItemId(skillId);
      setGraphAnalysisOpen(false);
      setMode("workspace");
      bridgeHooks.onModeChange?.("workspace");
    },
    [bridgeHooks]
  );

  // Register imperative bridge for app.js topbar / keyboard integration
  useEffect(() => {
    window.NeuralReactBridge = {
      setMode: (nextMode) => {
        setMode(nextMode === "graph" ? "graph" : nextMode === "live" ? "live" : "workspace");
      },
      syncTheme: () => setTheme(document.documentElement.dataset.theme || "dark"),
      refreshStatus: () => fetchPortalServices(),
      getActiveTemplateId: () => activeTemplate?.id || data.templates[0].id,
      openLiveFor: (tplId) => jumpToTemplate(tplId, true),
      stepItem: (delta) => {
        if (mode === "live") {
          const list = data.templates;
          const idx = list.findIndex((t) => t.id === activeTemplate?.id);
          const next = list[(idx + delta + list.length) % list.length];
          if (next) jumpToTemplate(next.id, true);
          return;
        }
        if (mode !== "workspace") return;
        const idx = activeCluster.items.findIndex((it) => it.kind === activeItemKind && it.id === activeItemId);
        const next = activeCluster.items[(idx + delta + activeCluster.items.length) % activeCluster.items.length];
        if (next) {
          setActiveItemKind(next.kind);
          setActiveItemId(next.id);
        }
      }
    };
  }, [mode, activeCluster, activeItemKind, activeItemId, activeTemplate, data.templates, fetchPortalServices, jumpToTemplate]);

  // Graph analysis search
  const graphMatches = useMemo(() => {
    const q = graphQuery.trim().toLowerCase();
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
        const score = 1 + (tpl.companionSkills || []).length + (tpl.techStack || []).length + (g?.files?.length || 0);
        results.push({ kind: "template", id: tpl.id, title: tpl.name, sub: `${tpl.directionLabel} · ${tpl.primarySkill}`, score });
      }
    });
    if (q) {
      data.skills.forEach((sk) => {
        if (`${sk.name} ${sk.role} ${sk.whenToUse}`.toLowerCase().includes(q)) {
          results.push({ kind: "skill", id: sk.id, title: `技能：${sk.name}`, sub: sk.role, score: (sk.linkedTemplates || []).length + 4 });
        }
      });
    }
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, 8);
  }, [data, guidesMap, graphQuery]);

  const activeGuide = activeItem?.kind === "template" ? guidesMap[activeItem.data.id] : null;
  const activeStatus = activeItem?.kind === "template" ? getStatusMeta(activeItem.data) : null;

  return (
    <div ref={shellRef} className="neural-react-shell">
      <NebulaCanvas mode={mode} theme={theme} onCorePointChange={handleCorePointChange} />

      {mode !== "live" && (
        <svg className="neural-wires-svg" viewBox={`0 0 ${svgSize.w} ${svgSize.h}`} aria-hidden="true">
          {wirePaths.map((p) => (
            <path key={p.key} d={p.d} className={p.cls} style={p.color ? { stroke: p.color } : undefined} />
          ))}
        </svg>
      )}

      {/* Top-left Breadcrumb */}
      <div className="neural-breadcrumb">
        {mode === "graph" ? (
          <span className="crumb-pill is-static">
            神经星图总览 · 4 大方向 {data.templates.length} 套模板 · {data.skills.length} 项技能
          </span>
        ) : (
          <button
            type="button"
            className="crumb-pill"
            onClick={() => {
              const next = mode === "live" ? "workspace" : "graph";
              setMode(next);
              bridgeHooks.onModeChange?.(next);
            }}
          >
            <span>{mode === "live" ? "‹ 返回神经工作台" : "‹ 星图总览"}</span>
            <span className="crumb-sep">/</span>
            <span>{activeCluster.label}</span>
            <span className="crumb-sep">/</span>
            <strong>{activeItem?.data?.name || activeTemplate?.name}</strong>
          </button>
        )}
      </div>

      {/* MODE 1: 3D Graph Overview */}
      {mode === "graph" && (
        <div className="neural-graph-stage">
          <aside className="graph-legend" aria-label="图例说明">
            <div className="gl-title">图例 Legend</div>
            {clusters.map((c) => (
              <div key={c.id} className="gl-row">
                <span className="gl-dot" style={{ background: c.color }} />
                <span>{c.label}</span>
              </div>
            ))}
          </aside>

          <div className="neural-graph-nodes">
            {clusters.map((c) => (
              <button
                key={c.id}
                ref={(el) => {
                  if (el) graphNodeRefs.current.set(c.id, el);
                  else graphNodeRefs.current.delete(c.id);
                }}
                type="button"
                className="graph-cluster-node"
                style={{ left: `${c.graphPos.x}%`, top: `${c.graphPos.y}%`, "--cluster-accent": c.color }}
                onClick={() => selectCluster(c.id, "workspace")}
              >
                <span className="jelly-crest" aria-hidden="true">
                  <svg viewBox="0 0 88 52" fill="none">
                    <path d="M12 34C14 14 28 6 44 6C60 6 74 14 76 34" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.55" />
                    <path d="M22 34C24 19 33 12 44 12C55 12 64 19 66 34" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
                    <path d="M28 34C27 42 23 47 20 50M39 34C39 42 37 47 36 51M50 34C50 42 52 47 54 51M60 34C62 42 66 47 69 50" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" strokeLinecap="round" />
                    <circle cx="44" cy="22" r="4" fill="currentColor" fillOpacity="0.85" />
                    <circle cx="31" cy="26" r="2" fill="currentColor" fillOpacity="0.6" />
                    <circle cx="57" cy="26" r="2" fill="currentColor" fillOpacity="0.6" />
                  </svg>
                </span>
                <span className="graph-cluster-card">
                  <span className="gc-top">
                    <span className="gc-dot" />
                    <strong className="gc-count">{c.count}</strong>
                  </span>
                  <span className="gc-name">
                    {c.label} <small>{c.en}</small>
                  </span>
                  <span className="gc-meta">{c.meta}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="graph-bottom-dock">
            {graphAnalysisOpen && (
              <div className="graph-analysis-card">
                <div className="ga-head">
                  <span>✦ 图谱分析 · 本地规则检索</span>
                  <button type="button" className="ga-close" onClick={() => setGraphAnalysisOpen(false)} aria-label="关闭分析">
                    ×
                  </button>
                </div>
                <div className="ga-section">
                  <div className="ga-label">{graphQuery ? `匹配结果（“${graphQuery}”）` : "连接最密的核心制作模板"}</div>
                  <div className="ga-chips">
                    {graphMatches.length ? (
                      graphMatches.map((m) => (
                        <button
                          key={`${m.kind}-${m.id}`}
                          type="button"
                          className="ga-item-chip"
                          onClick={() => (m.kind === "skill" ? jumpToSkill(m.id) : jumpToTemplate(m.id, false))}
                        >
                          <strong>{m.title}</strong>
                          <span>
                            {m.sub} · {m.score} 条连接
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="ga-empty">未匹配到节点，试试搜索 Three.js、film.py、纸艺、像素或定格动画。</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="graph-command-card">
              <div className="graph-stats-row">
                <div className="gstat"><span>模板节点</span><strong>{data.templates.length}</strong></div>
                <div className="gstat"><span>项目技能</span><strong>{data.skills.length}</strong></div>
                <div className="gstat"><span>技术连接</span><strong className="is-accent">{totalConnections}</strong></div>
                <div className="gstat"><span>待建设</span><strong>{(data.plannedStyles || []).length}</strong></div>
              </div>
              <div className="graph-query-row">
                <input
                  type="search"
                  value={graphQuery}
                  onFocus={() => setGraphAnalysisOpen(true)}
                  onChange={(e) => {
                    setGraphQuery(e.target.value);
                    setGraphAnalysisOpen(true);
                  }}
                  placeholder="问问你的项目图谱…（如：定格动画 / film.py / Three.js / 纸艺）"
                  aria-label="在项目星图中检索模板、文件或技能"
                />
                <button type="button" className="graph-query-btn" onClick={() => setGraphAnalysisOpen((v) => !v)} aria-label="展开分析">
                  →
                </button>
              </div>
              <div className="graph-preset-row">
                {["", "定格动画", "Three.js", "像素", "FFmpeg"].map((preset) => (
                  <button
                    key={preset || "all"}
                    type="button"
                    className="graph-preset-chip"
                    onClick={() => {
                      setGraphQuery(preset);
                      setGraphAnalysisOpen(true);
                    }}
                  >
                    {preset || "最核心的能力"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: 3-Column Neural Tree Workspace */}
      {mode === "workspace" && (
        <div className="neural-workspace-stage">
          <div className="nw-core-col" aria-hidden="true">
            <div className="nw-core-caption">CODE / VISUAL</div>
          </div>

          <div className="nw-cluster-col" aria-label="五大内容星团">
            {clusters.map((c) => {
              const isAct = c.id === activeCluster.id;
              return (
                <button
                  key={c.id}
                  ref={(el) => {
                    if (el) clusterRefs.current.set(c.id, el);
                    else clusterRefs.current.delete(c.id);
                  }}
                  type="button"
                  className={`n-cluster-card ${isAct ? "is-active" : ""}`}
                  style={{ "--cluster-accent": c.color }}
                  aria-pressed={isAct}
                  onClick={() => selectCluster(c.id, "workspace")}
                >
                  <span className="n-cluster-mini-orb" aria-hidden="true" />
                  <span className="n-cluster-body">
                    <span className="n-cluster-top">
                      <strong>{c.count}</strong>
                    </span>
                    <span className="n-cluster-name">
                      {c.label} <small>{c.en}</small>
                    </span>
                    <span className="n-cluster-meta">{c.meta}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="nw-item-col" onScroll={computeWires} aria-label="当前星团下的制作列表">
            {activeCluster.items.map((it) => {
              const isAct = activeItem && it.kind === activeItem.kind && it.id === activeItem.id;
              const isTpl = it.kind === "template";
              const st = isTpl ? getStatusMeta(it.data) : null;
              const fileCount = isTpl ? guidesMap[it.data.id]?.files?.length || 0 : 0;
              return (
                <button
                  key={`${it.kind}:${it.id}`}
                  ref={(el) => {
                    if (el) itemRefs.current.set(`${it.kind}:${it.id}`, el);
                    else itemRefs.current.delete(`${it.kind}:${it.id}`);
                  }}
                  type="button"
                  className={`n-item-row ${isAct ? "is-active" : ""}`}
                  onMouseEnter={() => setHoveredItemId(it.id)}
                  onMouseLeave={() => setHoveredItemId(null)}
                  onClick={() => {
                    setActiveItemKind(it.kind);
                    setActiveItemId(it.id);
                  }}
                >
                  <span className="n-item-node-dot" aria-hidden="true" />
                  <span className="n-item-copy">
                    <span className="n-item-title">{it.data.name}</span>
                    <span className="n-item-meta">
                      {isTpl ? (
                        <>
                          <span className={`n-meta-badge ${st.online ? "is-online" : ""}`}>{st.text}</span>
                          <span>技能 {it.data.primarySkill}</span>
                          <span>文件 {fileCount}</span>
                        </>
                      ) : it.kind === "skill" ? (
                        <>
                          <span className="n-meta-badge">技能</span>
                          <span>{it.data.role}</span>
                        </>
                      ) : (
                        <>
                          <span className="n-meta-badge">待建设</span>
                          <span>{it.data.subtitle}</span>
                        </>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Docked Inspector */}
          <aside className="nw-inspector-col" aria-label="选中项目详情与实机预览">
            {activeItem?.kind === "template" && (
              <>
                <div className="ins-scroll">
                  <div className="ins-head">
                    <div className="ins-head-copy">
                      <div className="ins-head-meta">
                        <span className="ins-dir-pill" style={{ "--cluster-accent": CLUSTER_COLORS[activeItem.data.direction] }}>
                          {activeItem.data.directionLabel}
                        </span>
                        <span className={`ins-status ${activeStatus?.online ? "is-online" : ""}`}>{activeStatus?.text}</span>
                      </div>
                      <h2 className="ins-title">{activeItem.data.name}</h2>
                      <p className="ins-summary">{activeItem.data.summary}</p>
                    </div>
                    <button
                      type="button"
                      className="ins-thumb-btn"
                      onClick={() => bridgeHooks.openLightbox?.(activeItem.data.previewImage, `${activeItem.data.name} · ${activeItem.data.previewCaption}`)}
                      aria-label={`放大查看 ${activeItem.data.name} 实拍图`}
                    >
                      <img src={activeItem.data.previewImage} alt={activeItem.data.previewCaption} />
                    </button>
                  </div>

                  <div className="ins-cta-row">
                    <button
                      type="button"
                      className="ins-cta is-primary"
                      onClick={() => {
                        setMode("live");
                        bridgeHooks.onModeChange?.("live");
                      }}
                    >
                      直接运行成品
                    </button>
                    <button type="button" className="ins-cta" onClick={() => bridgeHooks.exportGuideHtml?.(activeItem.data.id)}>
                      导出独立 HTML
                    </button>
                    <a className="ins-cta" href={activeItem.data.readmePath}>
                      README
                    </a>
                  </div>

                  <div className="ins-tabs is-5" role="tablist" aria-label="检查器分区">
                    {[
                      ["live", "实机预览"],
                      ["overview", "概览"],
                      ["techmap", "技术地图"],
                      ["files", "文件流程"],
                      ["links", "双链词"]
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        className="ins-tab"
                        aria-selected={inspectorTab === id}
                        onClick={() => setInspectorTab(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="ins-body">
                    {inspectorTab === "live" && (
                      <LiveStagePanel
                        tpl={activeItem.data}
                        statusMeta={activeStatus}
                        portalServerAvailable={portalServerAvailable}
                        startingServiceId={startingServiceId}
                        onStartService={handleStartService}
                        onExpandLive={() => {
                          setMode("live");
                          bridgeHooks.onModeChange?.("live");
                        }}
                        onCloseLive={() => setMode("workspace")}
                        onCopyText={(txt, lbl) => bridgeHooks.copyTextDirect?.(txt, lbl)}
                        onExportHtml={(id) => bridgeHooks.exportGuideHtml?.(id)}
                        expanded={false}
                      />
                    )}

                    {inspectorTab === "overview" && (
                      <>
                        <div className="ins-metrics">
                          <div className="ins-metric"><span>方向</span><strong>{activeItem.data.directionLabel}</strong></div>
                          <div className="ins-metric"><span>主用技能</span><strong>{activeItem.data.primarySkill}</strong></div>
                          <div className="ins-metric"><span>制作文件</span><strong>{activeGuide?.files?.length || 0} 项</strong></div>
                          <div className="ins-metric">
                            <span>运行方式</span>
                            <strong>{activeItem.data.launchMode === "direct" ? "单端口直嵌" : `自动拉起 :${activeItem.data.port}`}</strong>
                          </div>
                        </div>
                        <div className="ins-block">
                          <div className="ins-block-title">核心能力与技术栈</div>
                          <div className="ins-tags">
                            {activeItem.data.techStack.map((t) => (
                              <span key={t} className="ins-tag">{t}</span>
                            ))}
                          </div>
                          <p className="ins-p">{activeItem.data.techSummary}</p>
                          <ul className="ins-list">
                            {activeItem.data.capabilities.map((c) => <li key={c}>{c}</li>)}
                          </ul>
                        </div>
                        <div className="ins-block">
                          <div className="ins-block-title">启动命令与输出边界</div>
                          <div className="ins-cmd-row">
                            <code>{activeItem.data.startCommand}</code>
                            <button
                              type="button"
                              className="ins-mini-btn"
                              onClick={() => bridgeHooks.copyTextDirect?.(activeItem.data.startCommand, "启动命令")}
                            >
                              复制
                            </button>
                          </div>
                          {activeGuide && <p className="ins-note">{activeGuide.outputScope}</p>}
                        </div>
                      </>
                    )}

                    {inspectorTab === "techmap" && (
                      <div className="ins-block">
                        <div className="ins-block-title">四阶段技术地图（数据 → 渲染 → 控制 → 验收）</div>
                        <div className="ins-tech-stages">
                          {(activeGuide?.techMap || []).map((node) => (
                            <div key={node.stage} className="ins-stage">
                              <div className="ins-stage-head">
                                <span className="ins-stage-idx">{node.stage}</span>
                                <strong>{node.title}</strong>
                              </div>
                              <ul>
                                {(node.items || []).map((i) => <li key={i}>{i}</li>)}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {inspectorTab === "files" && (
                      <>
                        <div className="ins-block">
                          <div className="ins-block-head">
                            <span className="ins-block-title">相关制作文件清单</span>
                            <button
                              type="button"
                              className="ins-mini-btn"
                              onClick={() => {
                                const text = (activeGuide?.files || []).map((f) => `- [${f.tag}] ${f.path} — ${f.role}`).join("\n");
                                bridgeHooks.copyTextDirect?.(text, "制作文件清单");
                              }}
                            >
                              复制清单
                            </button>
                          </div>
                          <div className="ins-files">
                            {(activeGuide?.files || []).map((f) => (
                              <div key={f.path} className="ins-file-row">
                                <span className="ins-file-tag">{f.tag}</span>
                                <div className="ins-file-info">
                                  <code>{f.path}</code>
                                  <span>{f.role}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="ins-block">
                          <div className="ins-block-title">标准制作流程</div>
                          <ol className="ins-steps">
                            {(activeGuide?.steps || []).map((s) => (
                              <li key={s.title}>
                                <strong>{s.title}</strong>
                                <p>{s.detail}</p>
                              </li>
                            ))}
                          </ol>
                        </div>
                        <div className="ins-block">
                          <div className="ins-block-title">验收红线</div>
                          <ul className="ins-list is-accept">
                            {(activeGuide?.acceptance || []).map((a) => <li key={a}>{a}</li>)}
                          </ul>
                        </div>
                      </>
                    )}

                    {inspectorTab === "links" && (
                      <>
                        <div className="ins-block">
                          <div className="ins-block-title">双向链接 · 关联技能与同方向制作</div>
                          <div className="ins-backlinks">
                            <button type="button" className="ins-link-pill is-primary" onClick={() => jumpToSkill(activeItem.data.primarySkill)}>
                              主用技能：{activeItem.data.primarySkill}
                            </button>
                            {(activeItem.data.companionSkills || []).map((s) => (
                              <button key={s} type="button" className="ins-link-pill" onClick={() => jumpToSkill(s)}>
                                配套：{s}
                              </button>
                            ))}
                          </div>
                          <div className="ins-doc-links">
                            <a className="ins-mini-btn" href={activeItem.data.readmePath}>页内阅读 README</a>
                            {skillMap.get(activeItem.data.primarySkill) && (
                              <a className="ins-mini-btn" href={skillMap.get(activeItem.data.primarySkill).path}>阅读 SKILL.md</a>
                            )}
                            <button type="button" className="ins-mini-btn" onClick={() => bridgeHooks.openClassicDetail?.(activeItem.data.id)}>
                              宽屏精读页
                            </button>
                          </div>
                        </div>
                        <div className="ins-block">
                          <div className="ins-block-title">可复制 Agent 示例提示词</div>
                          <div className="ins-prompts">
                            {(activeItem.data.prompts || []).map((p, i) => (
                              <div key={i} className="ins-prompt">
                                <p>{p}</p>
                                <button type="button" className="ins-mini-btn" onClick={() => bridgeHooks.copyTextDirect?.(p, `示例提示词 ${i + 1}`)}>
                                  复制提示词
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <form
                  className="ins-footer-search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setGraphQuery(inspectorQuery.trim());
                    setGraphAnalysisOpen(true);
                    setMode("graph");
                    bridgeHooks.onModeChange?.("graph");
                  }}
                >
                  <input
                    type="search"
                    value={inspectorQuery}
                    onChange={(e) => setInspectorQuery(e.target.value)}
                    placeholder="快速跳转模板或搜索文件（如 film.py / Three.js）…"
                  />
                  <button type="submit" className="ins-search-go" aria-label="在星图分析中搜索">
                    →
                  </button>
                </form>
              </>
            )}

            {activeItem?.kind === "skill" && (
              <div className="ins-scroll">
                <div className="ins-head">
                  <div className="ins-head-copy">
                    <div className="ins-head-meta">
                      <span className="ins-dir-pill" style={{ "--cluster-accent": CLUSTER_COLORS.skills }}>项目 Agent 技能</span>
                      <span className="ins-status is-online">{activeItem.data.role}</span>
                    </div>
                    <h2 className="ins-title">{activeItem.data.name}</h2>
                    <p className="ins-summary">{activeItem.data.whenToUse}</p>
                  </div>
                </div>
                <div className="ins-cta-row">
                  <a className="ins-cta is-primary" href={activeItem.data.path}>页内阅读 SKILL.md</a>
                  <button type="button" className="ins-cta" onClick={() => bridgeHooks.copyTextDirect?.(activeItem.data.path, "技能路径")}>
                    复制路径
                  </button>
                </div>
                <div className="ins-block">
                  <div className="ins-block-title">关联视觉模板（点击跳转）</div>
                  <div className="ins-backlinks">
                    {(activeItem.data.linkedTemplates || []).length ? (
                      activeItem.data.linkedTemplates.map((tid) => {
                        const t = data.templates.find((x) => x.id === tid);
                        return t ? (
                          <button key={tid} type="button" className="ins-link-pill is-primary" onClick={() => jumpToTemplate(tid, false)}>
                            {t.name}
                          </button>
                        ) : null;
                      })
                    ) : (
                      <span className="ins-note">全仓库通用技能，适用于全部 4 大方向与模板。</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeItem?.kind === "planned" && (
              <div className="ins-scroll">
                <div className="ins-head">
                  <div className="ins-head-copy">
                    <div className="ins-head-meta">
                      <span className="ins-dir-pill" style={{ "--cluster-accent": "#e8b45a" }}>待建设规划</span>
                      <span className="ins-status">{activeItem.data.directionLabel}</span>
                    </div>
                    <h2 className="ins-title">{activeItem.data.name}</h2>
                    <p className="ins-summary">{activeItem.data.summary}</p>
                  </div>
                </div>
                <div className="ins-block">
                  <div className="ins-block-title">规划技术特征</div>
                  <div className="ins-tags">
                    {(activeItem.data.tags || []).map((t) => <span key={t} className="ins-tag">{t}</span>)}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* MODE 3: Full Embedded Live Stage (Nav Proposal 1: Visual Filmstrip Rail) */}
      {mode === "live" && (
        <div className={`neural-live-stage ${liveRailCollapsed ? "is-rail-collapsed" : ""}`}>
          <aside className={`live-rail is-filmstrip ${liveRailCollapsed ? "is-collapsed" : ""}`} aria-label="实机成品视觉胶片导航">
            <div className="live-rail-top">
              <div className="live-rail-head">
                {!liveRailCollapsed && <strong>实机成品导航</strong>}
                <button
                  type="button"
                  className="live-collapse-btn"
                  onClick={() => setLiveRailCollapsed((v) => !v)}
                  title={liveRailCollapsed ? "展开视觉胶片导航" : "收起为极简窄轨"}
                >
                  {liveRailCollapsed ? "⇥" : "⇤ 收起"}
                </button>
              </div>

              {!liveRailCollapsed && (
                <>
                  <input
                    type="search"
                    className="live-rail-search"
                    value={liveSearch}
                    onChange={(e) => setLiveSearch(e.target.value)}
                    placeholder="筛选模板或技术…"
                    aria-label="筛选实机成品模板"
                  />
                  <div className="live-filter-pills" role="tablist" aria-label="按方向筛选成品">
                    {[
                      ["all", `全部 ${data.templates.length}`],
                      ["courseware", "互动"],
                      ["images", "图片"],
                      ["video", "视频"],
                      ["models", "模型"]
                    ].map(([dirId, label]) => (
                      <button
                        key={dirId}
                        type="button"
                        role="tab"
                        className={`live-filter-pill ${liveFilterDir === dirId ? "is-active" : ""}`}
                        aria-selected={liveFilterDir === dirId}
                        onClick={() => setLiveFilterDir(dirId)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="live-rail-scroll is-filmstrip-list">
              {data.templates
                .filter((tpl) => {
                  if (liveFilterDir !== "all" && tpl.direction !== liveFilterDir) return false;
                  const q = liveSearch.trim().toLowerCase();
                  if (!q) return true;
                  return `${tpl.name} ${tpl.shortName} ${tpl.directionLabel} ${(tpl.techStack || []).join(" ")} ${tpl.primarySkill}`
                    .toLowerCase()
                    .includes(q);
                })
                .map((tpl) => {
                  const st = getStatusMeta(tpl);
                  const isAct = activeTemplate?.id === tpl.id;
                  const techLine = (tpl.techStack || []).slice(0, 2).join(" · ");
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      className={`filmstrip-item ${isAct ? "is-active" : ""}`}
                      onClick={() => jumpToTemplate(tpl.id, true)}
                      title={`${tpl.name} · ${techLine}`}
                    >
                      <img src={tpl.previewImage} alt={tpl.shortName} className="filmstrip-thumb" />
                      {!liveRailCollapsed && (
                        <div className="filmstrip-copy">
                          <div className="filmstrip-title-row">
                            <span className="filmstrip-name">{tpl.shortName}</span>
                            {tpl.launchMode === "direct" ? (
                              <span className="filmstrip-dot is-online" title="单端口即开" />
                            ) : st.online ? (
                              <span className="filmstrip-dot is-online" title={`运行中 :${tpl.port}`} />
                            ) : (
                              <span className="filmstrip-srv-pill">一键启</span>
                            )}
                          </div>
                          <span className="filmstrip-sub">{techLine}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
            </div>

            {!liveRailCollapsed && (
              <div className="live-rail-foot">
                <span>● 绿点即开 · 琥珀一键启</span>
                <span>↑↓ 切换</span>
              </div>
            )}
          </aside>

          <div className="live-main-col">
            <LiveStagePanel
              tpl={activeTemplate}
              statusMeta={getStatusMeta(activeTemplate)}
              portalServerAvailable={portalServerAvailable}
              startingServiceId={startingServiceId}
              onStartService={handleStartService}
              onExpandLive={() => setMode("live")}
              onCloseLive={() => {
                setMode("workspace");
                bridgeHooks.onModeChange?.("workspace");
              }}
              onCopyText={(txt, lbl) => bridgeHooks.copyTextDirect?.(txt, lbl)}
              onExportHtml={(id) => bridgeHooks.exportGuideHtml?.(id)}
              expanded={true}
            />
          </div>
        </div>
      )}
    </div>
  );
}
