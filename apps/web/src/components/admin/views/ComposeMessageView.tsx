"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import FormError from "@/components/admin/FormError";
import StudentPicker from "@/components/admin/StudentPicker";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { ApiError, messagesService } from "@/services";
import type { MessageAudience, MessageChannel, MessagePreview, StudentRow } from "@/types/api";
import { SCHOOL_NAME } from "@/utils/home-content";

type Group = MessageAudience["group"];

const GROUPS: { id: Group; label: string; hint: string }[] = [
  { id: "all", label: "All parents", hint: "Every guardian of an active learner" },
  { id: "classes", label: "Parents of a class", hint: "Choose one or more classes" },
  { id: "owing", label: "Parents with a fee balance", hint: "Families who still owe this term" },
  { id: "learners", label: "Chosen learners' guardians", hint: "Pick learners by class or name" },
  { id: "staff", label: "All staff", hint: "Teaching and office staff" },
];

export default function ComposeMessageView({
  classes,
  termLabel,
  initialGroup,
  initialStudents,
  initialClasses,
}: {
  classes: { id: string; name: string }[];
  /** e.g. "First Term", for the fee reminder template. */
  termLabel: string;
  initialGroup: Group;
  initialStudents: Pick<StudentRow, "id" | "admissionNo" | "firstName" | "lastName" | "className">[];
  initialClasses: string[];
}) {
  const feeTemplate = `${SCHOOL_NAME}: a reminder that ${termLabel} fees are due before the end of term. Pay by MoMo or at the school office. Thank you.`;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [channel, setChannel] = useState<MessageChannel>("sms");
  const [group, setGroup] = useState<Group>(initialGroup);
  const [classIds, setClassIds] = useState<string[]>(initialClasses);
  const [owingClass, setOwingClass] = useState("all");
  const [picked, setPicked] = useState<string[]>(initialStudents.map((s) => s.id));
  const [subject, setSubject] = useState(initialGroup === "owing" ? "Fee reminder" : "");
  const [body, setBody] = useState(initialGroup === "owing" ? feeTemplate : "");
  const [preview, setPreview] = useState<MessagePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const { run, pending, error, fieldErrors, toast, setToast } = useApiAction();

  /** The audience as the API takes it, or null while it is incomplete (no class or learner chosen). */
  const audience = useMemo<MessageAudience | null>(() => {
    switch (group) {
      case "classes":
        return classIds.length ? { group, classIds } : null;
      case "learners":
        return picked.length ? { group, studentIds: picked } : null;
      case "owing":
        return { group, classId: owingClass === "all" ? null : owingClass };
      default:
        return { group };
    }
  }, [group, classIds, picked, owingClass]);

  // Ask the API who the message reaches (and how many SMS parts), after a pause in typing.
  useEffect(() => {
    if (!audience) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setPreviewing(true);
      try {
        const p = await messagesService.preview({ channel, audience, body });
        if (!cancelled) {
          setPreview(p);
          setPreviewError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setPreview(null);
          setPreviewError(err instanceof ApiError ? err.message : "Could not work out who the message goes to.");
        }
      } finally {
        if (!cancelled) setPreviewing(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [channel, audience, body]);

  const recipients = audience ? (preview?.recipients ?? 0) : 0;
  const smsParts = preview?.sms?.parts ?? Math.max(1, Math.ceil(body.length / 160));
  const canSend = !!audience && recipients > 0 && body.trim().length > 0 && (channel === "sms" || subject.trim().length > 0) && !pending;

  return (
    <>
      <PageHeader
        title="New message"
        description="Send a text message or email. Replies come to the school office phone or inbox."
        back={{ href: "/admin/messages", label: "Messages" }}
      />

      <form
        className="grid gap-6 lg:grid-cols-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!canSend || !audience) return;
          const sent = await run(
            () => messagesService.send({ channel, audience, subject: channel === "email" ? subject.trim() : null, body: body.trim() }),
            { refresh: false },
          );
          if (sent) {
            setToast(`${channel === "sms" ? "Text" : "Email"} sent to ${sent.recipients} recipient${sent.recipients === 1 ? "" : "s"}`);
            setTimeout(() => {
              void queryClient.invalidateQueries({ queryKey: ["admin"] });
              router.push("/admin/messages");
            }, 1200);
          }
        }}
      >
        <div className="space-y-6 lg:col-span-2">
          <Card title="Who is it for?">
            <div className="grid gap-2 sm:grid-cols-2">
              {GROUPS.map((g) => (
                <label
                  key={g.id}
                  className="flex cursor-pointer gap-3 rounded-xl p-3.5 ring-1 ring-royal-100 transition has-[:checked]:bg-royal-50 has-[:checked]:ring-royal-500"
                >
                  <input type="radio" name="group" checked={group === g.id} onChange={() => setGroup(g.id)} className="mt-1 accent-royal-700" />
                  <span>
                    <span className="block text-sm font-semibold text-royal-950">{g.label}</span>
                    <span className="block text-xs text-slate-500">{g.hint}</span>
                  </span>
                </label>
              ))}
            </div>

            {group === "classes" && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold text-royal-950">Classes</p>
                <div className="flex flex-wrap gap-1.5">
                  {classes.map((c) => {
                    const on = classIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setClassIds(on ? classIds.filter((x) => x !== c.id) : [...classIds, c.id])}
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ring-inset transition ${
                          on ? "bg-royal-700 text-white ring-royal-700" : "bg-white text-slate-600 ring-royal-100 hover:ring-royal-300"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {group === "owing" && (
              <div className="mt-5 space-y-3">
                <Field label="Limit to a class">
                  <select className={inputCls} value={owingClass} onChange={(e) => setOwingClass(e.target.value)}>
                    <option value="all">All classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
                {preview && (
                  <p className="text-sm text-slate-500">
                    {preview.recipients} guardian{preview.recipients === 1 ? "" : "s"} of learners who still owe this term.
                  </p>
                )}
              </div>
            )}

            {group === "learners" && (
              <div className="mt-5">
                <StudentPicker multiple classes={classes} value={picked} onChange={setPicked} selected={initialStudents} maxHeight="20rem" />
              </div>
            )}
          </Card>

          <Card title="Message">
            <div className="space-y-5">
              <div className="flex gap-1 rounded-xl bg-slate-100 p-1 sm:w-fit">
                {(["sms", "email"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChannel(c)}
                    aria-pressed={channel === c}
                    className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                      channel === c ? "bg-white text-royal-900 shadow-sm" : "text-slate-500 hover:text-royal-900"
                    }`}
                  >
                    <Icon name={c === "sms" ? "phone" : "mail"} className="h-4 w-4" />
                    {c === "sms" ? "Text message" : "Email"}
                  </button>
                ))}
              </div>
              {channel === "email" && (
                <Field label="Subject" hint={fieldErrors.subject}>
                  <input required maxLength={200} className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} />
                </Field>
              )}
              <Field
                label="Message"
                hint={
                  fieldErrors.body ??
                  (channel === "sms"
                    ? `${body.length} characters · ${smsParts} SMS part${smsParts === 1 ? "" : "s"} per recipient${preview?.sms?.unicode ? " (special characters use shorter parts)" : ""}`
                    : undefined)
                }
              >
                <textarea
                  required
                  maxLength={2000}
                  rows={channel === "sms" ? 4 : 8}
                  className={inputCls}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={channel === "sms" ? `${SCHOOL_NAME}: …` : "Dear parent, …"}
                />
              </Field>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="font-semibold text-slate-500">Templates:</span>
                {[
                  ["Fee reminder", feeTemplate],
                  ["Closing early", `${SCHOOL_NAME}: school will close at 12 noon on [day] for [reason]. Please arrange pick-up.`],
                  ["Absence", `${SCHOOL_NAME}: your ward was absent today. Please call the office if you have not already informed the class teacher.`],
                ].map(([label, text]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setBody(text)}
                    className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-royal-800 hover:bg-royal-50"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Summary">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Sending by</dt>
                <dd className="font-semibold text-royal-950">{channel === "sms" ? "Text message" : "Email"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">To</dt>
                <dd className="text-right font-semibold text-royal-950">{recipients && preview ? preview.audienceLabel : "Nobody yet"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Recipients</dt>
                <dd>
                  <Badge tone={recipients ? "royal" : "red"}>{previewing && !preview ? "…" : recipients}</Badge>
                </dd>
              </div>
              {preview && preview.missingAddress > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">{channel === "sms" ? "No phone number" : "No email address"}</dt>
                  <dd>
                    <Badge tone="gold">{preview.missingAddress}</Badge>
                  </dd>
                </div>
              )}
              {channel === "sms" && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">SMS credits used</dt>
                  <dd className="font-semibold tabular-nums text-royal-950">{preview?.sms?.totalMessages ?? recipients * smsParts}</dd>
                </div>
              )}
            </dl>
            {preview && preview.sample.length > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                Including {preview.sample.join(", ")}
                {preview.recipients > preview.sample.length ? "…" : ""}
              </p>
            )}
            <div className="mt-4 space-y-2">
              <FormError message={error ?? previewError} />
            </div>
            <Button type="submit" icon="message" className="mt-5 w-full" disabled={!canSend}>
              {pending ? "Sending…" : `Send ${channel === "sms" ? "text" : "email"}`}
            </Button>
            {!canSend && !pending && (
              <p className="mt-2 text-center text-xs text-slate-500">
                {recipients === 0 ? "Choose who to send to." : "Write the message first."}
              </p>
            )}
          </Card>

          {channel === "sms" && body && (
            <Card title="Phone preview">
              <div className="rounded-2xl bg-slate-100 p-4">
                <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-royal-950 shadow-sm">{body}</p>
              </div>
            </Card>
          )}
        </div>
      </form>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
