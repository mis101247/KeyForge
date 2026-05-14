'use client';

import type { ReactNode } from 'react';
import { Button } from './button';

interface DialogProps {
  children: ReactNode;
  open: boolean;
  onClose: () => void;
  title?: string;
}

export function Dialog({ children, onClose, open, title }: DialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          {title ? <h2 className="text-lg font-semibold text-slate-950">{title}</h2> : <span />}
          <Button onClick={onClose} size="sm" type="button" variant="ghost">
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
