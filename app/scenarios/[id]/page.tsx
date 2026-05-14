import { headers } from 'next/headers';
import type { Scenario } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

interface ScenarioResponse {
  data?: Scenario;
  error?: string;
}

interface ScenarioPageProps {
  params: { id: string };
}

function baseUrl(): string {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

async function fetchScenario(id: string): Promise<Scenario> {
  const response = await fetch(`${baseUrl()}/api/scenarios/${id}`, { cache: 'no-store' });
  const body = (await response.json()) as ScenarioResponse;
  if (!response.ok || !body.data) {
    throw new Error(body.error ?? 'Failed to load scenario');
  }
  return body.data;
}

export default async function ScenarioDetailPage({ params }: ScenarioPageProps) {
  const scenario = await fetchScenario(params.id);

  return (
    <main className="p-6">
      <PageHeader
        actions={
          <div className="flex gap-2">
            <Button href="/experiments" variant="outline">Experiments</Button>
            <Button href={`/scenarios/${scenario.id}/edit`}>Edit Scenario</Button>
          </div>
        }
        description={scenario.description}
        title={scenario.name}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Inputs</h2>
          <pre className="mt-3 overflow-auto rounded-md bg-slate-950 p-4 text-xs text-white">
            {JSON.stringify(scenario.inputs, null, 2)}
          </pre>
          <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Expected outputs
          </h2>
          <pre className="mt-3 overflow-auto rounded-md bg-slate-950 p-4 text-xs text-white">
            {JSON.stringify(scenario.expected_outputs, null, 2)}
          </pre>
        </Card>
        <Card className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-500">Scenario ID</p>
            <p className="mt-1 break-all text-sm text-slate-950">{scenario.id}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{scenario.domain}</Badge>
            <Badge variant="secondary">{scenario.difficulty}</Badge>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Tags</p>
            <p className="mt-1 text-sm text-slate-950">
              {scenario.tags.length > 0 ? scenario.tags.join(', ') : 'No tags'}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Created</p>
            <p className="mt-1 text-sm text-slate-950">{scenario.created_at}</p>
          </div>
        </Card>
      </div>
    </main>
  );
}

