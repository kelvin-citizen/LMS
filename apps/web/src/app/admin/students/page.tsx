import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import StudentsScreen from "@/components/admin/screens/StudentsScreen";
import type { FeeStatus, StudentStatus } from "@/types/api";

export const metadata: Metadata = { title: "Students" };

const PAGE_SIZE = 12;
const STATUSES: (StudentStatus | "all")[] = ["active", "withdrawn", "graduated", "all"];
const FEE_STATUSES: FeeStatus[] = ["paid", "part_paid", "owing"];

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

// Filters live in the URL (?q, class, fees, status, page) so the list can be shared and reloaded;
// the data loads in the browser through the query cache.
export default async function StudentsPage(props: PageProps<"/admin/students">) {
  const sp = await props.searchParams;
  const status = STATUSES.find((s) => s === one(sp.status)) ?? "active";
  const feeStatus = FEE_STATUSES.find((s) => s === one(sp.fees));
  const filters = { status, feeStatus, classId: one(sp.class), q: one(sp.q) };
  const pageNo = Math.max(1, Number(one(sp.page)) || 1);

  return (
    <RequirePermission permission="students">
      <StudentsScreen filters={filters} pageNo={pageNo} pageSize={PAGE_SIZE} openNew={one(sp.new) === "1"} />
    </RequirePermission>
  );
}
