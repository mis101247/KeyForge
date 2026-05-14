import { headers } from 'next/headers';
import type { Scenario } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { ScenarioEditor } from '@/components/scenario/scenario-editor';

export const dynamic = 'force-dynamic';

interface ScenarioResponse {
  data?: Scenario;
  error?: string;
}

interface EditScenarioPageProps {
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

export default async function EditScenarioPage({ params }: EditScenarioPageProps) {
  const scenario = await fetchScenario(params.id);

  return (
    <main className="p-6">
      <PageHeader
        description="Update benchmark inputs, expected outputs, and metadata."
        title={`Edit ${scenario.name}`}
      />
      <ScenarioEditor scenario={scenario} />
    </main>
  );
}

