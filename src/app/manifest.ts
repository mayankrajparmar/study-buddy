import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Study Buddy",
    short_name: "Study Buddy",
    description: "A study planner that won't let you skip.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    // Opens dark with no white flash, matching the default theme.
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today", url: "/today" },
      { name: "Plan tomorrow", url: "/plan" },
    ],
  };
}
