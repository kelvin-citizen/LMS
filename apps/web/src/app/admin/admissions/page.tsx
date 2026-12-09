import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import AdmissionsScreen from "@/components/admin/screens/AdmissionsScreen";
import type { EnquiryStatus, EnquiryType } from "@/types/api";
import { enquiryStatusLabel, enquiryTypeLabel } from "@/utils/labels";

export const metadata: Metadata = { title: "Admissions" };

// Filters live in the URL (?status, type, enquiry); the data loads in the browser through the query cache.
export default async function AdmissionsPage(props: PageProps<"/admin/admissions">) {
  const { status: statusParam, type: typeParam, enquiry: enquiryParam } = await props.searchParams;
  const status: EnquiryStatus | "open" =
    typeof statusParam === "string" && Object.hasOwn(enquiryStatusLabel, statusParam) ? (statusParam as EnquiryStatus) : "open";
  const type = typeof typeParam === "string" && Object.hasOwn(enquiryTypeLabel, typeParam) ? (typeParam as EnquiryType) : undefined;
  const enquiryId = typeof enquiryParam === "string" && enquiryParam ? enquiryParam : undefined;

  return (
    <RequirePermission permission="students">
      <AdmissionsScreen status={status} type={type} enquiryId={enquiryId} />
    </RequirePermission>
  );
}
