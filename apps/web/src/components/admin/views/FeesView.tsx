"use client";

import Link from "next/link";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  inputCls,
  PageHeader,
  Progress,
  SearchInput,
  StatCard,
  statusTone,
  Table,
} from "@/components/admin/ui";
import {
  cedis,
  CURRENT_TERM,
  feeBalance,
  findClass,
  findStudent,
  formatDate,
  payments,
  students,
  studentName,
  TERM_FEES,
  termFeeFor,
} from "@/utils/admin-data";

export default function FeesView() {
  const [tab, setTab] = useState<"balances" | "payments">("balances");
  const [query, setQuery] = useState("");
  const [recording, setRecording] = useState<string | null>(null); // student id, or "" for a blank form
  const [toast, setToast] = useState<string | null>(null);

  const active = students.filter((s) => s.status === "Active");
  const expected = active.reduce((a, s) => a + termFeeFor(s.classId), 0);
  const collected = payments.reduce((a, p) => a + p.amount, 0);
  const outstanding = active.reduce((a, s) => a + feeBalance(s), 0);
  const owing = active.filter((s) => feeBalance(s) > 0).sort((a, b) => feeBalance(b) - feeBalance(a));

  const q = query.trim().toLowerCase();
  const balanceRows = owing.filter((s) => !q || `${studentName(s)} ${s.id}`.toLowerCase().includes(q));
  const paymentRows = payments.filter((p) => {
    const s = findStudent(p.studentId)!;
    return !q || `${studentName(s)} ${p.reference}`.toLowerCase().includes(q);
  });

  return (
    <>
      <PageHeader
        title="Fees"
        description={`Billing and payments for ${CURRENT_TERM}.`}
        actions={
          <>
            <Button variant="outline" icon="message" onClick={() => setToast(`Reminders queued for ${owing.length} families (preview only)`)}>
              Send reminders
            </Button>
            <Button icon="plus" onClick={() => setRecording("")}>
              Record payment
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Expected this term" value={cedis(expected)} icon="file" />
        <StatCard label="Collected" value={cedis(collected)} icon="wallet" tone="green" hint={`${payments.length} payments`} />
        <StatCard label="Outstanding" value={cedis(outstanding)} icon="clock" tone="red" hint={`${owing.length} learners with a balance`} />
        <div className="rounded-2xl bg-white p-5 ring-1 ring-royal-100/80">
          <p className="text-sm font-medium text-slate-500">Collection rate</p>
          <p className="mt-2 font-display text-3xl font-semibold text-royal-950">{Math.round((collected / expected) * 100)}%</p>
          <div className="mt-3">
            <Progress value={(collected / expected) * 100} tone="gold" />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-4">
        <Card padded={false} className="xl:col-span-3">
          <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {(
                [
                  ["balances", "Outstanding balances"],
                  ["payments", "Payments received"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  aria-pressed={tab === k}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    tab === k ? "bg-white text-royal-900 shadow-sm" : "text-slate-500 hover:text-royal-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="sm:ml-auto">
              <SearchInput value={query} onChange={setQuery} placeholder={tab === "balances" ? "Search student" : "Search student or receipt"} />
            </div>
          </div>

          {tab === "balances" ? (
            balanceRows.length === 0 ? (
              <EmptyState icon="wallet" title="No balances">Everyone matching this search is fully paid.</EmptyState>
            ) : (
              <Table head={["Student", "Class", "Term fee", "Balance", "Status", ""]}>
                {balanceRows.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3">
                      <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3 hover:text-royal-700">
                        <Avatar name={studentName(s)} size="sm" />
                        <span>
                          <span className="block font-semibold text-royal-950">{studentName(s)}</span>
                          <span className="block text-xs text-slate-500">{s.guardianPhone}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{findClass(s.classId)?.name}</td>
                    <td className="px-5 py-3 tabular-nums text-slate-700">{cedis(termFeeFor(s.classId))}</td>
                    <td className="px-5 py-3 font-bold tabular-nums text-rose-600">{cedis(feeBalance(s))}</td>
                    <td className="px-5 py-3">
                      <Badge tone={statusTone(s.feeStatus)}>{s.feeStatus}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button variant="outline" className="!px-3 !py-1.5" onClick={() => setRecording(s.id)}>
                        Record
                      </Button>
                    </td>
                  </tr>
                ))}
              </Table>
            )
          ) : paymentRows.length === 0 ? (
            <EmptyState icon="wallet" title="No payments found" />
          ) : (
            <Table head={["Date", "Receipt", "Student", "Method", "Amount"]}>
              {paymentRows.map((p) => {
                const s = findStudent(p.studentId)!;
                return (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-700">{formatDate(p.paidOn)}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{p.reference}</td>
                    <td className="px-5 py-3 font-semibold text-royal-950">{studentName(s)}</td>
                    <td className="px-5 py-3 text-slate-700">{p.method}</td>
                    <td className="px-5 py-3 font-bold tabular-nums text-royal-950">{cedis(p.amount)}</td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>

        <Card title="Fee schedule">
          <ul className="space-y-3">
            {Object.entries(TERM_FEES).map(([level, fee]) => (
              <li key={level} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{level}</span>
                <span className="font-bold tabular-nums text-royal-950">{cedis(fee)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-royal-50 pt-4 text-xs text-slate-500">Per learner, per term. Sample figures.</p>
          <Button variant="outline" icon="edit" className="mt-4 w-full" onClick={() => setToast("Fee editing will be available once records are connected")}>
            Edit fees
          </Button>
        </Card>
      </div>

      <Drawer
        open={recording !== null}
        onClose={() => setRecording(null)}
        title="Record payment"
        description="A receipt number is created when the payment is saved."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRecording(null)}>
              Cancel
            </Button>
            <Button type="submit" form="record-payment">
              Save payment
            </Button>
          </>
        }
      >
        {recording !== null && (
          <form
            id="record-payment"
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              setRecording(null);
              setToast("Payment recorded (preview only, nothing was stored)");
            }}
          >
            <Field label="Student">
              <select required className={inputCls} defaultValue={recording}>
                <option value="" disabled>
                  Select a student
                </option>
                {active.map((s) => (
                  <option key={s.id} value={s.id}>
                    {studentName(s)} · {findClass(s.classId)?.name} {feeBalance(s) ? `· owes ${cedis(feeBalance(s))}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount (GH₵)">
                <input
                  required
                  type="number"
                  min={1}
                  className={inputCls}
                  defaultValue={recording ? feeBalance(findStudent(recording)!) : undefined}
                />
              </Field>
              <Field label="Date paid">
                <input required type="date" className={inputCls} defaultValue={new Date().toISOString().slice(0, 10)} />
              </Field>
            </div>
            <Field label="Method">
              <div className="grid grid-cols-3 gap-2">
                {["Mobile money", "Bank transfer", "Cash"].map((m, i) => (
                  <label
                    key={m}
                    className="flex cursor-pointer items-center justify-center rounded-xl px-2 py-2.5 text-center text-sm font-semibold text-slate-600 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:text-royal-900 has-[:checked]:ring-royal-500"
                  >
                    <input type="radio" name="method" value={m} defaultChecked={i === 0} className="sr-only" />
                    {m}
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Transaction reference" hint="MoMo or bank reference, if any.">
              <input className={inputCls} />
            </Field>
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
