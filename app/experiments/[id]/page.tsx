import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Experiment, ExperimentResult } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { BenchmarkRadar } from '@/components/results/benchmark-radar';
import { MetricsOverview } from '@/components/results/metrics-overview';
import { QualityScoreChart } from '@/components/results/quality-score-chart';
import { StepTraceTable } from '@/components/results/step-trace-table';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ExperimentStatusBadge } from '@/components/experiment/experiment-status-badge';

export const dynamic = 'force-dynamic';

interface ExperimentResponse {
  data: Experiment;
}

interface ResultsResponse {
  data: ExperimentResult[];
}

interface ExperimentPageProps {
  params: { id: string };
}

function baseUrl(): string {
  const headerList = headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

async function fetchExperiment(id: string): Promise<Experiment> {
  const response = await fetch(`${baseUrl()}/api/experiments/${id}`, { cache: 'no-store' });
  if (response.status === 404) {
    notFound();
  }
  if (!response.ok) {
    throw new Error('Failed to load experiment');
  }
  const body = (await response.json()) as ExperimentResponse;
  return body.data;
}

async function fetchResults(id: string): Promise<ExperimentResult[]> {
  const response = await fetch(`${baseUrl()}/api/experiments/${id}/results`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load results');
  }
  const body = (await response.json()) as ResultsResponse;
  return body.data;
}

export default async function ExperimentDetailPage({ params }: ExperimentPageProps) {
  const [experiment, results] = await Promise.all([
    fetchExperiment(params.id),
    fetchResults(params.id),
  ]);
  const latestResult = results[0];

  return (
    <main className="space-y-6 p-6">
      <PageHeader
        actions={(
          <Button href={`/api/strategies/${experiment.strategy_id}/export?format=json`} variant="outline">
            Export Strategy
          </Button>
        )}
        description={`Strategy ${experiment.strategy_id} against scenario ${experiment.scenario_id}`}
        title="Experiment Results"
      />
      <Card className="flex flex-wrap items-center gap-3">
        <ExperimentStatusBadge status={experiment.status} />
        <p className="text-sm text-slate-600">Created {new Date(experiment.created_at).toLocaleString()}</p>
        {experiment.error ? <p className="text-sm text-red-700">{experiment.error}</p> : null}
      </Card>

      {!latestResult ? (
        <Card className="text-center">
          <p className="text-sm text-slate-600">No results yet</p>
        </Card>
      ) : (
        <>
          <Card className="bg-slate-50">
            <p className="text-sm text-slate-700">
              Simulation results from the deterministic AMDDA experiment runner.
            </p>
          </Card>
          <MetricsOverview metrics={latestResult.metrics} />
          <div className="grid gap-4 xl:grid-cols-2">
            <QualityScoreChart trace={latestResult.trace} />
            <BenchmarkRadar metrics={latestResult.metrics} />
          </div>
          <StepTraceTable trace={latestResult.trace} />
        </>
      )}
    </main>
  );
}
