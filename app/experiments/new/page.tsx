import { PageHeader } from '@/components/layout/page-header';
import { ExperimentLauncher } from '@/components/experiment/experiment-launcher';

interface NewExperimentPageProps {
  searchParams: { strategyId?: string };
}

export default function NewExperimentPage({ searchParams }: NewExperimentPageProps) {
  return (
    <main className="p-6">
      <PageHeader
        description="Choose a benchmark scenario and run the selected strategy through the simulator."
        title="New Experiment"
      />
      <ExperimentLauncher strategyId={searchParams.strategyId} />
    </main>
  );
}
