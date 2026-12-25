"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded, QueryError } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import AdmissionsView from "@/components/admin/views/AdmissionsView";
import { ApiError } from "@/services";
import type { EnquiryStatus, EnquiryType } from "@/types/api";

export default function AdmissionsScreen({ status, type, enquiryId }: { status: EnquiryStatus | "open"; type?: EnquiryType; enquiryId?: string }) {
  const list = useQuery({ ...adminQuery("admissions", "list", { status, type }), placeholderData: keepPreviousData });
  const reference = useQuery(adminQuery("reference", "get"));

  // The open enquiry: the one in the URL (links from the bell use ?enquiry=), else the newest in the list.
  const selectedId = enquiryId ?? list.data?.items[0]?.id;
  const selected = useQuery({
    ...adminQuery("admissions", "get", selectedId ?? ""),
    enabled: !!selectedId,
    placeholderData: keepPreviousData,
  });
  // A stale or mistyped link just shows no enquiry; anything else is a real failure.
  const selectedErr = selected.error;
  const ignorable = selectedErr instanceof ApiError && (selectedErr.isNotFound || selectedErr.status === 400);
  if (selectedErr && !ignorable && selected.data === undefined) {
    return <QueryError error={selectedErr} retry={() => void selected.refetch()} />;
  }
  const waitingForSelected = !!selectedId && selected.isPending && !ignorable;

  return (
    <Loaded queries={{ list, reference }} fallback={<ListSkeleton />}>
      {(d) =>
        waitingForSelected ? (
          <ListSkeleton />
        ) : (
          <AdmissionsView
            status={status}
            type={type ?? "all"}
            list={d.list}
            selected={ignorable ? null : (selected.data ?? null)}
            classes={d.reference.classes}
          />
        )
      }
    </Loaded>
  );
}
