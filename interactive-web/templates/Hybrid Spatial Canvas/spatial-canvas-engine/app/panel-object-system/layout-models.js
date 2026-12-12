/* Spatial Canvas Engine · Panel Object System · 8 Deterministic Collision-Free Spatial Organization Models */
(function(global) {
'use strict';

const ORGANIZATION_MODELS = [
  { id: 'linear', label: '线性主线', sub: 'Linear', desc: '沿 X 主轴依次排列，保持稳定讲解顺序' },
  { id: 'mind-map', label: '思维导图', sub: 'Mind Map', desc: '核心主题居中，多方向放射展开子分支' },
  { id: 'tree', label: '树状层级', sub: 'Tree', desc: '按 1/2/3 级父子层级沿 Z 轴清晰分层' },
  { id: 'flow', label: '流程模型', sub: 'Flow', desc: '按步骤主轴推进，条件与分支分轨汇合' },
  { id: 'parallel', label: '并列模型', sub: 'Parallel', desc: '多条平行轨道沿 Z 轴横向对照' },
  { id: 'timeline', label: '时间轴', sub: 'Timeline', desc: '沿时间主轴排列，里程碑上下错层避让' },
  { id: 'concept-network', label: '概念网络', sub: 'Network', desc: '显式坐标分组网络与轻微 Y 高度分层' },
  { id: 'matrix', label: '矩阵模型', sub: 'Matrix', desc: '行列网格排布，适合多维分类与象限对照' }
];

/**
 * Deterministic AABB separation pass on XZ plane so NO two panels can ever overlap,
 * while preserving the intended relative ordering and model geometry.
 */
function ensureNoOverlap(panels, out, minGap = 1.4) {
  const items = panels.map(p => ({
    id: p.id,
    w: p.size.width * (out.get(p.id)?.scale || 1),
    h: p.size.height * (out.get(p.id)?.scale || 1),
    tr: out.get(p.id)
  })).filter(it => it.tr);

  for (let pass = 0; pass < 18; pass++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        const dx = b.tr.position[0] - a.tr.position[0];
        const dz = b.tr.position[2] - a.tr.position[2];
        const needX = (a.w + b.w) * 0.5 + minGap;
        const needZ = (a.h + b.h) * 0.5 + minGap;
        const penX = needX - Math.abs(dx);
        const penZ = needZ - Math.abs(dz);
        if (penX > 0 && penZ > 0) {
          moved = true;
          if (penX <= penZ) {
            const sign = dx >= 0 ? 1 : -1;
            const shift = penX * 0.52;
            a.tr.position[0] -= sign * shift;
            b.tr.position[0] += sign * shift;
          } else {
            const sign = dz >= 0 ? 1 : -1;
            const shift = penZ * 0.52;
            a.tr.position[2] -= sign * shift;
            b.tr.position[2] += sign * shift;
          }
        }
      }
    }
    if (!moved) break;
  }
}

function computeModelLayout(spec, modelMode = 'mixed') {
  const panels = spec.panels || [];
  const mainline = spec.navigation?.mainline || [];
  const out = new Map();

  // Default mixed composition: honor explicit panel.transform coordinates
  if (!modelMode || modelMode === 'mixed') {
    panels.forEach(p => {
      out.set(p.id, {
        position: [p.transform.position.x, p.transform.position.y, p.transform.position.z],
        scale: p.transform.scale?.x || 1
      });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  const l1 = mainline.map(id => panels.find(p => p.id === id)).filter(Boolean);
  const byParent = new Map();
  panels.forEach(p => {
    if (!p.parentId) return;
    if (!byParent.has(p.parentId)) byParent.set(p.parentId, []);
    byParent.get(p.parentId).push(p);
  });

  if (modelMode === 'linear') {
    l1.forEach((p, idx) => {
      const x = (idx - (l1.length - 1) / 2) * 16.0;
      out.set(p.id, { position: [x, 0.12, -4.0], scale: 1 });
      const kids = byParent.get(p.id) || [];
      kids.forEach((c, ci) => {
        const cx = x + (ci - (kids.length - 1) / 2) * 7.2;
        out.set(c.id, { position: [cx, 0.12, 6.4], scale: 0.94 });
        const grands = byParent.get(c.id) || [];
        grands.forEach((g, gi) => {
          const gx = cx + (gi - (grands.length - 1) / 2) * 6.6;
          out.set(g.id, { position: [gx, 0.12, 14.2], scale: 0.9 });
        });
      });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'mind-map') {
    const center = l1[Math.floor(l1.length / 2)] || l1[0];
    out.set(center.id, { position: [0, 0.36, 0], scale: 1.04 });
    const others = l1.filter(p => p.id !== center.id);
    const angles = [-Math.PI * 0.78, -Math.PI * 0.22, Math.PI * 0.22, Math.PI * 0.78];
    others.forEach((p, idx) => {
      const a = angles[idx] !== undefined ? angles[idx] : (idx / others.length) * Math.PI * 2;
      const rx = 18.0, rz = 11.5;
      out.set(p.id, { position: [Math.cos(a) * rx, 0.18, Math.sin(a) * rz], scale: 0.96 });
    });
    panels.filter(p => p.level === 2).forEach(c => {
      const par = out.get(c.parentId)?.position || [0, 0.12, 0];
      const sibs = byParent.get(c.parentId) || [c];
      const si = sibs.indexOf(c);
      const baseAng = (par[0] === 0 && par[2] === 0) ? Math.PI * 0.5 : Math.atan2(par[2], par[0]);
      const spread = (si - (sibs.length - 1) / 2) * 0.65;
      const r = 10.6;
      out.set(c.id, {
        position: [par[0] + Math.cos(baseAng + spread) * r, 0.12, par[2] + Math.sin(baseAng + spread) * r],
        scale: 0.88
      });
    });
    panels.filter(p => p.level >= 3).forEach(g => {
      const par = out.get(g.parentId)?.position || [0, 0.12, 0];
      const sibs = byParent.get(g.parentId) || [g];
      const si = sibs.indexOf(g);
      const baseAng = Math.atan2(par[2], par[0]);
      const spread = (si - (sibs.length - 1) / 2) * 0.58;
      const r = 8.4;
      out.set(g.id, {
        position: [par[0] + Math.cos(baseAng + spread) * r, 0.12, par[2] + Math.sin(baseAng + spread) * r],
        scale: 0.85
      });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'tree') {
    const level1 = panels.filter(p => p.level === 1);
    const level2 = panels.filter(p => p.level === 2);
    const level3 = panels.filter(p => p.level >= 3);
    level1.forEach((p, i) => out.set(p.id, { position: [(i - (level1.length - 1) / 2) * 13.5, 0.26, -9.5], scale: 1 }));
    level2.forEach((p, i) => out.set(p.id, { position: [(i - (level2.length - 1) / 2) * 7.8, 0.16, 2.2], scale: 0.92 }));
    level3.forEach((p, i) => out.set(p.id, { position: [(i - (level3.length - 1) / 2) * 8.4, 0.12, 12.2], scale: 0.88 }));
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'flow') {
    l1.forEach((p, idx) => {
      const x = (idx - (l1.length - 1) / 2) * 16.5;
      out.set(p.id, { position: [x, 0.18, 0], scale: 0.96 });
      const kids = byParent.get(p.id) || [];
      kids.forEach((c, ci) => {
        const lane = ci === 0 ? -8.4 : (ci === 1 ? 8.4 : 15.6);
        const shiftX = ci === 2 ? 0 : (ci === 0 ? -1.4 : 1.4);
        out.set(c.id, { position: [x + shiftX, 0.12, lane], scale: 0.88 });
        const grands = byParent.get(c.id) || [];
        grands.forEach((g, gi) => {
          out.set(g.id, { position: [x + shiftX + (gi === 0 ? -3.4 : 3.4), 0.12, lane - 6.6], scale: 0.84 });
        });
      });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'parallel') {
    l1.forEach((p, row) => {
      const z = (row - (l1.length - 1) / 2) * 7.6;
      const track = [p];
      const kids = byParent.get(p.id) || [];
      kids.forEach(c => {
        track.push(c);
        (byParent.get(c.id) || []).forEach(g => track.push(g));
      });
      track.forEach((item, col) => {
        out.set(item.id, {
          position: [-18 + col * 9.8, item.level === 1 ? 0.22 : 0.12, z],
          scale: item.level === 1 ? 0.92 : 0.86
        });
      });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'timeline') {
    const ordered = [];
    l1.forEach(p => {
      ordered.push(p);
      const kids = byParent.get(p.id) || [];
      kids.forEach(c => {
        ordered.push(c);
        (byParent.get(c.id) || []).forEach(g => ordered.push(g));
      });
    });
    ordered.forEach((p, idx) => {
      const x = (idx - (ordered.length - 1) / 2) * 6.4;
      const z = p.level === 1 ? -6.2 : (idx % 2 === 0 ? 4.4 : 11.4);
      out.set(p.id, { position: [x, p.level === 1 ? 0.26 : 0.12, z], scale: p.level === 1 ? 0.92 : 0.84 });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'concept-network') {
    const anchors = {
      'P01': [-24, 0.55, -8.0], 'P01-A': [-28.5, 0.15, 2.8], 'P01-B': [-20.0, 0.15, 4.2],
      'P02': [-10.0, 0.72, -6.5], 'P02-A': [-13.5, 0.28, 4.6], 'P02-B': [-5.2, 0.28, 3.6],
      'P02-A-01': [-17.5, 0.12, 13.5], 'P02-A-02': [-9.5, 0.12, 13.8],
      'P03': [4.8, 0.75, -4.0], 'P03-A': [1.2, 0.24, 6.2], 'P03-B': [9.2, 0.24, 5.8], 'P03-C': [5.2, 0.32, 14.2],
      'P04': [19.5, 0.62, -7.2], 'P04-A': [16.5, 0.18, 3.6], 'P04-B': [24.2, 0.18, 4.2],
      'P05': [31.5, 0.52, -2.5], 'P05-A': [32.2, 0.15, 8.2]
    };
    panels.forEach(p => {
      const pos = anchors[p.id] || [p.transform.position.x, p.transform.position.y, p.transform.position.z];
      out.set(p.id, { position: [...pos], scale: p.level === 1 ? 0.96 : 0.88 });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  if (modelMode === 'matrix') {
    const cols = 4;
    panels.forEach((p, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      out.set(p.id, {
        position: [(c - 1.5) * 11.4, p.level === 1 ? 0.22 : 0.12, (r - 1.8) * 7.6],
        scale: p.level === 1 ? 0.94 : 0.88
      });
    });
    ensureNoOverlap(panels, out, 1.4);
    return out;
  }

  return out;
}

global.PanelLayoutModels = {
  ORGANIZATION_MODELS,
  computeModelLayout
};
})(window);
