export class PreviewQuality {
  smooth = false;
  private previewStart = 0;
  private previewFrames = 0;
  private reduced = false;
  // 持续低于实时播放目标才缩小内部画布。一次播放只切换一次，防止频繁重建渲染目标。
  update(
    now: number,
    playing: boolean,
    canvas: HTMLCanvasElement,
    engine: { setRenderSize(width: number | null, height?: number): void },
    pixelRatio: number
  ) {
    if (!this.smooth || !playing) {
      if (this.reduced) engine.setRenderSize(null);
      this.reduced = false;
      this.previewStart = this.previewFrames = 0;
      return;
    }
    if (!this.reduced) {
      if (!this.previewStart) this.previewStart = now;
      const elapsed = now - this.previewStart;
      this.previewFrames++;
      if (elapsed < 1250) return;
      this.reduced = (this.previewFrames - 1) * 1000 < 28 * elapsed;
      this.previewStart = now;
      this.previewFrames = 1;
      if (!this.reduced) return;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(pixelRatio, Math.sqrt((960 * 540) / (w * h)));
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) engine.setRenderSize(width, height);
  }
}
