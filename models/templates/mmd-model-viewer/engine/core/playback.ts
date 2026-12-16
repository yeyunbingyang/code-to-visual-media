export const PHYSICS_HZ = 120;
export const tickAt = (seconds: number) => Math.floor(seconds * PHYSICS_HZ + 1e-8);

// 预览只从起播锚点读时间，避免逐帧相加。拖动、改速和等待重演后重新锚定。
export class Playback {
  private anchor?: { now: number; time: number };
  private cursor = 0;
  private rate = 1;
  private running = false;
  loop = true;
  onClock?: (event: {
    reason: 'seek' | 'correction' | 'loop';
    prev: number;
    input: number;
    time: number;
    speed: number;
    crossings: number;
  }) => void;
  reanchor() {
    this.anchor = undefined;
  }

  get time() {
    return this.cursor;
  }
  set time(value: number) {
    const prev = this.cursor;
    this.cursor = value;
    this.anchor = undefined;
    this.onClock?.({ reason: 'seek', prev, input: value, time: value, speed: this.rate, crossings: 0 });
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
  advance(now: number, duration: number, audioTime?: number) {
    if (!this.running || !duration) return false;
    const prev = this.cursor;
    if (audioTime !== undefined && Number.isFinite(audioTime)) {
      // 同一段正向播放中，音频采样短暂倒退时保持当前姿态。显式定位仍可回跳。
      this.cursor = Math.max(prev, audioTime);
      this.anchor = { now, time: this.cursor };
      this.onClock?.({
        reason: 'correction',
        prev,
        input: audioTime,
        time: this.cursor,
        speed: this.rate,
        crossings: 0,
      });
    } else {
      this.anchor ??= { now, time: this.cursor };
      this.cursor = this.anchor.time + (Math.max(0, now - this.anchor.now) * this.rate) / 1000;
    }
    if (this.cursor < duration) return false;
    if (!this.loop) {
      this.playing = false;
      this.cursor = duration;
      return false;
    }
    const input = this.cursor;
    this.cursor %= duration;
    this.anchor = { now, time: this.cursor };
    this.onClock?.({
      reason: 'loop',
      prev,
      input,
      time: this.cursor,
      speed: this.rate,
      crossings: Math.floor(input / duration),
    });
    return true;
  }
}

// 只保留最后一个完整物理步。中途让出主线程后，可向前续算或从零转向新目标。
export class Replay {
  private tick = -1;
  onRestart?: (target: number) => void;
  isShortAdvance(seconds: number, followingMedia = false) {
    const distance = tickAt(seconds) - this.tick;
    // 仅连续跟随媒体时允许追算至多 30 步，避免瞬时延迟把音频反复拖回旧位置。
    const limit = followingMedia ? PHYSICS_HZ / 4 : PHYSICS_HZ / 10;
    return this.tick >= 0 && distance >= 0 && distance <= limit;
  }
  invalidate() {
    this.tick = -1;
  }
  seek(seconds: number, step: (tick: number) => void, deadline = Infinity) {
    const target = tickAt(seconds);
    if (target < this.tick) this.invalidate();
    if (this.tick < 0 && target >= 0) this.onRestart?.(target);
    while (this.tick < target) {
      step(this.tick + 1);
      this.tick++;
      if (this.tick < target && performance.now() >= deadline) return false;
    }
    return true;
  }
}
