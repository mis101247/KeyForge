import { findExperimentById } from '@/lib/storage/experiments';
import { listResultsByExperiment } from '@/lib/storage/results';
import { notFound, ok, serverError } from '@/lib/utils/api-response';

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const experiment = await findExperimentById(context.params.id);
    if (!experiment) {
      return notFound('Experiment not found');
    }
    return ok(await listResultsByExperiment(experiment.id));
  } catch {
    return serverError();
  }
}
