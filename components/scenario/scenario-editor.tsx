'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  DomainTag,
  Scenario,
  ScenarioExpectedOutput,
  ScenarioInput,
} from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

type ScenarioDraft = Omit<Scenario, 'id'> & { id?: string };
type Difficulty = Scenario['difficulty'];

const domains: DomainTag[] = [
  'generic',
  'reasoning',
  'planning',
  'retrieval',
  'coding',
  'negotiation',
  'classification',
];

const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

interface ScenarioEditorProps {
  scenario: ScenarioDraft;
}

interface ApiResponse {
  data?: Scenario;
  error?: string;
}

function parseJsonArray<T>(value: string, label: string): { error?: string; value?: T[] } {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return { error: `${label} must be a JSON array.` };
    }
    return { value: parsed as T[] };
  } catch {
    return { error: `${label} must be valid JSON.` };
  }
}

function validateDraft(scenario: ScenarioDraft): string[] {
  const errors: string[] = [];
  if (scenario.name.trim().length < 3) {
    errors.push('Name must be at least 3 characters.');
  }
  if (scenario.description.trim().length === 0) {
    errors.push('Description is required.');
  }
  if (scenario.inputs.length === 0) {
    errors.push('At least one input is required.');
  }
  if (scenario.expected_outputs.length === 0) {
    errors.push('At least one expected output is required.');
  }
  return errors;
}

export function ScenarioEditor({ scenario: initialScenario }: ScenarioEditorProps) {
  const router = useRouter();
  const [scenario, setScenario] = useState<ScenarioDraft>(initialScenario);
  const [inputsText, setInputsText] = useState(() =>
    JSON.stringify(initialScenario.inputs, null, 2),
  );
  const [outputsText, setOutputsText] = useState(() =>
    JSON.stringify(initialScenario.expected_outputs, null, 2),
  );
  const [inputsError, setInputsError] = useState('');
  const [outputsError, setOutputsError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const validationErrors = useMemo(() => validateDraft(scenario), [scenario]);
  const isEditing = Boolean(scenario.id);

  function updateScenario(patch: Partial<ScenarioDraft>) {
    setScenario((current) => ({ ...current, ...patch }));
  }

  async function saveScenario() {
    setSaveError('');
    const parsedInputs = parseJsonArray<ScenarioInput>(inputsText, 'Inputs');
    const parsedOutputs = parseJsonArray<ScenarioExpectedOutput>(outputsText, 'Expected outputs');
    setInputsError(parsedInputs.error ?? '');
    setOutputsError(parsedOutputs.error ?? '');
    if (parsedInputs.error || parsedOutputs.error) {
      return;
    }

    const payload: ScenarioDraft = {
      ...scenario,
      inputs: parsedInputs.value ?? [],
      expected_outputs: parsedOutputs.value ?? [],
    };
    const errors = validateDraft(payload);
    if (errors.length > 0) {
      setSaveError(errors.join(' '));
      return;
    }

    setIsSaving(true);
    try {
      const url = isEditing ? `/api/scenarios/${scenario.id}` : '/api/scenarios';
      const method = isEditing ? 'PATCH' : 'POST';
      const body = isEditing
        ? payload
        : Object.fromEntries(Object.entries(payload).filter(([key]) => key !== 'id'));
      const response = await fetch(url, {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
        method,
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok || !result.data) {
        throw new Error(result.error ?? 'Unable to save scenario.');
      }
      router.push(`/scenarios/${result.data.id}`);
      router.refresh();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save scenario.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="max-w-4xl">
      <div className="grid gap-6">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Name
            <Input
              onChange={(event) => updateScenario({ name: event.target.value })}
              value={scenario.name}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Domain
            <Select
              onChange={(event) => updateScenario({ domain: event.target.value as DomainTag })}
              value={scenario.domain}
            >
              {domains.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </Select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Difficulty
            <Select
              onChange={(event) => updateScenario({ difficulty: event.target.value as Difficulty })}
              value={scenario.difficulty}
            >
              {difficulties.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {difficulty}
                </option>
              ))}
            </Select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Tags
            <Input
              onChange={(event) =>
                updateScenario({
                  tags: event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean),
                })
              }
              placeholder="coding, baseline"
              value={scenario.tags.join(', ')}
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Description
          <Textarea
            onChange={(event) => updateScenario({ description: event.target.value })}
            value={scenario.description}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Inputs JSON
          <Textarea
            className="min-h-44 font-mono"
            onChange={(event) => setInputsText(event.target.value)}
            value={inputsText}
          />
        </label>
        {inputsError ? <p className="text-sm text-red-700">{inputsError}</p> : null}
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Expected outputs JSON
          <Textarea
            className="min-h-44 font-mono"
            onChange={(event) => setOutputsText(event.target.value)}
            value={outputsText}
          />
        </label>
        {outputsError ? <p className="text-sm text-red-700">{outputsError}</p> : null}
      </div>
      <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          {validationErrors.map((error) => (
            <p className="text-sm text-red-700" key={error}>
              {error}
            </p>
          ))}
          {saveError ? <p className="text-sm text-red-700">{saveError}</p> : null}
        </div>
        <Button disabled={isSaving} onClick={saveScenario} type="button">
          {isSaving ? 'Saving...' : 'Save Scenario'}
        </Button>
      </div>
    </Card>
  );
}

