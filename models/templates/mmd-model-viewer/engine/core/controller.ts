import { SceneHistory } from '../../lib/scene-history';
import { Playback } from './playback';
import { defaults, globalLight, type Production, type Rig, type Shot } from './production';
import { Stage, type Instance } from '../renderer/stage';
import {
  cloneActor,
  createActor,
  newProject,
  switchStages,
  type Actor,
  type Asset,
  type Motion,
  type Project,
  type Draft,
  type Cut,
  type Lane,
} from './project';
import { FPS, frameAt, fullCut, lastFrame, record, sequence } from './timeline';
import { signature } from '../renderer/animation';
import { waveform } from '../audio/analysis';
import type { Wave } from '../audio/voice';

export type Row = {
  id: string;
  title: string;
  time: number;
  kind: 'projects' | 'backup' | 'autosave';
  invalid?: boolean;
};
type Saved = { project: Project; revision: string };
export async function request<T>(url: string, body?: BodyInit): Promise<T> {
  const res = await fetch(url, body ? { method: 'POST', body } : { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || '本地服务读取失败');
  return data;
}

export class Controller extends Playback {
  project = newProject();
  selected = '';
  catalog: Asset[] = [];
  portraits = new Map<string, string>();
  motions: Motion[] = [];
  history = new SceneHistory();
  stage!: Stage;
  rows: Row[] = [];
  menu = false;
  panel = 'model';
  openPanel = (panel: string) => {};
  busy = false;
  dirty = false;
  saving = false;
  ready = false;
  note = '';
  error = '';
  revision: string | null = null;
  missing = new Map<string, string>();
  private ticket = 0;
  private session = crypto.randomUUID();
  private timer?: ReturnType<typeof setTimeout>;
  private writing = Promise.resolve();
  change = () => {};
  sync = () => {};
  beforeChange = () => {};
  timeline = false;
  voiceOpen = false;
  wave?: Wave;
  photography = false;
  monitor = false;
  guides = false;
  proposed?: Shot;
  shotName = '全景';
  lighting?: Rig;
  exporting = false;
  cancelOutput?: AbortController;
  get film() {
    return this.project.production ?? defaults;
  }
  configure(patch: Partial<Production>, label = '调整成片设置') {
    this.edit({ production: { ...this.film, ...patch } }, label);
    this.refreshTime();
  }
  recordStudio() {
    if (!this.canEdit) return;
    const patch: Partial<Production> = {};
    if (this.proposed) {
      const name = this.shotName,
        p = this.film,
        old = p.cameras[name];
      const track = p.moves?.[name] ?? (old ? { 0: old } : {});
      patch.cameras = { ...p.cameras, [name]: this.proposed };
      patch.moves = { ...p.moves, [name]: { ...track, [this.frame]: this.proposed } };
    }
    if (this.lighting) patch.lamps = { ...this.film.lamps, [this.frame]: this.lighting };
    this.proposed = undefined;
    this.lighting = undefined;
    if (patch.cameras || patch.lamps) this.configure(patch, '记录机位与灯光');
  }
  seeking = false;
  auto = false;
  lane: Lane = 'keys';
  cut = 0;
  ask?: () => void;
  refreshTime = () => {};
  tick = () => {};
  seek = (frame: number) => {};
  recordCurrent = () => {};
  get frame() {
    return frameAt(this.time);
  }
  get maxFrame() {
    return Math.max(18000, frameAt(this.duration));
  }
  get draft() {
    return this.instance?.animation.draft ?? {};
  }
  get pending() {
    return Boolean(this.proposed || this.lighting || this.draft.keys || this.draft.expressions);
  }
  guard(run: () => void) {
    if (!this.pending) return false;
    this.ask = run;
    this.change();
    return true;
  }
  resolve(decision: 'record' | 'discard' | 'cancel') {
    const next = this.ask;
    this.ask = undefined;
    if (decision !== 'cancel') {
      if (decision === 'record') this.commitDraft();
      else this.discard();
      next?.();
    }
    this.change();
  }
  discard() {
    this.proposed = undefined;
    this.lighting = undefined;
    this.instance?.animation.clearPreview();
    this.stage.replay.invalidate();
    this.sync();
  }
  preview(patch: Draft, finish = true) {
    if (!this.canEdit || !this.instance || this.actor?.locked) return;
    this.playing = false;
    const layer = this.instance.animation;
    if (patch.keys) layer.draft.keys = { ...layer.draft.keys, ...patch.keys };
    if (patch.expressions) layer.draft.expressions = { ...layer.draft.expressions, ...patch.expressions };
    this.lane = patch.keys ? 'keys' : 'expressions';
    this.stage.replay.invalidate();
    if (finish && this.auto) this.commitDraft();
    else this.change();
    this.refreshTime();
  }
  commitDraft() {
    this.recordStudio();
    if (!this.canEdit || !this.actor || this.actor.locked || !this.instance || !this.pending) return;
    const patch = record(this.actor, this.frame, this.draft);
    this.instance.animation.clearPreview();
    this.update(patch, '记录关键帧');
    this.stage.replay.invalidate();
    this.change();
    this.refreshTime();
  }
  get cuts(): Cut[] {
    if (!this.actor?.motion) return [];
    return this.actor.cuts ?? [fullCut(this.actor.motion, frameAt(this.instance?.duration ?? 0))];
  }
  changeCuts(cuts: Cut[], index: number, label: string) {
    if (
      !this.canEdit ||
      !this.actor ||
      this.actor.locked ||
      this.guard(() => this.changeCuts(cuts, index, label))
    )
      return;
    this.playing = false;
    this.cut = Math.max(0, Math.min(index, cuts.length - 1));
    const actors = this.project.actors.map((a) => (a === this.actor ? { ...a, ...sequence(cuts) } : a));
    void this.apply({ ...this.project, actors }, label);
  }
  async append(motion: Motion) {
    if (!this.canEdit || this.actor?.locked || !this.instance || this.guard(() => void this.append(motion)))
      return;
    const i = this.instance;
    const cuts = this.cuts;
    if (cuts.some((c) => !c.frames)) return this.fail('原动作缺失或只有静态帧，请先恢复素材或在动作库中替换');
    this.busy = true;
    this.change();
    try {
      const clip = await this.stage.loadMotion(i, motion);
      if (!clip.frameCount) throw Error('该动作只有静态帧，不能作为有时长的片段');
      if (i !== this.instance) {
        this.busy = false;
        this.change();
        return;
      }
      this.busy = false;
      this.changeCuts([...cuts, { ...fullCut(motion, clip.frameCount), fade: 12 }], cuts.length, '添加片段');
    } catch (err) {
      this.busy = false;
      this.fail(err);
    }
  }
  get actor() {
    return this.project.actors.find((a) => a.id === this.selected);
  }
  get instance() {
    return this.stage?.items.get(this.selected);
  }
  duration = 0;
  get canEdit() {
    return !this.busy && !this.saving && !this.exporting && this.ready;
  }
  fail = (err: unknown) => {
    this.error = err instanceof Error ? err.message : String(err);
    this.change();
  };
  async refresh() {
    this.rows = await request<Row[]>('/api/projects');
    this.change();
  }
  private builtins: Motion[] = [];
  async refreshMaterials() {
    const [items, catalog] = await Promise.all([
      request<{ name: string; kind: string; path: string }[]>('/api/materials'),
      request<Asset[]>('/api/catalog'),
    ]);
    this.catalog = catalog.filter((a) => a.hash);
    this.motions = [
      ...this.builtins,
      ...items.filter((x) => x.kind === 'motion').map((x) => ({ name: x.name, vmd: x.path })),
    ];
    this.sync();
    this.change();
  }
  async boot() {
    const [assets, motions, local] = await Promise.all([
      request<Asset[]>('/api/catalog'),
      request<Motion[]>('/models/motions/catalog.json').catch(() => []),
      request<{ name: string; kind: string; path: string }[]>('/api/materials').catch(() => []),
    ]);
    this.catalog = assets.filter((a) => a.hash);
    this.builtins = motions;
    this.motions = [
      ...motions,
      ...local.filter((x) => x.kind === 'motion').map((x) => ({ name: x.name, vmd: x.path })),
    ];
    this.ready = true;
    await this.refresh();
    const p = newProject(this.catalog[0]);
    await this.apply(p, '', p.actors[0]?.id);
    if (!this.catalog.length) this.fail('模型库为空，请检查 catalog.json 和 PMX 文件');
    if (this.rows.some((r) => r.kind === 'autosave')) {
      this.note = '发现自动恢复记录，可在「更多」中打开副本';
      this.change();
    }
  }

  // 每次替换先在不可见实例完成载入，只有最后一次选择可以提交。
  async apply(
    next: Project,
    label: string,
    selected = this.selected,
    mode: 'edit' | 'open' | 'undo' | 'redo' = 'edit',
    adding?: Set<string>
  ) {
    if (this.saving || this.exporting || !this.ready) return false;
    // 在读取环境贴图与建立撤销基线之前应用，恢复副本和导入包也走这里。
    if (mode === 'open' && next.production) next = { ...next, production: globalLight(next.production) };
    const task = ++this.ticket,
      pending: Instance[] = [];
    const commitMotions: Array<() => void> = [];
    const resolved = new Map<string, Instance>(),
      missing = new Map<string, string>();
    const old = this.project;
    this.busy = true;
    this.error = '';
    this.note = '';
    this.change();
    try {
      try {
        await this.stage.studio.prepareEnvironment(next.production?.hdr);
      } catch (err) {
        if (mode === 'edit' && next.production?.hdr?.path !== this.film.hdr?.path) throw err;
        missing.set('hdr', '环境文件不可用，请在灯光面板重新导入 HDR 或移除');
      }
      const song = next.production?.music?.path;
      let wave = song && mode !== 'open' && song === this.film.music?.path ? this.wave : undefined;
      if (song && !wave) {
        try {
          wave = await waveform(song);
        } catch {
          if (mode === 'edit' && song !== this.film.music?.path) throw Error('无法解码音轨，请检查文件');
          missing.set('music', '音乐文件不可用，请在摄影面板重新选择音乐');
        }
      }
      if (task !== this.ticket) return false;
      const failures = new Map<string, string>();
      for (const a of next.actors) {
        const previous = this.stage.items.get(a.id);
        if (!this.catalog.some((item) => item.hash === a.asset.hash && item.pmx === a.asset.pmx)) {
          if (adding?.has(a.id)) failures.set(a.id, a.name + ' · 模型缺失或已变更');
          else missing.set(a.id, '模型缺失或已变更，请重新关联');
          continue;
        }
        const fresh =
          mode === 'open' ||
          previous?.asset.pmx !== a.asset.pmx ||
          previous.asset.hash !== a.asset.hash ||
          (previous.missingTextures.length > 0 && label === '替换演员' && selected === a.id);
        let item: Instance;
        try {
          item = fresh ? await this.stage.load(a) : previous;
        } catch (err) {
          if (!adding?.has(a.id)) throw err;
          failures.set(a.id, a.name + ' · ' + (err instanceof Error ? err.message : String(err)));
          continue;
        }
        if (fresh) pending.push(item);
        if (item.missingTextures.length)
          missing.set(a.id, '贴图缺失，补齐后重新关联。' + item.missingTextures.join('、'));
        if (task !== this.ticket) return false;
        if (item.motion !== signature(a)) {
          try {
            const clip = await this.stage.prepareMotion(item, a);
            const commit = () => this.stage.commitMotion(item, a, clip);
            if (fresh) commit();
            else commitMotions.push(commit);
          } catch (err) {
            if (mode === 'edit' && !this.missing.has(a.id)) throw err;
            commitMotions.push(() => this.stage.commitMotion(item, a, []));
            missing.set(a.id, '动作缺失，请在「动作」中重新选择');
          }
        }
        if (task !== this.ticket) return false;
        if (fresh && previous && mode === 'edit') {
          const lost = this.stage.missing(item, a);
          if (
            lost.length &&
            !confirm('以下通道在新模型上不可用，原记录将保留。继续替换？\n' + lost.join('、'))
          )
            return false;
        }
        resolved.set(a.id, item);
      }
      if (task !== this.ticket) return false;
      if (adding && failures.size) {
        const reasons = [...failures.values()].join('\n');
        if (failures.size === adding.size) throw Error(reasons);
        if (!confirm(reasons + '\n只加入成功载入的成员？取消将保留原场景。')) return false;
        next = { ...next, actors: next.actors.filter(a => !failures.has(a.id)) };
        selected = next.actors.find(a => adding.has(a.id))!.id;
      }
      const reframe = pending.length > 0 || old.actors.length !== next.actors.length || mode === 'open';
      const objects = new Map<string, Instance>();
      const refs = [
        ...(next.objects ?? []).map((o) => o.attach),
        ...Object.values(next.production?.follow ?? {}),
      ];
      for (const r of refs) {
        if (!r) continue;
        if (!next.actors.some((a) => a.id === r.model)) {
          const names = (next.objects ?? []).filter((o) => o.attach?.model === r.model).map((o) => o.name);
          for (const [name, ref] of Object.entries(next.production?.follow ?? {}))
            if (ref.model === r.model) names.push(name + '机位');
          throw Error('删除前请先解除挂接或跟随 · ' + names.join('、'));
        }
        if (resolved.has(r.model) && !resolved.get(r.model)!.bones.has(r.bone))
          throw Error('演员缺少挂接或跟随骨骼 ' + r.bone);
      }
      for (const o of next.objects ?? []) {
        const previous = this.stage.objects.get(o.id);
        let item = previous;
        if (
          mode === 'open' ||
          !item ||
          item.asset.pmx !== o.asset.pmx ||
          item.asset.hash !== o.asset.hash ||
          item.missingTextures.length
        ) {
          try {
            item = await this.stage.load(createActor(o.asset), o.kind);
            pending.push(item);
          } catch (err) {
            if (mode === 'edit' && !this.missing.has(o.id)) throw err;
            missing.set(o.id, '场景素材缺失，请重新关联');
            continue;
          }
        }
        if (task !== this.ticket) return false;
        if (o.motion || item.motion !== '[]') {
          const actor = { ...createActor(o.asset), motion: o.motion ?? null };
          if (item.motion !== signature(actor)) {
            const clip = await this.stage.prepareMotion(item, actor);
            if (task !== this.ticket) return false;
            commitMotions.push(() => this.stage.commitMotion(item, actor, clip));
          }
        }
        objects.set(o.id, item);
        if (item.missingTextures.length) missing.set(o.id, '缺少贴图 ' + item.missingTextures.join('、'));
      }
      if (task !== this.ticket) return false;
      if (
        reframe ||
        selected !== this.selected ||
        !resolved.has(selected) ||
        next.actors.find((a) => a.id === selected)?.locked
      )
        this.beforeChange();
      for (const commit of commitMotions) commit();
      for (const [id, i] of this.stage.objects) if (objects.get(id) !== i) this.stage.remove(i);
      this.stage.objects = objects;
      for (const [id, i] of this.stage.items) if (resolved.get(id) !== i) this.stage.remove(i);
      this.stage.items = resolved;
      this.stage.replay.invalidate();
      pending.length = 0;
      this.missing = missing;
      this.wave = wave;
      if (missing.has('music')) this.error = missing.get('music')!;
      if (missing.has('hdr')) this.error = missing.get('hdr')!;
      let changed = true;
      if (mode === 'open' || !label) this.history.reset(next);
      else if (mode === 'undo') this.history.undo();
      else if (mode === 'redo') this.history.redo();
      else changed = Boolean(this.history.jump(next, label));
      this.project = next;
      this.lighting = undefined;
      this.proposed = undefined;
      if (mode === 'open' || !Object.keys(this.film.cameras).length) this.monitor = false;
      if (mode === 'open' || selected !== this.selected) this.cut = 0;
      this.selected = next.actors.some((a) => a.id === selected) ? selected : next.actors[0]?.id || '';
      this.present();
      if (reframe) this.stage.camera.frame([...resolved.values()]);
      if (mode === 'open' || !label) {
        this.time = 0;
        this.playing = false;
        this.dirty = false;
      } else if (changed) this.mark();
      if (!this.duration) {
        this.time = 0;
        this.playing = false;
      } else if (this.time > this.duration) this.time = this.duration;
      if (missing.size && mode === 'open') this.openPanel('scene');
      return true;
    } catch (err) {
      if (task === this.ticket) this.fail(err);
      return false;
    } finally {
      for (const item of pending) this.stage.remove(item);
      if (task === this.ticket) {
        this.busy = false;
        this.sync();
        this.change();
      }
    }
  }
  present() {
    this.loop = this.project.loop ?? true;
    this.stage.light(this.project.light, this.project.physics);
    // 仅在工程变化时更新播放范围，避免每次绘制都扫描全部关键帧。
    this.duration = this.project.production ? this.film.seconds : 0;
    this.duration = Math.max(this.duration, this.wave?.duration ?? 0);
    this.stage.studio.install(this.film);
    for (const track of [this.film.switches, this.film.lamps, ...Object.values(this.film.moves ?? {})])
      for (const f in track) this.duration = Math.max(this.duration, +f / FPS);
    for (const a of this.project.actors) {
      this.duration = Math.max(this.duration, lastFrame(a) / FPS);
      const item = this.stage.items.get(a.id);
      if (!item) continue;
      this.stage.place(item, a);
      this.stage.studio.materials(item, a.finishes);
      this.duration = Math.max(this.duration, item.duration);
      item.names.forEach((name, n) => (item.morphTargetInfluences[n] = a.morphs[name] || 0));
    }
    for (const o of this.project.objects ?? []) {
      this.stage.placeObject(o);
      this.duration = Math.max(this.duration, this.stage.objects.get(o.id)?.duration ?? 0);
    }
  }
  mark() {
    this.dirty = true;
    this.note = '';
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.saveDraft(), 700);
    this.change();
  }
  edit(patch: Partial<Project>, label: string) {
    if (!this.canEdit) return;
    const next = { ...this.project, ...patch };
    if (this.history.inTransaction) this.history.observe(next);
    else if (!this.history.jump(next, label)) return;
    this.project = next;
    if (patch.objects || patch.actors) this.stage.replay.invalidate();
    this.present();
    this.mark();
  }
  update(patch: Partial<Actor>, label: string) {
    if (!this.actor || (this.actor.locked && !('locked' in patch))) return;
    this.edit(
      { actors: this.project.actors.map((a) => (a.id === this.selected ? { ...a, ...patch } : a)) },
      label
    );
  }
  async duplicateActor() {
    if (!this.canEdit || !this.actor || this.guard(() => void this.duplicateActor())) return;
    const copy = cloneActor(this.actor, this.project.actors);
    const actors = [...this.project.actors, copy];
    if (await this.apply({ ...this.project, actors }, '复制演员', copy.id)) return copy.id;
  }
  removeActor() {
    const current = this.actor;
    if (!this.canEdit || !current || current.locked || this.guard(() => this.removeActor())) return;
    const actors = this.project.actors.filter((actor) => actor !== current);
    void this.apply({ ...this.project, actors }, '删除演员');
  }
  select(id: string) {
    if (!this.canEdit || this.guard(() => this.select(id))) return;
    this.beforeChange();
    this.selected = id;
    this.cut = 0;
    this.sync();
    this.change();
  }
  async addMembers(assets: Asset[]) {
    if (!this.canEdit || !assets.length || this.guard(() => void this.addMembers(assets))) return false;
    const actors = this.project.actors.slice();
    const adding = new Set<string>();
    for (const asset of assets) {
      const actor = createActor(asset, actors);
      actors.push(actor);
      adding.add(actor.id);
    }
    return this.apply({ ...this.project, actors }, '加入角色包成员', actors[this.project.actors.length].id, 'edit', adding);
  }
  async choose(asset: Asset, add = false) {
    if (this.guard(() => void this.choose(asset, add))) return;
    const a = this.actor;
    if (!a || add) {
      if (!this.canEdit) return;
      const item = createActor(asset, this.project.actors);
      await this.apply({ ...this.project, actors: [...this.project.actors, item] }, '加入场景', item.id);
    } else {
      if (a.locked) return this.fail('请在场景中解锁演员后换角');
      const updated = { ...a, asset, name: a.name === a.asset.character ? asset.character : a.name };
      await this.apply(
        { ...this.project, actors: this.project.actors.map((x) => (x === a ? updated : x)) },
        '替换演员'
      );
    }
    this.change();
  }
  undo(redo = false) {
    if (!this.canEdit || this.guard(() => this.undo(redo))) return;
    const next = redo ? this.history.peekRedo()?.after : this.history.peekUndo()?.before;
    if (next)
      void this.apply(
        { ...next, title: this.project.title, id: this.project.id },
        '历史',
        this.selected,
        redo ? 'redo' : 'undo'
      );
  }
  async motion(m: Motion) {
    if (this.guard(() => void this.motion(m))) return;
    if (!this.actor || this.actor.locked || !this.canEdit) {
      this.sync();
      return;
    }
    if (
      this.actor.cuts?.length &&
      !confirm('将替换当前演员的片段序列。要保留序列，请取消后使用时间轴的「添加片段」。')
    ) {
      this.sync();
      return;
    }
    const actors = this.project.actors.map((a) =>
      a.id === this.selected ? { ...a, motion: m, cuts: undefined } : a
    );
    if (await this.apply({ ...this.project, actors }, '分配动作')) {
      this.cut = 0;
      this.time = 0;
      this.playing = true;
      this.sync();
    }
  }
  private post(project: Project, revision: string | null, draft: boolean) {
    return request<{ revision: string }>(
      '/api/projects',
      JSON.stringify({ project, revision, draft, session: this.session })
    );
  }
  saveDraft() {
    clearTimeout(this.timer);
    if (!this.dirty || this.saving) return this.writing;
    const p = this.project,
      revision = this.revision;
    this.writing = this.writing
      .then(async () => {
        await this.post(p, revision, true);
        if (this.project === p) {
          this.note = '已自动保存恢复副本';
          this.change();
        }
      })
      .catch(this.fail);
    return this.writing;
  }
  async switchStage(target: string | null, select?: (id: string) => void) {
    if (!this.canEdit || this.guard(() => void this.switchStage(target, select))) return;
    const list = this.project.objects ?? [];
    try {
      const objects = switchStages(list, target);
      if (objects.some((o) => o.kind === 'stage' && o.visible && !this.stage.objects.has(o.id)))
        throw Error('舞台缺件，请先重新关联');
      const next = { ...this.project, objects };
      if (this.history.inTransaction || !this.history.jump(next, '切换舞台')) return;
      this.project = next;
      // 只更新显隐，保留播放主时钟、物理缓存和已加载的模型。
      objects.forEach((o, index) => {
        if (o !== list[index]) this.stage.placeObject(o);
      });
      if (target) select?.(target);
      this.mark();
      await this.save(false, true);
    } catch (err) {
      this.fail(err);
    }
  }
  async save(as = false, automatic = false) {
    if (!this.canEdit || this.guard(() => void this.save(as))) return;
    const title = as || (!automatic && !this.revision) ? prompt('工程名称', this.project.title)?.trim() : this.project.title;
    if (!title) return;
    if (title.length > 512) return this.fail('工程名称过长，请缩短名称后重试');
    this.saving = true;
    this.change();
    clearTimeout(this.timer);
    try {
      await this.writing;
      const p = { ...this.project, title, id: as ? crypto.randomUUID() : this.project.id };
      const data = await this.post(p, as ? null : this.revision, false);
      if (as) this.history.reset(p);
      else this.history.rebase(p);
      this.revision = data.revision;
      this.project = p;
      this.dirty = false;
      this.error = '';
      this.note = '已保存「' + title + '」';
      await this.refresh();
    } catch (err) {
      this.fail(err);
      if (this.dirty) this.timer = setTimeout(() => this.saveDraft(), 200);
    } finally {
      this.saving = false;
      this.change();
    }
  }
  async open(row?: Row) {
    if (this.guard(() => void this.open(row))) return;
    if (!this.canEdit || (this.dirty && !confirm('切换工程？当前未正式保存的内容将保留为恢复副本。'))) return;
    try {
      this.saving = true;
      this.change();
      clearTimeout(this.timer);
      await this.writing;
      const data = row ? await request<Saved>('/api/projects?id=' + row.id + '&kind=' + row.kind) : null;
      if (this.dirty) await this.post(this.project, this.revision, true);
      const p = data?.project ?? newProject(this.catalog[0]);
      const copy = row && row.kind !== 'projects';
      if (copy) {
        p.id = crypto.randomUUID();
        p.title = p.title.slice(0, 500) + ' · 恢复副本';
      }
      this.catalog = (await request<Asset[]>('/api/catalog')).filter((a) => a.hash);
      this.saving = false;
      if (await this.apply(p, '', p.actors[0]?.id, 'open')) {
        this.session = crypto.randomUUID();
        this.revision = copy ? null : (data?.revision ?? null);
        this.menu = false;
        if (copy) this.note = '已打开恢复副本，保存后生成独立工程';
      }
    } catch (err) {
      this.fail(err);
      if (this.dirty) this.timer = setTimeout(() => this.saveDraft(), 200);
    } finally {
      this.saving = false;
      this.change();
    }
  }
}
