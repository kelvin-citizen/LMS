"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, Card, EmptyState, Field, inputCls, PageHeader, SearchInput } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { StaffMember, StaffRole } from "@/types/admin";
import { classes, findClass, formatDate, staff } from "@/utils/admin-data";

const ROLES: ("All" | StaffRole)[] = ["All", "Teacher", "Head Teacher", "Administrator", "Accountant", "Support"];

export default function StaffView() {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number]>("All");
  const [selected, setSelected] = useState<StaffMember | null>(null);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const list = staff.filter(
    (s) =>
      (role === "All" || s.role === role) &&
      (!q || `${s.name} ${s.email} ${s.subjects.join(" ")}`.toLowerCase().includes(q)),
  );

  return (
    <>
      <PageHeader
        title="Staff"
        description="Teaching and non-teaching staff, their classes and contact details."
        actions={
          <Button icon="plus" onClick={() => setAdding(true)}>
            Add staff member
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-white p-1 ring-1 ring-royal-100/80">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              aria-pressed={role === r}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                role === r ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50 hover:text-royal-900"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="lg:ml-auto">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name or subject" />
        </div>
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState title="No staff match">Try another name or role.</EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelected(s)}
              className="group rounded-2xl bg-white p-5 text-left ring-1 ring-royal-100/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-royal-900/5 hover:ring-royal-200"
            >
              <div className="flex items-start gap-3">
                <Avatar name={s.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-royal-950 group-hover:text-royal-700">{s.name}</p>
                  <p className="text-sm text-slate-500">{s.role}</p>
                </div>
                {!s.active && <Badge>On leave</Badge>}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {s.classIds.map((id) => (
                  <Badge key={id} tone="royal">
                    Class teacher · {findClass(id)?.name}
                  </Badge>
                ))}
                {s.subjects.map((sub) => (
                  <Badge key={sub}>{sub}</Badge>
                ))}
                {s.classIds.length === 0 && s.subjects.length === 0 && <Badge>School office</Badge>}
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
        title={selected?.name ?? ""}
        description={selected?.role}
        footer={
          <>
            <Button variant="danger" icon="trash" onClick={() => setToast("Deactivation will be available once records are connected")}>
              Deactivate
            </Button>
            <Button icon="edit" onClick={() => setToast("Editing will be available once records are connected")}>
              Edit
            </Button>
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
              <dd className="mt-0.5 font-semibold text-royal-950">{formatDate(selected.joinedOn)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Class teacher for</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">
                {selected.classIds.map((id) => findClass(id)?.name).join(", ") || "None"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Subjects</dt>
              <dd className="mt-0.5 font-semibold text-royal-950">{selected.subjects.join(", ") || "None"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Portal access</dt>
              <dd className="mt-1">
                <Badge tone={selected.active ? "green" : "slate"}>{selected.active ? "Can sign in" : "Access paused"}</Badge>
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
            <Button type="submit" form="add-staff">
              Save and invite
            </Button>
          </>
        }
      >
        <form
          id="add-staff"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setAdding(false);
            setToast("Staff member saved (preview only, nothing was stored)");
          }}
        >
          <Field label="Full name">
            <input required className={inputCls} placeholder="e.g. Mrs. Ama Mensah" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email">
              <input required type="email" className={inputCls} placeholder="name@childtimeprep.edu.gh" />
            </Field>
            <Field label="Phone">
              <input required type="tel" className={inputCls} />
            </Field>
          </div>
          <Field label="Role">
            <select required className={inputCls} defaultValue="Teacher">
              {ROLES.slice(1).map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Class teacher for" hint="Optional. Leave blank for subject teachers and office staff.">
            <select className={inputCls} defaultValue="">
              <option value="">No class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subjects" hint="Separate with commas.">
            <input className={inputCls} placeholder="e.g. Mathematics, Computing" />
          </Field>
        </form>
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
