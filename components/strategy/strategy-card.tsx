import type { Strategy } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface StrategyCardProps {
  strategy: Strategy;
}

export function StrategyCard({ strategy }: StrategyCardProps) {
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">{strategy.name}</h2>
          <p className="mt-2 line-clamp-2 text-sm text-slate-600">
            {strategy.metadata.description || 'No description provided.'}
          </p>
        </div>
        {strategy.is_archived ? <Badge variant="secondary">Archived</Badge> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge>v{strategy.version}</Badge>
        <Badge variant="outline">{strategy.domain}</Badge>
      </div>
      <div className="mt-auto pt-2">
        <Button href={`/strategies/${strategy.id}`} size="sm" variant="outline">
          View strategy
        </Button>
      </div>
    </Card>
  );
}
