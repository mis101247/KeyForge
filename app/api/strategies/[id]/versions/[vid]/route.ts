import {
  findStrategyById,
  findStrategyVersionById,
} from '@/lib/storage/strategies';
import { notFound, ok, serverError } from '@/lib/utils/api-response';

interface RouteContext {
  params: { id: string; vid: string };
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const strategy = await findStrategyById(context.params.id);
    if (!strategy) {
      return notFound('Strategy not found');
    }
    const version = await findStrategyVersionById(context.params.vid);
    if (!version || version.strategy_id !== strategy.id) {
      return notFound('Strategy version not found');
    }
    return ok(version);
  } catch {
    return serverError();
  }
}
