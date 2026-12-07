import * as THREE from 'three';

const AXES = [
  { id: '+x', label: 'X', dir: new THREE.Vector3(1, 0, 0), color: '#e65c5c', positive: true },
  { id: '-x', label: '', dir: new THREE.Vector3(-1, 0, 0), color: '#8c3b3b', positive: false },
  { id: '+y', label: 'Y', dir: new THREE.Vector3(0, 1, 0), color: '#64c27b', positive: true },
  { id: '-y', label: '', dir: new THREE.Vector3(0, -1, 0), color: '#3b7349', positive: false },
  { id: '+z', label: 'Z', dir: new THREE.Vector3(0, 0, 1), color: '#5b9be6', positive: true },
  { id: '-z', label: '', dir: new THREE.Vector3(0, 0, -1), color: '#375c8a', positive: false }
];

export function createAxisGizmo({ canvas, onSelectAxis }) {
  const ctx = canvas.getContext('2d');
  const invQuat = new THREE.Quaternion();
  const vec = new THREE.Vector3();
  let lastPoints = [];

  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((event.clientY - rect.top) / rect.height) * canvas.height;

    let hit = null;
    let bestDist = 24;
    for (const pt of lastPoints) {
      const dist = Math.hypot(px - pt.x, py - pt.y);
      if (dist < bestDist) {
        bestDist = dist;
        hit = pt;
      }
    }
    if (hit) onSelectAxis?.(hit.id);
  });

  function update(camera) {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = w * 0.34;

    ctx.clearRect(0, 0, w, h);
    invQuat.copy(camera.quaternion).invert();

    const projected = AXES.map(axis => {
      vec.copy(axis.dir).applyQuaternion(invQuat);
      return {
        ...axis,
        x: cx + vec.x * radius,
        y: cy - vec.y * radius,
        z: vec.z
      };
    }).sort((a, b) => a.z - b.z);

    lastPoints = projected;

    for (const pt of projected) {
      if (pt.positive) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pt.x, pt.y);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      const r = pt.positive ? 11.5 : 7.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = pt.positive ? pt.color : 'rgba(130, 136, 150, 0.35)';
      ctx.fill();

      if (pt.label) {
        ctx.fillStyle = '#121316';
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.label, pt.x, pt.y + 0.5);
      }
    }
  }

  return { update };
}
