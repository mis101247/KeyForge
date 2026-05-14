import { PageHeader } from '@/components/layout/page-header';
import { ScenarioEditor } from '@/components/scenario/scenario-editor';
import { nowISO } from '@/lib/utils/date';

export default function NewScenarioPage() {
  return (
    <main className="p-6">
      <PageHeader
        description="Create a benchmark case with structured inputs and expected outputs."
        title="New Scenario"
      />
      <ScenarioEditor
        scenario={{
          name: 'New Coding Scenario',
          domain: 'coding',
          description: 'Describe the task this strategy should solve.',
          inputs: [
            {
              key: 'task',
              type: 'string',
              value: 'Implement a small feature and verify it with tests.',
            },
          ],
          expected_outputs: [
            {
              key: 'verification',
              matcher: 'contains',
              value: 'test',
            },
          ],
          difficulty: 'easy',
          tags: ['coding'],
          created_at: nowISO(),
        }}
      />
    </main>
  );
}

