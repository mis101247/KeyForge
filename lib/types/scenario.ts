import type { DomainTag } from './strategy';

export interface ScenarioInput {
  key: string;
  value: unknown;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
}

export interface ScenarioExpectedOutput {
  key: string;
  value: unknown;
  matcher: 'exact' | 'contains' | 'range' | 'regex' | 'custom';
  tolerance?: number;
}

export interface Scenario {
  id: string;
  name: string;
  domain: DomainTag;
  description: string;
  inputs: ScenarioInput[];
  expected_outputs: ScenarioExpectedOutput[];
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  created_at: string;
}
