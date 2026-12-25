import { Badge, Card, EmptyState } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Announcement } from "@/types/admin";
import { formatDate } from "@/utils/admin-data";

/** Read-only list of published announcements, used by the staff and student portals. */
export default function NoticeList({ notices, highlight }: { notices: Announcement[]; highlight?: Announcement["audience"] }) {
  const list = notices
    .filter((a) => a.publishedAt)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.publishedAt!.localeCompare(a.publishedAt!));

  if (list.length === 0) {
    return (
      <Card>
        <EmptyState icon="megaphone" title="No notices yet" />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {list.map((a) => (
        <article key={a.id} className={`rounded-2xl bg-white p-5 ring-1 ${a.audience === highlight ? "ring-royal-300" : "ring-royal-100/80"}`}>
          <div className="flex flex-wrap items-center gap-2">
            {a.pinned && (
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-gold-600">
                <Icon name="star" className="h-3.5 w-3.5" />
                Pinned
              </span>
            )}
            <Badge tone={a.audience === highlight ? "royal" : "slate"}>{a.audience === "Everyone" ? "Whole school" : a.audience}</Badge>
          </div>
          <h2 className="mt-2 text-lg font-bold text-royal-950">{a.title}</h2>
          <p className="mt-1 leading-relaxed text-slate-600">{a.body}</p>
          <p className="mt-3 text-xs text-slate-500">
            {a.author} · {formatDate(a.publishedAt!)}
          </p>
        </article>
      ))}
    </div>
  );
}
