/* Spatial Canvas Engine · Panel Object System · 8 Deterministic Spatial Organization Models */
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
      const x = (idx - (l1.length - 1) / 2) * 11.2;
      out.set(p.id, { position: [x, 0.12, -3.5], scale: 1 });
      const kids = byParent.get(p.id) || [];
      kids.forEach((c, ci) => {
        const cx = x + (ci - (kids.length - 1) / 2) * 5.8;
        out.set(c.id, { position: [cx, 0.12, 4.8], scale: 0.92 });
        const grands = byParent.get(c.id) || [];
        grands.forEach((g, gi) => {
          const gx = cx + (gi - (grands.length - 1) / 2) * 5.2;
          out.set(g.id, { position: [gx, 0.12, 11.4], scale: 0.88 });
        });
      });
    });
    return out;
  }

  if (modelMode === 'mind-map') {
    const center = l1[Math.floor(l1.length / 2)] || l1[0];
    out.set(center.id, { position: [0, 0.36, 0], scale: 1.06 });
    const others = l1.filter(p => p.id !== center.id);
    const angles = [-Math.PI * 0.78, -Math.PI * 0.22, Math.PI * 0.22, Math.PI * 0.78];
    others.forEach((p, idx) => {
      const a = angles[idx] !== undefined ? angles[idx] : (idx / others.length) * Math.PI * 2;
      const rx = 14.5, rz = 9.2;
      out.set(p.id, { position: [Math.cos(a) * rx, 0.18, Math.sin(a) * rz], scale: 0.96 });
    });
    panels.filter(p => p.level === 2).forEach(c => {
      const par = out.get(c.parentId)?.position || [0, 0.12, 0];
      const sibs = byParent.get(c.parentId) || [c];
      const si = sibs.indexOf(c);
      const baseAng = (par[0] === 0 && par[2] === 0) ? Math.PI * 0.5 : Math.atan2(par[2], par[0]);
      const spread = (si - (sibs.length - 1) / 2) * 0.58;
      const r = 8.4;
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
      const spread = (si - (sibs.length - 1) / 2) * 0.52;
      const r = 6.8;
      out.set(g.id, {
        position: [par[0] + Math.cos(baseAng + spread) * r, 0.12, par[2] + Math.sin(baseAng + spread) * r],
        scale: 0.84
      });
    });
    return out;
  }

  if (modelMode === 'tree') {
    const level1 = panels.filter(p => p.level === 1);
    const level2 = panels.filter(p => p.level === 2);
    const level3 = panels.filter(p => p.level >= 3);
    level1.forEach((p, i) => out.set(p.id, { position: [(i - (level1.length - 1) / 2) * 10.6, 0.26, -8.2], scale: 1 }));
    level2.forEach((p, i) => out.set(p.id, { position: [(i - (level2.length - 1) / 2) * 6.5, 0.16, 1.8], scale: 0.9 }));
    level3.forEach((p, i) => out.set(p.id, { position: [(i - (level3.length - 1) / 2) * 7.2, 0.12, 10.6], scale: 0.88 }));
    return out;
  }

  if (modelMode === 'flow') {
    l1.forEach((p, idx) => {
      const x = (idx - (l1.length - 1) / 2) * 11.4;
      out.set(p.id, { position: [x, 0.18, 0], scale: 0.98 });
      const kids = byParent.get(p.id) || [];
      kids.forEach((c, ci) => {
        const lane = ci === 0 ? -7.2 : (ci === 1 ? 7.2 : 0);
        const shiftX = ci === 2 ? 4.8 : 1.6;
        out.set(c.id, { position: [x + shiftX, 0.12, lane], scale: 0.88 });
        const grands = byParent.get(c.id) || [];
        grands.forEach((g, gi) => {
          out.set(g.id, { position: [x + shiftX + 5.6, 0.12, lane + (gi === 0 ? -2.8 : 2.8)], scale: 0.84 });
        });
      });
    });
    return out;
  }

  if (modelMode === 'parallel') {
    l1.forEach((p, row) => {
      const z = (row - (l1.length - 1) / 2) * 6.6;
      const track = [p];
      const kids = byParent.get(p.id) || [];
      kids.forEach(c => {
        track.push(c);
        (byParent.get(c.id) || []).forEach(g => track.push(g));
      });
      track.forEach((item, col) => {
        out.set(item.id, {
          position: [-14 + col * 8.4, item.level === 1 ? 0.22 : 0.12, z],
          scale: item.level === 1 ? 0.92 : 0.84
        });
      });
    });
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
      const x = (idx - (ordered.length - 1) / 2) * 4.6;
      const z = p.level === 1 ? -4.8 : (idx % 2 === 0 ? 4.2 : 10.6);
      out.set(p.id, { position: [x, p.level === 1 ? 0.26 : 0.12, z], scale: p.level === 1 ? 0.92 : 0.82 });
    });
    return out;
  }

  if (modelMode === 'concept-network') {
    // Explicit deterministic cluster coordinates + Y-height layering (never force-directed)
    const anchors = {
      'P01': [-17, 0.55, -7.2], 'P01-A': [-21, 0.15, 2.2], 'P01-B': [-13.5, 0.15, 3.6],
      'P02': [-6.5, 0.72, -5.8], 'P02-A': [-9.2, 0.28, 3.8], 'P02-B': [-2.6, 0.28, 2.8],
      'P02-A-01': [-12.5, 0.12, 11.2], 'P02-A-02': [-5.8, 0.12, 11.4],
      'P03': [4.2, 0.75, -3.5], 'P03-A': [1.5, 0.24, 5.2], 'P03-B': [7.8, 0.24, 4.8], 'P03-C': [4.5, 0.32, 12.2],
      'P04': [15.2, 0.62, -6.2], 'P04-A': [12.8, 0.18, 2.6], 'P04-B': [19.4, 0.18, 3.2],
      'P05': [21.5, 0.52, -1.8], 'P05-A': [22.2, 0.15, 7.6]
    };
    panels.forEach(p => {
      const pos = anchors[p.id] || [p.transform.position.x, p.transform.position.y, p.transform.position.z];
      out.set(p.id, { position: [...pos], scale: p.level === 1 ? 0.96 : 0.88 });
    });
    return out;
  }

  if (modelMode === 'matrix') {
    const cols = 4;
    panels.forEach((p, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      out.set(p.id, {
        position: [(c - 1.5) * 10.6, p.level === 1 ? 0.22 : 0.12, (r - 1.8) * 6.8],
        scale: p.level === 1 ? 0.92 : 0.86
      });
    });
    return out;
  }

  return out;
}

global.PanelLayoutModels = {
  ORGANIZATION_MODELS,
  computeModelLayout
};
})(window);
