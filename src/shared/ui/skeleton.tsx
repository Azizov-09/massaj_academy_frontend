import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-[var(--radius-control)] bg-border/60', className)}
      {...props}
    />
  );
}
