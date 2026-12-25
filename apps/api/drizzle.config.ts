import { defineConfig } from 'drizzle-kit';

// Migrations must use Neon's DIRECT (non-pooled) connection string: DATABASE_URL_DIRECT in
// apps/api/.env (see .env.example). The db:* scripts load .env before running drizzle-kit.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL_DIRECT ?? '' },
  strict: true,
  verbose: true,
});
