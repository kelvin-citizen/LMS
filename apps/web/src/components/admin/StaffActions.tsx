"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Field, inputCls } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { staffService } from "@/services";
import type { StaffDetail, StaffRole } from "@/types/api";
import { roleLabel, staffName } from "@/utils/labels";

const ROLES: StaffRole[] = ["teacher", "head_teacher", "admin", "accountant", "support"];

function FieldMessage({ text }: { text?: string }) {
  return text ? <p className="mt-1 text-xs font-medium text-rose-600">{text}</p> : null;
}

/** Edit, pause access and reset password for one staff member. */
export default function StaffActions({ member }: { member: StaffDetail }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();
  const name = staffName(member);
  const invited = member.accountStatus === "invited";

  function open(which: "edit" | "pause") {
    clearError();
    if (which === "edit") setEditing(true);
    else setConfirming(true);
  }

  async function resetPassword() {
    const res = await run(() => staffService.resetPassword(member.id), { refresh: false });
    if (res) setToast(res.message);
  }

  async function restore() {
    await run(() => staffService.restore(member.id), { success: "Access restored" });
  }

  async function pause(form: HTMLFormElement) {
    const reason = String(new FormData(form).get("reason") ?? "").trim();
    const done = await run(() => staffService.pause(member.id, reason || null), { success: "Access paused. They have been signed out." });
    if (done) setConfirming(false);
  }

  async function save(form: HTMLFormElement) {
    const d = new FormData(form);
    const done = await run(
      () =>
        staffService.update(member.id, {
          title: String(d.get("title") ?? "").trim() || null,
          fullName: String(d.get("fullName") ?? "").trim(),
          email: String(d.get("email") ?? "").trim(),
          phone: String(d.get("phone") ?? "").trim(),
          role: String(d.get("role")) as StaffRole,
          specialisms: String(d.get("specialisms") ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      { success: "Changes saved" },
    );
    if (done) setEditing(false);
  }

  return (
    <>
      <Badge tone={!member.active ? "slate" : invited ? "gold" : "green"}>
        {!member.active ? "Access paused" : invited ? "Invite not yet accepted" : "Can sign in"}
      </Badge>
      <Button variant="outline" onClick={resetPassword} disabled={pending || !member.active}>
        {invited ? "Resend invite" : "Reset password"}
      </Button>
      {member.active ? (
        <Button variant="danger" onClick={() => open("pause")} disabled={pending}>
          Pause access
        </Button>
      ) : (
        <Button variant="outline" onClick={restore} disabled={pending}>
          Restore access
        </Button>
      )}
      <Button icon="edit" onClick={() => open("edit")}>
        Edit details
      </Button>

      {/* Errors from the buttons above (the drawers show their own). */}
      {!editing && !confirming && error && (
        <div className="w-full">
          <FormError message={error} />
        </div>
      )}

      <Drawer
        open={confirming}
        onClose={() => setConfirming(false)}
        title={`Pause access for ${name}?`}
        description="They will be signed out and will not be able to sign in until access is restored. Their records stay."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button type="submit" form="pause-staff" variant="danger" disabled={pending}>
              {pending ? "Pausing…" : "Pause access"}
            </Button>
          </>
        }
      >
        <form
          id="pause-staff"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            pause(e.currentTarget);
          }}
        >
          <Field label="Reason (optional)" hint="For example: on leave, or left the school.">
            <textarea name="reason" rows={3} maxLength={300} className={inputCls} />
            <FieldMessage text={fieldErrors.reason} />
          </Field>
          <FormError message={error} />
        </form>
      </Drawer>

      <Drawer
        open={editing}
        onClose={() => setEditing(false)}
        title={`Edit ${name}`}
        description="A role change takes effect the next time they sign in."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-staff" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        <form
          id="edit-staff"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            save(e.currentTarget);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-[7rem_1fr]">
            <Field label="Title">
              <input name="title" className={inputCls} defaultValue={member.title ?? ""} placeholder="Mrs." />
              <FieldMessage text={fieldErrors.title} />
            </Field>
            <Field label="Full name">
              <input required name="fullName" className={inputCls} defaultValue={member.fullName} />
              <FieldMessage text={fieldErrors.fullName} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email">
              <input required name="email" type="email" className={inputCls} defaultValue={member.email} />
              <FieldMessage text={fieldErrors.email} />
            </Field>
            <Field label="Phone">
              <input required name="phone" type="tel" className={inputCls} defaultValue={member.phone} />
              <FieldMessage text={fieldErrors.phone} />
            </Field>
          </div>
          <Field label="Role">
            <select name="role" className={inputCls} defaultValue={member.role}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel[r]}
                </option>
              ))}
            </select>
            <FieldMessage text={fieldErrors.role} />
          </Field>
          <Field label="Subjects" hint="Separate with commas. Class teachers are chosen on each class's page.">
            <input name="specialisms" className={inputCls} defaultValue={member.specialisms.join(", ")} />
            <FieldMessage text={fieldErrors.specialisms} />
          </Field>
          <FormError message={error} />
        </form>
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
