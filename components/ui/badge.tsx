import type { HTMLAttributes, ReactNode } from 'react';

type BadgeVariant = 'default' | 'outline' | 'secondary';

const variantClasses: Record<BadgeVariant, string> = {
  default: 'border-slate-950 bg-slate-950 text-white',
  outline: 'border-slate-300 bg-white text-slate-700',
  secondary: 'border-slate-200 bg-slate-100 text-slate-700',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  variant?: BadgeVariant;
}

export function Badge({ children, className = '', variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium',
        variantClasses[variant],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </span>
  );
}
