
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import path from "node:path";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/login", destination: "/auth/login", permanent: true },
      { source: "/signup", destination: "/auth/signup", permanent: true },
    ];
  },

  // PGlite ships WASM; let Node load it directly instead of bundling.
  serverExternalPackages: [
    "@electric-sql/pglite",
    "pglite-prisma-adapter",
    "@microsoft/opentelemetry",
  ],

  // Keep the generated Prisma client external to the Next.js server bundle.
  webpack(config, { isServer }) {
    if (isServer) {
      config.externals.push(
        (
          { context, request }: { context?: string; request?: string },
          callback: (err?: Error, result?: string) => void,
        ) =>
          context && request?.endsWith("generated/prisma")
            ? callback(undefined, `commonjs ${path.resolve(context, request)}`)
            : callback(),
      );
    }
    return config;
  },
};

export default (phase: string): NextConfig => ({
  ...nextConfig,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
