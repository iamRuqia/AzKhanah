import clsx from "clsx";
import { fmtCompact, fmtNum, fmtShortDay } from "@/lib/format";
import { isoToDate, kabulDate } from "@/lib/dates";

/** Lightweight CSS bar chart (no chart library → tiny bundle, works on slow phones). */
export function SalesChart({ data }: { data: { day: string; total: number; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  const today = kabulDate();
  const sum = data.reduce((s, d) => s + d.total, 0);

  return (
    <div>
      <div className="flex h-44 items-end gap-2 sm:gap-3" role="img" aria-label="sales chart">
        {data.map((d) => {
          const h = Math.max((d.total / max) * 100, d.total > 0 ? 6 : 2);
          return (
            <div key={d.day} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className={clsx("text-[10px] font-bold tabular-nums text-muted transition", d.total ? "opacity-100" : "opacity-0")}>
                {d.total ? fmtCompact(d.total) : ""}
              </span>
              <div
                title={`${fmtNum(d.count)} ✕ ${fmtNum(d.total)}`}
                className={clsx(
                  "w-full max-w-10 rounded-t-lg transition-all duration-500",
                  d.day === today ? "bg-saffron-400" : d.total ? "bg-brand-500 group-hover:bg-brand-600" : "bg-line",
                )}
                style={{ height: `${h}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {data.map((d) => (
          <span key={d.day} className={clsx("flex-1 text-center text-[11px]", d.day === today ? "font-extrabold text-ink" : "text-faint")}>
            {fmtShortDay(isoToDate(d.day))}
          </span>
        ))}
      </div>
      <p className="sr-only">{fmtNum(sum)}</p>
    </div>
  );
}
