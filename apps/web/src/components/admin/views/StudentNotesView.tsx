"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card, EmptyState, PageHeader, SearchInput } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { WeeklyNote } from "@/types/admin";
import { subjectName, teacherFor } from "@/utils/student-data";

export default function StudentNotesView({ notes, currentWeek }: { notes: WeeklyNote[]; currentWeek: number }) {
  const [subject, setSubject] = useState("all");
  const [query, setQuery] = useState("");

  const subjectIds = [...new Set(notes.map((n) => n.subjectId))];
  const q = query.trim().toLowerCase();
  const list = notes.filter(
    (n) =>
      (subject === "all" || n.subjectId === subject) &&
      (!q || `${n.title} ${n.summary} ${n.keyWords.join(" ")}`.toLowerCase().includes(q)),
  );
  const weeks = [...new Set(list.map((n) => n.week))].sort((a, b) => b - a);

  return (
    <>
      <PageHeader title="Weekly notes" description="What you learnt each week, from your teachers. Read them again before tests." />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {["all", ...subjectIds].map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubject(id)}
              aria-pressed={subject === id}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition ${
                subject === id ? "bg-royal-700 text-white ring-royal-700" : "bg-white text-slate-600 ring-royal-100 hover:ring-royal-300"
              }`}
            >
              {id === "all" ? "All subjects" : subjectName(id)}
            </button>
          ))}
        </div>
        <div className="lg:ml-auto">
          <SearchInput value={query} onChange={setQuery} placeholder="Search notes" />
        </div>
      </div>

      {weeks.length === 0 ? (
        <Card>
          <EmptyState icon="book" title="No notes found">Try another subject or search.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-8">
          {weeks.map((w) => (
            <section key={w}>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                Week {w}
                {w === currentWeek && <Badge tone="royal">This week</Badge>}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list
                  .filter((n) => n.week === w)
                  .map((n) => (
                    <Link
                      key={n.id}
                      href={`/student/notes/${n.id}`}
                      className="group flex flex-col rounded-2xl bg-white p-5 ring-1 ring-royal-100/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-royal-900/5"
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-royal-600">{subjectName(n.subjectId)}</p>
                      <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-royal-950 group-hover:text-royal-700">{n.title}</h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{n.summary}</p>
                      <div className="mt-auto flex items-center gap-3 pt-4 text-xs text-slate-500">
                        <span>{teacherFor(n.subjectId)}</span>
                        {n.attachments.length > 0 && (
                          <span className="ml-auto flex items-center gap-1">
                            <Icon name="file" className="h-3.5 w-3.5" />
                            {n.attachments.length}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
