import type { ReactNode } from "react";
import { Card } from "@/components/admin/ui";
import type { Period, Weekday } from "@/types/api";

// Weekly grid for admin pages, built from the school's real bell schedule (API periods).
// The staff and student portals still use TimetableGrid with sample data.

export const WEEKDAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri"];
export const WEEKDAY_NAMES: Record<Weekday, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday" };

/** "08:50:00" → "8:50". */
const clock = (t: string) => t.slice(0, 5).replace(/^0/, "");
export const periodTime = (p: Period) => `${clock(p.startsAt)} – ${clock(p.endsAt)}`;

/** A lesson block, the same look as TimetableGrid's. */
export function LessonBlock({ title, subtitle, colour }: { title: ReactNode; subtitle?: ReactNode; colour: string }) {
  return (
    <div className={`h-full rounded-lg border-l-4 px-2.5 py-1.5 ${colour}`}>
      <p className="truncate font-semibold">{title}</p>
      {subtitle && <p className="truncate text-xs opacity-75">{subtitle}</p>}
    </div>
  );
}

/** Periods down the side, Monday–Friday across; breaks shown between periods. */
export default function LessonGrid({ periods, cell }: { periods: Period[]; cell: (day: Weekday, period: number) => ReactNode }) {
  return (
    <Card padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-royal-50">
              <th scope="col" className="w-28 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Period
              </th>
              {WEEKDAYS.map((d) => (
                <th key={d} scope="col" className="px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {WEEKDAY_NAMES[d]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                  No periods are set up yet. Add the bell schedule in Settings.
                </td>
              </tr>
            )}
            {periods.flatMap((p) => {
              const row = (
                <tr key={p.period} className="border-b border-royal-50">
                  <th scope="row" className="px-4 py-2 text-left align-top font-normal">
                    <span className="block text-xs font-bold text-royal-700">Period {p.period}</span>
                    <span className="block text-xs text-slate-500">{periodTime(p)}</span>
                  </th>
                  {WEEKDAYS.map((d) => (
                    <td key={d} className="h-16 px-2 py-2 align-top">
                      {cell(d, p.period)}
                    </td>
                  ))}
                </tr>
              );
              return p.breakAfter
                ? [
                    row,
                    <tr key={`break-${p.period}`} className="border-b border-royal-50 bg-slate-50">
                      <td colSpan={6} className="px-4 py-1.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {p.breakAfter}
                        {p.breakEnds ? ` · ${clock(p.endsAt)} – ${clock(p.breakEnds)}` : ""}
                      </td>
                    </tr>,
                  ]
                : [row];
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
