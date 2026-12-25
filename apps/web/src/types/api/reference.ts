import type { CurrentTerm, GradeBand, Id, Period, SchoolLevel, StaffRole, Subject } from "./common";

/** Small lists for dropdowns and labels across the admin portal. */
export interface ReferenceData {
  /** null when no term is set as current yet. */
  currentTerm: CurrentTerm | null;
  subjects: Subject[];
  classes: { id: Id; code: string; name: string; level: SchoolLevel; teacherId: Id | null }[];
  periods: Period[];
  gradeBands: GradeBand[];
  /** Active staff only. */
  staff: { id: Id; name: string; title: string | null; role: StaffRole }[];
}
