"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, Card, EmptyState, Field, inputCls, PageHeader, SearchInput, statusTone } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { settingsService, studentsService } from "@/services";
import type {
  AcademicYearWithTerms,
  AccountRow,
  EditableRole,
  Guardian,
  Permission,
  RolesSettings,
  SchoolSettings,
  StudentRow,
  Term,
  TermDatesInput,
} from "@/types/api";
import { accountStatusLabel, formatDay, roleLabel, termNameLabel } from "@/utils/labels";

export type SettingsSection = "school" | "term" | "access" | "accounts" | "notifications";

const SECTIONS: { id: SettingsSection; label: string }[] = [
  { id: "school", label: "School profile" },
  { id: "term", label: "Academic year" },
  { id: "access", label: "Roles & access" },
  { id: "accounts", label: "Portal accounts" },
  { id: "notifications", label: "Notifications" },
];

const PERMISSION_LABEL: Record<Permission, string> = {
  students: "Students, classes and admissions",
  staff: "Staff records",
  attendance: "Attendance",
  results: "Results and report cards",
  fees: "Fees and payments",
  messages: "Messages and announcements",
  news: "Website news and calendar",
  lesson_plan_approval: "Lesson plan approval",
  settings: "Settings",
};

const STAFF_ROLES = new Set(["admin", "head_teacher", "teacher", "accountant", "support"]);
const ACCOUNT_GROUPS = [
  { id: "staff", label: "Staff" },
  { id: "parent", label: "Parents" },
  { id: "student", label: "Learners" },
] as const;
type AccountGroup = (typeof ACCOUNT_GROUPS)[number]["id"];
const groupOf = (a: AccountRow): AccountGroup => (STAFF_ROLES.has(a.role) ? "staff" : a.role === "parent" ? "parent" : "student");

const NOTIFY: { key: "notifyNewEnquiry" | "notifyAbsenceSms" | "notifyFeeReminders" | "notifyResultsReady"; label: string; hint: string }[] = [
  { key: "notifyNewEnquiry", label: "New website enquiry", hint: "Email the office when an admission or visit request arrives." },
  { key: "notifyAbsenceSms", label: "Absence alerts", hint: "Text the guardian when a learner is marked absent." },
  { key: "notifyFeeReminders", label: "Fee reminders", hint: "Remind families with a balance two weeks before term ends." },
  { key: "notifyResultsReady", label: "Results published", hint: "Tell guardians when report cards are ready." },
];

const termDates = (t: Term) => (t.startsOn && t.endsOn ? `${formatDay(t.startsOn, { day: "numeric", month: "short" })} – ${formatDay(t.endsOn)}` : "Dates to be confirmed");
const text = (d: FormData, k: string) => String(d.get(k) ?? "").trim() || null;

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (on: boolean) => void }) {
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
        onClick={() => onChange(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-royal-600" : "bg-slate-200"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

/** Find a learner by name or admission number, for setting up learner and parent accounts. */
function LearnerSearch({ onPick }: { onPick: (s: StudentRow) => void }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [searchedFor, setSearchedFor] = useState("");

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setRows([]);
      setSearchedFor("");
      return;
    }
    let live = true;
    const t = setTimeout(async () => {
      try {
        const found = await studentsService.search(term);
        if (live) {
          setRows(found.slice(0, 8));
          setSearchedFor(term);
          setErr(null);
        }
      } catch (e) {
        if (live) setErr(e instanceof Error ? e.message : "Could not search the students.");
      }
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  return (
    <div className="space-y-2">
      <SearchInput value={q} onChange={setQ} placeholder="Type a learner's name or student ID" />
      <FormError message={err} />
      {rows.length === 0 && searchedFor !== "" && searchedFor === q.trim() && (
        <p className="px-1 text-sm text-slate-500">No learners match “{searchedFor}”.</p>
      )}
      {rows.length > 0 && (
        <ul className="divide-y divide-royal-50 rounded-xl ring-1 ring-royal-100">
          {rows.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onPick(s)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-royal-50">
                <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-royal-950">
                    {s.firstName} {s.lastName}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {s.admissionNo} · {s.className ?? "No class"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SettingsView({
  section,
  settings,
  years,
  roles,
  accounts,
  canEditRoles,
}: {
  section: SettingsSection;
  settings: SchoolSettings;
  years: AcademicYearWithTerms[];
  roles: RolesSettings;
  accounts: AccountRow[];
  canEditRoles: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  const [newYear, setNewYear] = useState(false);
  const [editingTerm, setEditingTerm] = useState<{ term: Term; year: string } | null>(null);
  const [role, setRole] = useState<EditableRole | null>(null);
  const [notify, setNotify] = useState(() => Object.fromEntries(NOTIFY.map((n) => [n.key, settings[n.key]])) as Record<(typeof NOTIFY)[number]["key"], boolean>);
  const [accountGroup, setAccountGroup] = useState<AccountGroup>("staff");
  const [accountQuery, setAccountQuery] = useState("");
  const [learnerAccount, setLearnerAccount] = useState<StudentRow | "pick" | null>(null);
  const [parentAccount, setParentAccount] = useState<{ student: StudentRow; guardians: Guardian[] } | "pick" | null>(null);
  const [setupLink, setSetupLink] = useState<{ message: string; link?: string } | null>(null);

  // Keep the switches in step after a save refreshes the page data.
  useEffect(() => {
    setNotify(Object.fromEntries(NOTIFY.map((n) => [n.key, settings[n.key]])) as typeof notify);
  }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps

  function go(next: SettingsSection) {
    clearError();
    router.replace(next === "school" ? pathname : `${pathname}?section=${next}`, { scroll: false });
  }

  function closeDrawers() {
    clearError();
    setNewYear(false);
    setEditingTerm(null);
    setRole(null);
    setLearnerAccount(null);
    setParentAccount(null);
  }

  const aq = accountQuery.trim().toLowerCase();
  const shownAccounts = accounts.filter(
    (a) => groupOf(a) === accountGroup && (!aq || `${a.name ?? ""} ${a.email ?? ""} ${a.phone ?? ""} ${a.loginCode ?? ""}`.toLowerCase().includes(aq)),
  );
  const count = (g: AccountGroup) => accounts.filter((a) => groupOf(a) === g);
  const signedUp = (g: AccountGroup) => count(g).filter((a) => a.status === "active").length;
  const roleRow = role ? roles.roles.find((r) => r.role === role) : null;
  const anyDrawer = newYear || !!editingTerm || !!role || !!learnerAccount || !!parentAccount;

  async function pickParentLearner(s: StudentRow) {
    const detail = await run(() => studentsService.get(s.id), { refresh: false });
    if (detail) setParentAccount({ student: s, guardians: detail.guardians });
  }

  return (
    <>
      <PageHeader title="Settings" description="School details, terms, staff permissions and notifications." />

      <div className="grid gap-6 lg:grid-cols-4">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition ${
                section === s.id ? "bg-white text-royal-900 shadow-sm ring-1 ring-royal-100" : "text-slate-600 hover:bg-white/60"
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="space-y-4 lg:col-span-3">
          {!anyDrawer && <FormError message={error} />}

          {section === "school" && (
            <Card title="School profile">
              <form
                key={settings.updatedAt}
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  run(
                    () =>
                      settingsService.update({
                        schoolName: String(d.get("schoolName") ?? "").trim(),
                        motto: text(d, "motto"),
                        officePhone: text(d, "officePhone"),
                        officeEmail: text(d, "officeEmail"),
                        address: text(d, "address"),
                        reportCardFooter: text(d, "reportCardFooter"),
                      }),
                    { success: "School profile saved" },
                  );
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="School name" hint={fieldErrors.schoolName}>
                    <input name="schoolName" required maxLength={200} className={inputCls} defaultValue={settings.schoolName} />
                  </Field>
                  <Field label="Motto" hint={fieldErrors.motto}>
                    <input name="motto" maxLength={200} className={inputCls} defaultValue={settings.motto ?? ""} />
                  </Field>
                  <Field label="Office phone" hint={fieldErrors.officePhone}>
                    <input name="officePhone" maxLength={40} className={inputCls} defaultValue={settings.officePhone ?? ""} />
                  </Field>
                  <Field label="Office email" hint={fieldErrors.officeEmail}>
                    <input name="officeEmail" className={inputCls} type="email" defaultValue={settings.officeEmail ?? ""} />
                  </Field>
                </div>
                <Field label="Address" hint={fieldErrors.address}>
                  <input name="address" maxLength={400} className={inputCls} defaultValue={settings.address ?? ""} />
                </Field>
                <Field label="Report card footer" hint={fieldErrors.reportCardFooter ?? "Printed at the bottom of every report card."}>
                  <textarea name="reportCardFooter" maxLength={500} className={inputCls} rows={2} defaultValue={settings.reportCardFooter ?? ""} />
                </Field>
                <div className="flex justify-end">
                  <Button type="submit" disabled={pending}>
                    {pending ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {section === "term" &&
            (years.length === 0 ? (
              <Card title="Academic year" action={<Button variant="outline" icon="plus" onClick={() => setNewYear(true)}>New academic year</Button>}>
                <EmptyState icon="calendar" title="No academic years yet">Create the first year and its term dates.</EmptyState>
              </Card>
            ) : (
              years.map((y, i) => (
                <Card
                  key={y.id}
                  title={`Academic year ${y.name}`}
                  action={
                    i === 0 ? (
                      <Button variant="outline" icon="plus" onClick={() => setNewYear(true)}>
                        New academic year
                      </Button>
                    ) : y.isCurrent ? (
                      <Badge tone="green">Current year</Badge>
                    ) : undefined
                  }
                >
                  <p className="text-sm text-slate-500">
                    {formatDay(y.startsOn)} – {formatDay(y.endsOn)}
                    {i === 0 && y.isCurrent && " · current year"}
                  </p>
                  <ul className="mt-2 divide-y divide-royal-50">
                    {y.terms.map((t) => (
                      <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div>
                          <p className="font-semibold text-royal-950">{termNameLabel[t.name]}</p>
                          <p className="text-sm text-slate-500">{termDates(t)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" icon="edit" onClick={() => setEditingTerm({ term: t, year: y.name })}>
                            Dates
                          </Button>
                          {t.isCurrent ? (
                            <Badge tone="green">Current term</Badge>
                          ) : (
                            <Button
                              variant="ghost"
                              disabled={pending}
                              onClick={async () => {
                                if (!window.confirm(`Make ${termNameLabel[t.name]} ${y.name} the current term? Learners are billed for it from the fee schedule.`)) return;
                                const r = await run(() => settingsService.makeCurrentTerm(t.id));
                                if (r) {
                                  setToast(`${termNameLabel[t.name]} is now the current term · ${r.billed} learners billed`);
                                  // The term badge in the top bar comes from the server layout.
                                  router.refresh();
                                }
                              }}
                            >
                              Make current
                            </Button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))
            ))}

          {section === "access" && (
            <Card title="Roles & access" padded={false}>
              <ul className="divide-y divide-royal-50">
                <li className="flex flex-col gap-1 px-5 py-4">
                  <p className="font-semibold text-royal-950">{roleLabel.admin}</p>
                  <p className="text-sm text-slate-500">Everything, including settings and staff accounts.</p>
                </li>
                {roles.roles.map((r) => (
                  <li key={r.role} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-royal-950">{roleLabel[r.role]}</p>
                      <p className="text-sm text-slate-500">
                        {r.permissions.length ? r.permissions.map((p) => PERMISSION_LABEL[p]).join(", ") : "No admin portal areas"}
                        {r.role === "teacher" && " · their own classes in the staff portal"}
                      </p>
                    </div>
                    {canEditRoles && (
                      <Button variant="ghost" icon="edit" onClick={() => setRole(r.role)}>
                        Edit
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {!canEditRoles && <p className="border-t border-royal-50 px-5 py-3 text-xs text-slate-500">Only an administrator can change what roles can do.</p>}
            </Card>
          )}

          {section === "accounts" && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                {ACCOUNT_GROUPS.map((g) => (
                  <Card key={g.id}>
                    <p className="text-sm text-slate-500">{g.label} accounts</p>
                    <p className="mt-1 font-display text-3xl font-semibold text-royal-950">{signedUp(g.id)}</p>
                    <p className="text-xs text-slate-500">
                      active of {count(g.id).length} {g.id === "staff" ? "staff accounts" : "set up"}
                    </p>
                  </Card>
                ))}
              </div>

              <Card
                title="Sign-in accounts"
                padded={false}
                action={<SearchInput value={accountQuery} onChange={setAccountQuery} placeholder="Search accounts" />}
              >
                <div className="flex gap-1 border-b border-royal-50 px-5 py-3">
                  {ACCOUNT_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setAccountGroup(g.id)}
                      aria-pressed={accountGroup === g.id}
                      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                        accountGroup === g.id ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {shownAccounts.length === 0 ? (
                  <EmptyState icon="user" title="No accounts here" />
                ) : (
                  <ul className="divide-y divide-royal-50">
                    {shownAccounts.map((a) => (
                      <li key={a.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                        <div className="flex flex-1 items-center gap-3">
                          <Avatar name={a.name ?? "?"} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-royal-950">{a.name ?? "Unnamed"}</p>
                            <p className="truncate text-xs text-slate-500">
                              {[a.email ?? a.phone ?? a.loginCode, roleLabel[a.role], a.lastSignInAt ? `last signed in ${formatDay(a.lastSignInAt)}` : "never signed in"]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                        </div>
                        <Badge tone={a.status === "active" ? "green" : a.status === "invited" ? "royal" : statusTone(accountStatusLabel[a.status])}>
                          {accountStatusLabel[a.status]}
                        </Badge>
                        <div className="flex gap-2">
                          {a.email && (
                            <Button
                              variant="ghost"
                              disabled={pending}
                              onClick={async () => {
                                const r = await run(() => settingsService.sendLink(a.id), { refresh: false });
                                if (r) setToast(r.message);
                              }}
                            >
                              {a.status === "invited" ? "Resend invite" : "Reset password"}
                            </Button>
                          )}
                          {groupOf(a) === "staff" ? (
                            a.staffId && (
                              <Link href={`/admin/staff/${a.staffId}`} className="inline-flex items-center rounded-xl px-3 text-sm font-semibold text-royal-600 hover:bg-royal-50">
                                Manage
                              </Link>
                            )
                          ) : (
                            <>
                              {a.role === "student" && a.studentId && (
                                <Button
                                  variant="ghost"
                                  onClick={() =>
                                    setLearnerAccount({ id: a.studentId!, firstName: a.name ?? "", lastName: "", admissionNo: a.loginCode ?? "" } as StudentRow)
                                  }
                                >
                                  Set password
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                disabled={pending}
                                onClick={() =>
                                  run(() => settingsService.setAccountStatus(a.id, a.status === "paused" ? "active" : "paused"), {
                                    success: a.status === "paused" ? "Access restored" : "Access paused",
                                  })
                                }
                              >
                                {a.status === "paused" ? "Restore" : "Pause"}
                              </Button>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title="Parent and learner sign-in">
                <p className="text-sm text-slate-600">
                  Parents get a link to set their password (by email, or a link to text them when there is no email). Learners sign in with their student ID
                  and a password the school gives them.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" icon="message" onClick={() => setParentAccount("pick")}>
                    Set up a parent account
                  </Button>
                  <Button variant="outline" icon="lock" onClick={() => setLearnerAccount("pick")}>
                    Set up a learner account
                  </Button>
                </div>
              </Card>
            </>
          )}

          {section === "notifications" && (
            <Card title="Notifications">
              <div className="divide-y divide-royal-50">
                {NOTIFY.map((n) => (
                  <Toggle key={n.key} label={n.label} hint={n.hint} on={notify[n.key]} onChange={(on) => setNotify((s) => ({ ...s, [n.key]: on }))} />
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button disabled={pending} onClick={() => run(() => settingsService.update(notify), { success: "Preferences saved" })}>
                  {pending ? "Saving…" : "Save preferences"}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Drawer
        open={newYear}
        onClose={closeDrawers}
        title="New academic year"
        description="Set the year and, if known, the term dates. Term dates can be added later."
        footer={
          <>
            <Button variant="ghost" onClick={closeDrawers}>
              Cancel
            </Button>
            <Button type="submit" form="new-year" disabled={pending}>
              {pending ? "Creating…" : "Create year"}
            </Button>
          </>
        }
      >
        {newYear && (
          <form
            id="new-year"
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const dates = (t: string): TermDatesInput => ({ startsOn: text(d, `${t}Start`), endsOn: text(d, `${t}End`) });
              const done = await run(
                () =>
                  settingsService.createYear({
                    name: String(d.get("name") ?? "").trim(),
                    startsOn: String(d.get("startsOn")),
                    endsOn: String(d.get("endsOn")),
                    terms: { first: dates("first"), second: dates("second"), third: dates("third") },
                  }),
                { success: "Academic year created" },
              );
              if (done) setNewYear(false);
            }}
          >
            <Field label="Academic year" hint={fieldErrors.name ?? "For example 2027/2028."}>
              <input name="name" required pattern="\d{4}/\d{4}" className={inputCls} placeholder="2027/2028" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Year starts" hint={fieldErrors.startsOn}>
                <input name="startsOn" required type="date" className={inputCls} />
              </Field>
              <Field label="Year ends" hint={fieldErrors.endsOn}>
                <input name="endsOn" required type="date" className={inputCls} />
              </Field>
            </div>
            {(["first", "second", "third"] as const).map((t) => (
              <fieldset key={t} className="grid gap-4 sm:grid-cols-2">
                <legend className="mb-2 text-sm font-bold text-royal-950">{termNameLabel[t]}</legend>
                <Field label="Starts">
                  <input name={`${t}Start`} type="date" className={inputCls} />
                </Field>
                <Field label="Ends">
                  <input name={`${t}End`} type="date" className={inputCls} />
                </Field>
              </fieldset>
            ))}
            <p className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-600">
              Learners stay in their classes; move them to their new classes from the Classes page when the year starts.
            </p>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Drawer
        open={editingTerm !== null}
        onClose={closeDrawers}
        title={editingTerm ? `${termNameLabel[editingTerm.term.name]} ${editingTerm.year}` : "Term dates"}
        description="A term needs both dates before it can be made current."
        footer={
          <>
            <Button variant="ghost" onClick={closeDrawers}>
              Cancel
            </Button>
            <Button type="submit" form="term-dates" disabled={pending}>
              {pending ? "Saving…" : "Save dates"}
            </Button>
          </>
        }
      >
        {editingTerm && (
          <form
            id="term-dates"
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const done = await run(() => settingsService.updateTerm(editingTerm.term.id, { startsOn: text(d, "startsOn"), endsOn: text(d, "endsOn") }), {
                success: "Term dates saved",
              });
              if (done) setEditingTerm(null);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Starts" hint={fieldErrors.startsOn}>
                <input name="startsOn" type="date" defaultValue={editingTerm.term.startsOn ?? ""} className={inputCls} />
              </Field>
              <Field label="Ends" hint={fieldErrors.endsOn}>
                <input name="endsOn" type="date" defaultValue={editingTerm.term.endsOn ?? ""} className={inputCls} />
              </Field>
            </div>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Drawer
        open={role !== null}
        onClose={closeDrawers}
        title={role ? `${roleLabel[role]} permissions` : "Permissions"}
        description="Choose which admin portal areas people with this role can open."
        footer={
          <>
            <Button variant="ghost" onClick={closeDrawers}>
              Cancel
            </Button>
            <Button type="submit" form="role-perms" disabled={pending}>
              {pending ? "Saving…" : "Save permissions"}
            </Button>
          </>
        }
      >
        {role && roleRow && (
          <form
            id="role-perms"
            className="divide-y divide-royal-50"
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const chosen = roles.permissions.filter((p) => d.get(p) === "on");
              const done = await run(() => settingsService.setRolePermissions(role, chosen), { success: "Permissions saved" });
              if (done) setRole(null);
            }}
          >
            {roles.permissions.map((p) => (
              <label key={p} className="flex cursor-pointer items-center justify-between gap-4 py-3 text-sm">
                <span className="font-semibold text-royal-950">{PERMISSION_LABEL[p]}</span>
                <input type="checkbox" name={p} defaultChecked={roleRow.permissions.includes(p)} className="h-4 w-4 accent-royal-700" />
              </label>
            ))}
            <div className="pt-3">
              <FormError message={error} />
            </div>
          </form>
        )}
      </Drawer>

      <Drawer
        open={learnerAccount !== null}
        onClose={closeDrawers}
        title="Learner account"
        description="The learner signs in with their student ID and this password."
        footer={
          learnerAccount && learnerAccount !== "pick" ? (
            <>
              <Button variant="ghost" onClick={closeDrawers}>
                Cancel
              </Button>
              <Button type="submit" form="learner-account" disabled={pending}>
                {pending ? "Saving…" : "Save password"}
              </Button>
            </>
          ) : undefined
        }
      >
        {learnerAccount === "pick" && <LearnerSearch onPick={(s) => setLearnerAccount(s)} />}
        {learnerAccount && learnerAccount !== "pick" && (
          <form
            id="learner-account"
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const password = String(new FormData(e.currentTarget).get("password") ?? "");
              const r = await run(() => settingsService.setStudentAccount(learnerAccount.id, password));
              if (r) {
                setLearnerAccount(null);
                setToast(`Saved. ${learnerAccount.firstName} signs in with ${r.loginCode}.`);
              }
            }}
          >
            <p className="rounded-xl bg-royal-50 px-4 py-3 text-sm font-semibold text-royal-900">
              {`${learnerAccount.firstName} ${learnerAccount.lastName}`.trim()}
              {learnerAccount.admissionNo && <span className="font-normal text-slate-600"> · {learnerAccount.admissionNo}</span>}
            </p>
            <Field label="New password" hint={fieldErrors.password ?? "At least 8 characters. Give it to the learner privately."}>
              <input name="password" type="text" required minLength={8} autoComplete="off" className={inputCls} />
            </Field>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Drawer open={parentAccount !== null} onClose={closeDrawers} title="Parent account" description="Find the learner, then choose the guardian.">
        {parentAccount === "pick" && (
          <div className="space-y-3">
            <LearnerSearch onPick={pickParentLearner} />
            <FormError message={error} />
          </div>
        )}
        {parentAccount && parentAccount !== "pick" && (
          <div className="space-y-4">
            <p className="rounded-xl bg-royal-50 px-4 py-3 text-sm font-semibold text-royal-900">
              Guardians of {parentAccount.student.firstName} {parentAccount.student.lastName}
            </p>
            <ul className="divide-y divide-royal-50 rounded-xl ring-1 ring-royal-100">
              {parentAccount.guardians.map((g) => (
                <li key={g.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-royal-950">{[g.title, g.fullName].filter(Boolean).join(" ")}</p>
                    <p className="truncate text-xs text-slate-500">{[g.phone, g.email].filter(Boolean).join(" · ")}</p>
                  </div>
                  {g.userId ? (
                    <Badge tone="green">Has an account</Badge>
                  ) : (
                    <Button
                      variant="outline"
                      disabled={pending}
                      onClick={async () => {
                        const r = await run(() => settingsService.createGuardianAccount(g.id));
                        if (r) {
                          setParentAccount(null);
                          setSetupLink({ message: r.message, link: r.setupLink });
                        }
                      }}
                    >
                      Create account
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <FormError message={error} />
          </div>
        )}
      </Drawer>

      <Drawer open={setupLink !== null} onClose={() => setSetupLink(null)} title="Parent account created">
        {setupLink && (
          <div className="space-y-4 text-sm text-slate-700">
            <p>{setupLink.message}</p>
            {setupLink.link && (
              <>
                <input readOnly value={setupLink.link} onFocus={(e) => e.currentTarget.select()} className={inputCls} aria-label="Set-up link" />
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(setupLink.link!).then(() => setToast("Link copied"), () => undefined);
                  }}
                >
                  Copy link
                </Button>
              </>
            )}
          </div>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
