import { ListSkeleton } from "@/components/admin/data/Skeletons";

// Shown at once while a page's server part loads; the page then shows its own skeleton until its data arrives.
export default function AdminLoading() {
  return <ListSkeleton />;
}
