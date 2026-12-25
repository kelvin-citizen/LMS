import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

/**
 * Connect to Postgres. Use Neon's *pooled* connection string here (the host contains "-pooler");
 * migrations use the direct one (see apps/api/drizzle.config.ts).
 *
 * The API is a long-running server, so it uses the standard `pg` driver, which supports
 * transactions. Neon's serverless driver is only needed if this ever runs as serverless functions.
 */
export function createDb(connectionString: string, options: { max?: number } = {}) {
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const pool = new pg.Pool({
    connectionString,
    max: options.max ?? 10,
    // Neon closes idle connections and suspends the database after a few quiet minutes. Drop our
    // idle connections first (30 s), so a request never gets a dead one and hangs or fails.
    idleTimeoutMillis: 30_000,
    // A suspended Neon database takes a few seconds to wake; give up after 15 s rather than hang.
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
    // No single query may hold a request open for more than 30 s.
    query_timeout: 30_000,
  });
  // An idle connection dropped by the server emits 'error' on the pool; without a listener Node
  // treats it as unhandled and the whole API crashes. The pool discards that connection itself.
  pool.on('error', (error) => console.warn(`[db] idle connection closed: ${error.message}`));
  retryReadsOnConnectionLoss(pool);
  const db = drizzle(pool, { schema });
  return { db, pool };
}

/** Errors meaning the connection failed or dropped, not that the query was wrong. */
const CONNECTION_ERROR = /connection terminated|timeout exceeded when trying to connect|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|server closed the connection|Connection ended/i;

export function isConnectionError(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 4; e = (e as { cause?: unknown }).cause, depth++) {
    const { message, code } = e as { message?: string; code?: string };
    if (CONNECTION_ERROR.test(`${code ?? ''} ${message ?? ''}`)) return true;
  }
  return false;
}

/**
 * Neon can drop a connection or take a moment to wake. Run a read (SELECT) once more on a fresh
 * connection when that happens, so the visitor never sees it. Writes are never retried: one that
 * failed mid-way may already have been applied. Transactions use pool.connect(), so they are not
 * affected either.
 */
function retryReadsOnConnectionLoss(pool: pg.Pool) {
  const query = pool.query.bind(pool) as (...args: unknown[]) => Promise<unknown>;
  (pool as unknown as { query: (...args: unknown[]) => unknown }).query = (...args: unknown[]) => {
    const last = args[args.length - 1];
    const config = args[0] as string | { text?: string };
    const text = typeof config === 'string' ? config : (config?.text ?? '');
    // Callback style, or not a read: leave it alone.
    if (typeof last === 'function' || !/^\s*(select|with)\b/i.test(text)) return query(...args);
    return query(...args).catch((error: unknown) => {
      if (!isConnectionError(error)) throw error;
      console.warn(`[db] connection lost during a read, retrying once: ${error instanceof Error ? error.message : String(error)}`);
      return query(...args);
    });
  };
}
