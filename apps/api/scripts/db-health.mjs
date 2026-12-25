// Quick connection check: `pnpm --filter api db:health`.
// Reads DATABASE_URL from apps/api/.env and reports what is in the database. Changes nothing.
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Copy apps/api/.env.example to apps/api/.env and add your Neon connection strings.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  const { rows: [v] } = await client.query("select current_database() as db, version() as version");
  const { rows: [t] } = await client.query(
    "select count(*)::int as tables from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'",
  );
  const { rows: views } = await client.query(
    "select table_name from information_schema.views where table_schema = 'public' order by 1",
  );
  console.log(`Connected to "${v.db}"`);
  console.log(v.version.split(",")[0]);
  console.log(`${t.tables} tables, ${views.length} views${views.length ? ` (${views.map((r) => r.table_name).join(", ")})` : ""}`);
  if (t.tables === 0) console.log("No tables yet: run `pnpm --filter api db:migrate`.");
} catch (err) {
  console.error("Could not connect:", err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
