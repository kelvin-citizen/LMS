"use client";

import { useState } from "react";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { ACADEMIC_YEAR, CURRENT_TERM } from "@/utils/admin-data";
import { contact, MOTTO, SCHOOL_FULL_NAME } from "@/utils/home-content";

const SECTIONS = [
  { id: "school", label: "School profile" },
  { id: "term", label: "Academic year" },
  { id: "access", label: "Roles & access" },
  { id: "notifications", label: "Notifications" },
] as const;

const ROLE_ACCESS = [
  { role: "Administrator", access: "Everything, including settings and staff accounts" },
  { role: "Head Teacher", access: "Students, staff, results, attendance, announcements" },
  { role: "Teacher", access: "Their own classes: register, results, class list" },
  { role: "Accountant", access: "Fees, payments and receipts" },
];

const TERMS = [
  { name: "First Term", dates: "8 Sep – 17 Dec 2026" },
  { name: "Second Term", dates: "Dates to be confirmed" },
  { name: "Third Term", dates: "Dates to be confirmed" },
];

function Toggle({ label, hint, defaultOn = false }: { label: string; hint: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div>
        <p className="font-semibold text-royal-950">{label}</p>
        <p className="text-sm text-slate-500">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => setOn(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-royal-600" : "bg-slate-200"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

export default function SettingsView() {
  const [section, setSection] = useState<(typeof SECTIONS)[number]["id"]>("school");
  const [toast, setToast] = useState<string | null>(null);
  const saved = () => setToast("Settings saved (preview only)");

  return (
    <>
      <PageHeader title="Settings" description="School details, terms, staff permissions and notifications." />

      <div className="grid gap-6 lg:grid-cols-4">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition ${
                section === s.id ? "bg-white text-royal-900 shadow-sm ring-1 ring-royal-100" : "text-slate-600 hover:bg-white/60"
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="lg:col-span-3">
          {section === "school" && (
            <Card title="School profile">
              <form
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  saved();
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="School name">
                    <input className={inputCls} defaultValue={SCHOOL_FULL_NAME} />
                  </Field>
                  <Field label="Motto">
                    <input className={inputCls} defaultValue={MOTTO} />
                  </Field>
                  <Field label="Office phone">
                    <input className={inputCls} defaultValue={contact.phone} />
                  </Field>
                  <Field label="Office email">
                    <input className={inputCls} type="email" defaultValue={contact.email} />
                  </Field>
                </div>
                <Field label="Address">
                  <input className={inputCls} defaultValue={contact.address ?? contact.locality} />
                </Field>
                <Field label="Report card footer" hint="Printed at the bottom of every report card.">
                  <textarea className={inputCls} rows={2} defaultValue={`${SCHOOL_FULL_NAME} · ${MOTTO}`} />
                </Field>
                <div className="flex justify-end">
                  <Button type="submit">Save changes</Button>
                </div>
              </form>
            </Card>
          )}

          {section === "term" && (
            <Card title={`Academic year ${ACADEMIC_YEAR}`} action={<Button variant="outline" icon="plus">New academic year</Button>}>
              <ul className="divide-y divide-royal-50">
                {TERMS.map((t) => (
                  <li key={t.name} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <p className="font-semibold text-royal-950">{t.name}</p>
                      <p className="text-sm text-slate-500">{t.dates}</p>
                    </div>
                    {t.name === CURRENT_TERM ? (
                      <Badge tone="green">Current term</Badge>
                    ) : (
                      <Button variant="ghost" onClick={saved}>
                        Make current
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-slate-500">First Term dates are from the school&apos;s term calendar. Add the other terms once confirmed.</p>
            </Card>
          )}

          {section === "access" && (
            <Card title="Roles & access" padded={false}>
              <ul className="divide-y divide-royal-50">
                {ROLE_ACCESS.map((r) => (
                  <li key={r.role} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-royal-950">{r.role}</p>
                      <p className="text-sm text-slate-500">{r.access}</p>
                    </div>
                    <Button variant="ghost" icon="edit" onClick={() => setToast("Permission editing comes with authentication")}>
                      Edit
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {section === "notifications" && (
            <Card title="Notifications">
              <div className="divide-y divide-royal-50">
                <Toggle label="New website enquiry" hint="Email the office when an admission or visit request arrives." defaultOn />
                <Toggle label="Absence alerts" hint="Text the guardian when a learner is marked absent." defaultOn />
                <Toggle label="Fee reminders" hint="Remind families with a balance two weeks before term ends." />
                <Toggle label="Results published" hint="Tell guardians when report cards are ready." defaultOn />
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={saved}>Save preferences</Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
