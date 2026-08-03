import { clsx } from 'clsx';

interface ProgressBarProps {
  value: number;
  className?: string;
  barClassName?: string;
}

export const ProgressBar = ({ value, className, barClassName }: ProgressBarProps) => (
  <div className={clsx('h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700', className)}>
    <div
      className={clsx('h-full rounded-full bg-brand-600 transition-all duration-300', barClassName)}
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);
