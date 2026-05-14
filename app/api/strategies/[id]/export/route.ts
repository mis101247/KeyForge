import { strategyToAgentModule, type ExportFormat } from '@/lib/agents/adapter';
import { findStrategyById } from '@/lib/storage/strategies';
import { badRequest, notFound, serverError } from '@/lib/utils/api-response';

interface RouteContext {
  params: { id: string };
}

function parseFormat(value: string | null): ExportFormat | null {
  if (value === null || value === 'json') {
    return 'json';
  }
  if (value === 'typescript') {
    return 'typescript';
  }
  return null;
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  try {
    const strategy = await findStrategyById(context.params.id);
    if (!strategy) {
      return notFound('Strategy not found');
    }
    const format = parseFormat(new URL(request.url).searchParams.get('format'));
    if (!format) {
      return badRequest('Unsupported export format', 'VALIDATION_ERROR');
    }
    const body = strategyToAgentModule(strategy, format);
    const extension = format === 'typescript' ? 'ts' : 'json';
    return new Response(body, {
      status: 200,
      headers: {
        'content-type': format === 'typescript' ? 'text/plain' : 'application/json',
        'content-disposition': `attachment; filename=strategy-${strategy.id}.${extension}`,
      },
    });
  } catch {
    return serverError();
  }
}
