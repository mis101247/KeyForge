import type { LoopStep, Strategy, StrategyDiff } from '@/lib/types';

function same(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function collectChanges(
  path: string,
  from: unknown,
  to: unknown,
  changed: StrategyDiff['changed'],
): void {
  if (same(from, to)) {
    return;
  }
  if (isRecord(from) && isRecord(to)) {
    const keys = Array.from(new Set([...Object.keys(from), ...Object.keys(to)]));
    for (const key of keys) {
      collectChanges(`${path}.${key}`, from[key], to[key], changed);
    }
    return;
  }
  changed[path] = { from, to };
}

function indexSteps(steps: LoopStep[]): Map<string, LoopStep> {
  return new Map(steps.map((step) => [step.name, step]));
}

function diffLoopSteps(oldSteps: LoopStep[], newSteps: LoopStep[], diff: StrategyDiff): void {
  const oldByName = indexSteps(oldSteps);
  const newByName = indexSteps(newSteps);
  const names = Array.from(
    new Set([
      ...oldSteps.map((step) => step.name),
      ...newSteps.map((step) => step.name),
    ]),
  );
  for (const name of names) {
    const oldStep = oldByName.get(name);
    const newStep = newByName.get(name);
    const path = `loop_steps[${name}]`;
    if (!oldStep && newStep) {
      diff.added.push(path);
    } else if (oldStep && !newStep) {
      diff.removed.push(path);
    } else if (oldStep && newStep) {
      collectChanges(path, oldStep, newStep, diff.changed);
    }
  }
}

export function computeDiff(oldStrategy: Strategy, newStrategy: Strategy): StrategyDiff {
  const diff: StrategyDiff = {
    added: [],
    removed: [],
    changed: {},
    summary: 'No changes',
  };
  const oldRecord = oldStrategy as unknown as Record<string, unknown>;
  const newRecord = newStrategy as unknown as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(oldRecord), ...Object.keys(newRecord)]));

  for (const key of keys) {
    if (key === 'loop_steps') {
      diffLoopSteps(oldStrategy.loop_steps, newStrategy.loop_steps, diff);
    } else if (!(key in oldRecord)) {
      diff.added.push(key);
    } else if (!(key in newRecord)) {
      diff.removed.push(key);
    } else if (!same(oldRecord[key], newRecord[key])) {
      diff.changed[key] = { from: oldRecord[key], to: newRecord[key] };
    }
  }

  const changed = Object.keys(diff.changed);
  const parts = [
    diff.added.length ? `Added: ${diff.added.join(', ')}` : '',
    diff.removed.length ? `Removed: ${diff.removed.join(', ')}` : '',
    changed.length ? `Changed: ${changed.join(', ')}` : '',
  ].filter(Boolean);
  diff.summary = parts.join('; ') || 'No changes';
  return diff;
}
