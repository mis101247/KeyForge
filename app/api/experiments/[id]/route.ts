import { deleteExperiment, findExperimentById } from '@/lib/storage/experiments';
import { notFound, ok, serverError } from '@/lib/utils/api-response';

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const experiment = await findExperimentById(context.params.id);
    return experiment ? ok(experiment) : notFound('Experiment not found');
  } catch {
    return serverError();
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const experiment = await findExperimentById(context.params.id);
    if (!experiment) {
      return notFound('Experiment not found');
    }
    await deleteExperiment(experiment.id);
    return ok({ deleted: true });
  } catch {
    return serverError();
  }
}
