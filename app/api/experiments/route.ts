import type { ExperimentConfig, ExperimentStatus } from '@/lib/types';
import { createExperiment, listExperiments } from '@/lib/storage/experiments';
import { findScenarioById } from '@/lib/storage/scenarios';
import { findStrategyById } from '@/lib/storage/strategies';
import { badRequest, notFound, ok, okList, serverError } from '@/lib/utils/api-response';
import { nowISO } from '@/lib/utils/date';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function defaultConfig(value: unknown): ExperimentConfig {
  const input = isRecord(value) ? value : {};
  return {
    max_iterations: typeof input.max_iterations === 'number' ? input.max_iterations : 5,
    timeout_ms: typeof input.timeout_ms === 'number' ? input.timeout_ms : 30000,
    seed: typeof input.seed === 'number' ? input.seed : undefined,
    dry_run: typeof input.dry_run === 'boolean' ? input.dry_run : true,
    verbose_trace: typeof input.verbose_trace === 'boolean' ? input.verbose_trace : true,
    scenario_overrides: isRecord(input.scenario_overrides) ? input.scenario_overrides : undefined,
  };
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 20);
    const status = url.searchParams.get('status') as ExperimentStatus | null;
    const strategyId = url.searchParams.get('strategy_id');
    const { items, total } = await listExperiments({
      page,
      limit,
      ...(status ? { status } : {}),
      ...(strategyId ? { strategy_id: strategyId } : {}),
    });
    return okList(items, total, page, limit);
  } catch {
    return serverError();
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    if (!isRecord(body) || typeof body.strategy_id !== 'string' || typeof body.scenario_id !== 'string') {
      return badRequest('strategy_id and scenario_id are required', 'VALIDATION_ERROR');
    }
    const [strategy, scenario] = await Promise.all([
      findStrategyById(body.strategy_id),
      findScenarioById(body.scenario_id),
    ]);
    if (!strategy) {
      return notFound('Strategy not found');
    }
    if (!scenario) {
      return notFound('Scenario not found');
    }
    const experiment = await createExperiment({
      strategy_id: body.strategy_id,
      scenario_id: body.scenario_id,
      config: defaultConfig(body.config),
      status: 'pending',
      created_at: nowISO(),
    });
    return ok(experiment, 201);
  } catch {
    return serverError();
  }
}
