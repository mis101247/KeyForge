'use client';

import type { StepTrace } from '@/lib/types';

interface QualityScoreChartProps {
  trace: StepTrace[];
}

interface QualityPoint {
  iteration: number;
  quality_score: number;
}

function qualityFromOutput(output: unknown): number | null {
  if (
    typeof output === 'object' &&
    output !== null &&
    'quality_score' in output &&
    typeof output.quality_score === 'number'
  ) {
    return output.quality_score;
  }
  return null;
}

export function QualityScoreChart({ trace }: QualityScoreChartProps) {
  const data: QualityPoint[] = trace
    .filter((entry) => entry.step === 'evaluate')
    .map((entry) => ({ iteration: entry.iteration, quality_score: qualityFromOutput(entry.output) ?? 0 }));

  return (
    <div className="h-72 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-4 text-lg font-semibold text-slate-950">Quality score</h2>
      <div className="flex h-[85%] items-center justify-center rounded-md bg-slate-50 text-sm text-slate-600">
        Chart loading... {data.length} evaluate steps
      </div>
    </div>
  );
}
