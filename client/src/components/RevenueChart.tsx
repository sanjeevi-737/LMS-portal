interface RevenueChartProps {
  labels: string[];
  data: number[];
  className?: string;
}

const WIDTH = 640;
const HEIGHT = 200;
const PAD_X = 8;
const PAD_Y = 24;

const toPoints = (labels: string[], data: number[], max: number) => {
  const count = Math.max(labels.length, 1);
  return labels.map((label, index) => {
    const x = PAD_X + (index / (count - 1 || 1)) * (WIDTH - PAD_X * 2);
    const value = Math.max(0, data[index] ?? 0);
    const y = HEIGHT - PAD_Y - (max > 0 ? (value / max) * (HEIGHT - PAD_Y * 2) : 0);
    return { x, y, label, value };
  });
};

const formatDay = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const RevenueChart = ({ labels, data, className }: RevenueChartProps) => {
  const max = Math.max(...data, 1);
  const points = toPoints(labels, data, max);
  const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${points.length ? points[points.length - 1].x : PAD_X},${HEIGHT - PAD_Y} L${PAD_X},${HEIGHT - PAD_Y} Z`;
  const peak = points.reduce((best, point) => (point.value > best.value ? point : best), points[0]);

  if (labels.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">No revenue data yet</p>;
  }

  return (
    <div className={className}>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Peak: {peak.value > 0 ? `$${peak.value.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—'}
        </span>
        <span className="text-xs text-slate-400 dark:text-slate-500">
          {formatDay(labels[0])} – {formatDay(labels[labels.length - 1])}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Revenue over the last 30 days"
        className="h-44 w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={PAD_X}
            x2={WIDTH - PAD_X}
            y1={HEIGHT - PAD_Y - (HEIGHT - PAD_Y * 2) * ratio}
            y2={HEIGHT - PAD_Y - (HEIGHT - PAD_Y * 2) * ratio}
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth="1"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path d={areaPath} fill="url(#revenue-fill)" />
        <path
          d={linePath}
          className="stroke-brand-600 dark:stroke-brand-400"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {peak && peak.value > 0 && (
          <circle
            cx={peak.x}
            cy={peak.y}
            r="3.5"
            className="fill-brand-600 dark:fill-brand-400"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </div>
  );
};
