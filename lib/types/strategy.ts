export type DomainTag =
  | 'reasoning'
  | 'planning'
  | 'retrieval'
  | 'coding'
  | 'negotiation'
  | 'classification'
  | 'generic';

export type LoopStepName =
  | 'observe'
  | 'decompose'
  | 'generate'
  | 'score'
  | 'execute'
  | 'evaluate'
  | 'adapt';

export interface LoopStep {
  name: LoopStepName;
  enabled: boolean;
  timeout_ms: number;
  retries: number;
  parameters: Record<string, unknown>;
  conditions?: {
    skip_if?: string;
    repeat_if?: string;
  };
}

export interface StrategyMetadata {
  author: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  source_url?: string;
  license?: string;
}

export interface Strategy {
  id: string;
  name: string;
  version: string;
  domain: DomainTag;
  loop_steps: LoopStep[];
  parameters: Record<string, unknown>;
  metadata: StrategyMetadata;
  is_archived: boolean;
  parent_version_id?: string;
}
