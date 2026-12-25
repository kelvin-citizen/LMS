"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import AdminAttendanceView from "@/components/admin/views/AdminAttendanceView";
import type { AttendanceOverviewRow, ReferenceData } from "@/types/api";

type Props = { classParam?: string; date: string; today: string };

export default function AttendanceScreen(props: Props) {
  const reference = useQuery(adminQuery("reference", "get"));
  const overview = useQuery({ ...adminQuery("attendance", "overview", props.date), placeholderData: keepPreviousData });
  return (
    <Loaded queries={{ reference, overview }} fallback={<ListSkeleton />}>
      {(d) => <Attendance {...props} reference={d.reference} overview={d.overview} />}
    </Loaded>
  );
}

function Attendance({ classParam, date, today, reference, overview }: Props & { reference: ReferenceData; overview: AttendanceOverviewRow[] }) {
  const classId = reference.classes.some((c) => c.id === classParam) ? classParam : reference.classes[0]?.id;
  const register = useQuery({ ...adminQuery("attendance", "register", classId ?? "", date), enabled: !!classId });

  const view = (reg: typeof register.data | null) => (
    <AdminAttendanceView
      // A new class or day starts from the saved marks, not the previous register's edits.
      key={`${classId}:${date}`}
      classes={reference.classes}
      staff={reference.staff}
      overview={overview}
      register={reg ?? null}
      date={date}
      today={today}
    />
  );
  // With no classes there is no register to load.
  if (!classId) return view(null);
  return (
    <Loaded queries={{ register }} fallback={<ListSkeleton />}>
      {(d) => view(d.register)}
    </Loaded>
  );
}
