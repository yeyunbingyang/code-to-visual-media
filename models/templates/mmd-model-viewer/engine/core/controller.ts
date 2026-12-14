import { SceneHistory } from '../../lib/scene-history';
import { Playback } from './playback';
import { Stage, type Instance } from '../renderer/stage';
import { createActor, newProject, type Actor, type Asset, type Motion, type Project } from './project';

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
  get actor() {
    return this.project.actors.find((a) => a.id === this.selected);
  }
  get instance() {
    return this.stage?.items.get(this.selected);
  }
  get duration() {
    return Math.max(0, ...Array.from(this.stage.items.values(), (i) => i.duration));
  }
  get canEdit() {
    return !this.busy && !this.saving && this.ready;
  }
  fail = (err: unknown) => {
    this.error = err instanceof Error ? err.message : String(err);
    this.change();
  };
  async refresh() {
    this.rows = await request<Row[]>('/api/projects');
    this.change();
  }
  async boot() {
    const [assets, motions] = await Promise.all([
      request<Asset[]>('/api/catalog'),
      request<Motion[]>('/models/motions/catalog.json').catch(() => []),
    ]);
    this.catalog = assets.filter((a) => a.hash);
    this.motions = motions;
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
    mode: 'edit' | 'open' | 'undo' | 'redo' = 'edit'
  ) {
    if (this.saving || !this.ready) return false;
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
      for (const a of next.actors) {
        const previous = this.stage.items.get(a.id);
        if (!this.catalog.some((item) => item.hash === a.asset.hash && item.pmx === a.asset.pmx)) {
          missing.set(a.id, '模型缺失或已变更，请重新关联');
          continue;
        }
        const fresh =
          mode === 'open' ||
          previous?.asset.pmx !== a.asset.pmx ||
          previous.asset.hash !== a.asset.hash ||
          (previous.missingTextures.length > 0 && label === '替换演员' && selected === a.id);
        const item = fresh ? await this.stage.load(a) : previous;
        if (fresh) pending.push(item);
        if (item.missingTextures.length)
          missing.set(a.id, '贴图缺失，补齐后重新关联。' + item.missingTextures.join('、'));
        if (task !== this.ticket) return false;
        if (item.motion !== (a.motion?.vmd ?? '')) {
          try {
            const clip = await this.stage.prepareMotion(item, a);
            const commit = () => this.stage.commitMotion(item, a.motion?.vmd ?? '', clip);
            if (fresh) commit();
            else commitMotions.push(commit);
          } catch (err) {
            if (mode === 'edit' && !this.missing.has(a.id)) throw err;
            commitMotions.push(() => this.stage.commitMotion(item, '', null));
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
      const reframe = pending.length > 0 || old.actors.length !== next.actors.length || mode === 'open';
      this.beforeChange();
      for (const commit of commitMotions) commit();
      for (const [id, i] of this.stage.items) if (resolved.get(id) !== i) this.stage.remove(i);
      this.stage.items = resolved;
      this.stage.replay.invalidate();
      pending.length = 0;
      this.missing = missing;
      let changed = true;
      if (mode === 'open' || !label) this.history.reset(next);
      else if (mode === 'undo') this.history.undo();
      else if (mode === 'redo') this.history.redo();
      else changed = Boolean(this.history.jump(next, label));
      this.project = next;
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
    this.stage.light(this.project.light, this.project.physics);
    for (const a of this.project.actors) {
      const item = this.stage.items.get(a.id);
      if (!item) continue;
      this.stage.place(item, a);
      item.names.forEach((name, n) => (item.morphTargetInfluences[n] = a.morphs[name] || 0));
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
  select(id: string) {
    if (!this.canEdit) return;
    this.beforeChange();
    this.selected = id;
    this.sync();
    this.change();
  }
  async choose(asset: Asset, add = false) {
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
    if (!this.canEdit) return;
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
    if (!this.actor || this.actor.locked || !this.canEdit) {
      this.sync();
      return;
    }
    const actors = this.project.actors.map((a) => (a.id === this.selected ? { ...a, motion: m } : a));
    if (await this.apply({ ...this.project, actors }, '分配动作')) {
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
  async save(as = false) {
    if (!this.canEdit) return;
    const title = as || !this.revision ? prompt('工程名称', this.project.title)?.trim() : this.project.title;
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
