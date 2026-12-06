"use client";

import Link from "next/link";
import { useState } from "react";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, Card, EmptyState, inputCls, PageHeader, SearchInput, statusTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Enquiry, EnquiryStatus, EnquiryType } from "@/types/admin";
import { enquiries as initial, formatDate } from "@/utils/admin-data";

const STATUSES: EnquiryStatus[] = ["New", "Contacted", "Visit booked", "Offered", "Closed"];
const TYPES: ("All" | EnquiryType)[] = ["All", "Admission", "School visit", "Digital skills"];
const typeIcon = { Admission: "graduation", "School visit": "calendar", "Digital skills": "laptop" } as const;

function received(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function AdmissionsView() {
  // Local copy so status changes show in the UI. Nothing is saved yet.
  const [items, setItems] = useState<Enquiry[]>(initial);
  const [tab, setTab] = useState<"Open" | EnquiryStatus>("Open");
  const [type, setType] = useState<(typeof TYPES)[number]>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initial[0]?.id ?? null);
  const [toast, setToast] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const list = items.filter(
    (e) =>
      (tab === "Open" ? e.status !== "Closed" : e.status === tab) &&
      (type === "All" || e.type === type) &&
      (!q || `${e.name} ${e.detail} ${e.email ?? ""}`.toLowerCase().includes(q)),
  );
  const selected = items.find((e) => e.id === selectedId) ?? null;
  const count = (s: EnquiryStatus) => items.filter((e) => e.status === s).length;

  function setStatus(id: string, status: EnquiryStatus) {
    setItems((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    setToast(`Marked as ${status.toLowerCase()}`);
  }

  const tabs: { key: "Open" | EnquiryStatus; label: string; n: number }[] = [
    { key: "Open", label: "Open", n: items.filter((e) => e.status !== "Closed").length },
    ...STATUSES.map((s) => ({ key: s, label: s, n: count(s) })),
  ];

  return (
    <>
      <PageHeader
        title="Admissions"
        description="Enquiries and visit requests sent from the website, from first contact to offer."
      />

      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-royal-100">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            aria-pressed={tab === t.key}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.key ? "border-royal-700 text-royal-900" : "border-transparent text-slate-500 hover:text-royal-900"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.key ? "bg-royal-700 text-white" : "bg-slate-100 text-slate-500"}`}>
              {t.n}
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card padded={false} className="lg:col-span-2">
          <div className="space-y-2 border-b border-royal-50 p-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search enquiries" />
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  aria-pressed={type === t}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition ${
                    type === t ? "bg-royal-50 text-royal-800 ring-royal-300" : "text-slate-500 ring-slate-200 hover:text-royal-900"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          {list.length === 0 ? (
            <EmptyState icon="inbox" title="Nothing here">No enquiries in this view.</EmptyState>
          ) : (
            <ul className="max-h-[640px] divide-y divide-royal-50 overflow-y-auto">
              {list.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(e.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${
                      selectedId === e.id ? "bg-royal-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-royal-600 ring-1 ring-royal-100">
                      <Icon name={typeIcon[e.type]} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-sm ${e.status === "New" ? "font-bold" : "font-semibold"} text-royal-950`}>{e.name}</span>
                        {e.status === "New" && <span className="h-2 w-2 shrink-0 rounded-full bg-gold-500" />}
                      </span>
                      <span className="block truncate text-xs text-slate-500">{e.detail}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">{received(e.receivedAt)}</span>
                    </span>
                    <Badge tone={statusTone(e.status)}>{e.status}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-3">
          {!selected ? (
            <EmptyState icon="inbox" title="Select an enquiry">Choose an enquiry on the left to see the details.</EmptyState>
          ) : (
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={selected.name} size="lg" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-semibold text-royal-950">{selected.name}</h2>
                    <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {selected.type} enquiry · received {formatDate(selected.receivedAt)}
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">{selected.type === "School visit" ? "Preferred time" : "Interested in"}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-royal-950">{selected.detail}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Contact</dt>
                  <dd className="mt-0.5 space-y-0.5 text-sm font-semibold text-royal-950">
                    {selected.email && (
                      <a href={`mailto:${selected.email}`} className="block hover:text-royal-700">
                        {selected.email}
                      </a>
                    )}
                    {selected.phone && (
                      <a href={`tel:${selected.phone.replace(/\s/g, "")}`} className="block hover:text-royal-700">
                        {selected.phone}
                      </a>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Message</p>
                <p className="mt-2 leading-relaxed text-slate-700">
                  {selected.message ?? <span className="italic text-slate-400">No message was included.</span>}
                </p>
              </div>

              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Stage</p>
                <ol className="mt-3 flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => setStatus(selected.id, s)}
                        aria-pressed={selected.status === s}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition ${
                          selected.status === s
                            ? "bg-royal-700 text-white ring-royal-700"
                            : "bg-white text-slate-600 ring-royal-100 hover:ring-royal-300"
                        }`}
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-6">
                <label htmlFor="note" className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Internal note
                </label>
                <textarea key={selected.id} id="note" rows={3} className={`${inputCls} mt-2`} placeholder="Only staff can see notes." />
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-royal-50 pt-5">
                {selected.phone && (
                  <a
                    href={`tel:${selected.phone.replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-royal-900 ring-1 ring-inset ring-royal-200 hover:bg-royal-50"
                  >
                    <Icon name="phone" className="h-4 w-4" />
                    Call
                  </a>
                )}
                {selected.email && (
                  <a
                    href={`mailto:${selected.email}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-royal-900 ring-1 ring-inset ring-royal-200 hover:bg-royal-50"
                  >
                    <Icon name="mail" className="h-4 w-4" />
                    Email
                  </a>
                )}
                <Button variant="outline" icon="check" onClick={() => setToast("Note saved (preview only)")}>
                  Save note
                </Button>
                {selected.type === "Admission" && (
                  <Link
                    href="/admin/students?new=1"
                    className="inline-flex items-center gap-2 rounded-xl bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-600 sm:ml-auto"
                  >
                    <Icon name="plus" className="h-4 w-4" />
                    Admit as student
                  </Link>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
