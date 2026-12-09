"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, Card, EmptyState, Field, inputCls, PageHeader, SearchInput, statusTone } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { admissionsService } from "@/services";
import type { CreateStudentInput, EnquiryDetail, EnquiryList, EnquiryStatus, EnquiryType, Gender, ReferenceData } from "@/types/api";
import { enquiryStatusLabel, enquiryTypeLabel, formatDateTime, formatDay, todayIso } from "@/utils/labels";

const STATUSES: EnquiryStatus[] = ["new", "contacted", "visit_booked", "offered", "closed"];
const TYPES: EnquiryType[] = ["admission", "school_visit", "digital_skills"];
const typeIcon = { admission: "graduation", school_visit: "calendar", digital_skills: "laptop" } as const;

function FieldMsg({ message }: { message?: string }) {
  return message ? <span className="mt-1 block text-xs font-medium text-rose-700">{message}</span> : null;
}

export default function AdmissionsView({
  status,
  type,
  list,
  selected,
  classes,
}: {
  status: EnquiryStatus | "open";
  type: EnquiryType | "all";
  list: EnquiryList;
  selected: EnquiryDetail | null;
  classes: ReferenceData["classes"];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const action = useApiAction();
  const enrol = useApiAction();
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const [enrolling, setEnrolling] = useState(false);

  const q = query.trim().toLowerCase();
  const items = list.items.filter((e) => !q || `${e.name} ${e.detail} ${e.email ?? ""} ${e.phone ?? ""}`.toLowerCase().includes(q));
  const count = (s: EnquiryStatus) => list.counts[s] ?? 0;

  /** Tab, type and the open enquiry live in the URL, so the page loads them from the API. */
  function select(next: { status?: string; type?: string; enquiry?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v && v !== "all" && v !== "open") params.set(k, v);
      else params.delete(k);
    }
    // A new list opens its first enquiry unless one was chosen.
    if (!("enquiry" in next)) params.delete("enquiry");
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  async function setStatus(id: string, next: EnquiryStatus) {
    await action.run(() => admissionsService.update(id, { status: next }), { success: `Marked as ${enquiryStatusLabel[next].toLowerCase()}` });
  }

  async function saveNote() {
    if (!selected || !note.trim()) return;
    const saved = await action.run(() => admissionsService.addNote(selected.id, note.trim()), { success: "Note saved" });
    if (saved) setNote("");
  }

  async function submitEnrol(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const input: CreateStudentInput = {
      firstName: text("firstName"),
      lastName: text("lastName"),
      gender: text("gender") as Gender,
      dateOfBirth: text("dateOfBirth"),
      classId: text("classId"),
      admittedOn: text("admittedOn") || undefined,
      medicalNotes: text("medicalNotes") || null,
      guardian: {
        fullName: text("guardianName"),
        phone: text("guardianPhone"),
        email: text("guardianEmail") || null,
        relationship: text("relationship") || "Parent",
      },
    };
    const student = await enrol.run(() => admissionsService.enrol(selected.id, input));
    if (student) {
      setEnrolling(false);
      action.setToast(`${student.firstName} ${student.lastName} admitted as ${student.admissionNo}`);
    }
  }

  const tabs: { key: EnquiryStatus | "open"; label: string; n: number }[] = [
    { key: "open", label: "Open", n: STATUSES.filter((s) => s !== "closed").reduce((a, s) => a + count(s), 0) },
    ...STATUSES.map((s) => ({ key: s, label: enquiryStatusLabel[s], n: count(s) })),
  ];
  const fe = enrol.fieldErrors;

  return (
    <>
      <PageHeader title="Admissions" description="Enquiries and visit requests sent from the website, from first contact to offer." />

      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-royal-100">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => select({ status: t.key })}
            aria-pressed={status === t.key}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              status === t.key ? "border-royal-700 text-royal-900" : "border-transparent text-slate-500 hover:text-royal-900"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${status === t.key ? "bg-royal-700 text-white" : "bg-slate-100 text-slate-500"}`}>{t.n}</span>
          </button>
        ))}
      </div>

      {action.error && (
        <div className="mb-5">
          <FormError message={action.error} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card padded={false} className="lg:col-span-2">
          <div className="space-y-2 border-b border-royal-50 p-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search enquiries" />
            <div className="flex flex-wrap gap-1.5">
              {(["all", ...TYPES] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => select({ type: t })}
                  aria-pressed={type === t}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition ${
                    type === t ? "bg-royal-50 text-royal-800 ring-royal-300" : "text-slate-500 ring-slate-200 hover:text-royal-900"
                  }`}
                >
                  {t === "all" ? "All" : enquiryTypeLabel[t]}
                </button>
              ))}
            </div>
          </div>
          {items.length === 0 ? (
            <EmptyState icon="inbox" title="Nothing here">
              No enquiries in this view.
            </EmptyState>
          ) : (
            <ul className="max-h-[640px] divide-y divide-royal-50 overflow-y-auto">
              {items.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setNote("");
                      select({ enquiry: e.id, status, type });
                    }}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${selected?.id === e.id ? "bg-royal-50/70" : "hover:bg-slate-50"}`}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-royal-600 ring-1 ring-royal-100">
                      <Icon name={typeIcon[e.type]} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-sm ${e.status === "new" ? "font-bold" : "font-semibold"} text-royal-950`}>{e.name}</span>
                        {e.status === "new" && <span className="h-2 w-2 shrink-0 rounded-full bg-gold-500" />}
                      </span>
                      <span className="block truncate text-xs text-slate-500">{e.detail}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">
                        {formatDateTime(e.receivedAt)}
                        {e.notes > 0 && ` · ${e.notes} note${e.notes === 1 ? "" : "s"}`}
                      </span>
                    </span>
                    <Badge tone={statusTone(enquiryStatusLabel[e.status])}>{enquiryStatusLabel[e.status]}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-3">
          {!selected ? (
            <EmptyState icon="inbox" title="Select an enquiry">
              Choose an enquiry on the left to see the details.
            </EmptyState>
          ) : (
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={selected.name} size="lg" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-semibold text-royal-950">{selected.name}</h2>
                    <Badge tone={statusTone(enquiryStatusLabel[selected.status])}>{enquiryStatusLabel[selected.status]}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {enquiryTypeLabel[selected.type]} enquiry · received {formatDay(selected.receivedAt)}
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">{selected.type === "school_visit" ? "Preferred time" : "Interested in"}</dt>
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
                        disabled={action.pending}
                        onClick={() => selected.status !== s && setStatus(selected.id, s)}
                        aria-pressed={selected.status === s}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition disabled:opacity-60 ${
                          selected.status === s ? "bg-royal-700 text-white ring-royal-700" : "bg-white text-slate-600 ring-royal-100 hover:ring-royal-300"
                        }`}
                      >
                        {enquiryStatusLabel[s]}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Internal notes</p>
                {selected.notes.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {selected.notes.map((n) => (
                      <li key={n.id} className="rounded-xl bg-slate-50 px-4 py-3 text-sm">
                        <p className="whitespace-pre-line text-royal-950">{n.body}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {n.author ?? "Staff"} · {formatDateTime(n.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <label htmlFor="note" className="sr-only">
                  New note
                </label>
                <textarea
                  id="note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className={`${inputCls} mt-3`}
                  placeholder="Only staff can see notes."
                />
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
                <Button variant="outline" icon="check" disabled={!note.trim() || action.pending} onClick={saveNote}>
                  Save note
                </Button>
                {selected.type === "admission" &&
                  (selected.studentId ? (
                    <Link
                      href={`/admin/students/${selected.studentId}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100 sm:ml-auto"
                    >
                      <Icon name="graduation" className="h-4 w-4" />
                      Enrolled · open student record
                    </Link>
                  ) : (
                    <Button
                      icon="plus"
                      className="sm:ml-auto"
                      onClick={() => {
                        enrol.clearError();
                        setEnrolling(true);
                      }}
                    >
                      Admit as student
                    </Button>
                  ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Drawer
        open={enrolling && !!selected}
        onClose={() => setEnrolling(false)}
        size="lg"
        title="Admit as student"
        description={selected ? `From ${selected.name}'s enquiry · ${selected.detail}` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEnrolling(false)}>
              Cancel
            </Button>
            <Button type="submit" form="enrol-form" icon="check" disabled={enrol.pending}>
              {enrol.pending ? "Admitting…" : "Admit learner"}
            </Button>
          </>
        }
      >
        {selected && (
          <form id="enrol-form" key={selected.id} onSubmit={submitEnrol} className="space-y-6">
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Learner</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name">
                  <input name="firstName" required className={inputCls} />
                  <FieldMsg message={fe.firstName} />
                </Field>
                <Field label="Last name">
                  <input name="lastName" required className={inputCls} />
                  <FieldMsg message={fe.lastName} />
                </Field>
                <Field label="Gender">
                  <select name="gender" required defaultValue="" className={inputCls}>
                    <option value="" disabled>
                      Choose…
                    </option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                  <FieldMsg message={fe.gender} />
                </Field>
                <Field label="Date of birth">
                  <input name="dateOfBirth" type="date" required max={todayIso()} className={inputCls} />
                  <FieldMsg message={fe.dateOfBirth} />
                </Field>
                <Field label="Class">
                  <select name="classId" required defaultValue="" className={inputCls}>
                    <option value="" disabled>
                      Choose a class…
                    </option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <FieldMsg message={fe.classId} />
                </Field>
                <Field label="Admitted on" hint="Leave empty for today.">
                  <input name="admittedOn" type="date" className={inputCls} />
                  <FieldMsg message={fe.admittedOn} />
                </Field>
              </div>
              <Field label="Medical notes" hint="Allergies or conditions staff should know about. Optional.">
                <textarea name="medicalNotes" rows={2} className={inputCls} />
              </Field>
            </section>

            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Guardian</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name">
                  <input name="guardianName" required defaultValue={selected.name} className={inputCls} />
                  <FieldMsg message={fe["guardian.fullName"] ?? fe.guardian} />
                </Field>
                <Field label="Relationship">
                  <input name="relationship" defaultValue="Parent" className={inputCls} />
                </Field>
                <Field label="Phone">
                  <input name="guardianPhone" type="tel" required defaultValue={selected.phone ?? ""} className={inputCls} />
                  <FieldMsg message={fe["guardian.phone"]} />
                </Field>
                <Field label="Email">
                  <input name="guardianEmail" type="email" defaultValue={selected.email ?? ""} className={inputCls} />
                  <FieldMsg message={fe["guardian.email"]} />
                </Field>
              </div>
            </section>

            <FormError message={enrol.error} />
          </form>
        )}
      </Drawer>

      <Toast message={action.toast} onDone={() => action.setToast(null)} />
    </>
  );
}
