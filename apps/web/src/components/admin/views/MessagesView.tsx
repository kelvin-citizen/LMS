"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import { Badge, Button, ButtonLinkSmall, Card, EmptyState, PageHeader, SearchInput, StatCard, statusTone } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { messagesService } from "@/services";
import type { MessageChannel, MessageDetail, MessageRow, Paged } from "@/types/api";
import { channelLabel, deliveryStatusLabel, formatDateTime } from "@/utils/labels";

export default function MessagesView({
  channel,
  query: initialQuery,
  messages,
}: {
  channel: "all" | MessageChannel;
  query: string;
  messages: Paged<MessageRow>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState<MessageRow | null>(null);
  const [detail, setDetail] = useState<MessageDetail | null>(null);
  const { run, pending, error } = useApiAction();

  /** Change the filters in the URL; the server page loads the matching messages. */
  function setParams(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if (query.trim() === initialQuery) return;
    const t = setTimeout(() => setParams({ q: query.trim() || undefined, page: undefined }), 350);
    return () => clearTimeout(t);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openMessage(m: MessageRow) {
    setOpen(m);
    setDetail(null);
    const d = await run(() => messagesService.get(m.id), { refresh: false });
    if (d) setDetail(d);
  }

  const list = messages.items;
  const sms = list.filter((m) => m.channel === "sms");
  const smsSent = sms.reduce((a, m) => a + m.recipients, 0);
  const smsDelivered = sms.reduce((a, m) => a + m.delivered, 0);
  const failed = list.reduce((a, m) => a + m.failed, 0);
  const pages = Math.max(1, Math.ceil(messages.total / messages.pageSize));

  return (
    <>
      <PageHeader
        title="Messages"
        description="Text messages and emails to parents and staff. For notices inside the portal, use Announcements."
        actions={
          <>
            <ButtonLinkSmall href="/admin/messages/new?group=owing" variant="outline" icon="wallet">
              Fee reminder
            </ButtonLinkSmall>
            <ButtonLinkSmall href="/admin/messages/new" icon="plus">
              New message
            </ButtonLinkSmall>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label={channel === "all" && !initialQuery ? "Messages sent" : "Messages found"} value={messages.total} icon="message" />
        <StatCard label="Texts delivered" value={`${smsDelivered}/${smsSent}`} icon="check" tone="green" hint="SMS on this page" />
        <StatCard label="Failed deliveries" value={failed} icon="x" tone={failed ? "red" : "gold"} hint="On this page" />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {(["all", "sms", "email"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setParams({ channel: c === "all" ? undefined : c, page: undefined })}
                aria-pressed={channel === c}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  channel === c ? "bg-white text-royal-900 shadow-sm" : "text-slate-500 hover:text-royal-900"
                }`}
              >
                {c === "all" ? "All" : channelLabel[c]}
              </button>
            ))}
          </div>
          <div className="sm:ml-auto">
            <SearchInput value={query} onChange={setQuery} placeholder="Search messages" />
          </div>
        </div>

        {list.length === 0 ? (
          <EmptyState icon="message" title="No messages found" />
        ) : (
          <ul className="divide-y divide-royal-50">
            {list.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => openMessage(m)} className="flex w-full items-start gap-4 px-5 py-4 text-left hover:bg-slate-50">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      m.channel === "sms" ? "bg-gold-100 text-gold-600" : "bg-royal-50 text-royal-700"
                    }`}
                  >
                    <Icon name={m.channel === "sms" ? "phone" : "mail"} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-royal-950">{m.subject ?? m.audienceLabel}</span>
                      <Badge>{channelLabel[m.channel]}</Badge>
                      {m.failed > 0 && <Badge tone="red">{m.failed} failed</Badge>}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-600">{m.body}</span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {m.audienceLabel} · {m.recipients} recipient{m.recipients === 1 ? "" : "s"}
                      {m.sentBy ? ` · ${m.sentBy}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">{formatDateTime(m.sentAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-royal-50 px-5 py-3 text-sm">
            <span className="text-slate-500">
              Page {messages.page} of {pages}
            </span>
            <span className="flex gap-2">
              <Button
                variant="outline"
                className="!px-3 !py-1.5"
                disabled={messages.page <= 1}
                onClick={() => setParams({ page: messages.page - 1 > 1 ? String(messages.page - 1) : undefined })}
              >
                Previous
              </Button>
              <Button variant="outline" className="!px-3 !py-1.5" disabled={messages.page >= pages} onClick={() => setParams({ page: String(messages.page + 1) })}>
                Next
              </Button>
            </span>
          </div>
        )}
      </Card>

      <Drawer
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.subject ?? (open ? `${channelLabel[open.channel]} message` : "")}
        description={open ? formatDateTime(open.sentAt) : ""}
      >
        {open && (
          <div className="space-y-6 text-sm">
            <p className="whitespace-pre-line rounded-xl bg-slate-50 p-4 text-royal-950">{open.body}</p>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-slate-500">Sent to</dt>
                <dd className="font-semibold text-royal-950">{open.audienceLabel}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Recipients</dt>
                <dd className="font-semibold text-royal-950">{open.recipients}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Sent by</dt>
                <dd className="font-semibold text-royal-950">{open.sentBy ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Delivered</dt>
                <dd className="font-semibold text-royal-950">
                  {open.delivered} of {open.recipients}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-2 font-semibold text-royal-950">Delivery</h3>
              <FormError message={error} />
              {pending && !detail && <p className="text-slate-500">Loading…</p>}
              {detail && (
                <ul className="divide-y divide-royal-50 rounded-xl ring-1 ring-royal-100">
                  {detail.recipients.map((r, i) => {
                    const status = deliveryStatusLabel[r.status];
                    return (
                      <li key={`${r.address}-${i}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-royal-950">{r.address}</span>
                          {r.error && <span className="block truncate text-xs text-rose-700">{r.error}</span>}
                        </span>
                        <Badge tone={r.status === "failed" ? "red" : r.status === "delivered" || r.status === "sent" ? "green" : statusTone(status)}>
                          {status}
                        </Badge>
                      </li>
                    );
                  })}
                  {detail.recipients.length === 0 && <li className="px-3.5 py-3 text-slate-500">No recipients.</li>}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
