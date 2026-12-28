import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Load the server SDKs from node_modules instead of compiling their full API trees.
  serverExternalPackages: ["googleapis", "twilio", "openai"],
  typescript: {
    // Skip duplicate tsc pass during next build to save RAM on VPS (typecheck is validated via npm run typecheck)
    ignoreBuildErrors: true,
  },
  experimental: {
    // Keep page generation within the shared VPS memory budget.
    cpus: 1,
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
