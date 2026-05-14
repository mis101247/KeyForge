import type { EvaluationMetrics } from '@/lib/types';
import { Card } from '@/components/ui/card';

interface MetricsOverviewProps {
  metrics: EvaluationMetrics;
}

const metricItems: Array<{ key: keyof EvaluationMetrics; label: string }> = [
  { key: 'decision_quality_score', label: 'Decision Quality' },
  { key: 'adaptation_rate', label: 'Adaptation Rate' },
  { key: 'step_efficiency', label: 'Step Efficiency' },
  { key: 'benchmark_coverage', label: 'Benchmark Coverage' },
  { key: 'convergence_speed', label: 'Convergence Speed' },
];

function tone(value: number): string {
  if (value > 0.7) {
    return 'border-green-200 bg-green-50 text-green-700';
  }
  if (value >= 0.4) {
    return 'border-yellow-200 bg-yellow-50 text-yellow-700';
  }
  return 'border-red-200 bg-red-50 text-red-700';
}

export function MetricsOverview({ metrics }: MetricsOverviewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {metricItems.map((item) => {
        const value = Number(metrics[item.key]);
        return (
          <Card className={['p-4', tone(value)].join(' ')} key={item.key}>
            <p className="text-sm font-medium">{item.label}</p>
            <p className="mt-3 text-2xl font-semibold">{Math.round(value * 100)}%</p>
          </Card>
        );
      })}
    </div>
  );
}
