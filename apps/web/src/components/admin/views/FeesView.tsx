"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import StudentPicker, { ClassSearchBar } from "@/components/admin/StudentPicker";
import Toast from "@/components/admin/Toast";
import {
  Avatar,
  Badge,
  Button,
  ButtonLinkSmall,
  Card,
  EmptyState,
  Field,
  inputCls,
  PageHeader,
  Progress,
  StatCard,
  statusTone,
  Table,
} from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { cedisToPesewas, feesService, formatPesewas, pesewasToCedis } from "@/services";
import type { BalanceRow, FeeSchedule, FeesSummary, Paged, PaymentMethod, PaymentRow, SchoolLevel, StudentRow } from "@/types/api";
import { feeStatusLabel, formatDay, paymentMethodLabel, schoolLevelLabel, todayIso } from "@/utils/labels";

const LEVELS: SchoolLevel[] = ["creche_nursery", "kindergarten", "primary", "jhs"];
const METHODS: PaymentMethod[] = ["mobile_money", "bank_transfer", "cash"];

/** Cedis for an amount input: 125050 → "1250.5". */
const cedisInput = (pesewas: number | null | undefined) => (pesewas ? String(pesewasToCedis(pesewas)) : "");

export default function FeesView({
  tab,
  classId,
  query: initialQuery,
  classes,
  termLabel,
  summary,
  schedule,
  balances,
  payments,
  initialStudent,
}: {
  tab: "balances" | "payments";
  classId: string;
  query: string;
  classes: { id: string; name: string }[];
  termLabel: string;
  summary: FeesSummary;
  schedule: FeeSchedule;
  /** The balances tab's rows (null on the payments tab). */
  balances: BalanceRow[] | null;
  /** The payments tab's page (null on the balances tab). */
  payments: Paged<PaymentRow> | null;
  /** Open "Record payment" for this learner, e.g. from their student page. */
  initialStudent?: Pick<StudentRow, "id" | "admissionNo" | "firstName" | "lastName" | "className" | "balancePesewas" | "feeStatus">;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [recording, setRecording] = useState<string | null>(initialStudent?.id ?? null); // student id, or "" for a blank form
  const [amount, setAmount] = useState(cedisInput(initialStudent?.balancePesewas));
  const [method, setMethod] = useState<PaymentMethod>("mobile_money");
  const [editingFees, setEditingFees] = useState(false);
  const [adjusting, setAdjusting] = useState<BalanceRow | null>(null);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  /** Change the filters in the URL; the server page loads the matching rows. */
  function setParams(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Search as the user types, after a short pause.
  useEffect(() => {
    if (query.trim() === initialQuery) return;
    const t = setTimeout(() => setParams({ q: query.trim() || undefined, page: undefined }), 350);
    return () => clearTimeout(t);
    // setParams reads the latest URL each time; re-running only on typing is intended.
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  function startRecording(id: string, balancePesewas?: number | null) {
    clearError();
    setRecording(id);
    setAmount(cedisInput(balancePesewas));
  }

  const owingCount = summary.learners.owing + summary.learners.partPaid;
  const paymentCount = summary.byMethod.reduce((a, m) => a + m.n, 0);
  const balanceRows = (balances ?? []).filter((b) => b.balancePesewas > 0).sort((a, b) => b.balancePesewas - a.balancePesewas);
  const paymentRows = payments?.items ?? [];
  const pages = payments ? Math.max(1, Math.ceil(payments.total / payments.pageSize)) : 1;
  const levelAmount = (level: SchoolLevel) => schedule.amounts.find((a) => a.level === level)?.amountPesewas ?? 0;

  return (
    <>
      <PageHeader
        title="Fees"
        description={`Billing and payments for ${termLabel}.`}
        actions={
          <>
            <ButtonLinkSmall href="/admin/messages/new?group=owing" variant="outline" icon="message">
              Send reminders
            </ButtonLinkSmall>
            <Button icon="plus" onClick={() => startRecording("")}>
              Record payment
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Expected this term" value={formatPesewas(summary.duePesewas)} icon="file" />
        <StatCard
          label="Collected"
          value={formatPesewas(summary.paidPesewas)}
          icon="wallet"
          tone="green"
          hint={`${paymentCount} payment${paymentCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Outstanding"
          value={formatPesewas(summary.outstandingPesewas)}
          icon="clock"
          tone="red"
          hint={`${owingCount} learner${owingCount === 1 ? "" : "s"} with a balance`}
        />
        <div className="rounded-2xl bg-white p-5 ring-1 ring-royal-100/80">
          <p className="text-sm font-medium text-slate-500">Collection rate</p>
          <p className="mt-2 font-display text-3xl font-semibold text-royal-950">{summary.collectionRate}%</p>
          <div className="mt-3">
            <Progress value={summary.collectionRate} tone="gold" />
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
                  onClick={() => setParams({ tab: k === "balances" ? undefined : k, page: undefined })}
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
              <ClassSearchBar
                classes={classes}
                classId={classId}
                onClass={(v) => setParams({ class: v === "all" ? undefined : v, page: undefined })}
                query={query}
                onQuery={setQuery}
                placeholder={tab === "balances" ? "Search name or ID" : "Search name or receipt"}
              />
            </div>
          </div>

          {tab === "balances" ? (
            balanceRows.length === 0 ? (
              <EmptyState icon="wallet" title="No balances">
                Everyone matching this search is fully paid.
              </EmptyState>
            ) : (
              <Table head={["Student", "Class", "Term fee", "Balance", "Status", ""]}>
                {balanceRows.map((b) => {
                  const name = `${b.firstName} ${b.lastName}`;
                  const status = feeStatusLabel[b.feeStatus];
                  return (
                    <tr key={b.studentId} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3">
                        <Link href={`/admin/students/${b.studentId}`} className="flex items-center gap-3 hover:text-royal-700">
                          <Avatar name={name} size="sm" />
                          <span>
                            <span className="block font-semibold text-royal-950">{name}</span>
                            <span className="block text-xs text-slate-500">{b.admissionNo}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{b.className ?? "—"}</td>
                      <td className="px-5 py-3 tabular-nums text-slate-700">
                        {formatPesewas(b.duePesewas)}
                        {b.discountNote && <span className="block text-xs text-slate-500">{b.discountNote}</span>}
                      </td>
                      <td className="px-5 py-3 font-bold tabular-nums text-rose-600">{formatPesewas(b.balancePesewas)}</td>
                      <td className="px-5 py-3">
                        <Badge tone={statusTone(status)}>{status}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            clearError();
                            setAdjusting(b);
                          }}
                          className="mr-3 text-sm font-semibold text-slate-500 hover:text-royal-800"
                        >
                          Adjust fee
                        </button>
                        <Button variant="outline" className="!px-3 !py-1.5" onClick={() => startRecording(b.studentId, b.balancePesewas)}>
                          Record
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </Table>
            )
          ) : paymentRows.length === 0 ? (
            <EmptyState icon="wallet" title="No payments found" />
          ) : (
            <>
              <Table head={["Date", "Receipt", "Student", "Method", "Amount", ""]}>
                {paymentRows.map((p) => (
                  <tr key={p.id} className={`hover:bg-slate-50/80 ${p.voidedAt ? "opacity-60" : ""}`}>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-700">{formatDay(p.paidOn)}</td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/fees/receipts/${p.id}`} className="font-mono text-xs font-semibold text-royal-700 hover:underline">
                        {p.receiptNo}
                      </Link>
                      {p.voidedAt && (
                        <span className="ml-2">
                          <Badge tone="red">Voided</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/students/${p.studentId}`} className="font-semibold text-royal-950 hover:text-royal-700">
                        {p.studentName}
                      </Link>
                      <span className="block text-xs text-slate-500">{p.className ?? "—"}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{paymentMethodLabel[p.method]}</td>
                    <td className="px-5 py-3 font-bold tabular-nums text-royal-950">{formatPesewas(p.amountPesewas)}</td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/admin/fees/receipts/${p.id}`} className="text-sm font-semibold text-royal-600 hover:text-royal-800">
                        Receipt
                      </Link>
                    </td>
                  </tr>
                ))}
              </Table>
              {pages > 1 && payments && (
                <div className="flex items-center justify-between border-t border-royal-50 px-5 py-3 text-sm">
                  <span className="text-slate-500">
                    Page {payments.page} of {pages} · {payments.total} payments
                  </span>
                  <span className="flex gap-2">
                    <Button
                      variant="outline"
                      className="!px-3 !py-1.5"
                      disabled={payments.page <= 1}
                      onClick={() => setParams({ page: payments.page - 1 > 1 ? String(payments.page - 1) : undefined })}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      className="!px-3 !py-1.5"
                      disabled={payments.page >= pages}
                      onClick={() => setParams({ page: String(payments.page + 1) })}
                    >
                      Next
                    </Button>
                  </span>
                </div>
              )}
            </>
          )}
        </Card>

        <Card title="Fee schedule">
          <ul className="space-y-3">
            {LEVELS.map((level) => (
              <li key={level} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{schoolLevelLabel[level]}</span>
                <span className="font-bold tabular-nums text-royal-950">{formatPesewas(levelAmount(level))}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-royal-50 pt-4 text-xs text-slate-500">Per learner, per term.</p>
          <Button
            variant="outline"
            icon="edit"
            className="mt-4 w-full"
            onClick={() => {
              clearError();
              setEditingFees(true);
            }}
          >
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
            <Button type="submit" form="record-payment" disabled={pending}>
              {pending ? "Saving…" : "Save payment"}
            </Button>
          </>
        }
      >
        {recording !== null && (
          <form
            id="record-payment"
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!recording) {
                setToast("Choose the learner the payment is for");
                return;
              }
              const d = new FormData(e.currentTarget);
              const receipt = await run(
                () =>
                  feesService.recordPayment({
                    studentId: recording,
                    amountPesewas: cedisToPesewas(amount),
                    method,
                    transactionRef: String(d.get("transactionRef") ?? "").trim() || null,
                    paidOn: String(d.get("paidOn") ?? "") || undefined,
                  }),
                { refresh: false },
              );
              // Show the new receipt, ready to print.
              if (receipt) router.push(`/admin/fees/receipts/${receipt.id}`);
            }}
          >
            <div>
              <p className="mb-1.5 text-sm font-semibold text-royal-950">Student</p>
              <StudentPicker
                name="studentId"
                classes={classes}
                value={recording}
                selected={initialStudent ? [initialStudent] : undefined}
                onChange={(id, s) => {
                  setRecording(id);
                  setAmount(cedisInput(s?.balancePesewas));
                }}
                meta={(s) =>
                  s.balancePesewas ? (
                    <span className="font-semibold text-rose-600">owes {formatPesewas(s.balancePesewas)}</span>
                  ) : s.feeStatus === "paid" ? (
                    <span className="font-semibold text-emerald-600">paid</span>
                  ) : null
                }
              />
              {fieldErrors.studentId && <p className="mt-1 text-xs font-medium text-rose-700">{fieldErrors.studentId}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount (GH₵)" hint={fieldErrors.amountPesewas}>
                <input
                  required
                  type="number"
                  min={0.01}
                  step={0.01}
                  name="amount"
                  className={inputCls}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </Field>
              <Field label="Date paid" hint={fieldErrors.paidOn}>
                <input required type="date" name="paidOn" max={todayIso()} className={inputCls} defaultValue={todayIso()} />
              </Field>
            </div>
            <Field label="Method">
              <div className="grid grid-cols-3 gap-2">
                {METHODS.map((m) => (
                  <label
                    key={m}
                    className="flex cursor-pointer items-center justify-center rounded-xl px-2 py-2.5 text-center text-sm font-semibold text-slate-600 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:text-royal-900 has-[:checked]:ring-royal-500"
                  >
                    <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                    {paymentMethodLabel[m]}
                  </label>
                ))}
              </div>
            </Field>
            <Field
              label="Transaction reference"
              hint={fieldErrors.transactionRef ?? (method === "cash" ? "Optional for cash." : "Required for mobile money and bank transfers.")}
            >
              <input name="transactionRef" required={method !== "cash"} maxLength={80} className={inputCls} />
            </Field>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Drawer
        open={editingFees}
        onClose={() => setEditingFees(false)}
        title="Edit fee schedule"
        description={`Per learner, per term. Learners without a discount are re-billed for ${termLabel}.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingFees(false)}>
              Cancel
            </Button>
            <Button type="submit" form="fee-schedule" disabled={pending}>
              {pending ? "Saving…" : "Save fees"}
            </Button>
          </>
        }
      >
        <form
          id="fee-schedule"
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const saved = await run(
              () =>
                feesService.saveSchedule({
                  amounts: LEVELS.map((level) => ({ level, amountPesewas: cedisToPesewas(String(d.get(level) ?? "0")) })),
                }),
              { success: "Fee schedule updated" },
            );
            if (saved) setEditingFees(false);
          }}
        >
          {LEVELS.map((level) => (
            <Field key={level} label={`${schoolLevelLabel[level]} (GH₵)`}>
              <input required type="number" min={0} step={0.01} name={level} defaultValue={pesewasToCedis(levelAmount(level))} className={inputCls} />
            </Field>
          ))}
          <FormError message={error} />
        </form>
      </Drawer>

      <Drawer
        open={adjusting !== null}
        onClose={() => setAdjusting(null)}
        title="Adjust term fee"
        description={adjusting ? `${adjusting.firstName} ${adjusting.lastName}${adjusting.className ? ` · ${adjusting.className}` : ""}` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdjusting(null)}>
              Cancel
            </Button>
            <Button type="submit" form="student-fee" disabled={pending}>
              {pending ? "Saving…" : "Save fee"}
            </Button>
          </>
        }
      >
        {adjusting && (
          <form
            id="student-fee"
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const saved = await run(
                () =>
                  feesService.setStudentFee(adjusting.studentId, {
                    amountPesewas: cedisToPesewas(String(d.get("amount") ?? "0")),
                    discountNote: String(d.get("discountNote") ?? "").trim() || null,
                  }),
                { success: "Term fee updated" },
              );
              if (saved) setAdjusting(null);
            }}
          >
            <Field label="This learner's fee for the term (GH₵)" hint={fieldErrors.amountPesewas}>
              <input required type="number" min={0} step={0.01} name="amount" defaultValue={pesewasToCedis(adjusting.duePesewas)} className={inputCls} />
            </Field>
            <Field label="Reason" hint={fieldErrors.discountNote ?? "e.g. Sibling discount, staff child, scholarship."}>
              <input name="discountNote" maxLength={300} defaultValue={adjusting.discountNote ?? ""} className={inputCls} />
            </Field>
            <p className="text-xs text-slate-500">Already paid: {formatPesewas(adjusting.paidPesewas)}.</p>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
