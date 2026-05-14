import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Strategy } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { StrategyExportDialog } from '@/components/strategy/strategy-export-dialog';
import { VersionTimeline } from '@/components/versions/version-timeline';

export const dynamic = 'force-dynamic';

interface StrategyResponse {
  data: Strategy;
}

interface VersionsPageProps {
  params: { id: string };
}

function baseUrl(): string {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

async function fetchStrategy(id: string): Promise<Strategy> {
  const response = await fetch(`${baseUrl()}/api/strategies/${id}`, { cache: 'no-store' });
  if (response.status === 404) {
    notFound();
  }
  if (!response.ok) {
    throw new Error('Failed to load strategy');
  }
  const body = (await response.json()) as StrategyResponse;
  return body.data;
}

export default async function StrategyVersionsPage({ params }: VersionsPageProps) {
  const strategy = await fetchStrategy(params.id);

  return (
    <main className="p-6">
      <PageHeader
        actions={(
          <>
            <Button href={`/strategies/${strategy.id}`} variant="outline">
              Back to strategy
            </Button>
            <StrategyExportDialog strategyId={strategy.id} />
          </>
        )}
        description="Inspect saved snapshots and review what changed between strategy versions."
        title={`${strategy.name} Versions`}
      />
      <VersionTimeline strategyId={strategy.id} />
    </main>
  );
}
