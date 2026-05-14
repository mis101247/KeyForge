'use client';

import { useMemo, useState } from 'react';
import type { StepTrace } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

interface StepTraceTableProps {
  trace: StepTrace[];
}

export function StepTraceTable({ trace }: StepTraceTableProps) {
  const [descending, setDescending] = useState(true);
  const sortedTrace = useMemo(
    () => [...trace].sort((left, right) => (
      descending ? right.duration_ms - left.duration_ms : left.duration_ms - right.duration_ms
    )),
    [descending, trace],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-950">Step trace</h2>
        <Button onClick={() => setDescending((current) => !current)} size="sm" type="button" variant="outline">
          Duration {descending ? 'desc' : 'asc'}
        </Button>
      </div>
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Step</TableHeaderCell>
            <TableHeaderCell>Iteration</TableHeaderCell>
            <TableHeaderCell>Duration (ms)</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedTrace.map((entry) => (
            <TableRow key={`${entry.iteration}-${entry.step}-${entry.started_at}`}>
              <TableCell className="font-medium capitalize text-slate-950">{entry.step}</TableCell>
              <TableCell>{entry.iteration}</TableCell>
              <TableCell>{entry.duration_ms}</TableCell>
              <TableCell>{entry.error ? 'error' : 'ok'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
