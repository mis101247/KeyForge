import type { Strategy, StrategyDiff } from '@/lib/types';
import { Card } from '@/components/ui/card';

interface DiffViewerProps {
  afterSnapshot?: Strategy;
  beforeSnapshot?: Strategy;
  diff: StrategyDiff | null;
}

function formatJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function DiffViewer({ afterSnapshot, beforeSnapshot, diff }: DiffViewerProps) {
  const changed = diff ? Object.keys(diff.changed) : [];

  if (!afterSnapshot) {
    return (
      <Card>
        <p className="text-sm text-slate-600">Select a version to inspect its diff.</p>
      </Card>
    );
  }

  return (
    <Card className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">Diff</h2>
        <p className="mt-1 text-sm text-slate-600">{diff?.summary ?? 'Initial version'}</p>
      </div>
      {diff ? (
        <div className="grid gap-3 md:grid-cols-3">
          <section className="rounded-md border border-green-200 bg-green-50 p-3">
            <h3 className="text-sm font-semibold text-green-800">Added</h3>
            <p className="mt-2 text-sm text-green-700">{diff.added.join(', ') || 'None'}</p>
          </section>
          <section className="rounded-md border border-red-200 bg-red-50 p-3">
            <h3 className="text-sm font-semibold text-red-800">Removed</h3>
            <p className="mt-2 text-sm text-red-700">{diff.removed.join(', ') || 'None'}</p>
          </section>
          <section className="rounded-md border border-yellow-200 bg-yellow-50 p-3">
            <h3 className="text-sm font-semibold text-yellow-800">Changed</h3>
            <p className="mt-2 text-sm text-yellow-700">{changed.join(', ') || 'None'}</p>
          </section>
        </div>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-2">
        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Before</h3>
          <pre className="max-h-[520px] overflow-auto rounded-md border border-red-200 bg-red-50 p-4 text-xs text-slate-800">
            {beforeSnapshot ? formatJson(beforeSnapshot) : 'No prior snapshot'}
          </pre>
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">After</h3>
          <pre className="max-h-[520px] overflow-auto rounded-md border border-green-200 bg-green-50 p-4 text-xs text-slate-800">
            {formatJson(afterSnapshot)}
          </pre>
        </section>
      </div>
    </Card>
  );
}
