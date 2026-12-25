import { queryOptions } from "@tanstack/react-query";
import { createServices, type Services } from "@/services";

/**
 * Query options for any admin service read, keyed ["admin", area, method, ...args]:
 *
 *   const staff = useQuery(adminQuery("staff", "list", { role, q }));
 *   const member = useQuery(adminQuery("staff", "get", id));
 *
 * After a change, invalidate by prefix: ["admin"] (everything), ["admin", "staff"] (one area).
 * useApiAction() already invalidates ["admin"] after every successful call.
 */
type Admin = Services["admin"];
type Fn = (...args: never[]) => Promise<unknown>;
type ReadMethod<A extends keyof Admin> = { [M in keyof Admin[A]]: Admin[A][M] extends Fn ? M : never }[keyof Admin[A]] & string;
type Args<A extends keyof Admin, M extends ReadMethod<A>> = Admin[A][M] extends (...args: infer P) => unknown ? P : never;
type Result<A extends keyof Admin, M extends ReadMethod<A>> = Admin[A][M] extends (...args: never[]) => Promise<infer R> ? R : never;

const admin = createServices().admin;

function call<A extends keyof Admin, M extends ReadMethod<A>>(area: A, method: M, args: Args<A, M>): Promise<Result<A, M>> {
  return (admin[area][method] as unknown as (...a: Args<A, M>) => Promise<Result<A, M>>).apply(admin[area], args);
}

export function adminQuery<A extends keyof Admin, M extends ReadMethod<A>>(area: A, method: M, ...args: Args<A, M>) {
  return queryOptions({
    queryKey: ["admin", area, method, ...args] as const,
    queryFn: () => call(area, method, args),
  });
}

/** The same read, but a failure gives null instead of an error: for optional panels (e.g. a timetable that needs a current term). */
export function adminQueryOrNull<A extends keyof Admin, M extends ReadMethod<A>>(area: A, method: M, ...args: Args<A, M>) {
  return queryOptions({
    queryKey: ["admin", area, method, ...args, "or-null"] as const,
    queryFn: (): Promise<Result<A, M> | null> => call(area, method, args).catch(() => null),
    retry: false,
  });
}
