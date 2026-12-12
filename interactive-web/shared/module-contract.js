/* Courseware Shared · Unified Embedded Real-Instance Module Contract (v2) */
(function (global) {
  'use strict';

  const VALID_KINDS = new Set([
    '3d-panel',
    '2d-canvas',
    '2d-html',
    'native-3d-stage',
    'es-module-3d-bridge',
    'live-2d-canvas-texture'
  ]);

  const registry = new Map();
  const listeners = new Set();

  function validateModuleContract(mod) {
    const errors = [];
    if (!mod || typeof mod !== 'object') return { valid: false, errors: ['Module must be an object'] };
    if (!mod.id || typeof mod.id !== 'string') errors.push('Missing string id');
    const mode = mod.mode || mod.kind;
    if (!VALID_KINDS.has(mode)) {
      errors.push('mode/kind must be one of: ' + Array.from(VALID_KINDS).join(', '));
    }
    if (typeof mod.mount !== 'function') errors.push('Missing mount(ctx) function');
    return { valid: errors.length === 0, errors };
  }

  function register(mod) {
    const check = validateModuleContract(mod);
    if (!check.valid) {
      throw new Error(`Invalid courseware module contract (${mod && mod.id}): ${check.errors.join('; ')}`);
    }
    const normalized = {
      ...mod,
      mode: mod.mode || mod.kind,
      kind: mod.kind || mod.mode,
      dispose: typeof mod.dispose === 'function' ? mod.dispose : () => {}
    };
    registry.set(normalized.id, normalized);
    listeners.forEach(fn => {
      try { fn(normalized); } catch {}
    });
    return normalized;
  }

  function onRegister(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  global.COURSEWARE_MODULES = {
    version: 2,
    validate: validateModuleContract,
    register,
    onRegister,
    get: id => registry.get(id) || null,
    has: id => registry.has(id),
    list: () => Array.from(registry.values())
  };
})(window);
