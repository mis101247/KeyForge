import type { Scenario } from '@/lib/types';
import {
  deleteScenario,
  findScenarioById,
  updateScenario,
} from '@/lib/storage/scenarios';
import { badRequest, notFound, ok, serverError } from '@/lib/utils/api-response';

interface RouteContext {
  params: { id: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const scenario = await findScenarioById(context.params.id);
    return scenario ? ok(scenario) : notFound('Scenario not found');
  } catch {
    return serverError();
  }
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  try {
    const scenario = await findScenarioById(context.params.id);
    if (!scenario) {
      return notFound('Scenario not found');
    }
    const body = await request.json();
    if (!isRecord(body)) {
      return badRequest('Request body must be an object');
    }
    return ok(await updateScenario(scenario.id, body as Partial<Scenario>));
  } catch {
    return serverError();
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const scenario = await findScenarioById(context.params.id);
    if (!scenario) {
      return notFound('Scenario not found');
    }
    await deleteScenario(scenario.id);
    return ok({ deleted: true });
  } catch {
    return serverError();
  }
}
