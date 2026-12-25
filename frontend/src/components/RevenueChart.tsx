import type { RevenuePoint } from '../types';

interface RevenueChartProps {
  data: RevenuePoint[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Monthly Recurring Revenue Trend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Last 6 months growth overview
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          +98.9% 6M Growth
        </span>
      </div>

      <div className="mt-6 flex h-44 items-end gap-3 sm:gap-5">
        {data.map((point) => {
          const heightPct = Math.max(12, Math.round((point.revenue / maxRevenue) * 100));
          return (
            <div key={point.month_label} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                ${(point.revenue / 1000).toFixed(1)}k
              </span>
              <div className="flex h-32 w-full items-end rounded-lg bg-slate-100 p-1 dark:bg-slate-800/70">
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full rounded-md bg-gradient-to-t from-indigo-600 to-cyan-500 transition-all duration-300"
                />
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {point.month_label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
