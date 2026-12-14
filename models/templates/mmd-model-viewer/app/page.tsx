import Studio from '../components/Studio';

// 沿用原展厅的控件标识和布局。兼容页独立构建，主入口不再读取旧 HTML。
export default function Page() {
  return (
    <>
      <div id="appShell" className="app-shell">
        <div id="viewport" className="viewport" aria-label="三维模型画布"></div>
        <div id="captureFlash" className="capture-flash" aria-hidden="true"></div>
        <button
          id="zenRestoreBtn"
          className="btn soft-gold zen-restore-btn"
          type="button"
          title="退出纯净模式 (H)"
        >
          <svg
            className="icon-svg"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8Z" />
            <circle cx="8" cy="8" r="1.9" />
          </svg>
          <span>显示界面</span>
        </button>
        <header className="top-bar">
          <div className="top-pill">
            <span className="brand-chip">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M8 1.8 13.4 4.9v6.2L8 14.2 2.6 11.1V4.9L8 1.8Z" />
                <path d="M8 8.1 13.4 4.9M8 8.1 2.6 4.9M8 8.1v6.1" />
              </svg>
              <span>模型库</span>
            </span>
            <span className="pill-sep" aria-hidden="true"></span>
            <button id="topCharTrigger" className="char-trigger" type="button" title="打开角色列表">
              <span id="topCharAvatar" className="mini-avatar">
                3D
              </span>
              <span id="topCharName" className="char-trigger-name">
                载入中…
              </span>
              <span id="topCharVer" className="char-trigger-ver"></span>
            </button>
            <span className="pill-sep" aria-hidden="true"></span>
            <div className="view-seg" role="group" aria-label="摄像机视角">
              <button className="view-seg-btn active" type="button" data-view="front" title="平视 (1)">
                平视
              </button>
              <button className="view-seg-btn" type="button" data-view="ground" title="地面 (2)">
                地面
              </button>
              <button className="view-seg-btn" type="button" data-view="top" title="鸟瞰 (3)">
                鸟瞰
              </button>
            </div>
            <span className="pill-sep" aria-hidden="true"></span>
            <button
              id="importVmdBtn"
              className="top-action-btn"
              type="button"
              title="导入本地 VMD 动作文件试播"
            >
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  d="M8 10.5V2.8M5.2 5.4 8 2.6l2.8 2.8M2.8 10.8v1.8c0 .5.4.9.9.9h8.6c.5 0 .9-.4.9-.9v-1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>导入</span>
            </button>
            <input id="vmdFileInput" type="file" accept=".vmd" hidden />
          </div>
          <div className="top-pill" role="toolbar" aria-label="快捷工具">
            <button id="utilGridBtn" className="util-icon-btn" type="button" title="参考坐标网格">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M2.5 5.5h11M2.5 10.5h11M5.5 2.5v11M10.5 2.5v11" strokeLinecap="round" />
              </svg>
            </button>
            <button id="utilThemeBtn" className="util-icon-btn" type="button" title="切换暗夜/柔光影棚">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="3.1" />
                <path
                  d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <button id="utilResetBtn" className="util-icon-btn" type="button" title="重置视角 (R)">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  d="M2.8 8a5.2 5.2 0 1 1 1.4 3.6M2.8 4.4v3.6h3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button id="utilFullBtn" className="util-icon-btn" type="button" title="全屏切换">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              id="utilZenBtn"
              className="util-icon-btn"
              type="button"
              title="纯净模式：隐藏全部界面 (H)"
            >
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  d="M2 2.5 14 13.5M6.6 6.7a1.9 1.9 0 0 0 2.7 2.7M3.4 5.3C2.1 6.4 1.5 8 1.5 8s2.4 4.2 6.5 4.2c1.1 0 2.1-.3 3-.8M5.8 4.1c.7-.2 1.4-.3 2.2-.3 4.1 0 6.5 4.2 6.5 4.2s-.6 1.1-1.7 2.1"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <button id="utilInfoBtn" className="util-icon-btn" type="button" title="更多 · 工程与设置">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
                <circle cx="8" cy="8" r="1.1" fill="currentColor" />
                <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
              </svg>
            </button>
          </div>
        </header>
        <aside id="leftPanel" className="left-panel" aria-label="功能控制面板">
          <div className="panel-header">
            <div id="panelHeaderTabs" className="panel-tabs"></div>
            <button
              id="panelCloseBtn"
              className="panel-close-btn"
              type="button"
              aria-label="关闭面板"
              title="收起面板 (Tab)"
            >
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="panel-body">
            <section id="view-model" className="panel-view">
              <div className="search-wrap">
                <input
                  id="charSearch"
                  type="search"
                  className="field-input"
                  placeholder="搜索角色或版本…"
                  aria-label="搜索角色"
                />
              </div>
              <div id="recentStrip" className="recent-strip" hidden>
                <span className="recent-label">最近</span>
                <div id="recentAvatars" className="recent-avatars"></div>
              </div>
              <div id="versionStrip" className="version-strip" hidden>
                <span id="versionStripLabel" className="version-strip-label">
                  版本
                </span>
                <div id="versionPills" className="ver-pills"></div>
              </div>
              <div id="avatarGrid" className="avatar-grid" role="list" aria-label="角色列表"></div>
              <div id="statusBanner" className="status-banner" role="status">
                正在读取本地模型库…
              </div>
            </section>
            <section id="view-morph" className="panel-view morph-view-host" hidden>
              <div id="morphControls" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div className="morph-empty">载入角色后显示表情控制。</div>
              </div>
            </section>
            <section id="view-motion" className="panel-view" hidden>
              <input
                id="motionSearch"
                type="search"
                className="field-input"
                placeholder="搜索动作…"
                aria-label="搜索动作"
              />
              <div className="motion-group-head">
                <span>通用动作</span>
                <span id="motionCountMeta">0</span>
              </div>
              <div id="motionList" className="motion-list" role="list"></div>
              <p id="motionStatus" className="muted-copy" role="status">
                载入角色后显示可用动作。
              </p>
            </section>
            <section id="view-bone" className="panel-view" hidden>
              <button
                id="editBones"
                className="btn soft-gold"
                type="button"
                aria-controls="boneEditor"
                aria-expanded="false"
                disabled
              >
                开启骨骼编辑
              </button>
              <div id="boneEditor" className="bone-editor" hidden>
                <p className="muted-copy">点选关节，拖动旋转环预览姿势。切换帧前点击「记录整帧」保存修改。</p>
                <label className="bone-field">
                  <span>当前骨骼</span>
                  <select id="boneSelect" className="field-select"></select>
                </label>
                <div className="bone-axes">
                  <label className="bone-field">
                    <span>X (°)</span>
                    <input id="boneX" type="number" step="1" min="-180" max="180" />
                  </label>
                  <label className="bone-field">
                    <span>Y (°)</span>
                    <input id="boneY" type="number" step="1" min="-180" max="180" />
                  </label>
                  <label className="bone-field">
                    <span>Z (°)</span>
                    <input id="boneZ" type="number" step="1" min="-180" max="180" />
                  </label>
                </div>
                <div className="bone-frame-row">
                  <label htmlFor="boneFrame">当前帧</label>
                  <input id="boneFrame" type="number" defaultValue="0" min="0" max="18000" step="1" />
                  <span>30 帧/秒</span>
                </div>
                <input
                  id="boneTimeline"
                  type="range"
                  aria-label="浏览关键帧时间轴"
                  min="0"
                  max="150"
                  defaultValue="0"
                />
                <label className="bone-field">
                  <span>已记录的关键帧</span>
                  <select id="boneKeys" className="field-select"></select>
                </label>
                <p id="boneStatus" className="muted-copy" role="status"></p>
                <div className="btn-row">
                  <button id="saveBoneFrame" className="btn" type="button">
                    记录整帧
                  </button>
                  <button id="deleteBoneFrame" className="btn" type="button">
                    删除骨骼帧
                  </button>
                </div>
                <div className="btn-row">
                  <button id="previewBoneMotion" className="btn primary" type="button">
                    预览
                  </button>
                  <button id="exportBoneMotion" className="btn" type="button">
                    导出 VMD
                  </button>
                </div>
              </div>
            </section>
            <section id="view-light" className="panel-view" hidden>
              <div className="block-head">
                <h2 className="block-title">摄影棚预设</h2>
                <span id="stageThemeLabel" className="block-meta">
                  暗色主题
                </span>
              </div>
              <div id="stagePresetGrid" className="preset-grid" role="group" aria-label="影棚预设">
                <button className="preset-card" type="button" data-preset="studio-dark" aria-pressed="true">
                  <span className="preset-swatch swatch-dark" aria-hidden="true"></span>
                  <span>暗夜棚</span>
                </button>
                <button className="preset-card" type="button" data-preset="studio-light" aria-pressed="false">
                  <span className="preset-swatch swatch-light" aria-hidden="true"></span>
                  <span>柔光棚</span>
                </button>
                <button className="preset-card" type="button" data-preset="studio-rim" aria-pressed="false">
                  <span className="preset-swatch swatch-rim" aria-hidden="true"></span>
                  <span>轮廓光</span>
                </button>
              </div>

              <div className="block-head" style={{ marginTop: 4 }}>
                <h2 className="block-title">灯光微调</h2>
                <button id="resetStageBtn" className="btn btn-sm ghost" type="button">
                  恢复默认
                </button>
              </div>
              <div className="slider-field">
                <div className="slider-head">
                  <label htmlFor="keyLightSlider">主光强度</label>
                  <span id="keyLightVal" className="slider-val">
                    1.90
                  </span>
                </div>
                <input id="keyLightSlider" type="range" min="0.4" max="3.0" step="0.05" defaultValue="1.90" />
              </div>
              <div className="slider-field">
                <div className="slider-head">
                  <label htmlFor="rimLightSlider">轮廓背光</label>
                  <span id="rimLightVal" className="slider-val">
                    0.88
                  </span>
                </div>
                <input id="rimLightSlider" type="range" min="0" max="2.5" step="0.05" defaultValue="0.88" />
              </div>
            </section>
            <section id="view-display" className="panel-view" hidden>
              <div className="block-head">
                <h2 className="block-title">渲染引擎</h2>
                <span id="engineStatus" className="block-meta" role="status">
                  准备中
                </span>
              </div>
              <a href="/?classic" className="btn" target="_blank" rel="noreferrer">
                打开 Three.js 兼容展厅
              </a>
              <label className="toggle-row">
                <span>头发与衣物物理</span>
                <input id="physicsToggle" type="checkbox" disabled />
              </label>
              <p id="engineHint" className="muted-copy"></p>
              <div className="block-head">
                <h2 className="block-title">画面与辅助显示</h2>
              </div>
              <label className="toggle-row">
                <span>地面接触阴影</span>
                <input id="shadowToggle" type="checkbox" defaultChecked />
              </label>
              <label className="toggle-row">
                <span>参考坐标网格</span>
                <input id="gridToggle" type="checkbox" />
              </label>
              <label className="toggle-row">
                <span>动作进度条</span>
                <input id="transportToggle" type="checkbox" defaultChecked />
              </label>

              <div className="block-head" style={{ marginTop: 6 }}>
                <h2 className="block-title">模型结构</h2>
                <span id="modelName" className="block-meta">
                  尚未载入
                </span>
              </div>
              <div className="stats-grid">
                <div className="stat-cell">
                  <b id="statVertices">—</b>
                  <span>顶点数</span>
                </div>
                <div className="stat-cell">
                  <b id="statBones">—</b>
                  <span>骨骼数</span>
                </div>
                <div className="stat-cell">
                  <b id="statMaterials">—</b>
                  <span>材质数</span>
                </div>
                <div className="stat-cell">
                  <b id="statMorphs">—</b>
                  <span>表情数</span>
                </div>
              </div>
            </section>
          </div>
        </aside>
        <section id="faceWindow" className="face-pip" aria-label="表情特写" hidden>
          <div className="face-pip-head">
            <strong>表情特写</strong>
            <button id="closeFace" className="btn btn-sm ghost" type="button">
              关闭
            </button>
          </div>
          <div id="faceImage" className="face-pip-image" aria-hidden="true">
            <span id="faceBadge" className="face-pip-badge" hidden></span>
          </div>
        </section>
        <aside className="right-quick-pill" aria-label="快捷摄影栏">
          <button id="quickSnapBtn" className="quick-vert-btn" type="button" title="导出高清 PNG 截图">
            <svg
              className="icon-svg"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M2.2 5.2c0-.7.5-1.2 1.2-1.2h1.7l1-1.3h3.8l1 1.3h1.7c.7 0 1.2.5 1.2 1.2v6.6c0 .7-.5 1.2-1.2 1.2H3.4c-.7 0-1.2-.5-1.2-1.2V5.2Z" />
              <circle cx="8" cy="8.4" r="2.3" />
            </svg>
            <span>摄影</span>
          </button>
          <button
            id="quickFaceBtn"
            className="quick-vert-btn"
            type="button"
            disabled
            title="开关表情特写 (F)"
          >
            <svg
              className="icon-svg"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M8.8 1.8 3.2 9h4.3l-.7 5.2L12.8 7H8.5l.3-5.2Z" strokeLinejoin="round" />
            </svg>
            <span>特写</span>
          </button>
          <button
            id="shutterBtn"
            className="shutter-btn"
            type="button"
            aria-label="快门抓拍"
            title="立即拍摄当前画面"
          >
            <span className="shutter-core"></span>
          </button>
        </aside>
        <div className="bottom-dock-stack">
          <div id="transportBar" className="transport-bar" aria-label="动作播放控制条">
            <button
              id="transportPlayBtn"
              className="play-circle-btn"
              type="button"
              disabled
              aria-label="播放或暂停动作"
              title="播放/暂停 (Space)"
            >
              <svg
                id="transportPlayIcon"
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M4.8 3.2 13 8l-8.2 4.8V3.2Z" />
              </svg>
            </button>
            <button
              id="prevMotionBtn"
              className="transport-step-btn"
              type="button"
              disabled
              title="上一个动作"
            >
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M10 3.5 5.5 8 10 12.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span id="transportMotionName" className="transport-title">
              待机动作
            </span>
            <button
              id="nextMotionBtn"
              className="transport-step-btn"
              type="button"
              disabled
              title="下一个动作"
            >
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span id="transportCurTime" className="transport-time">
              0:00.0
            </span>
            <input
              id="transportScrubber"
              className="transport-scrubber"
              type="range"
              min="0"
              max="1"
              step="0.01"
              defaultValue="0"
              disabled
              aria-label="动作播放进度"
            />
            <span id="transportDurTime" className="transport-time">
              0:00.0
            </span>
            <button id="transportSpeedBtn" className="speed-pill-btn" type="button" title="切换播放倍速">
              1.0x
            </button>
            <button id="transportLoopBtn" className="util-icon-btn active" type="button" title="循环播放">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  d="M3 7.5a4.5 4.5 0 0 1 7.6-3.2L12.5 6M13 8.5a4.5 4.5 0 0 1-7.6 3.2L3.5 10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M12.5 3.3V6H9.8M3.5 12.7V10h2.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <nav id="moduleBar" className="module-bar" aria-label="主功能导航">
            <button className="module-btn active" type="button" data-module="model">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="8" cy="5.2" r="2.6" />
                <path d="M3.2 13.4c.7-2.5 2.6-3.9 4.8-3.9s4.1 1.4 4.8 3.9" strokeLinecap="round" />
              </svg>
              <span>模型</span>
            </button>
            <button className="module-btn" type="button" data-module="morph">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="5.6" />
                <circle cx="6.2" cy="7" r="0.7" fill="currentColor" />
                <circle cx="9.8" cy="7" r="0.7" fill="currentColor" />
                <path d="M5.8 9.8c.6.8 1.4 1.2 2.2 1.2s1.6-.4 2.2-1.2" strokeLinecap="round" />
              </svg>
              <span>表情</span>
            </button>
            <button className="module-btn" type="button" data-module="motion">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <rect x="2.3" y="3.2" width="11.4" height="9.6" rx="1.8" />
                <path d="M6.6 6.1 10.2 8 6.6 9.9V6.1Z" fill="currentColor" />
              </svg>
              <span>动作</span>
            </button>
            <button className="module-btn" type="button" data-module="bone">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="4.5" cy="4.5" r="1.8" />
                <circle cx="11.5" cy="11.5" r="1.8" />
                <path d="M5.9 5.9 10.1 10.1" strokeLinecap="round" />
              </svg>
              <span>骨骼</span>
            </button>
            <button className="module-btn" type="button" data-module="light">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  d="M8 2.2a3.8 3.8 0 0 0-2.3 6.8c.4.4.7.9.7 1.5h3.2c0-.6.3-1.1.7-1.5A3.8 3.8 0 0 0 8 2.2ZM6.4 12.6h3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>灯光</span>
            </button>
            <button className="module-btn" type="button" data-module="display">
              <svg
                className="icon-svg"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <rect x="2.2" y="2.8" width="11.6" height="8.2" rx="1.5" />
                <path d="M5.5 13.4h5" strokeLinecap="round" />
              </svg>
              <span>显示</span>
            </button>
          </nav>
        </div>
        <div id="axisGizmoWrap" className="axis-gizmo-wrap" title="点击切换三视图方向">
          <canvas id="axisGizmoCanvas" width="136" height="136"></canvas>
        </div>
        <div id="emptyOverlay" className="empty-overlay">
          <div className="empty-card">
            <h2 id="emptyTitle">本地模型库</h2>
            <p id="emptyMessage">正在读取模型目录与贴图资源…</p>
          </div>
        </div>
      </div>
      <Studio />
    </>
  );
}
