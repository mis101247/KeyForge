import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Strategy } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

interface StrategyResponse {
  data?: Strategy;
}

async function fetchStrategy(id: string): Promise<Strategy> {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  const response = await fetch(`${protocol}://${host}/api/strategies/${id}`, {
    cache: 'no-store',
  });
  if (response.status === 404) {
    notFound();
  }
  if (!response.ok) {
    throw new Error('Failed to load strategy');
  }
  const body = (await response.json()) as StrategyResponse;
  if (!body.data) {
    notFound();
  }
  return body.data;
}

export default async function StrategyDetailPage({ params }: { params: { id: string } }) {
  const strategy = await fetchStrategy(params.id);
  const enabledSteps = strategy.loop_steps.filter((step) => step.enabled).length;

  return (
    <main className="p-6">
      <PageHeader
        actions={
          <>
            <Button href={`/strategies/${strategy.id}/edit`} variant="outline">
              Edit
            </Button>
            <Button href={`/experiments/new?strategyId=${strategy.id}`}>Run Experiment</Button>
          </>
        }
        description={strategy.metadata.description || 'No description provided.'}
        title={strategy.name}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge>v{strategy.version}</Badge>
            <Badge variant="outline">{strategy.domain}</Badge>
            {strategy.is_archived ? <Badge variant="secondary">Archived</Badge> : null}
          </div>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm font-medium text-slate-500">Steps enabled</dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-950">
                {enabledSteps}/{strategy.loop_steps.length}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-slate-500">Updated</dt>
              <dd className="mt-1 text-sm text-slate-700">{strategy.metadata.updated_at}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-slate-500">Author</dt>
              <dd className="mt-1 text-sm text-slate-700">{strategy.metadata.author}</dd>
            </div>
          </dl>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-950">Strategy actions</h2>
          <div className="mt-4 grid gap-2">
            <Button href={`/strategies/${strategy.id}/versions`} variant="outline">
              View Versions
            </Button>
            <Button href={`/experiments/new?strategyId=${strategy.id}`} variant="outline">
              New Experiment
            </Button>
          </div>
        </Card>
      </div>
    </main>
  );
}
