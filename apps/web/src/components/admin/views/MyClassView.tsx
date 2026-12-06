"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, ButtonLinkSmall, Card, EmptyState, Field, inputCls, PageHeader, Progress, SearchInput, Table } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Student } from "@/types/admin";
import { classes, formatDate, gradeFor, sampleResults, students, studentName, subjects } from "@/utils/admin-data";

// A class teacher's view of their own class. Fees are deliberately left out: teachers see
// attendance, results and guardian contacts only.

function averageFor(s: Student) {
  const totals = subjects.map((sub) => {
    const r = sampleResults(s.classId, sub.id).find((x) => x.studentId === s.id);
    return r ? r.classScore + r.examScore : 0;
  });
  return Math.round(totals.reduce((a, t) => a + t, 0) / totals.length);
}

export default function MyClassView({ classId }: { classId: string | null }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Student | null>(null);
  const [messaging, setMessaging] = useState<Student | "all" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const cls = classes.find((c) => c.id === classId);
  if (!cls) {
    return (
      <>
        <PageHeader title="My class" />
        <Card>
          <EmptyState icon="users" title="You are not a class teacher">
            Your subject classes are on the Results and Timetable pages.
          </EmptyState>
        </Card>
      </>
    );
  }

  const roll = students.filter((s) => s.classId === cls.id && s.status === "Active");
  const q = query.trim().toLowerCase();
  const list = roll.filter((s) => !q || `${studentName(s)} ${s.guardian}`.toLowerCase().includes(q));
  const avgAttendance = Math.round(roll.reduce((a, s) => a + s.attendance, 0) / roll.length);
  const girls = roll.filter((s) => s.gender === "Female").length;

  return (
    <>
      <PageHeader
        title={`My class · ${cls.name}`}
        description={`${cls.room} · ${roll.length} learners · ${girls} girls, ${roll.length - girls} boys`}
        actions={
          <>
            <Button variant="outline" icon="message" onClick={() => setMessaging("all")}>
              Message all guardians
            </Button>
            <ButtonLinkSmall href="/staff/attendance" icon="clipboard">
              Take register
            </ButtonLinkSmall>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500">Average attendance</p>
          <p className="mt-1 font-display text-3xl font-semibold text-royal-950">{avgAttendance}%</p>
          <div className="mt-3">
            <Progress value={avgAttendance} tone="green" />
          </div>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Below 88% attendance</p>
          <p className="mt-1 font-display text-3xl font-semibold text-rose-600">{roll.filter((s) => s.attendance < 88).length}</p>
          <p className="mt-2 text-xs text-slate-500">Consider contacting these families</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Birthdays this month</p>
          <p className="mt-1 font-display text-3xl font-semibold text-royal-950">
            {roll.filter((s) => s.dateOfBirth.slice(5, 7) === "12").length}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {roll
              .filter((s) => s.dateOfBirth.slice(5, 7) === "12")
              .map((s) => s.firstName)
              .join(", ") || "None in December"}
          </p>
        </Card>
      </div>

      <Card padded={false}>
        <div className="border-b border-royal-50 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search learner or guardian" />
        </div>
        <Table head={["Learner", "Guardian", "Attendance", "Term average", ""]}>
          {list.map((s) => {
            const avg = averageFor(s);
            return (
              <tr key={s.id} className="hover:bg-slate-50/80">
                <td className="px-5 py-3">
                  <button type="button" onClick={() => setSelected(s)} className="flex items-center gap-3 text-left">
                    <Avatar name={studentName(s)} size="sm" />
                    <span>
                      <span className="block font-semibold text-royal-950 hover:text-royal-700">{studentName(s)}</span>
                      <span className="block text-xs text-slate-500">{s.gender}</span>
                    </span>
                  </button>
                </td>
                <td className="px-5 py-3">
                  <span className="block text-slate-700">{s.guardian}</span>
                  <a href={`tel:${s.guardianPhone.replace(/\s/g, "")}`} className="block text-xs text-slate-500 hover:text-royal-700">
                    {s.guardianPhone}
                  </a>
                </td>
                <td className="px-5 py-3">
                  <span className={`font-semibold tabular-nums ${s.attendance < 88 ? "text-rose-600" : "text-royal-950"}`}>{s.attendance}%</span>
                </td>
                <td className="px-5 py-3">
                  <Badge tone={avg >= 70 ? "green" : avg >= 50 ? "royal" : "red"}>
                    {avg}% · Grade {gradeFor(avg).grade}
                  </Badge>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setMessaging(s)}
                    aria-label={`Message ${s.guardian}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-royal-50 hover:text-royal-700"
                  >
                    <Icon name="message" className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            );
          })}
        </Table>
      </Card>

      <Drawer open={selected !== null} onClose={() => setSelected(null)} title={selected ? studentName(selected) : ""} description={cls.name}>
        {selected && (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate-500">Date of birth</dt>
                <dd className="font-semibold text-royal-950">{formatDate(selected.dateOfBirth)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Attendance</dt>
                <dd className="font-semibold text-royal-950">{selected.attendance}%</dd>
              </div>
              <div>
                <dt className="text-slate-500">Guardian</dt>
                <dd className="font-semibold text-royal-950">{selected.guardian}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-semibold text-royal-950">{selected.guardianPhone}</dd>
              </div>
            </dl>
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Results this term</p>
              <ul className="space-y-3">
                {subjects.map((sub) => {
                  const r = sampleResults(selected.classId, sub.id).find((x) => x.studentId === selected.id);
                  const total = r ? r.classScore + r.examScore : 0;
                  return (
                    <li key={sub.id}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-slate-700">{sub.name}</span>
                        <span className="font-semibold tabular-nums text-royal-950">{total}</span>
                      </div>
                      <Progress value={total} tone={total >= 70 ? "green" : total >= 50 ? "royal" : "red"} />
                    </li>
                  );
                })}
              </ul>
            </div>
            <Field label="Class teacher's remark" hint="Printed on the report card.">
              <textarea rows={3} className={inputCls} placeholder="e.g. A hardworking learner who participates well in class." />
            </Field>
            <Button className="w-full" onClick={() => setToast("Remark saved (preview only)")}>
              Save remark
            </Button>
          </div>
        )}
      </Drawer>

      <Drawer
        open={messaging !== null}
        onClose={() => setMessaging(null)}
        title={messaging === "all" ? `Message all ${cls.name} guardians` : "Message guardian"}
        description={messaging && messaging !== "all" ? `${messaging.guardian} · ${messaging.guardianPhone}` : `${roll.length} families`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setMessaging(null)}>
              Cancel
            </Button>
            <Button type="submit" form="guardian-message" icon="message">
              Send
            </Button>
          </>
        }
      >
        {messaging !== null && (
          <form
            id="guardian-message"
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              setMessaging(null);
              setToast("Message sent (preview only, nothing was sent)");
            }}
          >
            <Field label="Send by">
              <div className="grid grid-cols-2 gap-2">
                {["SMS", "Email"].map((m, i) => (
                  <label
                    key={m}
                    className="flex cursor-pointer items-center justify-center rounded-xl py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:text-royal-900 has-[:checked]:ring-royal-500"
                  >
                    <input type="radio" name="channel" value={m} defaultChecked={i === 0} className="sr-only" />
                    {m}
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Message" hint="Messages are logged and visible to the school office.">
              <textarea required rows={6} className={inputCls} />
            </Field>
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
