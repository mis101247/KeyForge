import type { Strategy } from './strategy';

export interface StrategyDiff {
  added: string[];
  removed: string[];
  changed: Record<string, { from: unknown; to: unknown }>;
  summary: string;
}

export interface StrategyVersion {
  id: string;
  strategy_id: string;
  version: string;
  snapshot: Strategy;
  diff: StrategyDiff | null;
  message: string;
  created_at: string;
  created_by: string;
}
