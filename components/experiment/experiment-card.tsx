import type { Experiment } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ExperimentStatusBadge } from './experiment-status-badge';

interface ExperimentCardProps {
  experiment: Experiment;
  scenarioName?: string;
  strategyName?: string;
}

export function ExperimentCard({ experiment, scenarioName, strategyName }: ExperimentCardProps) {
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-950">
            {strategyName ?? experiment.strategy_id}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Scenario: {scenarioName ?? experiment.scenario_id}
          </p>
        </div>
        <ExperimentStatusBadge status={experiment.status} />
      </div>
      <p className="text-sm text-slate-500">
        Created {new Date(experiment.created_at).toLocaleString()}
      </p>
      <div className="mt-auto">
        <Button href={`/experiments/${experiment.id}`} size="sm" variant="outline">
          View results
        </Button>
      </div>
    </Card>
  );
}
