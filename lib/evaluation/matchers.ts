import type { ScenarioExpectedOutput } from '@/lib/types';

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function exactMatcher(output: unknown, expected: unknown): number {
  return JSON.stringify(output) === JSON.stringify(expected) ? 1 : 0;
}

export function containsMatcher(output: unknown, expected: unknown): number {
  return String(output).includes(String(expected)) ? 1 : 0;
}

export function rangeMatcher(output: unknown, expected: unknown, tolerance: number): number {
  const actualNumber = Number(output);
  const expectedNumber = Number(expected);
  if (!Number.isFinite(actualNumber) || !Number.isFinite(expectedNumber) || tolerance < 0) {
    return 0;
  }
  const delta = Math.abs(actualNumber - expectedNumber);
  if (delta <= tolerance) {
    return 1;
  }
  if (tolerance === 0) {
    return 0;
  }
  return clamp(1 - (delta - tolerance) / tolerance);
}

export function regexMatcher(output: unknown, pattern: unknown): number {
  try {
    return new RegExp(String(pattern)).test(String(output)) ? 1 : 0;
  } catch {
    return 0;
  }
}

export function applyMatcher(output: unknown, spec: ScenarioExpectedOutput): number {
  if (spec.matcher === 'exact') {
    return exactMatcher(output, spec.value);
  }
  if (spec.matcher === 'contains') {
    return containsMatcher(output, spec.value);
  }
  if (spec.matcher === 'range') {
    return rangeMatcher(output, spec.value, spec.tolerance ?? 0);
  }
  if (spec.matcher === 'regex') {
    return regexMatcher(output, spec.value);
  }
  return 0;
}
