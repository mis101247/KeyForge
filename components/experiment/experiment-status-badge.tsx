import type { ExperimentStatus } from '@/lib/types';
import { Badge } from '@/components/ui/badge';

interface ExperimentStatusBadgeProps {
  status: ExperimentStatus;
}

const statusClasses: Record<ExperimentStatus, string> = {
  pending: 'border-slate-300 bg-slate-100 text-slate-700',
  running: 'animate-pulse border-blue-300 bg-blue-50 text-blue-700',
  completed: 'border-green-300 bg-green-50 text-green-700',
  failed: 'border-red-300 bg-red-50 text-red-700',
  cancelled: 'border-slate-300 bg-slate-100 text-slate-700',
};

export function ExperimentStatusBadge({ status }: ExperimentStatusBadgeProps) {
  return (
    <Badge className={statusClasses[status]} variant="outline">
      {status}
    </Badge>
  );
}
