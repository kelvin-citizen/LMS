"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import { Avatar, Badge, Card, EmptyState, PageHeader, statusTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { formatPesewas } from "@/services";
import type { SearchResults } from "@/types/api";
import { enquiryStatusLabel, enquiryTypeLabel, roleLabel, studentStatusLabel } from "@/utils/labels";

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <Card title={`${title} · ${count}`} padded={false}>
      <ul className="divide-y divide-royal-50">{children}</ul>
    </Card>
  );
}

function Row({ href, children }: { href: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
        {children}
        <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-slate-300" />
      </Link>
    </li>
  );
}

export default function SearchScreen({ q }: { q: string }) {
  // The API needs at least 2 characters; shorter searches return nothing without a request.
  const found = useQuery({ ...adminQuery("dashboard", "search", q), placeholderData: keepPreviousData });
  return (
    <Loaded queries={{ found }} fallback={<ListSkeleton />}>
      {(d) => <SearchBody q={q} found={d.found} />}
    </Loaded>
  );
}

function SearchBody({ q, found }: { q: string; found: SearchResults }) {
  const foundStudents = found.students;
  const foundStaff = found.staff;
  const foundClasses = found.classes;
  const foundPayments = found.payments;
  const foundEnquiries = found.enquiries;
  const total = foundStudents.length + foundStaff.length + foundClasses.length + foundPayments.length + foundEnquiries.length;

  return (
    <>
      <PageHeader
        title={q ? `Results for “${q}”` : "Search"}
        description={q ? `${total} match${total === 1 ? "" : "es"} across students, staff, classes, receipts and enquiries.` : "Use the search box at the top of the page."}
      />

      <form action="/admin/search" role="search" className="mb-6 flex max-w-xl gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search students, staff, receipts…"
          aria-label="Search"
          className="w-full rounded-xl border border-royal-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-royal-500 focus:ring-4 focus:ring-royal-100"
        />
        <button type="submit" className="rounded-xl bg-royal-700 px-4 text-sm font-semibold text-white hover:bg-royal-600">
          Search
        </button>
      </form>

      {q && total === 0 ? (
        <Card>
          <EmptyState title="Nothing found">
            {q.length < 2 ? "Type at least 2 characters." : "Check the spelling, or search by admission number (e.g. CT1012) or receipt number."}
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Group title="Students" count={foundStudents.length}>
            {foundStudents.map((s) => (
              <Row key={s.id} href={`/admin/students/${s.id}`}>
                <Avatar name={s.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-royal-950">{s.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {s.admissionNo}
                    {s.className ? ` · ${s.className}` : ""}
                  </span>
                </span>
                {s.status !== "active" && <Badge tone={statusTone(studentStatusLabel[s.status])}>{studentStatusLabel[s.status]}</Badge>}
              </Row>
            ))}
          </Group>
          <Group title="Staff" count={foundStaff.length}>
            {foundStaff.map((s) => (
              <Row key={s.id} href={`/admin/staff/${s.id}`}>
                <Avatar name={s.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-royal-950">{s.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {s.staffNo} · {roleLabel[s.role]}
                  </span>
                </span>
              </Row>
            ))}
          </Group>
          <Group title="Classes" count={foundClasses.length}>
            {foundClasses.map((c) => (
              <Row key={c.id} href={`/admin/classes/${c.id}`}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-royal-950">{c.name}</span>
                </span>
              </Row>
            ))}
          </Group>
          <Group title="Receipts" count={foundPayments.length}>
            {foundPayments.map((p) => (
              <Row key={p.id} href={`/admin/fees/receipts/${p.id}`}>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-sm font-semibold text-royal-950">{p.receiptNo}</span>
                  <span className="block text-xs text-slate-500">{p.studentName}</span>
                </span>
                <span className="text-sm font-bold tabular-nums text-royal-950">{formatPesewas(p.amountPesewas)}</span>
              </Row>
            ))}
          </Group>
          <Group title="Enquiries" count={foundEnquiries.length}>
            {foundEnquiries.map((e) => (
              <Row key={e.id} href={`/admin/admissions?enquiry=${e.id}`}>
                <Avatar name={e.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-royal-950">{e.name}</span>
                  <span className="block truncate text-xs text-slate-500">{enquiryTypeLabel[e.type]}</span>
                </span>
                <Badge tone={statusTone(enquiryStatusLabel[e.status])}>{enquiryStatusLabel[e.status]}</Badge>
              </Row>
            ))}
          </Group>
        </div>
      )}
    </>
  );
}
