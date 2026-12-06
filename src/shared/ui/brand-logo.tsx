import { GraduationCap } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

const SIZE_CLASSES = {
  sm: {
    badge: 'h-9 w-9 rounded-[10px]',
    icon: 'h-5 w-5',
    title: 'text-base',
  },
  md: {
    badge: 'h-11 w-11 rounded-[12px]',
    icon: 'h-6 w-6',
    title: 'text-lg',
  },
  lg: {
    badge: 'h-12 w-12 rounded-[14px]',
    icon: 'h-7 w-7',
    title: 'text-xl',
  },
} as const;

export function BrandLogo({ className, size = 'md', subtitle }: BrandLogoProps) {
  const styles = SIZE_CLASSES[size];

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center bg-primary text-primary-foreground shadow-xs',
          styles.badge,
        )}
        aria-hidden="true"
      >
        <GraduationCap className={styles.icon} strokeWidth={2.2} />
      </div>
      <div className="flex flex-col">
        <span className={cn('font-bold tracking-tight text-text-primary', styles.title)}>
          MASSAJ ACADEMY
        </span>
        {subtitle ? <span className="text-xs text-text-secondary">{subtitle}</span> : null}
      </div>
    </div>
  );
}
