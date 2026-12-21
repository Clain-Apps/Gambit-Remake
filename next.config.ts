import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Browsers must always ask for the newest service worker, or an old one would stay in charge.
  headers: async () => [
    {
      source: "/service-worker.js",
      headers: [{ key: "Cache-Control", value: "no-cache" }],
    },
  ],
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
