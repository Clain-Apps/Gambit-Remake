import type { MetadataRoute } from "next";

// What a phone needs to install Gambit as an app, with the neon fist as its icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gambit",
    short_name: "Gambit",
    description: "Manage fighters, place bets, and outwit rival managers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#070a16",
    theme_color: "#070a16",
    categories: ["games"],
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/app-icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
