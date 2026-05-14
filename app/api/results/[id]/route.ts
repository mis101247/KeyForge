import { findResultById } from '@/lib/storage/results';
import { notFound, ok, serverError } from '@/lib/utils/api-response';

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const result = await findResultById(context.params.id);
    return result ? ok(result) : notFound('Result not found');
  } catch {
    return serverError();
  }
}
