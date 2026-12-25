"use client";

import { useQuery } from "@tanstack/react-query";
import { useAdminMe } from "@/components/admin/data/AdminProviders";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { FormSkeleton } from "@/components/admin/data/Skeletons";
import NewsEditorView from "@/components/admin/views/NewsEditorView";
import { staffName } from "@/utils/labels";

/** A new post (no id) or an existing one. */
export default function NewsEditorScreen({ id }: { id?: string }) {
  const me = useAdminMe();
  if (!id) return <NewsEditorView authorName={me.name} />;
  return <EditPost id={id} />;
}

function EditPost({ id }: { id: string }) {
  const post = useQuery(adminQuery("news", "get", id));
  const reference = useQuery(adminQueryOrNull("reference", "get"));

  return (
    <Loaded queries={{ post, reference }} fallback={<FormSkeleton />} notFound="This post could not be found. It may have been deleted.">
      {(d) => {
        const author = d.reference?.staff.find((s) => s.id === d.post.authorId);
        return (
          <>
            <title>{`Edit: ${d.post.title} · Admin | Child Time Preparatory`}</title>
            <NewsEditorView post={d.post} authorName={author ? staffName(author) : "School office"} />
          </>
        );
      }}
    </Loaded>
  );
}
