import { StreamTarget, Muxer } from 'mp4-muxer';
import { dimensions, outputTime, shotAt, videoConfig } from '../core/production';
import type { Controller } from '../core/controller';
import { request } from '../core/controller';
import { decode, rate } from '../audio/analysis';
const blob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(Error('生成 PNG 失败'))), 'image/png')
  );

async function encoder(
  width: number,
  height: number,
  fps: number,
  music: AudioBuffer | undefined,
  signal: AbortSignal,
  job: string
) {
  if (typeof VideoEncoder === 'undefined') throw Error('当前浏览器不支持视频编码，请使用 Chrome');
  const config = videoConfig(width, height, fps);
  if (!(await VideoEncoder.isConfigSupported(config)).supported)
    throw Error('设备不支持此 H.264 规格，请降低画幅或帧率');
  const audioConfig = { codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: 192000 };
  if (
    music &&
    (typeof AudioEncoder === 'undefined' || !(await AudioEncoder.isConfigSupported(audioConfig)).supported)
  )
    throw Error('设备不支持 AAC 音频编码');
  let failure: unknown,
    count = 0,
    bytes = 0,
    pending = Promise.resolve();
  // 编码器的回调不能等待磁盘。按封装器给出的绝对位置串行写入，并让下一帧等待写入完成。
  const target = new StreamTarget({
    chunked: true,
    chunkSize: 2 * 1024 * 1024,
    onData(data, offset) {
      const index = count++;
      bytes = Math.max(bytes, offset + data.length);
      pending = pending
        .then(async () => {
          if (failure || signal.aborted) return;
          await request(
            '/api/output/chunk?id=' + job + '&index=' + index + '&offset=' + offset,
            new Blob([data.slice()])
          );
        })
        .catch((err) => {
          failure = err;
        });
    },
  });
  const mux = new Muxer({
    target,
    video: { codec: 'avc', width, height, frameRate: fps },
    audio: music ? { codec: 'aac', numberOfChannels: 2, sampleRate: rate } : undefined,
    fastStart: false,
    firstTimestampBehavior: 'offset',
  });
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
      await pending;
      while (
        video.encodeQueueSize > (Math.max(width, height) >= 3840 ? 2 : 5) ||
        (audio?.encodeQueueSize ?? 0) > 8
      ) {
        check();
        await new Promise((r) => setTimeout(r, 4));
      }
    },
    async finish() {
      await Promise.all([video.flush(), audio?.flush()]);
      check();
      mux.finalize();
      await pending;
      check();
      return request<{ path: string }>(
        '/api/output/finish?id=' + job + '&count=' + count + '&bytes=' + bytes,
        '{}'
      );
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
  if (Math.max(width, height) > (stage.device?.limits.maxTextureDimension2D ?? 0))
    throw Error('画幅超过当前 GPU 的纹理限制，请降低分辨率');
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
  const canvas = document.createElement('canvas');
  try {
    const task = await request<{ id: string }>(
      '/api/output/start?format=' +
        (kind === 'mp4' ? 'stream' : 'png') +
        '&total=' +
        (kind === 'mp4' ? 1 : count),
      '{}'
    );
    job = task.id;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    if (kind === 'mp4')
      writer = await encoder(
        width,
        height,
        p.fps,
        p.music ? await decode(p.music.path, signal) : undefined,
        signal,
        job
      );
    signal.throwIfAborted();
    e.setGizmoEnabled(false);
    e.setBoneOverlay(null);
    stage.preview(0, false);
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
    if (writer) result = await writer.finish();
    job = '';
    return result.path!;
  } finally {
    writer?.close();
    canvas.width = canvas.height = 1;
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
