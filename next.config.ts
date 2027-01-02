import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Browsers must always ask for the newest service worker, or an old one would stay in charge.
  headers: async () => [
    // No other site may put the game in a frame to borrow somebody's presses, guess at a file's
    // type, or learn which address here a player came from.
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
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
