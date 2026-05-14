'use client';

import { useEffect, useState } from 'react';
import type { StrategyVersion } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { DiffViewer } from './diff-viewer';

interface VersionTimelineProps {
  strategyId: string;
}

interface VersionsResponse {
  data: StrategyVersion[];
  error?: string;
}

export function VersionTimeline({ strategyId }: VersionTimelineProps) {
  const [versions, setVersions] = useState<StrategyVersion[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadVersions() {
      const response = await fetch(`/api/strategies/${strategyId}/versions`);
      const body = (await response.json()) as VersionsResponse;
      if (!response.ok) {
        throw new Error(body.error ?? 'Failed to load versions.');
      }
      if (active) {
        setVersions(body.data);
        setSelectedId(body.data[0]?.id ?? '');
      }
    }
    loadVersions().catch((loadError: unknown) => {
      if (active) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load versions.');
      }
    });
    return () => {
      active = false;
    };
  }, [strategyId]);

  const selected = versions.find((version) => version.id === selectedId) ?? versions[0];
  const selectedIndex = selected ? versions.findIndex((version) => version.id === selected.id) : -1;
  const beforeSnapshot = selectedIndex >= 0 ? versions[selectedIndex + 1]?.snapshot : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-950">Timeline</h2>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        {versions.length === 0 && !error ? (
          <p className="text-sm text-slate-600">No versions yet.</p>
        ) : (
          <div className="space-y-2">
            {versions.map((version) => (
              <button
                className={[
                  'block w-full rounded-md border p-3 text-left transition-colors',
                  selected?.id === version.id
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                ].join(' ')}
                key={version.id}
                onClick={() => setSelectedId(version.id)}
                type="button"
              >
                <span className="block text-sm font-semibold">v{version.version}</span>
                <span className="mt-1 block text-sm">{version.message}</span>
                <span className="mt-2 block text-xs opacity-80">
                  {new Date(version.created_at).toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
      <DiffViewer
        afterSnapshot={selected?.snapshot}
        beforeSnapshot={beforeSnapshot}
        diff={selected?.diff ?? null}
      />
    </div>
  );
}
