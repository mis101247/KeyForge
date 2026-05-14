'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DomainTag, LoopStep, Strategy } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { LoopStepConfig } from '@/components/strategy/loop-step-config';

type StrategyDraft = Omit<Strategy, 'id'> & { id?: string };
type EditorTab = 'visual' | 'json';

const domains: DomainTag[] = [
  'generic',
  'reasoning',
  'planning',
  'retrieval',
  'coding',
  'negotiation',
  'classification',
];

interface StrategyEditorProps {
  strategy: StrategyDraft;
}

interface ApiResponse {
  data?: Strategy;
  error?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJsonObject(value: string): { error?: string; value?: Record<string, unknown> } {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!isRecord(parsed)) {
      return { error: 'Value must be a JSON object.' };
    }
    return { value: parsed };
  } catch {
    return { error: 'Value must be valid JSON.' };
  }
}

function validateDraft(strategy: StrategyDraft): string[] {
  const errors: string[] = [];
  if (strategy.name.trim().length < 3) {
    errors.push('Name must be at least 3 characters.');
  }
  if (strategy.loop_steps.length === 0) {
    errors.push('At least one loop step is required.');
  }
  return errors;
}

export function StrategyEditor({ strategy: initialStrategy }: StrategyEditorProps) {
  const router = useRouter();
  const [strategy, setStrategy] = useState<StrategyDraft>(initialStrategy);
  const [activeTab, setActiveTab] = useState<EditorTab>('visual');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(initialStrategy, null, 2));
  const [parametersText, setParametersText] = useState(() =>
    JSON.stringify(initialStrategy.parameters, null, 2),
  );
  const [jsonError, setJsonError] = useState('');
  const [parametersError, setParametersError] = useState('');
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const validationErrors = useMemo(() => validateDraft(strategy), [strategy]);
  const isEditing = Boolean(strategy.id);

  useEffect(() => {
    if (activeTab === 'visual') {
      setJsonText(JSON.stringify(strategy, null, 2));
    }
  }, [activeTab, strategy]);

  function updateStrategy(patch: Partial<StrategyDraft>) {
    setStrategy((current) => ({ ...current, ...patch }));
  }

  async function saveStrategy() {
    setSaveError('');
    const parsedParameters = parseJsonObject(parametersText);
    if (parsedParameters.error) {
      setParametersError(parsedParameters.error);
      return;
    }
    setParametersError('');
    const currentStrategy =
      activeTab === 'json' ? (JSON.parse(jsonText) as StrategyDraft) : strategy;
    const errors = validateDraft({ ...currentStrategy, parameters: parsedParameters.value ?? {} });
    if (errors.length > 0 || Object.keys(stepErrors).length > 0) {
      setSaveError([...errors, ...Object.values(stepErrors)].join(' '));
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...currentStrategy,
        parameters: parsedParameters.value ?? {},
      };
      const url = isEditing ? `/api/strategies/${strategy.id}` : '/api/strategies';
      const method = isEditing ? 'PATCH' : 'POST';
      const body = isEditing ? payload : Object.fromEntries(
        Object.entries(payload).filter(([key]) => key !== 'id'),
      );
      const response = await fetch(url, {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
        method,
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok || !result.data) {
        throw new Error(result.error ?? 'Unable to save strategy.');
      }
      router.push(`/strategies/${result.data.id}`);
      router.refresh();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save strategy.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <div className="mb-6 flex gap-2">
        {(['visual', 'json'] as EditorTab[]).map((tab) => (
          <Button
            key={tab}
            onClick={() => setActiveTab(tab)}
            type="button"
            variant={activeTab === tab ? 'default' : 'outline'}
          >
            {tab === 'visual' ? 'Visual' : 'JSON'}
          </Button>
        ))}
      </div>

      {activeTab === 'visual' ? (
        <div className="grid gap-6">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Name
              <Input
                onChange={(event) => updateStrategy({ name: event.target.value })}
                value={strategy.name}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Domain
              <Select
                onChange={(event) => updateStrategy({ domain: event.target.value as DomainTag })}
                value={strategy.domain}
              >
                {domains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Description
            <Textarea
              onChange={(event) =>
                updateStrategy({
                  metadata: { ...strategy.metadata, description: event.target.value },
                })
              }
              value={strategy.metadata.description}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Tags
            <Input
              onChange={(event) =>
                updateStrategy({
                  metadata: {
                    ...strategy.metadata,
                    tags: event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean),
                  },
                })
              }
              value={strategy.metadata.tags.join(', ')}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Global parameters
            <Textarea
              className="font-mono"
              onChange={(event) => {
                setParametersText(event.target.value);
                const parsed = parseJsonObject(event.target.value);
                setParametersError(parsed.error ?? '');
                if (parsed.value) {
                  updateStrategy({ parameters: parsed.value });
                }
              }}
              value={parametersText}
            />
          </label>
          {parametersError ? <p className="text-sm text-red-700">{parametersError}</p> : null}
          <LoopStepConfig
            errors={stepErrors}
            onChange={(steps: LoopStep[], errors: Record<string, string>) => {
              updateStrategy({ loop_steps: steps });
              setStepErrors(errors);
            }}
            steps={strategy.loop_steps}
          />
        </div>
      ) : (
        <div className="grid gap-2">
          <Textarea
            className="min-h-[520px] font-mono"
            onChange={(event) => {
              setJsonText(event.target.value);
              try {
                const parsed = JSON.parse(event.target.value) as StrategyDraft;
                setStrategy(parsed);
                setParametersText(JSON.stringify(parsed.parameters, null, 2));
                setJsonError('');
              } catch {
                setJsonError('Strategy JSON must be valid JSON.');
              }
            }}
            value={jsonText}
          />
          {jsonError ? <p className="text-sm text-red-700">{jsonError}</p> : null}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          {validationErrors.map((error) => (
            <p className="text-sm text-red-700" key={error}>
              {error}
            </p>
          ))}
          {saveError ? <p className="text-sm text-red-700">{saveError}</p> : null}
        </div>
        <Button disabled={isSaving || Boolean(jsonError)} onClick={saveStrategy} type="button">
          {isSaving ? 'Saving...' : 'Save Strategy'}
        </Button>
      </div>
    </Card>
  );
}
