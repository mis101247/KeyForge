import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Strategy } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { StrategyEditor } from '@/components/strategy/strategy-editor';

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

export default async function EditStrategyPage({ params }: { params: { id: string } }) {
  const strategy = await fetchStrategy(params.id);

  return (
    <main className="p-6">
      <PageHeader description="Update fields, loop steps, or raw JSON." title="Edit Strategy" />
      <StrategyEditor strategy={strategy} />
    </main>
  );
}
