import type { Strategy } from '@/lib/types';
import { renderJsonBundle } from './templates/json-bundle';
import { renderTypescriptModule } from './templates/typescript-module';

export type ExportFormat = 'typescript' | 'json';

export function strategyToAgentModule(strategy: Strategy, format: ExportFormat): string {
  if (format === 'typescript') {
    return renderTypescriptModule(strategy);
  }
  return renderJsonBundle(strategy);
}
