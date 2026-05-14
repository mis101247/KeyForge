import type { Strategy } from '@/lib/types';

const STRATEGY_SCHEMA_URL = 'https://agent-strategy-lab/schemas/strategy/v1.json';

export function renderJsonBundle(strategy: Strategy): string {
  return JSON.stringify({ $schema: STRATEGY_SCHEMA_URL, ...strategy }, null, 2);
}
