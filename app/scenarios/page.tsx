import { headers } from 'next/headers';
import type { Scenario } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { ScenarioCard } from '@/components/scenario/scenario-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

interface ScenariosResponse {
  data: Scenario[];
}

function baseUrl(): string {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

async function fetchScenarios(): Promise<Scenario[]> {
  const response = await fetch(`${baseUrl()}/api/scenarios`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load scenarios');
  }
  const body = (await response.json()) as ScenariosResponse;
  return body.data;
}

export default async function ScenariosPage() {
  const scenarios = await fetchScenarios();

  return (
    <main className="p-6">
      <PageHeader
        actions={<Button href="/scenarios/new">New Scenario</Button>}
        description="Define benchmark inputs and expected outputs for strategy experiments."
        title="Scenarios"
      />
      {scenarios.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-slate-600">No scenarios yet. Create one to launch experiments.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {scenarios.map((scenario) => (
            <ScenarioCard key={scenario.id} scenario={scenario} />
          ))}
        </div>
      )}
    </main>
  );
}

