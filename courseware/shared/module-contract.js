/* Courseware Shared · Lightweight Embedded 3D/2D Module Contract */
(function (global) {
  'use strict';

  const registry = new Map();

  function validateModuleContract(mod) {
    const errors = [];
    if (!mod || typeof mod !== 'object') return { valid: false, errors: ['Module must be an object'] };
    if (!mod.id || typeof mod.id !== 'string') errors.push('Missing string id');
    if (!['3d-panel', '2d-canvas', '2d-html'].includes(mod.kind)) {
      errors.push('kind must be "3d-panel", "2d-canvas", or "2d-html"');
    }
    if (typeof mod.mount !== 'function') errors.push('Missing mount(ctx) function');
    if (typeof mod.dispose !== 'function') errors.push('Missing dispose() function');
    return { valid: errors.length === 0, errors };
  }

  function register(mod) {
    const check = validateModuleContract(mod);
    if (!check.valid) {
      throw new Error(`Invalid courseware module contract (${mod && mod.id}): ${check.errors.join('; ')}`);
    }
    registry.set(mod.id, mod);
    return mod;
  }

  global.COURSEWARE_MODULES = {
    validate: validateModuleContract,
    register,
    get: id => registry.get(id) || null,
    list: () => Array.from(registry.values())
  };
})(window);
