"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import { Badge, Button, Field, inputCls, type BadgeTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { AssessmentKind, AssessmentStatus, SubmissionState } from "@/types/admin";
import { formatDateTime, fromLocalInput, toLocalInput } from "@/utils/learning-data";

export const assessmentTone: Record<AssessmentStatus, BadgeTone> = {
  Draft: "slate",
  Scheduled: "royal",
  Open: "green",
  Closed: "red",
};

export const submissionTone: Record<SubmissionState, BadgeTone> = {
  "Not started": "slate",
  "In progress": "gold",
  Submitted: "green",
  Late: "gold",
  Missed: "red",
};

export function StatusBadge({ status }: { status: AssessmentStatus }) {
  return (
    <Badge tone={assessmentTone[status]}>
      {status === "Open" && <span className="mr-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />}
      {status === "Closed" ? "Closed" : status}
    </Badge>
  );
}

export function KindIcon({ kind, className = "h-10 w-10" }: { kind: AssessmentKind; className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl ${
        kind === "Test" ? "bg-gold-100 text-gold-600" : "bg-royal-50 text-royal-700"
      } ${className}`}
    >
      <Icon name={kind === "Test" ? "clock" : "edit"} className="h-5 w-5" />
    </span>
  );
}

const HOUR = 3_600_000;

/** Quick choices for a closing time, relative to now. */
export function closePresets(now: number) {
  const endOfDay = new Date(now);
  endOfDay.setUTCHours(23, 59, 0, 0); // Ghana is on GMT all year
  return [
    { label: "In 1 hour", at: now + HOUR },
    { label: "In 3 hours", at: now + 3 * HOUR },
    { label: "End of today", at: endOfDay.getTime() },
    { label: "In 24 hours", at: now + 24 * HOUR },
    { label: "In 1 week", at: now + 7 * 24 * HOUR },
  ].filter((p) => p.at > now + 5 * 60_000);
}

/**
 * Panel for opening or reopening submissions: the teacher picks when they close again.
 * Used from the assessments list and from an assessment's page.
 */
export function OpenSubmissionsDrawer({
  open,
  onClose,
  onConfirm,
  now,
  title,
  reopening,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (closesAt: string) => void;
  now: number;
  title: string;
  reopening: boolean;
}) {
  const presets = closePresets(now);
  const [choice, setChoice] = useState<string>("In 24 hours");
  const [custom, setCustom] = useState(toLocalInput(new Date(now + 24 * HOUR).toISOString()));

  const selected = choice === "custom" ? Date.parse(fromLocalInput(custom)) : presets.find((p) => p.label === choice)?.at;
  const valid = selected !== undefined && !Number.isNaN(selected) && selected > now;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={reopening ? "Reopen submissions" : "Open submissions now"}
      description={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button icon="check" disabled={!valid} onClick={() => valid && onConfirm(new Date(selected).toISOString())}>
            {reopening ? "Reopen" : "Open now"}
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-600">
        Learners can submit straight away. Submissions close automatically at the time you choose.
      </p>
      <fieldset className="mt-5 space-y-2">
        <legend className="mb-2 text-sm font-semibold text-royal-950">Close submissions</legend>
        {presets.map((p) => (
          <label
            key={p.label}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:ring-royal-500"
          >
            <span className="flex items-center gap-3">
              <input type="radio" name="close" checked={choice === p.label} onChange={() => setChoice(p.label)} className="accent-royal-700" />
              <span className="text-sm font-semibold text-royal-950">{p.label}</span>
            </span>
            <span className="text-xs text-slate-500">{formatDateTime(new Date(p.at).toISOString())}</span>
          </label>
        ))}
        <label className="flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:ring-royal-500">
          <input type="radio" name="close" checked={choice === "custom"} onChange={() => setChoice("custom")} className="accent-royal-700" />
          <span className="text-sm font-semibold text-royal-950">Pick a date and time</span>
        </label>
      </fieldset>
      {choice === "custom" && (
        <div className="mt-3">
          <Field label="Closes at" hint="Ghana time (GMT).">
            <input type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} className={inputCls} />
          </Field>
          {!valid && <p className="mt-2 text-sm text-rose-600">Choose a time in the future.</p>}
        </div>
      )}
    </Drawer>
  );
}
