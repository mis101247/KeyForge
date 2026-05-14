'use client';

import type { LoopStep } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface LoopStepConfigProps {
  errors: Record<string, string>;
  onChange: (steps: LoopStep[], errors: Record<string, string>) => void;
  steps: LoopStep[];
}

function parseJsonObject(value: string): { error?: string; value?: Record<string, unknown> } {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { error: 'Parameters must be a JSON object.' };
    }
    return { value: parsed as Record<string, unknown> };
  } catch {
    return { error: 'Parameters must be valid JSON.' };
  }
}

export function LoopStepConfig({ errors, onChange, steps }: LoopStepConfigProps) {
  function updateStep(index: number, patch: Partial<LoopStep>, nextErrors = errors) {
    onChange(
      steps.map((step, stepIndex) => (stepIndex === index ? { ...step, ...patch } : step)),
      nextErrors,
    );
  }

  return (
    <div className="grid gap-4">
      {steps.map((step, index) => (
        <Card className="p-4" key={step.name}>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-semibold capitalize text-slate-950">{step.name}</h3>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  checked={step.enabled}
                  className="h-4 w-4 rounded border-slate-300"
                  onChange={(event) => updateStep(index, { enabled: event.target.checked })}
                  type="checkbox"
                />
                Enabled
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                Timeout ms
                <Input
                  min={100}
                  onChange={(event) =>
                    updateStep(index, { timeout_ms: Number.parseInt(event.target.value, 10) || 100 })
                  }
                  type="number"
                  value={step.timeout_ms}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                Retries
                <Input
                  min={0}
                  onChange={(event) =>
                    updateStep(index, { retries: Number.parseInt(event.target.value, 10) || 0 })
                  }
                  type="number"
                  value={step.retries}
                />
              </label>
            </div>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Parameters
              <Textarea
                className="font-mono"
                onChange={(event) => {
                  const nextErrors = { ...errors };
                  const parsed = parseJsonObject(event.target.value);
                  if (parsed.error) {
                    nextErrors[step.name] = parsed.error;
                    onChange(steps, nextErrors);
                    return;
                  }
                  delete nextErrors[step.name];
                  updateStep(index, { parameters: parsed.value ?? {} }, nextErrors);
                }}
                value={JSON.stringify(step.parameters, null, 2)}
              />
            </label>
            {errors[step.name] ? <p className="text-sm text-red-700">{errors[step.name]}</p> : null}
          </div>
        </Card>
      ))}
    </div>
  );
}
