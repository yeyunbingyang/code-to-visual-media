import React, { useState, useEffect } from "react";

export default function LiveStagePanel({
  tpl,
  statusMeta,
  portalServerAvailable,
  startingServiceId,
  onStartService,
  onExpandLive,
  onCloseLive,
  onCopyText,
  onExportHtml,
  expanded = false
}) {
  const [linkIdx, setLinkIdx] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setLinkIdx(0);
    setReloadNonce((n) => n + 1);
  }, [tpl?.id]);

  if (!tpl) return null;

  const links = tpl.previewLinks || [];
  const activeLink = links[linkIdx] || links[0];
  const isDirect = tpl.launchMode === "direct";
  const isOnline = isDirect || statusMeta.online;
  const isStarting = startingServiceId === tpl.id || statusMeta.status === "starting";

  const iframeSrc = activeLink
    ? `${activeLink.url}${activeLink.url.includes("?") ? "&" : "?"}_embed=1`
    : "";

  return (
    <div className={`live-stage-panel ${expanded ? "is-expanded" : "is-compact"}`}>
      <div className="live-stage-bar">
        <div className="live-bar-left">
          <span className={`live-dot ${isOnline ? "is-online" : isStarting ? "is-starting" : ""}`} />
          <strong className="live-bar-title">{tpl.name}</strong>
          {links.length > 1 && (
            <div className="live-sublinks">
              {links.map((lk, idx) => (
                <button
                  key={lk.url}
                  type="button"
                  className={`live-sublink-btn ${idx === linkIdx ? "is-active" : ""}`}
                  onClick={() => setLinkIdx(idx)}
                >
                  {lk.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="live-bar-actions">
          {isOnline && (
            <>
              <button
                type="button"
                className="ins-mini-btn"
                onClick={() => setReloadNonce((n) => n + 1)}
                title="重新加载实机画面"
              >
                刷新
              </button>
              <a
                className="ins-mini-btn"
                href={activeLink?.url || "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                新窗口 ↗
              </a>
            </>
          )}
          {expanded ? (
            <>
              <button type="button" className="ins-mini-btn" onClick={() => onExportHtml(tpl.id)}>
                导出 HTML
              </button>
              <button type="button" className="ins-mini-btn is-accent" onClick={onCloseLive}>
                返回星云工作台
              </button>
            </>
          ) : (
            <button type="button" className="ins-mini-btn is-accent" onClick={() => onExpandLive(tpl.id)}>
              全屏实机台
            </button>
          )}
        </div>
      </div>

      <div className="live-stage-viewport">
        {isOnline ? (
          <iframe
            key={`${tpl.id}-${linkIdx}-${reloadNonce}`}
            src={iframeSrc}
            title={`${tpl.name} 实机交互预览`}
            className="live-iframe"
            allow="fullscreen; clipboard-write; autoplay"
          />
        ) : (
          <div className="live-service-gate">
            <img src={tpl.previewImage} alt={tpl.previewCaption} className="live-gate-bg" />
            <div className="live-gate-card">
              <div className="live-gate-badge">独立本地服务 · 端口 :{tpl.port}</div>
              <h3>{tpl.name} 尚未启动</h3>
              <p>
                {portalServerAvailable
                  ? "统一入口服务已就绪：点击下方按钮将在后台自动拉起该工作台，并直接嵌入当前窗口运行，无需手动二次启动。"
                  : "当前正以纯静态方式打开页面。使用根目录 start.bat 启动统一入口服务后，即可一键后台拉起并直接嵌入运行。"}
              </p>

              <div className="live-gate-actions">
                {portalServerAvailable ? (
                  <button
                    type="button"
                    className="ins-cta is-primary"
                    disabled={isStarting}
                    onClick={() => onStartService(tpl.id)}
                  >
                    {isStarting ? "正在后台拉起服务，请稍候…" : `一键启动并直接嵌入 (:${tpl.port})`}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ins-cta is-primary"
                    onClick={() => onCopyText(tpl.startCommand, "启动命令")}
                  >
                    复制启动命令
                  </button>
                )}
                <button
                  type="button"
                  className="ins-cta"
                  onClick={() => onCopyText(tpl.startCommand, "启动命令")}
                >
                  复制命令
                </button>
              </div>
              <code className="live-gate-cmd">{tpl.startCommand}</code>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
