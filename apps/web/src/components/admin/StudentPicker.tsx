"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar, SearchInput, Select } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { ApiError, studentsService } from "@/services";
import type { StudentRow } from "@/types/api";

/** The learner fields the picker shows; a full StudentRow from the API fits. */
type PickerStudent = Pick<StudentRow, "id" | "admissionNo" | "firstName" | "lastName" | "className"> &
  Partial<Pick<StudentRow, "classId" | "guardianName" | "guardianPhone" | "balancePesewas" | "feeStatus">>;

const fullName = (s: Pick<StudentRow, "firstName" | "lastName">) => `${s.firstName} ${s.lastName}`;

/**
 * Pick one learner (or several) from the roll: filter by class, then type to search by name,
 * admission number or guardian. Learners are fetched from the API (active learners only) as the
 * class or search changes. `name` adds hidden inputs so the choice is posted with the
 * surrounding form.
 */
type Common = {
  /** Classes for the filter, e.g. from the reference data. */
  classes: { id: string; name: string }[];
  initialClass?: string;
  /** Learners already chosen when the picker opens, so they can be shown by name. */
  selected?: PickerStudent[];
  /** Extra detail on each row, e.g. the fee balance. */
  meta?: (s: PickerStudent) => ReactNode;
  name?: string;
  /** List height; the list scrolls inside it. */
  maxHeight?: string;
};

type Single = Common & { multiple?: false; value: string; onChange: (id: string, student?: PickerStudent) => void };
type Multiple = Common & { multiple: true; value: string[]; onChange: (ids: string[]) => void };

export default function StudentPicker(props: Single | Multiple) {
  const [classId, setClassId] = useState(props.initialClass ?? "all");
  const [query, setQuery] = useState("");
  const [changing, setChanging] = useState(!props.multiple && !props.value);
  const [list, setList] = useState<PickerStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Every learner seen so far, so chosen ones can still be shown after the search changes.
  const known = useRef(new Map<string, PickerStudent>((props.selected ?? []).map((s) => [s.id, s])));

  const q = query.trim();
  // Show learners only once a class is chosen or a name typed, not the whole school at once.
  const filtering = classId !== "all" || q.length > 0;

  useEffect(() => {
    if (!filtering) return;
    let cancelled = false;
    // Wait for a pause in typing before asking the API.
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await studentsService.search(q, classId === "all" ? undefined : classId);
        if (cancelled) return;
        rows.forEach((s) => known.current.set(s.id, s));
        setList(rows);
      } catch (err) {
        if (cancelled) return;
        setList([]);
        setError(err instanceof ApiError ? err.message : "Could not search the students.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, classId, filtering]);

  const selectedIds = props.multiple ? props.value : props.value ? [props.value] : [];
  const isSelected = (id: string) => selectedIds.includes(id);

  function toggle(s: PickerStudent) {
    if (props.multiple) {
      props.onChange(isSelected(s.id) ? props.value.filter((x) => x !== s.id) : [...props.value, s.id]);
    } else {
      props.onChange(s.id, s);
      setChanging(false);
    }
  }

  const hidden = props.name && selectedIds.map((id) => <input key={id} type="hidden" name={props.name} value={id} />);

  // Single pick, already chosen: show the learner with a "Change" link instead of the list.
  if (!props.multiple && props.value && !changing) {
    const s = known.current.get(props.value);
    return (
      <div className="flex items-center gap-3 rounded-xl bg-royal-50/50 px-3.5 py-3 ring-1 ring-royal-200">
        {hidden}
        {s && <Avatar name={fullName(s)} size="sm" />}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-royal-950">{s ? fullName(s) : "Chosen learner"}</p>
          <p className="truncate text-xs text-slate-500">
            {[s?.admissionNo, s?.className].filter(Boolean).join(" · ")}
            {s && props.meta && <> · {props.meta(s)}</>}
          </p>
        </div>
        <button type="button" onClick={() => setChanging(true)} className="text-sm font-semibold text-royal-600 hover:text-royal-800">
          Change
        </button>
      </div>
    );
  }

  const shown = filtering && !error ? list : [];
  const allShownSelected = shown.length > 0 && shown.every((s) => isSelected(s.id));

  return (
    <div className="rounded-xl ring-1 ring-royal-100">
      {hidden}
      <div className="flex flex-col gap-2 border-b border-royal-50 p-2.5 sm:flex-row">
        <div className="shrink-0 [&>select]:w-full sm:[&>select]:w-40">
          <Select
            label="Filter by class"
            value={classId}
            onChange={setClassId}
            options={[{ value: "all", label: "All classes" }, ...props.classes.map((c) => ({ value: c.id, label: c.name }))]}
          />
        </div>
        {/* Enter in the search box should not submit the surrounding form (e.g. save a payment). */}
        <div className="min-w-0 flex-1 [&>div]:!w-full" onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}>
          <SearchInput value={query} onChange={setQuery} placeholder="Type a name, ID or guardian" />
        </div>
      </div>

      {props.multiple && (
        <div className="flex items-center justify-between border-b border-royal-50 px-3.5 py-2 text-xs">
          <span className="font-semibold text-slate-600">{props.value.length} selected</span>
          <span className="flex gap-3">
            <button
              type="button"
              className="font-semibold text-royal-600 hover:text-royal-800 disabled:opacity-40"
              disabled={shown.length === 0}
              onClick={() =>
                props.onChange(
                  allShownSelected
                    ? props.value.filter((id) => !shown.some((s) => s.id === id))
                    : [...new Set([...props.value, ...shown.map((s) => s.id)])],
                )
              }
            >
              {allShownSelected ? "Unselect shown" : `Select all shown (${shown.length})`}
            </button>
            {props.value.length > 0 && (
              <button type="button" className="font-semibold text-slate-500 hover:text-royal-800" onClick={() => props.onChange([])}>
                Clear
              </button>
            )}
          </span>
        </div>
      )}

      <ul
        className="overflow-y-auto"
        style={{ maxHeight: props.maxHeight ?? "18rem" }}
        role="listbox"
        aria-multiselectable={props.multiple}
        aria-busy={loading}
      >
        {!filtering && (
          <li className="px-4 py-8 text-center text-sm text-slate-500">
            Choose a class or start typing a name to find a learner.
            {props.multiple && selectedIds.length > 0 && (
              <span className="mt-1 block font-semibold text-royal-700">{selectedIds.length} already selected.</span>
            )}
          </li>
        )}
        {filtering && error && <li className="px-4 py-8 text-center text-sm font-medium text-rose-700">{error}</li>}
        {filtering && !error && loading && list.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Searching…</li>}
        {filtering && !error && !loading && list.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-slate-500">No learners match. Try another class or name.</li>
        )}
        {shown.map((s) => {
          const on = isSelected(s.id);
          return (
            <li key={s.id} role="option" aria-selected={on}>
              <button
                type="button"
                onClick={() => toggle(s)}
                className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition ${on ? "bg-royal-50" : "hover:bg-slate-50"}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center ring-1 ring-inset ${props.multiple ? "rounded-md" : "rounded-full"} ${
                    on ? "bg-royal-600 text-white ring-royal-600" : "bg-white ring-royal-200"
                  }`}
                >
                  {on && <Icon name="check" className="h-3.5 w-3.5" />}
                </span>
                <Avatar name={fullName(s)} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-royal-950">{fullName(s)}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {[s.admissionNo, s.className, s.guardianName].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {props.meta && <span className="shrink-0 text-xs">{props.meta(s)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {!props.multiple && props.value && (
        <div className="border-t border-royal-50 px-3.5 py-2 text-right">
          <button type="button" onClick={() => setChanging(false)} className="text-xs font-semibold text-slate-500 hover:text-royal-800">
            Keep current choice
          </button>
        </div>
      )}
    </div>
  );
}

/** Class filter + search used above tables (fees, class roster, registers). */
export function ClassSearchBar({
  classes,
  classId,
  onClass,
  query,
  onQuery,
  placeholder = "Search name or ID",
  allLabel = "All classes",
  children,
}: {
  classes: { id: string; name: string }[];
  classId: string;
  onClass: (v: string) => void;
  query: string;
  onQuery: (v: string) => void;
  placeholder?: string;
  allLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <Select
        label="Filter by class"
        value={classId}
        onChange={onClass}
        options={[{ value: "all", label: allLabel }, ...classes.map((c) => ({ value: c.id, label: c.name }))]}
      />
      <SearchInput value={query} onChange={onQuery} placeholder={placeholder} />
      {children}
    </div>
  );
}
