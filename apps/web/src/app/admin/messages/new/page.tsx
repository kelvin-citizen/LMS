import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import ComposeMessageScreen from "@/components/admin/screens/ComposeMessageScreen";

export const metadata: Metadata = { title: "New message" };

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

// Links can preselect who it is for: ?group=owing|staff, ?class=<id> or ?student=<id>.
export default async function NewMessagePage(props: PageProps<"/admin/messages/new">) {
  const params = await props.searchParams;
  const group = params.group === "owing" || params.group === "staff" ? params.group : undefined;
  return (
    <RequirePermission permission="messages">
      <ComposeMessageScreen studentId={one(params.student)} classId={one(params.class)} group={group} />
    </RequirePermission>
  );
}
