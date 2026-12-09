"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useAdminMe } from "@/components/admin/data/AdminProviders";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { DetailSkeleton } from "@/components/admin/data/Skeletons";
import PrintButton from "@/components/admin/PrintButton";
import { Badge, ButtonLinkSmall, PageHeader } from "@/components/admin/ui";
import VoidPaymentButton from "@/components/admin/VoidPaymentButton";
import { formatPesewas } from "@/services";
import type { Receipt } from "@/types/api";
import { formatDay, formatDateTime, paymentMethodLabel, termNameLabel } from "@/utils/labels";

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-6 py-2.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`text-right tabular-nums ${strong ? "text-lg font-bold text-royal-950" : "font-semibold text-royal-950"}`}>{value}</dd>
    </div>
  );
}

export default function ReceiptScreen({ id }: { id: string }) {
  const receipt = useQuery(adminQuery("fees", "receipt", id));
  return (
    <Loaded queries={{ receipt }} fallback={<DetailSkeleton />} notFound="This receipt could not be found.">
      {(d) => <ReceiptView receipt={d.receipt} />}
    </Loaded>
  );
}

function ReceiptView({ receipt }: { receipt: Receipt }) {
  const me = useAdminMe();
  const voided = !!receipt.voidedAt;

  return (
    <>
      <title>{`Receipt ${receipt.receiptNo} · Admin | Child Time Preparatory`}</title>
      <div className="print:hidden">
        <PageHeader
          title={`Receipt ${receipt.receiptNo}`}
          back={{ href: "/admin/fees?tab=payments", label: "Payments" }}
          actions={
            <>
              {!voided && me.role === "admin" && <VoidPaymentButton paymentId={receipt.id} receiptNo={receipt.receiptNo} />}
              <ButtonLinkSmall href={`/admin/messages/new?student=${receipt.studentId}`} variant="outline" icon="message">
                Send to guardian
              </ButtonLinkSmall>
              <PrintButton label="Print receipt" />
            </>
          }
        />
        {voided && (
          <p className="mx-auto mb-6 max-w-xl rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">
            <span className="font-semibold">Voided {formatDateTime(receipt.voidedAt)}.</span> {receipt.voidReason}
          </p>
        )}
      </div>

      <article className="mx-auto max-w-xl rounded-2xl bg-white p-8 ring-1 ring-royal-100/80 print:max-w-none print:p-0 print:ring-0">
        <header className="flex items-start justify-between gap-4 border-b border-royal-100 pb-6">
          <div className="flex items-center gap-3">
            <Image src="/childtime-crest.svg" alt="" width={40} height={48} className="h-12 w-auto" />
            <div>
              <p className="font-display text-lg font-semibold text-royal-950">{receipt.school.schoolName}</p>
              <p className="text-xs text-slate-500">{[receipt.school.officePhone, receipt.school.officeEmail].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold-600">Official receipt</p>
            <p className="mt-1 font-mono text-sm font-semibold text-royal-950">{receipt.receiptNo}</p>
            {voided && (
              <p className="mt-1">
                <Badge tone="red">Void</Badge>
              </p>
            )}
          </div>
        </header>

        <dl className="divide-y divide-royal-50 py-4 text-sm">
          <Line label="For learner" value={`${receipt.studentName} (${receipt.admissionNo})`} />
          <Line label="Class" value={receipt.className ?? "—"} />
          <Line label="Term" value={`${termNameLabel[receipt.term.name]}, ${receipt.term.academicYear}`} />
          <Line label="Date paid" value={formatDay(receipt.paidOn, { day: "numeric", month: "long", year: "numeric" })} />
          <Line label="Method" value={paymentMethodLabel[receipt.method]} />
          {receipt.transactionRef && <Line label="Reference" value={receipt.transactionRef} />}
          {receipt.balance && <Line label="Term fee" value={formatPesewas(receipt.balance.duePesewas)} />}
          <Line label="Amount paid" value={formatPesewas(receipt.amountPesewas)} strong />
          {receipt.balance && <Line label="Balance remaining" value={formatPesewas(receipt.balance.balancePesewas)} />}
        </dl>

        <footer className="mt-4 flex items-end justify-between gap-6 border-t border-royal-100 pt-6 text-xs text-slate-500">
          <p>
            Received by the school accounts office{receipt.recordedBy ? ` (${receipt.recordedBy})` : ""}. Keep this receipt for your
            records.
          </p>
          <div className="text-center">
            <div className="mb-1 h-8 w-36 border-b border-slate-300" />
            Accountant
          </div>
        </footer>
      </article>
    </>
  );
}
