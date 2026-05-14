import { headers } from 'next/headers';
import type { Experiment, Scenario, Strategy } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ExperimentCard } from '@/components/experiment/experiment-card';

export const dynamic = 'force-dynamic';

interface ExperimentsResponse {
  data: Experiment[];
}

interface StrategiesResponse {
  data: Strategy[];
}

interface ScenariosResponse {
  data: Scenario[];
}

function baseUrl(): string {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

async function fetchExperiments(): Promise<Experiment[]> {
  const response = await fetch(`${baseUrl()}/api/experiments`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load experiments');
  }
  const body = (await response.json()) as ExperimentsResponse;
  return body.data;
}

async function fetchStrategies(): Promise<Strategy[]> {
  const response = await fetch(`${baseUrl()}/api/strategies`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load strategies');
  }
  const body = (await response.json()) as StrategiesResponse;
  return body.data;
}

async function fetchScenarios(): Promise<Scenario[]> {
  const response = await fetch(`${baseUrl()}/api/scenarios`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load scenarios');
  }
  const body = (await response.json()) as ScenariosResponse;
  return body.data;
}

export default async function ExperimentsPage() {
  const [experiments, strategies, scenarios] = await Promise.all([
    fetchExperiments(),
    fetchStrategies(),
    fetchScenarios(),
  ]);
  const strategyNames = new Map(strategies.map((strategy) => [strategy.id, strategy.name]));
  const scenarioNames = new Map(scenarios.map((scenario) => [scenario.id, scenario.name]));

  return (
    <main className="p-6">
      <PageHeader
        actions={<Button href="/strategies" variant="outline">Choose strategy</Button>}
        description="Review launched strategy simulations and inspect their results."
        title="Experiments"
      />
      {experiments.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-slate-600">No experiments yet. Launch one from a strategy detail page.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {experiments.map((experiment) => (
            <ExperimentCard
              experiment={experiment}
              key={experiment.id}
              scenarioName={scenarioNames.get(experiment.scenario_id)}
              strategyName={strategyNames.get(experiment.strategy_id)}
            />
          ))}
        </div>
      )}
    </main>
  );
}
