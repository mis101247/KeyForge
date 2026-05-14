import type { Scenario } from '@/lib/types';

export const EASY_SCENARIO: Scenario = {
  id: 'benchmark-easy',
  name: 'Easy Classification',
  domain: 'generic',
  description: 'Identify the requested category.',
  inputs: [
    { key: 'prompt', value: 'Classify apple as fruit or vehicle.', type: 'string' },
    { key: 'choices', value: ['fruit', 'vehicle'], type: 'array' },
  ],
  expected_outputs: [{ key: 'category', value: 'fruit', matcher: 'exact' }],
  difficulty: 'easy',
  tags: ['benchmark', 'easy'],
  created_at: '2026-05-13T00:00:00.000Z',
};

export const MEDIUM_SCENARIO: Scenario = {
  id: 'benchmark-medium',
  name: 'Reasoning Summary',
  domain: 'reasoning',
  description: 'Produce a concise reasoning answer with evidence.',
  inputs: [
    { key: 'question', value: 'Which plan is safer?', type: 'string' },
    { key: 'facts', value: ['A has backups', 'B is faster'], type: 'array' },
    { key: 'constraint', value: 'Prioritize safety', type: 'string' },
  ],
  expected_outputs: [
    { key: 'choice', value: 'A', matcher: 'exact' },
    { key: 'reason', value: 'backups', matcher: 'contains' },
    { key: 'confidence', value: 0.8, matcher: 'range', tolerance: 0.2 },
  ],
  difficulty: 'medium',
  tags: ['benchmark', 'reasoning'],
  created_at: '2026-05-13T00:00:00.000Z',
};

export const HARD_SCENARIO: Scenario = {
  id: 'benchmark-hard',
  name: 'Planning Estimate',
  domain: 'planning',
  description: 'Create a plan with estimate, owner, and ordered steps.',
  inputs: [
    { key: 'goal', value: 'Ship API routes', type: 'string' },
    { key: 'team_size', value: 2, type: 'number' },
    { key: 'deadline_days', value: 5, type: 'number' },
    { key: 'risks', value: ['schema drift', 'test gaps'], type: 'array' },
    { key: 'priority', value: 'high', type: 'string' },
  ],
  expected_outputs: [
    { key: 'duration', value: 5, matcher: 'range', tolerance: 2 },
    { key: 'owner', value: 'owner-[a-z]+', matcher: 'regex' },
    { key: 'first_step', value: 'validate', matcher: 'contains' },
    { key: 'risk', value: 'schema drift', matcher: 'contains' },
    { key: 'priority', value: 'high', matcher: 'exact' },
  ],
  difficulty: 'hard',
  tags: ['benchmark', 'planning'],
  created_at: '2026-05-13T00:00:00.000Z',
};
