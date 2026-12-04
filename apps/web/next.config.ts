import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships WASM; let Node load it directly instead of bundling.
  serverExternalPackages: ["@electric-sql/pglite", "pglite-prisma-adapter", "@microsoft/opentelemetry"],
};

export default nextConfig;
