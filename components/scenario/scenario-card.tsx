import type { Scenario } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface ScenarioCardProps {
  scenario: Scenario;
}

export function ScenarioCard({ scenario }: ScenarioCardProps) {
  return (
    <Card className="flex h-full flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">{scenario.name}</h2>
        <p className="mt-2 line-clamp-3 text-sm text-slate-600">
          {scenario.description || 'No description provided.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{scenario.domain}</Badge>
        <Badge variant="secondary">{scenario.difficulty}</Badge>
        <Badge>{scenario.expected_outputs.length} checks</Badge>
      </div>
      {scenario.tags.length > 0 ? (
        <p className="text-xs text-slate-500">{scenario.tags.join(', ')}</p>
      ) : null}
      <div className="mt-auto pt-2">
        <Button href={`/scenarios/${scenario.id}`} size="sm" variant="outline">
          View scenario
        </Button>
      </div>
    </Card>
  );
}

