import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { dimensions, outputTime, shotAt } from '../core/production';
import type { Controller } from '../core/controller';
import { request } from '../core/controller';
import { modelUrl } from './stage';

const rate = 48000;
async function decode(path: string, signal: AbortSignal) {
  const res = await fetch(modelUrl(path), { signal });
  if (!res.ok) throw Error('音轨缺失，请重新选择音乐');
  const ctx = new OfflineAudioContext(2, 1, rate);
  return ctx.decodeAudioData(await res.arrayBuffer());
}
const blob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(Error('生成 PNG 失败'))), 'image/png')
  );

async function encoder(
  width: number,
  height: number,
  fps: number,
  music: AudioBuffer | undefined,
  signal: AbortSignal
) {
  if (typeof VideoEncoder === 'undefined') throw Error('当前浏览器不支持视频编码，请使用 Chrome');
  const config: VideoEncoderConfig = {
    codec: 'avc1.64002a',
    width,
    height,
    framerate: fps,
    bitrate: height >= 1080 ? 12000000 : 8000000,
    avc: { format: 'avc' },
  };
  if (!(await VideoEncoder.isConfigSupported(config)).supported)
    throw Error('设备不支持此 H.264 规格，请降低画幅或帧率');
  const audioConfig = { codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: 192000 };
  if (
    music &&
    (typeof AudioEncoder === 'undefined' || !(await AudioEncoder.isConfigSupported(audioConfig)).supported)
  )
    throw Error('设备不支持 AAC 音频编码');
  const target = new ArrayBufferTarget();
  const mux = new Muxer({
    target,
    video: { codec: 'avc', width, height, frameRate: fps },
    audio: music ? { codec: 'aac', numberOfChannels: 2, sampleRate: rate } : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });
  let failure: unknown;
  const check = () => {
    signal.throwIfAborted();
    if (failure) throw failure;
  };
  const error = (e: unknown) => {
    failure = e;
  };
  const video = new VideoEncoder({
    output: (data, meta) => {
      try {
        mux.addVideoChunk(data, meta);
      } catch (e) {
        error(e);
      }
    },
    error,
  });
  const audio = music
    ? new AudioEncoder({
        output: (data, meta) => {
          try {
            mux.addAudioChunk(data, meta);
          } catch (e) {
            error(e);
          }
        },
        error,
      })
    : null;
  const close = () => {
    if (video.state !== 'closed') video.close();
    if (audio && audio.state !== 'closed') audio.close();
  };
  try {
    video.configure(config);
    audio?.configure(audioConfig);
  } catch (e) {
    close();
    throw e;
  }
  return {
    close,
    async add(canvas: HTMLCanvasElement, n: number) {
      check();
      const frame = new VideoFrame(canvas, { ...outputTime(n, fps) });
      try {
        video.encode(frame, { keyFrame: n % (fps * 2) === 0 });
      } finally {
        frame.close();
      }
      if (audio && music) {
        const size = rate / fps,
          start = n * size,
          pcm = new Float32Array(size * 2);
        if (start < music.length)
          for (let channel = 0; channel < 2; channel++)
            music.copyFromChannel(
              pcm.subarray(channel * size, (channel + 1) * size),
              Math.min(channel, music.numberOfChannels - 1),
              start
            );
        const data = new AudioData({
          format: 'f32-planar',
          sampleRate: rate,
          numberOfChannels: 2,
          numberOfFrames: size,
          timestamp: outputTime(n, fps).timestamp,
          data: pcm,
        });
        try {
          audio.encode(data);
        } finally {
          data.close();
        }
      }
      while (video.encodeQueueSize > 5 || (audio?.encodeQueueSize ?? 0) > 8) {
        check();
        await new Promise((r) => setTimeout(r, 4));
      }
    },
    async finish() {
      await Promise.all([video.flush(), audio?.flush()]);
      check();
      mux.finalize();
      return new Blob([target.buffer], { type: 'video/mp4' });
    },
  };
}
export async function exportFilm(
  c: Controller,
  kind: 'mp4' | 'png' | 'still',
  progress: (n: number) => void
) {
  const p = c.film;
  if (!c.canEdit || !Object.keys(p.cameras).length) throw Error('请先采用当前视角并记录机位');
  if (c.missing.size || (!c.stage.items.size && !c.stage.objects.size))
    throw Error('请先补齐场景模型、动作与贴图');
  if (kind === 'mp4' && p.background === 'alpha') throw Error('透明背景请选择 PNG 序列');
  const { width, height, frames } = dimensions(p);
  const count = kind === 'still' ? 1 : frames;
  const stage = c.stage,
    e = stage.engine;
  c.exporting = true;
  c.playing = false;
  c.refreshTime();
  const abort = (c.cancelOutput = new AbortController());
  const signal = abort.signal;
  const still = c.time;
  const editing = document.getElementById('editBones')?.getAttribute('aria-expanded') === 'true';
  let job = '',
    writer: Awaited<ReturnType<typeof encoder>> | undefined;
  const write = async (data: Blob, index: number) => {
    signal.throwIfAborted();
    return request<{ path?: string }>('/api/output/write?id=' + job + '&index=' + index, data);
  };
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    if (kind === 'mp4')
      writer = await encoder(
        width,
        height,
        p.fps,
        p.music ? await decode(p.music.path, signal) : undefined,
        signal
      );
    signal.throwIfAborted();
    const task = await request<{ id: string }>(
      '/api/output/start?format=' + (writer ? 'mp4' : 'png') + '&total=' + (writer ? 1 : count),
      '{}'
    );
    job = task.id;
    e.setGizmoEnabled(false);
    e.setBoneOverlay(null);
    e.setRenderSize(width, height);
    stage.replay.invalidate();
    let result: { path?: string } = {};
    for (let n = 0; n < count; n++) {
      signal.throwIfAborted();
      const time = kind === 'still' ? still : n / p.fps;
      while (!stage.evaluate(time, c.loop, false, performance.now() + 25)) {
        await new Promise((r) => setTimeout(r, 0));
        signal.throwIfAborted();
      }
      stage.studio.evaluate(c.project.light, time, undefined, p.background !== 'studio');
      stage.studio.camera(time, true);
      if (!p.cameras[shotAt(p, time)]) throw Error('缺少切换目标机位');
      e.renderFrame(0);
      if (!c.ready || stage.canvas.width !== width || stage.canvas.height !== height)
        throw Error('渲染设备或画幅异常');
      ctx.clearRect(0, 0, width, height);
      if (p.background === 'studio') ctx.drawImage(stage.background, 0, 0, width, height);
      if (p.background === 'green') {
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(stage.canvas, 0, 0, width, height);
      if (writer) await writer.add(canvas, n);
      else result = await write(await blob(canvas), n);
      if (n % 4 === 0 || n === count - 1) {
        progress((n + 1) / count);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    if (writer) result = await write(await writer.finish(), 0);
    job = '';
    return result.path!;
  } finally {
    writer?.close();
    if (job) await request('/api/output/cancel?id=' + job, '{}').catch(() => {});
    c.cancelOutput = undefined;
    c.exporting = false;
    stage.replay.invalidate();
    if (c.ready) {
      e.setRenderSize(null);
      e.setGizmoEnabled(editing);
      e.setBoneOverlay(editing ? (c.instance?.key ?? null) : null);
      stage.studio.evaluate(c.project.light, c.time, c.lighting);
      stage.studio.camera(c.time, c.monitor);
    }
    c.refreshTime();
  }
}
