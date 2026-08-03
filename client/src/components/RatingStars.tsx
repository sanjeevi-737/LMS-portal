import { clsx } from 'clsx';

interface RatingStarsProps {
  rating: number;
  count?: number;
  className?: string;
}

const Star = ({ filled, half }: { filled: boolean; half: boolean }) => (
  <svg
    viewBox="0 0 20 20"
    className="h-3.5 w-3.5"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={half ? 'half-star' : 'star-grad'}>
        <stop offset="50%" stopColor="currentColor" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.25" />
      </linearGradient>
    </defs>
    <path
      fill={filled || half ? 'currentColor' : 'currentColor'}
      fillOpacity={filled ? 1 : half ? 1 : 0.25}
      d="M10 1.5l2.6 5.27 5.82.85-4.21 4.1.99 5.79L10 14.77l-5.2 2.74.99-5.79-4.21-4.1 5.82-.85L10 1.5z"
    />
  </svg>
);

export const RatingStars = ({ rating, count, className }: RatingStarsProps) => {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <div className={clsx('flex items-center gap-1 text-amber-400', className)}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }, (_, i) => {
          const filled = rounded >= i + 1;
          const half = !filled && rounded >= i + 0.5;
          return <Star key={i} filled={filled} half={half} />;
        })}
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
        {rating > 0 ? rating.toFixed(1) : 'New'}
      </span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-xs text-slate-400 dark:text-slate-500">({count})</span>
      )}
    </div>
  );
};
