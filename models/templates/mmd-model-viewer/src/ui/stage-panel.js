import { STAGE_PRESETS } from '../scene/presets.js';

export function createStagePanel(stage) {
  const presetGrid = document.getElementById('stagePresetGrid');
  const themeLabel = document.getElementById('stageThemeLabel');
  const keySlider = document.getElementById('keyLightSlider');
  const keyVal = document.getElementById('keyLightVal');
  const rimSlider = document.getElementById('rimLightSlider');
  const rimVal = document.getElementById('rimLightVal');
  const shadowToggle = document.getElementById('shadowToggle');
  const gridToggle = document.getElementById('gridToggle');
  const resetBtn = document.getElementById('resetStageBtn');
  const utilGridBtn = document.getElementById('utilGridBtn');
  const utilThemeBtn = document.getElementById('utilThemeBtn');

  function syncUI() {
    const { presetId, preset, keyIntensity, rimIntensity, shadowEnabled, gridVisible } = stage.getState();

    for (const btn of presetGrid.querySelectorAll('[data-preset]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.preset === presetId));
    }

    themeLabel.textContent = preset.theme === 'light' ? '亮色主题' : '暗色主题';
    keySlider.value = String(keyIntensity);
    keyVal.textContent = keyIntensity.toFixed(2);
    rimSlider.value = String(rimIntensity);
    rimVal.textContent = rimIntensity.toFixed(2);
    shadowToggle.checked = shadowEnabled;
    gridToggle.checked = gridVisible;
    utilGridBtn.classList.toggle('active', gridVisible);
    utilThemeBtn.classList.toggle('active', preset.theme === 'light');
  }

  function selectPreset(id) {
    stage.applyPreset(id);
    syncUI();
  }

  for (const btn of presetGrid.querySelectorAll('[data-preset]')) {
    btn.addEventListener('click', () => selectPreset(btn.dataset.preset));
  }

  utilThemeBtn.addEventListener('click', () => {
    const { preset } = stage.getState();
    selectPreset(preset.theme === 'dark' ? 'studio-light' : 'studio-dark');
  });

  utilGridBtn.addEventListener('click', () => {
    const { gridVisible } = stage.getState();
    stage.setGridVisible(!gridVisible);
    syncUI();
  });

  keySlider.addEventListener('input', () => {
    const v = Number(keySlider.value);
    stage.setKeyIntensity(v);
    keyVal.textContent = v.toFixed(2);
  });

  rimSlider.addEventListener('input', () => {
    const v = Number(rimSlider.value);
    stage.setRimIntensity(v);
    rimVal.textContent = v.toFixed(2);
  });

  shadowToggle.addEventListener('change', () => {
    stage.setGroundShadow(shadowToggle.checked);
  });

  gridToggle.addEventListener('change', () => {
    stage.setGridVisible(gridToggle.checked);
    syncUI();
  });

  resetBtn.addEventListener('click', () => {
    const { presetId } = stage.getState();
    stage.setGroundShadow(true);
    stage.setGridVisible(false);
    stage.applyPreset(presetId);
    syncUI();
  });

  syncUI();

  return {
    selectPreset,
    syncUI,
    presets: STAGE_PRESETS
  };
}
