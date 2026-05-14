import type { Strategy, StrategyMetadata } from '@/lib/types';
import {
  archiveStrategy,
  findStrategyById,
  updateStrategy,
} from '@/lib/storage/strategies';
import { validateStrategy } from '@/lib/strategies/validator';
import { badRequest, notFound, ok, serverError } from '@/lib/utils/api-response';
import { nowISO } from '@/lib/utils/date';

interface RouteContext {
  params: { id: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const strategy = await findStrategyById(context.params.id);
    return strategy ? ok(strategy) : notFound('Strategy not found');
  } catch {
    return serverError();
  }
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  try {
    const existing = await findStrategyById(context.params.id);
    if (!existing) {
      return notFound('Strategy not found');
    }
    const body = await request.json();
    if (!isRecord(body)) {
      return badRequest('Request body must be an object');
    }
    const metadataPatch = isRecord(body.metadata) ? body.metadata : {};
    const merged: Strategy = {
      ...existing,
      ...body,
      id: existing.id,
      metadata: {
        ...existing.metadata,
        ...metadataPatch,
        updated_at: nowISO(),
      } as StrategyMetadata,
    };
    const validation = validateStrategy(merged);
    if (!validation.valid) {
      return badRequest(
        validation.errors.map((error) => `${error.path}: ${error.message}`).join('; '),
        'VALIDATION_ERROR',
      );
    }
    const updated = await updateStrategy(existing.id, merged);
    return ok(updated);
  } catch {
    return serverError();
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const existing = await findStrategyById(context.params.id);
    if (!existing) {
      return notFound('Strategy not found');
    }
    return ok(await archiveStrategy(existing.id));
  } catch {
    return serverError();
  }
}
