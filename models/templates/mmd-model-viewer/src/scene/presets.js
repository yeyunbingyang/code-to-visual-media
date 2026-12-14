export const STAGE_PRESETS = {
  'studio-dark': {
    id: 'studio-dark',
    name: '暗夜棚',
    theme: 'dark',
    bgTop: '#232428',
    bgMid: '#1d1e22',
    bgBottom: '#151619',
    fogColor: 0x1a1b1f,
    hemiSky: 0xe6ecf5,
    hemiGround: 0x22242a,
    hemiIntensity: 1.55,
    keyColor: 0xfffdf8,
    keyIntensity: 1.9,
    keyPos: [-10, 24, 24],
    fillColor: 0xa2b6db,
    fillIntensity: 0.72,
    fillPos: [18, 12, 16],
    rimColor: 0xf6dfba,
    rimIntensity: 0.88,
    rimPos: [-14, 18, -22],
    shadowOpacity: 0.36,
    gridCenter: 0x4b4e57,
    gridLines: 0x2c2e35
  },
  'studio-light': {
    id: 'studio-light',
    name: '柔光棚',
    theme: 'light',
    bgTop: '#f6f4ef',
    bgMid: '#ece8e0',
    bgBottom: '#dfd9ce',
    fogColor: 0xe6e1d7,
    hemiSky: 0xffffff,
    hemiGround: 0xd9d0c5,
    hemiIntensity: 1.75,
    keyColor: 0xfffaf2,
    keyIntensity: 1.75,
    keyPos: [-10, 24, 22],
    fillColor: 0xdce8f8,
    fillIntensity: 0.72,
    fillPos: [18, 12, 16],
    rimColor: 0xfff0dc,
    rimIntensity: 0.55,
    rimPos: [-14, 18, -22],
    shadowOpacity: 0.16,
    gridCenter: 0xbeb6aa,
    gridLines: 0xd8d2c7
  },
  'studio-rim': {
    id: 'studio-rim',
    name: '轮廓光',
    theme: 'dark',
    bgTop: '#282429',
    bgMid: '#1b181d',
    bgBottom: '#121014',
    fogColor: 0x171419,
    hemiSky: 0xc9c2d6,
    hemiGround: 0x1e1a21,
    hemiIntensity: 1.1,
    keyColor: 0xfff4e6,
    keyIntensity: 1.15,
    keyPos: [-12, 20, 20],
    fillColor: 0x7e94c4,
    fillIntensity: 0.45,
    fillPos: [20, 10, 14],
    rimColor: 0xffd5a8,
    rimIntensity: 1.75,
    rimPos: [-10, 19, -24],
    shadowOpacity: 0.44,
    gridCenter: 0x544b58,
    gridLines: 0x302b33
  }
};

export function createBackground(top, mid, bottom) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const linear = ctx.createLinearGradient(0, 0, 0, 512);
  linear.addColorStop(0, top);
  linear.addColorStop(0.58, mid);
  linear.addColorStop(1, bottom);
  ctx.fillStyle = linear;
  ctx.fillRect(0, 0, 512, 512);

  const glow = ctx.createRadialGradient(256, 210, 20, 256, 210, 260);
  glow.addColorStop(0, 'rgba(255,255,255,0.08)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  return canvas;
}
