import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, PageHeader } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { formatDate } from "@/utils/admin-data";
import { sampleWeeklyNotes } from "@/utils/learning-data";
import { currentStudent, subjectName, teacherFor } from "@/utils/student-data";

const notesForMe = () => sampleWeeklyNotes().filter((n) => n.published && n.classId === currentStudent.classId);

export async function generateMetadata(props: PageProps<"/student/notes/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const note = notesForMe().find((n) => n.id === id);
  return { title: note?.title ?? "Notes" };
}

export default async function NotePage(props: PageProps<"/student/notes/[id]">) {
  const { id } = await props.params;
  const all = notesForMe();
  const note = all.find((n) => n.id === id);
  if (!note) notFound();

  // Previous and next weeks in the same subject.
  const sameSubject = all.filter((n) => n.subjectId === note.subjectId).sort((a, b) => a.week - b.week);
  const i = sameSubject.findIndex((n) => n.id === note.id);
  const prev = sameSubject[i - 1];
  const next = sameSubject[i + 1];

  return (
    <>
      <PageHeader title={note.title} back={{ href: "/student/notes", label: "Weekly notes" }} />

      <div className="grid gap-6 lg:grid-cols-3">
        <article className="rounded-2xl bg-white p-6 ring-1 ring-royal-100/80 sm:p-10 lg:col-span-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-600">
            {subjectName(note.subjectId)} · Week {note.week}
          </p>
          <p className="mt-4 text-lg leading-relaxed text-slate-700">{note.summary}</p>
          <div className="mt-8 space-y-8">
            {note.sections.map((s, n) => (
              <section key={n}>
                {s.heading && <h2 className="font-display text-2xl font-semibold text-royal-900">{s.heading}</h2>}
                <div className="mt-3 space-y-3 leading-relaxed text-slate-700">
                  {s.body.split(/\n{2,}/).map((p, k) => (
                    <p key={k}>{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <nav className="mt-12 grid gap-3 border-t border-royal-50 pt-6 sm:grid-cols-2" aria-label="Other weeks">
            {prev ? (
              <Link href={`/student/notes/${prev.id}`} className="rounded-xl p-3 ring-1 ring-royal-100 hover:bg-royal-50">
                <span className="text-xs text-slate-500">← Week {prev.week}</span>
                <span className="block font-semibold text-royal-950">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/student/notes/${next.id}`} className="rounded-xl p-3 text-right ring-1 ring-royal-100 hover:bg-royal-50">
                <span className="text-xs text-slate-500">Week {next.week} →</span>
                <span className="block font-semibold text-royal-950">{next.title}</span>
              </Link>
            )}
          </nav>
        </article>

        <div className="space-y-6">
          <Card>
            <p className="text-sm text-slate-500">From</p>
            <p className="font-semibold text-royal-950">{teacherFor(note.subjectId)}</p>
            <p className="mt-1 text-xs text-slate-500">Updated {formatDate(note.updatedAt)}</p>
          </Card>

          {note.keyWords.length > 0 && (
            <Card title="Key words">
              <ul className="flex flex-wrap gap-2">
                {note.keyWords.map((k) => (
                  <li key={k} className="rounded-full bg-gold-50 px-3 py-1 text-sm font-semibold text-royal-900 ring-1 ring-gold-300">
                    {k}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {note.attachments.length > 0 && (
            <Card title="Downloads">
              <ul className="space-y-2">
                {note.attachments.map((f) => (
                  <li key={f.name} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
                    <Icon name="file" className="h-5 w-5 text-royal-600" />
                    <span className="flex-1 font-semibold text-royal-950">{f.name}</span>
                    <span className="text-xs text-slate-500">{f.size}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Button variant="outline" icon="download" className="w-full">
            Print these notes
          </Button>
        </div>
      </div>
    </>
  );
}
