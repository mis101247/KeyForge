'use client';

import type { EvaluationMetrics } from '@/lib/types';

interface BenchmarkRadarProps {
  metrics: EvaluationMetrics;
}

export function BenchmarkRadar({ metrics }: BenchmarkRadarProps) {
  return (
    <div className="h-72 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-4 text-lg font-semibold text-slate-950">Benchmark radar</h2>
      <div className="flex h-[85%] items-center justify-center rounded-md bg-slate-50 text-sm text-slate-600">
        Chart loading... {Math.round(metrics.benchmark_coverage * 100)}% coverage
      </div>
    </div>
  );
}
