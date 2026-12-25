import { Card } from "@/components/admin/ui";
import type { TimetableSlot } from "@/types/admin";
import { BREAKS, DAY_NAMES, DAYS, PERIODS } from "@/utils/staff-data";

/** Weekly timetable grid shared by the staff and student portals. */
export default function TimetableGrid({
  slots,
  title,
  subtitle,
  colour,
}: {
  slots: TimetableSlot[];
  /** Main line in each lesson block. */
  title: (slot: TimetableSlot) => string | undefined;
  subtitle: (slot: TimetableSlot) => string | undefined;
  /** Tailwind classes for a lesson block (border, background, text). */
  colour: (slot: TimetableSlot) => string;
}) {
  return (
    <Card padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-royal-50">
              <th scope="col" className="w-28 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Period
              </th>
              {DAYS.map((d) => (
                <th key={d} scope="col" className="px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {DAY_NAMES[d]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.flatMap((p) => {
              const row = (
                <tr key={p.period} className="border-b border-royal-50">
                  <th scope="row" className="px-4 py-2 text-left align-top font-normal">
                    <span className="block text-xs font-bold text-royal-700">Period {p.period}</span>
                    <span className="block text-xs text-slate-500">{p.time}</span>
                  </th>
                  {DAYS.map((d) => {
                    const slot = slots.find((t) => t.day === d && t.period === p.period);
                    return (
                      <td key={d} className="h-16 px-2 py-2 align-top">
                        {slot && (
                          <div className={`h-full rounded-lg border-l-4 px-2.5 py-1.5 ${colour(slot)}`}>
                            <p className="truncate font-semibold">{title(slot)}</p>
                            <p className="truncate text-xs opacity-75">{subtitle(slot)}</p>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
              const brk = BREAKS[p.period];
              return brk
                ? [
                    row,
                    <tr key={`break-${p.period}`} className="border-b border-royal-50 bg-slate-50">
                      <td colSpan={6} className="px-4 py-1.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {brk.label} · {brk.time}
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
