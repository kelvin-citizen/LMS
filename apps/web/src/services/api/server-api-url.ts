/**
 * The API's address as the Next.js server sees it: API_URL, else NEXT_PUBLIC_API_URL, else the
 * local API in development. Server code needs a full http(s) URL: when NEXT_PUBLIC_API_URL is the
 * relative /api/v1 (the browser path that next.config.ts forwards) and API_URL is missing, this is
 * null, so callers skip the API instead of fetching a relative URL, which hangs the build.
 */
function resolveServerApiUrl(): string | null {
  const isAbsolute = (url?: string) => !!url && /^https?:\/\//.test(url);
  if (isAbsolute(process.env.API_URL)) return process.env.API_URL!;
  if (isAbsolute(process.env.NEXT_PUBLIC_API_URL)) return process.env.NEXT_PUBLIC_API_URL!;
  if (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL) return null;
  return "http://localhost:4000/api/v1";
}

export const SERVER_API_URL = resolveServerApiUrl();
