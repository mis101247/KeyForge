import { PageHeader } from '@/components/layout/page-header';
import { StrategyEditor } from '@/components/strategy/strategy-editor';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';
import { nowISO } from '@/lib/utils/date';

export default function NewStrategyPage() {
  const now = nowISO();

  return (
    <main className="p-6">
      <PageHeader
        description="Create a reusable decision strategy from the baseline AMDDA loop."
        title="New Strategy"
      />
      <StrategyEditor
        strategy={{
          name: 'New Strategy',
          version: '1.0.0',
          domain: 'generic',
          loop_steps: DEFAULT_LOOP_STEPS,
          parameters: DEFAULT_STRATEGY_PARAMETERS,
          metadata: {
            author: 'user',
            description: '',
            tags: [],
            created_at: now,
            updated_at: now,
          },
          is_archived: false,
        }}
      />
    </main>
  );
}
