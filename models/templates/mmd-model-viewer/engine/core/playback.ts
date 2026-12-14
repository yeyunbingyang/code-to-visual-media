export const PHYSICS_HZ = 120;
export const tickAt = (seconds: number) => Math.floor(seconds * PHYSICS_HZ + 1e-8);

// 预览只从起播锚点读时间，避免逐帧相加。拖动、改速和等待重演后重新锚定。
export class Playback {
  private anchor?: { now: number; time: number };
  private cursor = 0;
  private rate = 1;
  private running = false;
  loop = true;
  reanchor() {
    this.anchor = undefined;
  }

  get time() {
    return this.cursor;
  }
  set time(value: number) {
    this.cursor = value;
    this.anchor = undefined;
  }
  get playing() {
    return this.running;
  }
  set playing(value: boolean) {
    this.running = value;
    this.anchor = undefined;
  }
  get speed() {
    return this.rate;
  }
  set speed(value: number) {
    this.rate = value;
    this.anchor = undefined;
  }
  advance(now: number, duration: number) {
    if (!this.running || !duration) return false;
    this.anchor ??= { now, time: this.cursor };
    this.cursor = this.anchor.time + (Math.max(0, now - this.anchor.now) * this.rate) / 1000;
    if (this.cursor < duration) return false;
    if (!this.loop) {
      this.playing = false;
      this.cursor = duration;
      return false;
    }
    this.cursor %= duration;
    this.anchor = { now, time: this.cursor };
    return true;
  }
}

// 只保留最后一个完整物理步。中途让出主线程后，可向前续算或从零转向新目标。
export class Replay {
  private tick = -1;
  isShortAdvance(seconds: number) {
    const distance = tickAt(seconds) - this.tick;
    return this.tick >= 0 && distance >= 0 && distance <= PHYSICS_HZ / 10;
  }
  invalidate() {
    this.tick = -1;
  }
  seek(seconds: number, step: (tick: number) => void, deadline = Infinity) {
    const target = tickAt(seconds);
    if (target < this.tick) this.invalidate();
    while (this.tick < target) {
      step(this.tick + 1);
      this.tick++;
      if (this.tick < target && performance.now() >= deadline) return false;
    }
    return true;
  }
}
