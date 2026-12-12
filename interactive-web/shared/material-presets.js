/* Courseware Shared · Cross-Template Material & Art Direction Presets */
(function (global) {
  'use strict';

  const MATERIAL_PRESETS = {
    'curatorial-paper': {
      id: 'curatorial-paper',
      label: '暖纸博物',
      source: 'interactive-web/shared',
      bgHex: 0xf1ece0,
      groundHex: 0xe6decb,
      paperHex: 0xfbf7ee,
      accentHex: 0x9e2a22,
      secondaryHex: 0x1c6b5a,
      roughness: 0.90,
      metalness: 0.02,
      ambientIntensity: 0.78,
      keyLightHex: 0xfff7e6,
      keyLightIntensity: 1.05
    },
    papercraft: {
      id: 'papercraft',
      label: '卡纸剪纸',
      source: '.agents/skills/lemo-animi/styles/papercraft/STYLE.md',
      bgHex: 0xe8dfd0,
      groundHex: 0xd8cbb4,
      paperHex: 0xfffaf0,
      accentHex: 0xc23c2c,
      secondaryHex: 0x2c6e63,
      roughness: 0.95,
      metalness: 0.0,
      ambientIntensity: 0.72,
      keyLightHex: 0xfff3d8,
      keyLightIntensity: 1.25
    },
    wood: {
      id: 'wood',
      label: '清漆木雕',
      source: '.agents/skills/lemo-animi/styles/wood/STYLE.md',
      bgHex: 0xebe3d4,
      groundHex: 0xc9a97c,
      paperHex: 0xf5ead6,
      accentHex: 0x8c3b20,
      secondaryHex: 0x5c462e,
      roughness: 0.56,
      metalness: 0.06,
      ambientIntensity: 0.68,
      keyLightHex: 0xffefd2,
      keyLightIntensity: 1.18
    },
    clay: {
      id: 'clay',
      label: '油性黏土',
      source: '.agents/skills/lemo-animi/styles/clay/STYLE.md',
      bgHex: 0xefe9dd,
      groundHex: 0xd9cbb5,
      paperHex: 0xfaf2e4,
      accentHex: 0xc84b31,
      secondaryHex: 0x3b7a6c,
      roughness: 0.62,
      metalness: 0.03,
      ambientIntensity: 0.74,
      keyLightHex: 0xfff6e5,
      keyLightIntensity: 1.15
    },
    tin: {
      id: 'tin',
      label: '印花铁皮',
      source: '.agents/skills/lemo-animi/styles/tin/STYLE.md',
      bgHex: 0xe2e6e4,
      groundHex: 0xc5cecb,
      paperHex: 0xf2f4f2,
      accentHex: 0xb33426,
      secondaryHex: 0x28567a,
      roughness: 0.34,
      metalness: 0.42,
      ambientIntensity: 0.66,
      keyLightHex: 0xf7fbff,
      keyLightIntensity: 1.32
    },
    felt: {
      id: 'felt',
      label: '羊毛毡',
      source: '.agents/skills/lemo-animi/styles/felt/STYLE.md',
      bgHex: 0xf2ece3,
      groundHex: 0xe2d7c8,
      paperHex: 0xfcf8f0,
      accentHex: 0xb84a39,
      secondaryHex: 0x4b7766,
      roughness: 0.98,
      metalness: 0.0,
      ambientIntensity: 0.85,
      keyLightHex: 0xfff6e8,
      keyLightIntensity: 0.92
    },
    'vintage-map': {
      id: 'vintage-map',
      label: '复古水粉地图',
      source: 'interactive-web/templates/map-sandbox',
      bgHex: 0x334843,
      groundHex: 0x334843,
      paperHex: 0xe8dec8,
      accentHex: 0x9e2a22,
      secondaryHex: 0x24548f,
      roughness: 0.86,
      metalness: 0.02,
      ambientIntensity: 0.80,
      keyLightHex: 0xfff5de,
      keyLightIntensity: 1.12
    }
  };

  function getMaterialPreset(id) {
    return MATERIAL_PRESETS[id] || MATERIAL_PRESETS['curatorial-paper'];
  }

  function listMaterialPresets(ids) {
    const keys = Array.isArray(ids) && ids.length ? ids : Object.keys(MATERIAL_PRESETS);
    return keys.map(k => MATERIAL_PRESETS[k]).filter(Boolean);
  }

  global.COURSEWARE_MATERIALS = {
    presets: MATERIAL_PRESETS,
    get: getMaterialPreset,
    list: listMaterialPresets
  };
})(window);
