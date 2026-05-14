'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Experiment, Scenario } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

interface ExperimentLauncherProps {
  strategyId?: string;
}

interface ListResponse<T> {
  data: T[];
}

interface ItemResponse<T> {
  data?: T;
  error?: string;
}

export function ExperimentLauncher({ strategyId = '' }: ExperimentLauncherProps) {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [scenarioId, setScenarioId] = useState('');
  const [maxIterations, setMaxIterations] = useState(5);
  const [timeoutMs, setTimeoutMs] = useState(30000);
  const [seed, setSeed] = useState('');
  const [dryRun, setDryRun] = useState(true);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadScenarios() {
      const response = await fetch('/api/scenarios');
      const body = (await response.json()) as ListResponse<Scenario>;
      if (active) {
        setScenarios(body.data);
        setScenarioId((current) => current || body.data[0]?.id || '');
      }
    }
    loadScenarios().catch(() => {
      if (active) {
        setError('Failed to load scenarios.');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function pollExperiment(id: string) {
    const response = await fetch(`/api/experiments/${id}`);
    const body = (await response.json()) as ItemResponse<Experiment>;
    if (!response.ok || !body.data) {
      throw new Error(body.error ?? 'Failed to load experiment.');
    }
    if (body.data.status === 'completed' || body.data.status === 'failed') {
      router.push(`/experiments/${id}`);
      router.refresh();
      return;
    }
    window.setTimeout(() => {
      pollExperiment(id).catch((pollError: unknown) => {
        setError(pollError instanceof Error ? pollError.message : 'Polling failed.');
        setRunning(false);
      });
    }, 1000);
  }

  async function launch() {
    if (!strategyId) {
      setError('A strategyId query parameter is required.');
      return;
    }
    if (!scenarioId) {
      setError('Choose a scenario before launching.');
      return;
    }
    setRunning(true);
    setError('');
    try {
      const createResponse = await fetch('/api/experiments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          strategy_id: strategyId,
          scenario_id: scenarioId,
          config: {
            max_iterations: maxIterations,
            timeout_ms: timeoutMs,
            seed: seed.trim() ? Number(seed) : undefined,
            dry_run: dryRun,
            verbose_trace: true,
          },
        }),
      });
      const createBody = (await createResponse.json()) as ItemResponse<Experiment>;
      if (!createResponse.ok || !createBody.data) {
        throw new Error(createBody.error ?? 'Failed to create experiment.');
      }
      const runResponse = await fetch(`/api/experiments/${createBody.data.id}/run`, { method: 'POST' });
      if (!runResponse.ok) {
        const runBody = (await runResponse.json()) as ItemResponse<unknown>;
        throw new Error(runBody.error ?? 'Failed to run experiment.');
      }
      await pollExperiment(createBody.data.id);
    } catch (launchError) {
      setError(launchError instanceof Error ? launchError.message : 'Failed to launch experiment.');
      setRunning(false);
    }
  }

  return (
    <Card className="max-w-2xl space-y-5">
      <div>
        <p className="text-sm font-medium text-slate-500">Strategy</p>
        <p className="mt-1 break-all text-sm text-slate-950">{strategyId || 'Missing strategyId'}</p>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        Scenario
        <Select
          disabled={running || scenarios.length === 0}
          onChange={(event) => setScenarioId(event.target.value)}
          value={scenarioId}
        >
          {scenarios.length === 0 ? (
            <option value="">No scenarios available</option>
          ) : (
            scenarios.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>
                {scenario.name}
              </option>
            ))
          )}
        </Select>
      </label>
      {scenarios.length === 0 ? (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">
            Create a benchmark scenario before launching an experiment.
          </p>
          <Button className="mt-3" href="/scenarios/new" size="sm" variant="outline">
            New Scenario
          </Button>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Max iterations
          <Input
            disabled={running}
            max={20}
            min={1}
            onChange={(event) => setMaxIterations(Number(event.target.value))}
            type="number"
            value={maxIterations}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Timeout ms
          <Input
            disabled={running}
            min={1000}
            onChange={(event) => setTimeoutMs(Number(event.target.value))}
            type="number"
            value={timeoutMs}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Seed
          <Input
            disabled={running}
            onChange={(event) => setSeed(event.target.value)}
            placeholder="Optional"
            type="number"
            value={seed}
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          checked={dryRun}
          disabled={running}
          onChange={(event) => setDryRun(event.target.checked)}
          type="checkbox"
        />
        Dry run
      </label>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <Button disabled={running} onClick={launch} type="button">
        {running ? 'Running...' : 'Launch experiment'}
      </Button>
    </Card>
  );
}
