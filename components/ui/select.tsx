import type { SelectHTMLAttributes } from 'react';

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options?: SelectOption[];
}

export function Select({ className = '', children, options, ...props }: SelectProps) {
  return (
    <select
      className={[
        'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950',
        'focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200',
        className,
      ].join(' ')}
      {...props}
    >
      {options
        ? options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))
        : children}
    </select>
  );
}
