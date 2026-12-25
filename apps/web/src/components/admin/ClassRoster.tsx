"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar, Badge, Card, EmptyState, SearchInput, statusTone, Table } from "@/components/admin/ui";
import type { StudentRow } from "@/types/api";
import { feeStatusLabel, genderLabel } from "@/utils/labels";

const nameOf = (s: StudentRow) => `${s.firstName} ${s.lastName}`;

/** Class list with search, used on the class page. */
export default function ClassRoster({ roster }: { roster: StudentRow[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = roster.filter(
    (s) => !q || `${nameOf(s)} ${s.admissionNo} ${s.guardianName ?? ""} ${s.guardianPhone ?? ""}`.toLowerCase().includes(q),
  );

  return (
    <Card padded={false}>
      <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-bold text-royal-950">Class list · {roster.length}</h2>
        <SearchInput value={query} onChange={setQuery} placeholder="Search this class" />
      </div>
      {list.length === 0 ? (
        <EmptyState title={roster.length ? "No learners match" : "No learners in this class yet"} />
      ) : (
        <Table head={["#", "Learner", "Guardian", "Attendance", "Fees", ""]}>
          {list.map((s, i) => (
            <tr key={s.id} className="hover:bg-slate-50/80">
              <td className="px-5 py-3 tabular-nums text-slate-400">{i + 1}</td>
              <td className="px-5 py-3">
                <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3 hover:text-royal-700">
                  <Avatar name={nameOf(s)} size="sm" />
                  <span>
                    <span className="block font-semibold text-royal-950">{nameOf(s)}</span>
                    <span className="block text-xs text-slate-500">
                      {s.admissionNo} · {genderLabel[s.gender]}
                    </span>
                  </span>
                </Link>
              </td>
              <td className="px-5 py-3">
                <span className="block text-slate-700">{s.guardianName ?? "—"}</span>
                <span className="block text-xs text-slate-500">{s.guardianPhone}</span>
              </td>
              <td
                className={`px-5 py-3 font-semibold tabular-nums ${
                  s.attendancePercent !== null && s.attendancePercent < 88 ? "text-rose-600" : "text-royal-950"
                }`}
              >
                {s.attendancePercent === null ? "—" : `${s.attendancePercent}%`}
              </td>
              <td className="px-5 py-3">
                {s.feeStatus ? <Badge tone={statusTone(feeStatusLabel[s.feeStatus])}>{feeStatusLabel[s.feeStatus]}</Badge> : <span className="text-slate-400">—</span>}
              </td>
              <td className="px-5 py-3 text-right">
                <Link href={`/admin/messages/new?student=${s.id}`} className="text-sm font-semibold text-royal-600 hover:text-royal-800">
                  Message
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
