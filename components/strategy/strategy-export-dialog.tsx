'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

type ExportFormat = 'typescript' | 'json';

interface StrategyExportDialogProps {
  strategyId: string;
}

export function StrategyExportDialog({ strategyId }: StrategyExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('json');
  const [error, setError] = useState('');

  async function download() {
    setError('');
    try {
      const response = await fetch(`/api/strategies/${strategyId}/export?format=${format}`);
      if (!response.ok) {
        setError('Export failed.');
        return;
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `strategy-${strategyId}.${format === 'typescript' ? 'ts' : 'json'}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      setOpen(false);
    } catch {
      setError('Export failed.');
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} type="button">Export</Button>
      <Dialog onClose={() => setOpen(false)} open={open} title="Export strategy">
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">Format</legend>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                checked={format === 'json'}
                onChange={() => setFormat('json')}
                type="radio"
              />
              JSON
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                checked={format === 'typescript'}
                onChange={() => setFormat('typescript')}
                type="radio"
              />
              TypeScript
            </label>
          </fieldset>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button onClick={() => setOpen(false)} type="button" variant="outline">
              Cancel
            </Button>
            <Button onClick={download} type="button">
              Download
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
