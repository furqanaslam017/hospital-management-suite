import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type StatTone = 'primary' | 'secondary' | 'success' | 'warning' | 'danger';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: StatTone;
  action?: React.ReactNode;
  className?: string;
}

const TONE_ICON_WRAP: Record<StatTone, string> = {
  primary:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/80 dark:bg-sky-950/60 dark:text-sky-300',
  secondary:
    'border-border bg-secondary text-secondary-foreground',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300',
  warning:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300',
  danger:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/80 dark:bg-rose-950/60 dark:text-rose-300',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtitle,
  tone = 'secondary',
  action,
  className,
}) => {
  return (
    <Card
      className={cn(
        'transition-colors hover:border-border/90 h-full',
        className
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground truncate">
              {label}
            </p>
            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
              {value}
            </div>
            {subtitle && (
              <p className="mt-1 text-xs text-muted-foreground truncate">
                {subtitle}
              </p>
            )}
            {action && <div className="mt-2">{action}</div>}
          </div>
          {icon && (
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border',
                TONE_ICON_WRAP[tone]
              )}
            >
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;
