/** Grey placeholders shown while a page's data loads for the first time. */
const bar = "animate-pulse rounded-lg bg-royal-100/70";

export function SkeletonBar({ className = "" }: { className?: string }) {
  return <div className={`${bar} ${className}`} />;
}

function HeaderSkeleton() {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBar className="h-7 w-48" />
        <SkeletonBar className="h-4 w-72" />
      </div>
      <SkeletonBar className="h-10 w-32 rounded-xl" />
    </div>
  );
}

function CardSkeleton({ rows = 4, className = "" }: { rows?: number; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-royal-100 ${className}`}>
      <SkeletonBar className="mb-5 h-5 w-40" />
      <div className="space-y-4">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <SkeletonBar className="h-9 w-9 shrink-0 rounded-full" />
            <SkeletonBar className="h-4 flex-1" />
            <SkeletonBar className="hidden h-4 w-24 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A list page: header, filter bar and table. */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <div className="mb-4 flex flex-wrap gap-3">
        <SkeletonBar className="h-10 w-64 rounded-xl" />
        <SkeletonBar className="h-10 w-36 rounded-xl" />
        <SkeletonBar className="h-10 w-36 rounded-xl" />
      </div>
      <CardSkeleton rows={rows} />
    </div>
  );
}

/** A detail page: header, side card and main cards. */
export function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <div className="grid gap-6 lg:grid-cols-3">
        <CardSkeleton rows={5} />
        <div className="space-y-6 lg:col-span-2">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={5} />
        </div>
      </div>
    </div>
  );
}

/** The dashboard: stat cards then panels. */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-royal-100">
            <SkeletonBar className="h-4 w-24" />
            <SkeletonBar className="mt-3 h-8 w-20" />
            <SkeletonBar className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <CardSkeleton rows={5} className="lg:col-span-2" />
        <CardSkeleton rows={5} />
      </div>
    </div>
  );
}

/** A form or editor page. */
export function FormSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-royal-100">
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-2">
              <SkeletonBar className="h-4 w-24" />
              <SkeletonBar className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
