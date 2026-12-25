// Local Postgres for development and tests, no install needed: PGlite (Postgres compiled to WASM)
// behind a Postgres wire-protocol socket, so the API connects with the normal `pg` driver.
//
//   pnpm --filter api db:local                 # in-memory: empty every time it starts
//   PGLITE_DIR=.pglite pnpm --filter api db:local   # keep data between runs (folder is git-ignored)
//
// Then use DATABASE_URL=DATABASE_URL_DIRECT=postgresql://postgres:postgres@127.0.0.1:5433/postgres
// This is a stand-in for Neon while developing; production always uses Neon.
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.PGLITE_PORT ?? 5433);
const dataDir = process.env.PGLITE_DIR || undefined;

const db = await PGlite.create({ dataDir, extensions: { citext } });
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`Local Postgres (PGlite ${dataDir ? `in ${dataDir}` : "in memory"}) on postgresql://postgres:postgres@127.0.0.1:${port}/postgres`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
