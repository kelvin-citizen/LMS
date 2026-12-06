"use client";

import { useState } from "react";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { findClass, formatDate } from "@/utils/admin-data";
import { currentTeacher } from "@/utils/staff-data";

export default function StaffProfileView() {
  const [toast, setToast] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const t = currentTeacher;

  return (
    <>
      <PageHeader title="My profile" description="Your details as the school holds them, and your sign-in settings." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <div className="flex flex-col items-center text-center">
            <Avatar name={t.name} size="lg" />
            <p className="mt-4 font-display text-xl font-semibold text-royal-950">{t.name}</p>
            <p className="text-sm text-slate-500">{t.role}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {t.classIds.map((id) => (
                <Badge key={id} tone="royal">
                  Class teacher · {findClass(id)?.name}
                </Badge>
              ))}
              {t.subjects.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </div>
          <dl className="mt-6 space-y-3 border-t border-royal-50 pt-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Staff ID</dt>
              <dd className="font-semibold text-royal-950">{t.id.toUpperCase()}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Joined</dt>
              <dd className="font-semibold text-royal-950">{formatDate(t.joinedOn)}</dd>
            </div>
          </dl>
          <p className="mt-5 text-xs text-slate-500">To change your role, classes or subjects, contact the school office.</p>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card title="Contact details">
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                setToast("Details saved (preview only)");
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" hint="Used to sign in. Ask the office to change it.">
                  <input type="email" readOnly value={t.email} className={`${inputCls} bg-slate-50 text-slate-500`} />
                </Field>
                <Field label="Phone">
                  <input type="tel" defaultValue={t.phone} className={inputCls} />
                </Field>
              </div>
              <Field label="Emergency contact">
                <input className={inputCls} placeholder="Name and phone number" />
              </Field>
              <div className="flex justify-end">
                <Button type="submit">Save details</Button>
              </div>
            </form>
          </Card>

          <Card title="Change password">
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                const next = String(d.get("new"));
                if (next.length < 8) return setPwError("Use at least 8 characters.");
                if (next !== String(d.get("confirm"))) return setPwError("The new passwords don't match.");
                setPwError(null);
                e.currentTarget.reset();
                setToast("Password updated (preview only)");
              }}
            >
              <Field label="Current password">
                <input name="current" type="password" required autoComplete="current-password" className={inputCls} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="New password">
                  <input name="new" type="password" required autoComplete="new-password" className={inputCls} />
                </Field>
                <Field label="Confirm new password">
                  <input name="confirm" type="password" required autoComplete="new-password" className={inputCls} />
                </Field>
              </div>
              {pwError && (
                <p role="alert" className="text-sm font-medium text-rose-600">
                  {pwError}
                </p>
              )}
              <div className="flex justify-end">
                <Button type="submit">Update password</Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
