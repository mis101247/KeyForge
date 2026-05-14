import { headers } from 'next/headers';
import type { Strategy } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StrategyCard } from '@/components/strategy/strategy-card';

export const dynamic = 'force-dynamic';

interface StrategiesResponse {
  data: Strategy[];
}

async function fetchStrategies(): Promise<Strategy[]> {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  const response = await fetch(`${protocol}://${host}/api/strategies`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('Failed to load strategies');
  }

  const body = (await response.json()) as StrategiesResponse;
  return body.data;
}

export default async function StrategiesPage() {
  const strategies = await fetchStrategies();

  return (
    <main className="p-6">
      <PageHeader
        actions={<Button href="/strategies/new">New Strategy</Button>}
        description="Browse reusable decision algorithms and inspect their configured AMDDA loop."
        title="Strategies"
      />
      {strategies.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-slate-600">No strategies yet. Create your first strategy.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {strategies.map((strategy) => (
            <StrategyCard key={strategy.id} strategy={strategy} />
          ))}
        </div>
      )}
    </main>
  );
}
