import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import ReceiptScreen from "@/components/admin/screens/ReceiptScreen";

export const metadata: Metadata = { title: "Receipt" };

// Loads in the browser through the query cache (components/admin/data); the API checks the permission too.
export default async function ReceiptPage(props: PageProps<"/admin/fees/receipts/[id]">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="fees">
      <ReceiptScreen id={id} />
    </RequirePermission>
  );
}
