import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', hasError = false, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        aria-invalid={hasError || undefined}
        className={cn(
          'flex h-11 w-full rounded-[var(--radius-control)] border bg-surface px-3.5 py-2 text-sm text-text-primary transition-colors placeholder:text-text-secondary/75 focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60',
          hasError
            ? 'border-danger focus-visible:outline-danger'
            : 'border-border focus-visible:border-primary-text focus-visible:outline-primary-text',
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';
