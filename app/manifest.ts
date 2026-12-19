import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Puttr: swing coach",
    short_name: "Puttr",
    description: "Film your golf swing and get feedback and a training plan.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b2513",
    theme_color: "#0b2513",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
