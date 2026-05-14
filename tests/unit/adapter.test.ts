import { describe, expect, it } from 'vitest';
import type { Strategy } from '@/lib/types';
import { strategyToAgentModule } from '@/lib/agents/adapter';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';

const strategy: Strategy = {
  id: 'strategy-export',
  name: 'Export Strategy',
  version: '1.2.3',
  domain: 'generic',
  loop_steps: DEFAULT_LOOP_STEPS,
  parameters: DEFAULT_STRATEGY_PARAMETERS,
  metadata: {
    author: 'tester',
    description: 'Adapter test',
    tags: ['export'],
    created_at: '2026-05-13T00:00:00.000Z',
    updated_at: '2026-05-13T00:00:00.000Z',
  },
  is_archived: false,
};

describe('strategyToAgentModule', () => {
  it('TypeScript output contains STRATEGY_ID', () => {
    expect(strategyToAgentModule(strategy, 'typescript')).toContain('STRATEGY_ID');
  });

  it('TypeScript output contains execute function', () => {
    expect(strategyToAgentModule(strategy, 'typescript')).toContain('async function execute');
  });

  it('TypeScript output contains the strategy version', () => {
    expect(strategyToAgentModule(strategy, 'typescript')).toContain('1.2.3');
  });

  it('JSON output contains the schema field', () => {
    expect(strategyToAgentModule(strategy, 'json')).toContain('$schema');
  });

  it('JSON output parses with the correct id', () => {
    const parsed = JSON.parse(strategyToAgentModule(strategy, 'json')) as { id: string };
    expect(parsed.id).toBe(strategy.id);
  });
});
