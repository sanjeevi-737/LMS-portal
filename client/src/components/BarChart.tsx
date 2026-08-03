interface BarChartProps {
  labels: string[];
  data: number[];
  className?: string;
}

export const BarChart = ({ labels, data, className }: BarChartProps) => {
  const max = Math.max(...data, 1);
  return (
    <div className={className}>
      {labels.map((label, index) => {
        const value = data[index] ?? 0;
        const width = max > 0 ? Math.round((value / max) * 100) : 0;
        return (
          <div key={`${label}-${index}`} className="mb-3 flex items-center gap-3">
            <span className="w-36 shrink-0 truncate text-right text-xs text-slate-500 dark:text-slate-400">
              {label}
            </span>
            <div className="h-5 flex-1 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
              <div
                className="flex h-full items-center justify-end rounded-md bg-brand-600 px-1.5 transition-all duration-300 dark:bg-brand-500"
                style={{ width: `${width}%` }}
              >
                {width >= 12 && (
                  <span className="text-[10px] font-semibold text-white">{value}</span>
                )}
              </div>
            </div>
            {width < 12 && <span className="text-xs font-medium text-slate-500">{value}</span>}
          </div>
        );
      })}
      {labels.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">No data yet</p>
      )}
    </div>
  );
};
