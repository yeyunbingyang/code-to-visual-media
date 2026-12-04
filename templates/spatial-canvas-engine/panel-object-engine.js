/* Spatial Canvas Engine · V8.5.2 Nested Panel & Assembly Runtime
 * Data-driven panel composition, component registry, layout and motion.
 * This runtime is additive: V8.4 scene objects remain the source of truth.
 */
(function (global) {
  'use strict';

  const PANEL_TYPES = new Set(['ground', 'vertical', 'floating', 'stack', 'split', 'grid', 'group']);
  const PANEL_PRESETS = new Set(['overview','comparison','process','metrics','media-gallery','timeline','technical-diagram','exploded-view']);
  const LAYOUT_MODES = new Set(['absolute', 'stack', 'split', 'grid', 'flow', 'timeline']);
  const COMPONENT_KINDS = new Set([
    'heading','text','callout','annotation','badge','legend','image','video-frame',
    'media-card','document-card','code-window','prompt-card','table','matrix',
    'metric-card','chart','progress','waveform','timeline-node','step-card',
    'input-output','status-node','geometry','device','character','document-stack',
    'assembly-part','comparison-card','connector','arrow','branch-hub','particle-flow','data-stream',
    'cross-reference'
  ]);
  const MOTION_PRESETS = new Set([
    'fade-in','rise','slide','scale-in','stagger','stack-reveal','fan-out',
    'draw-line','particle-flow','node-sequence','split-apart','assemble','explode',
    'chart-grow','number-count','wave-pulse','scan-highlight'
  ]);
  const IMPLEMENTED_MOTION_PRESETS = new Set(['fade-in','rise','slide','scale-in','stagger','stack-reveal','draw-line','particle-flow','explode','assemble']);
  const MAX_PANEL_REF_DEPTH = 8;

  function isFiniteVector(value, length) {
    return Array.isArray(value) && value.length === length && value.every(Number.isFinite);
  }
  function collectNodes(nodes, output) {
    (nodes || []).forEach(function (node) {
      if (!node || typeof node !== 'object') return;
      output.push(node);
      if (node.kind === 'group') collectNodes(node.children, output);
    });
  }
  function validateConfig(config) {
    const errors = [];
    const warnings = [];
    if (!config || !Array.isArray(config.panelObjects)) return { valid: true, errors, warnings };
    const ids = new Set();
    const panels = new Map();
    const allNodes = [];
    config.panelObjects.forEach(function (panel) {
      if (!panel || typeof panel !== 'object') { errors.push('panelObjects contains an invalid item'); return; }
      if (!panel.id || ids.has(panel.id)) errors.push('Panel ID missing or duplicated: ' + (panel.id || '(empty)'));
      else ids.add(panel.id);
      panels.set(panel.id, panel);
      if (!PANEL_TYPES.has(panel.type)) errors.push('Unsupported panel type: ' + panel.id + ' / ' + panel.type);
      if (!panel.title) errors.push('Panel title missing: ' + panel.id);
      if (panel.preset && !PANEL_PRESETS.has(panel.preset)) errors.push('Unsupported panel preset: ' + panel.id + ' / ' + panel.preset);
      else if (panel.preset && global.SpatialPanelTemplates && !global.SpatialPanelTemplates.definitions[panel.preset]) warnings.push('Panel preset is reserved for a later renderer pass: ' + panel.id + ' / ' + panel.preset);
      if (panel.transform) {
        ['position','rotation','scale'].forEach(function (key) {
          if (panel.transform[key] && !isFiniteVector(panel.transform[key], 3)) errors.push('Panel transform.' + key + ' must be a finite vec3: ' + panel.id);
        });
      }
      if (panel.size && (!Number.isFinite(panel.size.width) || !Number.isFinite(panel.size.depth) || panel.size.width <= 0 || panel.size.depth <= 0 || (panel.size.height !== undefined && (!Number.isFinite(panel.size.height) || panel.size.height <= 0)))) {
        errors.push('Panel size dimensions must be positive: ' + panel.id);
      }
      if (panel.layout && panel.layout.mode && !LAYOUT_MODES.has(panel.layout.mode)) errors.push('Unsupported layout mode: ' + panel.id);
      [].concat(panel.motion && panel.motion.enter || [], panel.motion && panel.motion.emphasis || [], panel.motion && panel.motion.exit || []).forEach(function (clip) {
        if (!MOTION_PRESETS.has(clip.preset)) errors.push('Unknown panel motion preset: ' + clip.preset + ' (' + panel.id + ')');
        else if (!IMPLEMENTED_MOTION_PRESETS.has(clip.preset)) warnings.push('Panel motion preset is not implemented in this runtime pass: ' + clip.preset + ' (' + panel.id + ')');
      });
      if (!Array.isArray(panel.children)) errors.push('Panel children must be an array: ' + panel.id);
      collectNodes(panel.children, allNodes);
    });
    allNodes.forEach(function (node) {
      if (!node.id || ids.has(node.id)) errors.push('Component ID missing or duplicated: ' + (node.id || '(empty)'));
      else ids.add(node.id);
      if (node.kind === 'group') {
        if (!Array.isArray(node.children)) errors.push('Group children must be an array: ' + node.id);
      } else if (node.kind === 'panel-ref') {
        if (!node.panelId) errors.push('panel-ref.panelId missing: ' + node.id);
      } else if (!COMPONENT_KINDS.has(node.kind)) {
        errors.push('Unsupported component kind: ' + node.id + ' / ' + node.kind);
      }
      if (node.layout && node.layout.position && (!Array.isArray(node.layout.position) || ![2,3].includes(node.layout.position.length) || !node.layout.position.every(Number.isFinite))) {
        errors.push('Component layout.position must be [x,z] or [x,y,z] with finite numbers: ' + node.id);
      }
      if (node.layout && ((node.layout.width !== undefined && (!Number.isFinite(node.layout.width) || node.layout.width <= 0)) || (node.layout.depth !== undefined && (!Number.isFinite(node.layout.depth) || node.layout.depth <= 0)))) {
        errors.push('Component layout width/depth must be positive: ' + node.id);
      }
      const clips = [].concat(node.motion && node.motion.enter || [], node.motion && node.motion.emphasis || [], node.motion && node.motion.exit || []);
      clips.forEach(function (clip) {
        if (!MOTION_PRESETS.has(clip.preset)) errors.push('Unknown motion preset: ' + clip.preset + ' (' + node.id + ')');
        else if (!IMPLEMENTED_MOTION_PRESETS.has(clip.preset)) warnings.push('Motion preset is allowed by schema but not implemented in this runtime pass: ' + clip.preset + ' (' + node.id + ')');
      });
    });
    (config.contentObjects || []).forEach(function (contentObject) {
      (contentObject.panelIds || []).forEach(function (panelId) {
        if (!panels.has(panelId)) errors.push('contentObject ' + contentObject.id + ' references missing panel: ' + panelId);
      });
    });
    allNodes.forEach(function (node) {
      if (node.kind === 'panel-ref' && !panels.has(node.panelId)) errors.push('panel-ref ' + node.id + ' references missing panel: ' + node.panelId);
    });
    const referenceGraph = new Map();
    function collectPanelReferences(nodes, output) {
      (nodes || []).forEach(function (node) {
        if (!node || typeof node !== 'object') return;
        if (node.kind === 'panel-ref' && node.panelId) output.push(node.panelId);
        if (node.kind === 'group') collectPanelReferences(node.children, output);
      });
    }
    config.panelObjects.forEach(function (panel) {
      const refs = [];
      collectPanelReferences(panel.children, refs);
      referenceGraph.set(panel.id, refs);
    });
    const visiting = new Set(), visited = new Set(), reportedCycles = new Set();
    function visitPanel(panelId, path) {
      if (visiting.has(panelId)) {
        const start = path.indexOf(panelId);
        const cycle = path.slice(start).concat(panelId);
        const key = cycle.join(' -> ');
        if (!reportedCycles.has(key)) { reportedCycles.add(key); errors.push('Cyclic panel reference detected: ' + key); }
        return;
      }
      if (visited.has(panelId)) return;
      if (path.length >= MAX_PANEL_REF_DEPTH) {
        errors.push('Panel reference nesting exceeds maximum depth ' + MAX_PANEL_REF_DEPTH + ': ' + path.concat(panelId).join(' -> '));
        return;
      }
      visiting.add(panelId);
      (referenceGraph.get(panelId) || []).forEach(function (targetId) {
        if (panels.has(targetId)) visitPanel(targetId, path.concat(panelId));
      });
      visiting.delete(panelId);
      visited.add(panelId);
    }
    panels.forEach(function (panel, panelId) { visitPanel(panelId, []); });
    return { valid: errors.length === 0, errors, warnings };
  }

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, r);
    else {
      ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y); ctx.quadraticCurveTo(x + width, y, x + width, y + r);
      ctx.lineTo(x + width, y + height - r); ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      ctx.lineTo(x + r, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.closePath();
  }
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const source = String(text || '');
    const tokens = /[\\u4e00-\\u9fff]/.test(source) ? Array.from(source) : source.split(/\\s+/);
    let line = '', lines = [];
    tokens.forEach(function (token) {
      const next = line ? (/[\\u4e00-\\u9fff]/.test(source) ? line + token : line + ' ' + token) : token;
      if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = token; }
      else line = next;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines || 3).forEach(function (value, index) { ctx.fillText(value, x, y + index * lineHeight, maxWidth); });
  }
  function makeComponentTexture(THREE, renderer, node, width, depth) {
    const canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 440;
    const ctx = canvas.getContext('2d');
    const style = node.style || {};
    const content = node.content || {};
    const accent = style.accent || '#218F80';
    const background = style.background || (node.kind === 'callout' ? '#EEF7F2' : '#FFFFFF');
    ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, 18, canvas.height);
    ctx.strokeStyle = style.border || '#D7E4DE'; ctx.lineWidth = 3;
    roundRect(ctx, 12, 12, canvas.width - 24, canvas.height - 24, 22); ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#748780'; ctx.font = '700 25px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.kind || 'component').toUpperCase().replace(/-/g, ' '), 58, 64, 820);
    ctx.fillStyle = style.textColor || '#193B36';
    ctx.font = '800 43px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || content.title || node.kind || '内容组件'), 58, 132, 820);
    const main = content.value !== undefined ? String(content.value) + (content.unit ? ' ' + content.unit : '') :
      (content.text || content.caption || content.description || node.description || '');
    const mainSize = node.kind === 'metric-card' ? 53 : 32;
    ctx.fillStyle = node.kind === 'metric-card' ? accent : '#304B45';
    ctx.font = '750 ' + mainSize + 'px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, main, 58, 226, 820, 48, 2);
    const description = content.description || node.description || '';
    if (description && description !== main) {
      ctx.fillStyle = '#71847C'; ctx.font = '25px "Segoe UI","Microsoft YaHei",sans-serif';
      wrapText(ctx, description, 58, 340, 820, 36, 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (renderer && renderer.capabilities) texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return texture;
  }
  function setGroupOpacity(group, opacity) {
    group.traverse(function (object) {
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(function (material) { material.transparent = true; material.opacity = opacity; });
    });
  }
  function getNodePosition(node, calculated, surfaceY) {
    const position = node.layout && node.layout.position;
    if (!position) return [calculated.x, surfaceY, calculated.z];
    if (position.length === 2) return [position[0], surfaceY, position[1]];
    return [position[0], position[1], position[2]];
  }

  function createLayoutEngine() {
    function calculate(children, panelSize, layout) {
      const mode = layout && layout.mode || 'grid';
      const width = panelSize.width || 12, depth = panelSize.depth || 6;
      const padding = Number.isFinite(layout && layout.padding) ? layout.padding : 0.42;
      const gap = Number.isFinite(layout && layout.gap) ? layout.gap : 0.24;
      const visible = (children || []).filter(function (node) { return !['connector','arrow','data-stream','particle-flow','cross-reference'].includes(node.kind); });
      const columns = Math.max(1, layout && layout.columns || (mode === 'split' ? 2 : mode === 'stack' ? 1 : Math.min(3, visible.length || 1)));
      const rows = Math.max(1, Math.ceil(visible.length / columns));
      const cellWidth = (width - padding * 2 - gap * (columns - 1)) / columns;
      const cellDepth = (depth - padding * 2 - gap * (rows - 1)) / rows;
      const itemWidth = layout && layout.itemWidth || cellWidth;
      const itemDepth = layout && layout.itemDepth || Math.min(1.5, cellDepth);
      const positions = new Map();
      visible.forEach(function (node, index) {
        const order = Number.isFinite(node.layout && node.layout.order) ? node.layout.order : index;
        const row = Math.floor(order / columns), column = order % columns;
        let x = -width / 2 + padding + column * (cellWidth + gap) + cellWidth / 2;
        let z = depth / 2 - padding - row * (cellDepth + gap) - cellDepth / 2;
        if (mode === 'stack' && layout.direction === 'horizontal') { x = -width / 2 + padding + index * (itemWidth + gap) + itemWidth / 2; z = 0; }
        if (mode === 'timeline') { x = -width / 2 + padding + index * (itemWidth + gap) + itemWidth / 2; z = 0; }
        if (mode === 'flow') { x = -width / 2 + padding + column * (cellWidth + gap) + cellWidth / 2; z = depth / 2 - padding - row * (itemDepth + gap) - itemDepth / 2; }
        const span = Math.max(1, Math.min(columns, node.layout && node.layout.span || 1));
        positions.set(node.id, {
          x, z, width: node.layout && node.layout.width || (span === 1 ? itemWidth : cellWidth * span + gap * (span - 1)),
          depth: node.layout && node.layout.depth || itemDepth
        });
      });
      return positions;
    }
    return { calculate };
  }

  function createMotionController(THREE) {
    const clips = [];
    const reducedMotion = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    let paused = false, pauseAt = 0;

    function setAssemblyTargets(entry, exploded) {
      (entry.targets || []).forEach(function (target) {
        target.object.position.copy(exploded ? target.explodedPosition : target.assembledPosition);
      });
    }
    function finish(entry) {
      if (entry.preset === 'explode' || entry.preset === 'assemble') {
        setAssemblyTargets(entry, entry.preset === 'explode');
      } else {
        entry.object.position.copy(entry.toPosition);
        entry.object.scale.copy(entry.toScale);
        if (entry.preset === 'fade-in') setGroupOpacity(entry.object, 1);
        if (entry.preset === 'draw-line' && entry.line) entry.line.geometry.setDrawRange(0, entry.line.geometry.attributes.position.count);
        if (entry.preset === 'particle-flow' && entry.particle) entry.particle.visible = false;
      }
      entry.active = false;
    }
    function initialState(entry) {
      const object = entry.object, base = entry.toPosition;
      if (entry.preset === 'explode') {
        setAssemblyTargets(entry, false);
      } else if (entry.preset === 'assemble') {
        // The assemble action starts from the exploded state when it is played.
      } else if (entry.preset === 'rise' || entry.preset === 'stagger' || entry.preset === 'stack-reveal' || entry.preset === 'slide') {
        object.position.copy(base); object.position.y -= entry.preset === 'slide' ? 0.28 : 0.48;
      } else if (entry.preset === 'scale-in' || entry.preset === 'fan-out') {
        object.position.copy(base); object.scale.setScalar(0.84);
      } else if (entry.preset === 'fade-in') {
        object.position.copy(base); setGroupOpacity(object, 0);
      } else if (entry.preset === 'draw-line' && entry.line) {
        entry.line.geometry.setDrawRange(0, 0);
      } else if (entry.preset === 'particle-flow' && entry.particle) {
        entry.particle.visible = false;
      }
    }
    function collectAssemblyTargets(object) {
      return (object.children || []).filter(function (child) {
        return child.userData && child.userData.isAssemblyPart;
      }).map(function (part) {
        const assembled = part.userData && part.userData.assembledPosition ? part.userData.assembledPosition.clone() : part.position.clone();
        const offset = part.userData.explodeOffset || new THREE.Vector3(
          (assembled.x < 0 ? -1 : assembled.x > 0 ? 1 : 0) * 0.85,
          0.9 + Math.abs(assembled.y) * 0.12,
          (assembled.z < 0 ? -1 : assembled.z > 0 ? 1 : 0) * 0.85
        );
        return { object: part, assembledPosition: assembled, explodedPosition: assembled.clone().add(offset) };
      });
    }
    function register(object, clip, panel, order, line, particle) {
      const preset = clip.preset;
      if (!MOTION_PRESETS.has(preset)) return;
      const entry = {
        object, clip, panel, order, preset, line, particle,
        trigger: clip.trigger || 'auto',
        duration: Math.max(1, clip.duration || 650),
        delay: Math.max(0, clip.delay || 0),
        toPosition: object.position.clone(),
        toScale: object.scale.clone(),
        targets: preset === 'explode' || preset === 'assemble' ? collectAssemblyTargets(object) : [],
        start: 0, active: false
      };
      clips.push(entry);
      initialState(entry);
    }
    function ease(value, name) {
      if (name === 'linear') return value;
      if (name === 'ease-in') return value * value;
      if (name === 'ease-out') return 1 - Math.pow(1 - value, 3);
      if (name === 'back-out') { const c = 1.70158; return 1 + (c + 1) * Math.pow(value - 1, 3) + c * Math.pow(value - 1, 2); }
      return value * value * (3 - 2 * value);
    }
    function play(trigger, context) {
      const now = performance.now();
      const ctx = context || {};
      let started = 0;
      clips.forEach(function (entry) {
        if (entry.trigger !== trigger && !(trigger === 'chapter-enter' && entry.trigger === 'auto')) return;
        if (ctx.chapter !== undefined && entry.panel.chapter !== undefined && entry.panel.chapter !== ctx.chapter) return;
        if (ctx.panelId && entry.panel.id !== ctx.panelId) return;
        if (entry.preset === 'explode' || entry.preset === 'assemble') {
          clips.forEach(function (other) {
            if (other !== entry && other.object === entry.object && (other.preset === 'explode' || other.preset === 'assemble')) other.active = false;
          });
          setAssemblyTargets(entry, entry.preset === 'assemble');
        }
        if (reducedMotion.matches) {
          finish(entry);
        } else {
          entry.active = true;
          entry.start = now + entry.delay + (entry.preset === 'stagger' || entry.preset === 'stack-reveal' ? entry.order * 130 : 0);
          if (entry.preset !== 'assemble') initialState(entry);
        }
        started += 1;
      });
      paused = false;
      return started;
    }
    function update(now) {
      if (paused) return;
      clips.forEach(function (entry) {
        if (!entry.active || now < entry.start) return;
        const raw = Math.min(1, Math.max(0, (now - entry.start) / entry.duration));
        const t = ease(raw, entry.clip.easing);
        const object = entry.object;
        if (entry.preset === 'explode' || entry.preset === 'assemble') {
          (entry.targets || []).forEach(function (target) {
            const from = entry.preset === 'explode' ? target.assembledPosition : target.explodedPosition;
            const to = entry.preset === 'explode' ? target.explodedPosition : target.assembledPosition;
            target.object.position.lerpVectors(from, to, t);
          });
        } else if (entry.preset === 'rise' || entry.preset === 'stagger' || entry.preset === 'stack-reveal' || entry.preset === 'slide') {
          const from = entry.toPosition.clone(); from.y -= entry.preset === 'slide' ? 0.28 : 0.48;
          object.position.lerpVectors(from, entry.toPosition, t);
        } else if (entry.preset === 'scale-in' || entry.preset === 'fan-out') {
          const from = entry.toScale.clone().multiplyScalar(0.84);
          object.scale.lerpVectors(from, entry.toScale, t);
        } else if (entry.preset === 'fade-in') {
          setGroupOpacity(object, t);
        } else if (entry.preset === 'draw-line' && entry.line) {
          const count = entry.line.geometry.attributes.position.count;
          entry.line.geometry.setDrawRange(0, Math.max(2, Math.ceil(count * t)));
        } else if (entry.preset === 'particle-flow' && entry.particle && entry.line) {
          const points = entry.line.geometry.attributes.position;
          const count = points.count;
          const segment = Math.min(count - 2, Math.floor(t * (count - 1)));
          const local = t * (count - 1) - segment;
          const a = new THREE.Vector3().fromBufferAttribute(points, segment);
          const b = new THREE.Vector3().fromBufferAttribute(points, segment + 1);
          entry.particle.position.lerpVectors(a, b, local);
          entry.particle.visible = true;
        }
        if (raw >= 1) entry.active = false;
      });
    }
    function pause() { if (!paused) { paused = true; pauseAt = performance.now(); } }
    function resume() {
      if (!paused) return;
      const delta = performance.now() - pauseAt;
      clips.forEach(function (entry) { if (entry.active) entry.start += delta; });
      paused = false;
    }
    function reset() {
      clips.forEach(function (entry) {
        entry.active = false;
        if (entry.preset === 'explode') setAssemblyTargets(entry, false);
        else if (entry.preset !== 'assemble') initialState(entry);
      });
    }
    return { register, play, update, pause, resume, reset, getClipCount: function () { return clips.length; } };
  }

  function createComponentRegistry() {
    const registry = new Map();
    const specialized = global.SpatialPanelRenderers && global.SpatialPanelRenderers.renderers || {};
    function register(kind, renderer) { registry.set(kind, renderer); }
    function get(kind) { return registry.get(kind); }
    COMPONENT_KINDS.forEach(function (kind) {
      if (kind === 'connector' || kind === 'arrow' || kind === 'data-stream' || kind === 'particle-flow' || kind === 'cross-reference') return;
      register(kind, specialized[kind] || renderCardComponent);
    });
    return { register, get, kinds: function () { return Array.from(registry.keys()); } };
  }

  function renderCardComponent(context) {
    const THREE = context.THREE, node = context.node, size = context.size;
    const group = new THREE.Group();
    const accent = (node.style && node.style.accent) || '#218F80';
    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(size.width, 0.105, size.depth),
      new THREE.MeshStandardMaterial({ color: (node.style && node.style.background) || 0xffffff, roughness: 0.72, metalness: 0.02 })
    );
    surface.castShadow = true; surface.receiveShadow = true; group.add(surface);
    const texture = makeComponentTexture(THREE, context.renderer, node, size.width, size.depth);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.2, size.width - 0.1), Math.max(0.2, size.depth - 0.1)),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true, depthWrite: false })
    );
    face.rotation.x = -Math.PI / 2; face.position.y = 0.054; group.add(face);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(size.width, 0.105, size.depth)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 })
    );
    group.add(edges);
    return group;
  }

  function renderConnector(context) {
    const THREE = context.THREE, node = context.node;
    const points = node.content && node.content.points;
    if (!Array.isArray(points) || points.length < 2 || !points.every(function (p) { return isFiniteVector(p, 3); })) {
      context.warnings.push('Connector needs content.points with at least two vec3 values: ' + node.id);
      return null;
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    geometry.setDrawRange(0, geometry.attributes.position.count);
    const color = (node.style && node.style.color) || 0x218f80;
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    line.userData.panelObjectId = node.id;
    return line;
  }

  function mount(options) {
    const THREE = options.THREE, scene = options.scene, renderer = options.renderer;
    const config = options.config || {};
    const panelList = (config.panelObjects || []).map(function (panel) {
      return global.SpatialPanelTemplates ? global.SpatialPanelTemplates.resolvePanelPreset(panel) : panel;
    });
    const panelById = new Map(panelList.map(function (panel) { return [panel.id, panel]; }));
    const sceneObjects = options.sceneObjects || {};
    const registerSceneObject = options.registerSceneObject || function () {};
    const validation = validateConfig(config);
    const warnings = validation.warnings.slice();
    const errors = validation.errors.slice();
    const metadata = new Map(), roots = [], components = [];
    const layoutEngine = createLayoutEngine();
    const motion = createMotionController(THREE);
    const componentRegistry = createComponentRegistry();
    const baseY = 0.285;

    function makePanelRoot(panel) {
      const anchor = panel.sceneId && sceneObjects[panel.sceneId];
      const root = new THREE.Group();
      root.name = 'PanelObject:' + panel.id;
      const transform = panel.transform || {};
      const position = transform.position || [0, 0, 0];
      root.position.set(position[0], position[1], position[2]);
      if (transform.rotation) root.rotation.set(transform.rotation[0], transform.rotation[1], transform.rotation[2]);
      if (transform.scale) root.scale.set(transform.scale[0], transform.scale[1], transform.scale[2]);
      if (anchor && anchor.group) anchor.group.add(root);
      else {
        const world = new THREE.Vector3(position[0], position[1], position[2]);
        root.position.set(0, 0, 0);
        root.position.copy(world);
        scene.add(root);
        const size = panel.size || { width: 8, height: 0.16, depth: 5 };
        if (panel.type !== 'group') {
          const geometry = panel.type === 'vertical' ?
            new THREE.BoxGeometry(size.width, size.height || 4, size.depth || 0.16) :
            new THREE.BoxGeometry(size.width, size.height || 0.16, size.depth);
          const material = new THREE.MeshStandardMaterial({
            color: (panel.style && panel.style.background) || 0xf4f7f5,
            roughness: panel.style && panel.style.surface === 'metal' ? 0.35 : 0.78,
            transparent: Number.isFinite(panel.style && panel.style.opacity),
            opacity: Number.isFinite(panel.style && panel.style.opacity) ? panel.style.opacity : 1
          });
          const base = new THREE.Mesh(geometry, material); base.castShadow = true; base.receiveShadow = true; root.add(base);
        }
      }
      return { root, anchor };
    }

    function renderNodes(panel, parent, nodes, layout, panelSize, depth, instancePath, refStack) {
      const positions = layoutEngine.calculate(nodes, panelSize, layout || {});
      const path = instancePath || panel.id;
      const stack = refStack || [panel.id];
      let order = 0;
      (nodes || []).forEach(function (node) {
        const renderId = path === panel.id ? node.id : path + '::' + node.id;
        if (node.kind === 'panel-ref') {
          const targetPanel = panelById.get(node.panelId);
          if (!targetPanel) { warnings.push('Nested panel reference target is missing: ' + node.id + ' -> ' + node.panelId); return; }
          if (stack.includes(targetPanel.id)) { warnings.push('Nested panel reference cycle skipped at runtime: ' + stack.concat(targetPanel.id).join(' -> ')); return; }
          if (stack.length >= MAX_PANEL_REF_DEPTH) { warnings.push('Nested panel reference depth limit reached at: ' + renderId); return; }
          const position = positions.get(node.id) || { x: 0, z: 0, width: 3, depth: 2 };
          const nestedSize = Object.assign({}, targetPanel.size || { width: 8, height: 0.12, depth: 5 }, node.size || {});
          if (node.layout && node.layout.width) nestedSize.width = node.layout.width;
          if (node.layout && node.layout.depth) nestedSize.depth = node.layout.depth;
          const nestedRoot = new THREE.Group();
          nestedRoot.name = 'NestedPanelRef:' + renderId + ' -> ' + targetPanel.id;
          const pos = getNodePosition(node, position, baseY + depth * 0.015);
          nestedRoot.position.set(pos[0], pos[1], pos[2]);
          if (node.transform && node.transform.position) nestedRoot.position.add(new THREE.Vector3(node.transform.position[0], node.transform.position[1], node.transform.position[2]));
          if (node.transform && node.transform.rotation) nestedRoot.rotation.set(node.transform.rotation[0], node.transform.rotation[1], node.transform.rotation[2]);
          if (node.transform && node.transform.scale) nestedRoot.scale.set(node.transform.scale[0], node.transform.scale[1], node.transform.scale[2]);
          parent.add(nestedRoot);

          const nestedStyle = Object.assign({}, targetPanel.style || {}, node.style || {});
          if (targetPanel.type !== 'group') {
            const board = new THREE.Mesh(
              new THREE.BoxGeometry(nestedSize.width, nestedSize.height || 0.08, nestedSize.depth),
              new THREE.MeshStandardMaterial({
                color: nestedStyle.background || 0xf4f7f5,
                roughness: nestedStyle.surface === 'metal' ? 0.35 : 0.78,
                metalness: nestedStyle.surface === 'metal' ? 0.18 : 0.02,
                transparent: Number.isFinite(nestedStyle.opacity),
                opacity: Number.isFinite(nestedStyle.opacity) ? nestedStyle.opacity : 1
              })
            );
            board.position.y = 0;
            board.castShadow = true; board.receiveShadow = true;
            nestedRoot.add(board);
          }
          const refTitle = node.title || targetPanel.title;
          nestedRoot.userData.pick = { type: 'panel-reference', id: renderId, title: refTitle, desc: targetPanel.description || '' };
          const refInfo = { id: renderId, sourceId: node.id, title: refTitle, description: targetPanel.description || '', kind: 'panel-ref', panelId: targetPanel.id, panelTitle: targetPanel.title, chapter: targetPanel.chapter === undefined ? panel.chapter : targetPanel.chapter, instancePath: path };
          metadata.set(renderId, refInfo);
          if (sceneObjects[renderId]) errors.push('Nested panel reference ID collides with an existing scene object: ' + renderId);
          else {
            nestedRoot.updateMatrixWorld(true);
            const center = new THREE.Vector3(); nestedRoot.getWorldPosition(center);
            registerSceneObject(renderId, { group: nestedRoot, center, type: 'ground', panelObject: true, panelReference: true });
            components.push(nestedRoot);
          }
          const nestedPanel = Object.assign({}, targetPanel, {
            chapter: targetPanel.chapter === undefined ? panel.chapter : targetPanel.chapter,
            style: nestedStyle
          });
          const clips = [].concat(node.motion && node.motion.enter || [], node.motion && node.motion.emphasis || [], node.motion && node.motion.exit || []);
          clips.forEach(function (clip) { motion.register(nestedRoot, clip, panel, order, null, null); });
          renderNodes(nestedPanel, nestedRoot, targetPanel.children || [], targetPanel.layout || { mode: 'grid', columns: 2 }, nestedSize, depth + 1, renderId, stack.concat(targetPanel.id));
          order += 1;
          return;
        }

        if (node.kind === 'connector' || node.kind === 'arrow' || node.kind === 'data-stream' || node.kind === 'particle-flow' || node.kind === 'cross-reference') {
          const line = renderConnector({ THREE, node, warnings });
          if (!line) return;
          line.name = 'PanelConnector:' + renderId;
          line.userData.panelObjectId = renderId;
          parent.add(line);
          const clips = [].concat(node.motion && node.motion.enter || [], node.motion && node.motion.emphasis || [], node.motion && node.motion.exit || []);
          clips.forEach(function (clip) {
            const particle = clip.preset === 'particle-flow' ? new THREE.Mesh(
              new THREE.SphereGeometry(0.075, 12, 10),
              new THREE.MeshStandardMaterial({ color: (node.style && node.style.color) || 0x218f80, emissive: (node.style && node.style.color) || 0x218f80, emissiveIntensity: 0.25 })
            ) : null;
            if (particle) { parent.add(particle); particle.visible = false; }
            motion.register(parent, clip, panel, order, line, particle);
          });
          order += 1;
          return;
        }

        const position = positions.get(node.id) || { x: 0, z: 0, width: 2.5, depth: 1.2 };
        const width = node.layout && node.layout.width || position.width;
        const depthSize = node.layout && node.layout.depth || position.depth;
        const group = node.kind === 'group' ? new THREE.Group() : (componentRegistry.get(node.kind) || renderCardComponent)({
          THREE, renderer, node, size: { width, depth: depthSize }, warnings
        });
        const pos = getNodePosition(node, position, baseY + depth * 0.015);
        group.position.set(pos[0], pos[1], pos[2]);
        if (node.transform && node.transform.position) group.position.add(new THREE.Vector3(node.transform.position[0], node.transform.position[1], node.transform.position[2]));
        if (node.transform && node.transform.rotation) group.rotation.set(node.transform.rotation[0], node.transform.rotation[1], node.transform.rotation[2]);
        if (node.transform && node.transform.scale) group.scale.set(node.transform.scale[0], node.transform.scale[1], node.transform.scale[2]);
        group.name = (node.kind === 'group' ? 'PanelComponentGroup:' : 'PanelComponent:') + renderId;
        group.userData.panelObjectId = renderId;
        if (node.kind === 'assembly-part') {
          group.userData.isAssemblyPart = true;
          group.userData.assembledPosition = group.position.clone();
        }
        parent.add(group);

        const title = node.title || (node.content && node.content.title) || node.kind;
        const description = node.description || (node.content && node.content.description) || (node.content && node.content.text) || '';
        const info = { id: renderId, sourceId: node.id, title, description, kind: node.kind, panelId: panel.id, panelTitle: panel.title, chapter: panel.chapter, instancePath: path };
        metadata.set(renderId, info);
        if (sceneObjects[renderId]) {
          errors.push('Component ID collides with an existing scene object: ' + renderId);
        } else {
          group.userData.pick = { type: node.kind === 'group' ? 'panel-component-group' : 'panel-component', id: renderId, title, desc: description };
          if (node.kind !== 'group') {
            group.traverse(function (object) { if (object.isMesh) object.userData.pick = group.userData.pick; });
          }
          group.updateMatrixWorld(true);
          const center = new THREE.Vector3(); group.getWorldPosition(center);
          registerSceneObject(renderId, { group, center, type: 'ground', panelObject: true, componentKind: node.kind });
          components.push(group);
        }

        if (node.kind === 'group') {
          const nestedSize = {
            width: node.layout && node.layout.width || width,
            depth: node.layout && node.layout.depth || depthSize
          };
          renderNodes(panel, group, node.children || [], node.layout || { mode: 'stack', columns: 1 }, nestedSize, depth + 1, renderId, stack);
        }

        const clips = [].concat(
          node.motion && node.motion.enter || [],
          node.motion && node.motion.emphasis || [],
          node.motion && node.motion.exit || [],
          (!node.motion || !node.motion.enter) && panel.motion && panel.motion.enter || []
        );
        clips.forEach(function (clip) { motion.register(group, clip, panel, order, null, null); });
        order += 1;
      });
    }

    const referencedPanelIds = new Set();
    panelList.forEach(function (panel) {
      const refs = [];
      collectNodes(panel.children, refs);
      refs.forEach(function (node) { if (node.kind === 'panel-ref' && node.panelId) referencedPanelIds.add(node.panelId); });
    });
    panelList.forEach(function (panel) {
      if (referencedPanelIds.has(panel.id) && panel.standalone !== true) return;
      const anchor = panel.sceneId && sceneObjects[panel.sceneId];
      if (panel.sceneId && !anchor) { errors.push('Panel anchor sceneId does not exist: ' + panel.id + ' -> ' + panel.sceneId); return; }
      const created = makePanelRoot(panel);
      roots.push(created.root);
      const panelInfo = { id: panel.id, sourceId: panel.id, title: panel.title, description: panel.description || '', kind: 'panel', panelId: panel.id, panelTitle: panel.title, chapter: panel.chapter };
      metadata.set(panel.id, panelInfo);
      if (sceneObjects[panel.id]) {
        errors.push('Panel ID collides with an existing scene object: ' + panel.id);
      } else {
        created.root.userData.pick = { type: 'panel-object', id: panel.id, title: panel.title, desc: panel.description || '' };
        created.root.updateMatrixWorld(true);
        const panelCenter = new THREE.Vector3(); created.root.getWorldPosition(panelCenter);
        registerSceneObject(panel.id, { group: created.root, center: panelCenter, type: 'ground', panelObject: true, panelRoot: true });
      }
      const size = panel.size || { width: 12, height: 0.16, depth: 6 };
      renderNodes(panel, created.root, panel.children || [], panel.layout || { mode: 'grid', columns: 3 }, size, 0, panel.id, [panel.id]);
    });

    if (errors.length) warnings.push.apply(warnings, errors);
    function getObject(id) { return metadata.get(id) || null; }
    function countComponents(nodes) {
      return (nodes || []).reduce(function (total, node) {
        return total + 1 + (node.kind === 'group' ? countComponents(node.children) : 0);
      }, 0);
    }
    function getPanels() {
      return panelList.map(function (panel) {
        return { id: panel.id, title: panel.title, preset: panel.preset, type: panel.type, chapter: panel.chapter,
          componentCount: countComponents(panel.children), sceneId: panel.sceneId || null, embedded: referencedPanelIds.has(panel.id) && panel.standalone !== true };
      });
    }
    function getDiagnostics() {
      return { valid: errors.length === 0, errors: errors.slice(), warnings: warnings.slice(),
        panelCount: roots.length, componentCount: components.length, motionClipCount: motion.getClipCount() };
    }
    function destroy() {
      roots.forEach(function (root) {
        if (root.parent) root.parent.remove(root);
        root.traverse(function (object) {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach(function (material) { if (material.map) material.map.dispose(); material.dispose(); });
          }
        });
      });
    }
    return {
      getObject, getPanels, getDiagnostics, play: motion.play, update: motion.update,
      pause: motion.pause, resume: motion.resume, reset: motion.reset, destroy,
      getComponentKinds: componentRegistry.kinds, registerComponent: componentRegistry.register,
      getPanelPresets: function () { return global.SpatialPanelTemplates ? global.SpatialPanelTemplates.getPresets() : []; }
    };
  }

  global.SpatialPanelEngine = {
    version: '8.5.2',
    validateConfig,
    mount,
    createLayoutEngine,
    createComponentRegistry,
    createPanelFromPreset: function (preset, options) {
      if (!global.SpatialPanelTemplates) throw new Error('panel-template-registry.js is not loaded');
      return global.SpatialPanelTemplates.createPanelFromPreset(preset, options);
    },
    getPanelPresets: function () { return global.SpatialPanelTemplates ? global.SpatialPanelTemplates.getPresets() : []; }
  };
})(window);
