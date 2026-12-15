// Copyright (C) 2025-2026 AmyangXYZ <amyang.xyz@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// 2026-12-14 从 Reze Design 604f56e 的 lib/scene-history.ts 改造，见同目录来源记录。
// 使用本地工程快照。连续输入可以合并，显式命令使用 jump 单独记录。
import type { Project as SceneSnapshot } from '../engine/core/project.ts';
const MERGE_MS = 600;
const MAX_STEPS = 100;
type HistoryStep = {
  label: string;
  parts: string[];
  before: SceneSnapshot;
  after: SceneSnapshot;
  at: number;
};

function changedParts(a: SceneSnapshot, b: SceneSnapshot) {
  return (Object.keys({ ...a, ...b }) as (keyof SceneSnapshot)[]).filter(
    (key) => a[key] !== b[key] && JSON.stringify(a[key]) !== JSON.stringify(b[key])
  );
}

export class SceneHistory {
  private past: HistoryStep[] = [];
  private future: HistoryStep[] = [];
  private base: SceneSnapshot | null = null;
  private open: { label: string | null; before: SceneSnapshot } | null = null;
  private listeners = new Set<() => void>();

  get baseline(): SceneSnapshot | null {
    return this.base;
  }

  reset(snapshot: SceneSnapshot | null = null): void {
    this.past = [];
    this.future = [];
    this.open = null;
    this.base = snapshot;
    this.emit();
  }

  rebase(snapshot: SceneSnapshot): void {
    this.base = snapshot;
  }

  observe(snapshot: SceneSnapshot, now = Date.now()): HistoryStep | null {
    const prev = this.base;
    this.base = snapshot;
    if (!prev) return null;
    if (this.open) return null;
    const parts = changedParts(prev, snapshot);
    if (parts.length === 0) return null;
    this.future = [];
    const last = this.past[this.past.length - 1];
    if (last && now - last.at < MERGE_MS && sameParts(last.parts, parts)) {
      last.after = snapshot;
      last.at = now;
      this.emit();
      return last;
    }
    const step: HistoryStep = { label: parts.join('、'), parts, before: prev, after: snapshot, at: now };
    this.push(step);
    return step;
  }

  begin(label: string | null = null): void {
    if (this.open || !this.base) return;
    this.open = { label, before: this.base };
  }

  end(): HistoryStep | null {
    const open = this.open;
    this.open = null;
    if (!open || !this.base) return null;
    const parts = changedParts(open.before, this.base);
    if (parts.length === 0) return null;
    this.future = [];
    const step: HistoryStep = {
      label: open.label ?? parts.join('、'),
      parts,
      before: open.before,
      after: this.base,
      at: -Infinity,
    };
    this.push(step);
    return step;
  }

  jump(target: SceneSnapshot, label: string): SceneSnapshot | null {
    if (this.open || !this.base) return null;
    const parts = changedParts(this.base, target);
    if (parts.length === 0) return null;
    this.future = [];
    this.push({ label, parts, before: this.base, after: target, at: -Infinity });
    this.base = target;
    return target;
  }

  get inTransaction(): boolean {
    return this.open !== null;
  }

  peekUndo(): HistoryStep | null {
    return this.past[this.past.length - 1] ?? null;
  }

  peekRedo(): HistoryStep | null {
    return this.future[this.future.length - 1] ?? null;
  }

  undo(): SceneSnapshot | null {
    if (this.open) return null;
    const step = this.past.pop();
    if (!step) return null;
    this.future.push(step);
    this.base = step.before;
    this.emit();
    return step.before;
  }

  redo(): SceneSnapshot | null {
    if (this.open) return null;
    const step = this.future.pop();
    if (!step) return null;
    this.past.push(step);
    this.base = step.after;
    this.emit();
    return step.after;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private push(step: HistoryStep): void {
    this.past.push(step);
    if (this.past.length > MAX_STEPS) this.past.shift();
    this.emit();
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }
}

const sameParts = (a: string[], b: string[]) => a.length === b.length && a.every((p, i) => p === b[i]);
