"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, ButtonLinkSmall, Card, EmptyState, Field, inputCls, PageHeader, SearchInput } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { ApiError, classesService, staffService } from "@/services";
import type { ReferenceData, StaffRole, StaffRow } from "@/types/api";
import { formatDay, roleLabel, staffName } from "@/utils/labels";

const ROLES: StaffRole[] = ["teacher", "head_teacher", "admin", "accountant", "support"];

function FieldMessage({ text }: { text?: string }) {
  return text ? <p className="mt-1 text-xs font-medium text-rose-600">{text}</p> : null;
}

export default function StaffView({
  staff,
  classes,
  role,
  q,
}: {
  staff: StaffRow[];
  classes: ReferenceData["classes"];
  /** Current filters, from the URL. */
  role: StaffRole | "all";
  q: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(q);
  const [selected, setSelected] = useState<StaffRow | null>(null);
  const [adding, setAdding] = useState(false);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  function setParam(name: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
  }

  // Search on the server once typing pauses.
  useEffect(() => {
    if (query.trim() === q) return;
    const t = setTimeout(() => setParam("q", query.trim() || null), 300);
    return () => clearTimeout(t);
    // setParam reads the latest URL; re-running only when the text changes is intended.
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  async function addStaff(form: HTMLFormElement) {
    const d = new FormData(form);
    const classId = String(d.get("classId") ?? "");
    const member = await run(
      () =>
        staffService.create({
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
      { success: "Staff member added. They have been emailed a link to set their password." },
    );
    if (!member) return;
    setAdding(false);
    if (!classId) return;
    // The class teacher is stored on the class. The person is already saved, so a failure here
    // must not reopen the form (saving again would add them twice).
    try {
      await classesService.update(classId, { classTeacherId: member.id });
      setToast("Staff member added and made class teacher. They have been emailed a set-up link.");
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      setToast(`Staff member added, but not made class teacher: ${err instanceof ApiError ? err.message : "please try again from the class page."}`);
    }
  }

  return (
    <>
      <PageHeader
        title="Staff"
        description="Teaching and non-teaching staff, their classes and contact details."
        actions={
          <Button
            icon="plus"
            onClick={() => {
              clearError();
              setAdding(true);
            }}
          >
            Add staff member
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-white p-1 ring-1 ring-royal-100/80">
          {(["all", ...ROLES] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setParam("role", r === "all" ? null : r)}
              aria-pressed={role === r}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                role === r ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50 hover:text-royal-900"
              }`}
            >
              {r === "all" ? "All" : roleLabel[r]}
            </button>
          ))}
        </div>
        <div className="lg:ml-auto">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, email or phone" />
        </div>
      </div>

      {staff.length === 0 ? (
        <Card>
          <EmptyState title="No staff match">Try another name or role.</EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {staff.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelected(s)}
              className="group rounded-2xl bg-white p-5 text-left ring-1 ring-royal-100/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-royal-900/5 hover:ring-royal-200"
            >
              <div className="flex items-start gap-3">
                <Avatar name={staffName(s)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-royal-950 group-hover:text-royal-700">{staffName(s)}</p>
                  <p className="text-sm text-slate-500">{roleLabel[s.role]}</p>
                </div>
                {!s.active && <Badge>Access paused</Badge>}
                {s.active && s.accountStatus === "invited" && <Badge tone="gold">Invited</Badge>}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {s.classTeacherOf.map((name) => (
                  <Badge key={name} tone="royal">
                    Class teacher · {name}
                  </Badge>
                ))}
                {s.specialisms.map((sub) => (
                  <Badge key={sub}>{sub}</Badge>
                ))}
                {s.classTeacherOf.length === 0 && s.specialisms.length === 0 && <Badge>School office</Badge>}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-royal-50 pt-3 text-xs text-slate-500">
                <Icon name="mail" className="h-3.5 w-3.5" />
                <span className="truncate">{s.email}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? staffName(selected) : ""}
        description={selected ? `${roleLabel[selected.role]} · ${selected.staffNo}` : undefined}
        footer={
          <>
            <ButtonLinkSmall href={`/admin/staff/${selected?.id}`} variant="outline" icon="edit">
              Edit or pause access
            </ButtonLinkSmall>
            <ButtonLinkSmall href={`/admin/staff/${selected?.id}`} icon="user">
              Open full profile
            </ButtonLinkSmall>
          </>
        }
      >
        {selected && (
          <dl className="space-y-5 text-sm">
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">{selected.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Phone</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">{selected.phone}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Joined</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">{formatDay(selected.joinedOn)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Class teacher for</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">{selected.classTeacherOf.join(", ") || "None"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Subjects</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">
                {selected.specialisms.join(", ") || "None"}
                {selected.subjectClasses > 0 && (
                  <span className="block text-xs font-normal text-slate-500">
                    Teaches {selected.subjectClasses} class subject{selected.subjectClasses === 1 ? "" : "s"}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Portal access</dt>
              <dd className="mt-1">
                <Badge tone={!selected.active ? "slate" : selected.accountStatus === "invited" ? "gold" : "green"}>
                  {!selected.active ? "Access paused" : selected.accountStatus === "invited" ? "Invite not yet accepted" : "Can sign in"}
                </Badge>
              </dd>
            </div>
          </dl>
        )}
      </Drawer>

      <Drawer
        open={adding}
        onClose={() => setAdding(false)}
        title="Add staff member"
        description="They will receive an email to set their portal password."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-staff" disabled={pending}>
              {pending ? "Saving…" : "Save and invite"}
            </Button>
          </>
        }
      >
        <form
          id="add-staff"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            addStaff(e.currentTarget);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-[7rem_1fr]">
            <Field label="Title">
              <input name="title" className={inputCls} placeholder="Mrs." />
              <FieldMessage text={fieldErrors.title} />
            </Field>
            <Field label="Full name">
              <input required name="fullName" className={inputCls} placeholder="e.g. Ama Mensah" />
              <FieldMessage text={fieldErrors.fullName} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email">
              <input required name="email" type="email" className={inputCls} placeholder="name@childtimeprep.edu.gh" />
              <FieldMessage text={fieldErrors.email} />
            </Field>
            <Field label="Phone">
              <input required name="phone" type="tel" className={inputCls} />
              <FieldMessage text={fieldErrors.phone} />
            </Field>
          </div>
          <Field label="Role">
            <select required name="role" className={inputCls} defaultValue="teacher">
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel[r]}
                </option>
              ))}
            </select>
            <FieldMessage text={fieldErrors.role} />
          </Field>
          <Field label="Class teacher for" hint="Optional. Leave blank for subject teachers and office staff.">
            <select name="classId" className={inputCls} defaultValue="">
              <option value="">No class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subjects" hint="Separate with commas.">
            <input name="specialisms" className={inputCls} placeholder="e.g. Mathematics, Computing" />
            <FieldMessage text={fieldErrors.specialisms} />
          </Field>
          <FormError message={error} />
        </form>
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
