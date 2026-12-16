import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No client router cache for dynamic routes — hub ↔ edit and «Πίσω» always refetch getData from SoftOne.
  experimental: { staleTimes: { dynamic: 0 } },
  // /api/docs/files reads the docs from disk at runtime – ship them with that function on Vercel
  outputFileTracingIncludes: { "/api/docs/**": ["./docs/**/*", "./HANDOFF.md"] },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
