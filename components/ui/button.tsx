import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'default' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  default: 'border-slate-950 bg-slate-950 text-white hover:bg-slate-800',
  outline: 'border-slate-300 bg-white text-slate-950 hover:bg-slate-100',
  ghost: 'border-transparent bg-transparent text-slate-700 hover:bg-slate-100',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
};

interface BaseButtonProps {
  children: ReactNode;
  className?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
}

type NativeButtonProps = BaseButtonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: never;
  };

type LinkButtonProps = BaseButtonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

export type ButtonProps = NativeButtonProps | LinkButtonProps;

function buttonClasses(variant: ButtonVariant, size: ButtonSize, className = ''): string {
  return [
    'inline-flex items-center justify-center rounded-md border font-medium transition-colors',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400',
    'disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className,
  ].join(' ');
}

export function Button(props: ButtonProps) {
  const {
    children,
    className,
    size = 'md',
    variant = 'default',
  } = props;
  const classes = buttonClasses(variant, size, className);

  if ('href' in props && props.href) {
    const { children: _children, className: _className, size: _size, variant: _variant, href, ...anchorProps } = props;
    return (
      <Link className={classes} href={href} {...anchorProps}>
        {children}
      </Link>
    );
  }

  const nativeProps = props as NativeButtonProps;
  const { children: _children, className: _className, size: _size, variant: _variant, ...buttonProps } = nativeProps;
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
