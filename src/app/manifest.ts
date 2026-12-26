import type { MetadataRoute } from "next";

/** Lets Summit install to a phone's home screen or the Mac Dock, opening in its own window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Summit",
    short_name: "Summit",
    description: "A calm daily planner for building discipline across every area of life.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ece6df",
    theme_color: "#ece6df",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
