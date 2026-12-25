import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // The old Programmes page became the Learning section.
  redirects() {
    return [{ source: "/programmes", destination: "/learning", permanent: true }];
  },
  // When API_URL is set (production), the browser calls /api/v1/* on this site and Next forwards it
  // to the API. Same origin: no CORS, and the session cookie lands on this domain, where the
  // Next.js server can read it. Set NEXT_PUBLIC_API_URL=/api/v1 alongside it.
  rewrites() {
    const api = process.env.API_URL?.replace(/\/+$/, "");
    if (!api || !/^https?:\/\//.test(api)) return [];
    return [{ source: "/api/v1/:path*", destination: `${api}/:path*` }];
  },
  // Resolve from the monorepo root, where pnpm keeps the shared node_modules
  turbopack: {
    root: path.join(import.meta.dirname, "../.."),
  },
};

export default nextConfig;
