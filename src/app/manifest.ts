import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ZimFleet",
    short_name: "ZimFleet",
    description: "Fleet dispatch, proof of delivery and trip profit for Zimbabwean operators.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#C9E7FA",
    theme_color: "#C9E7FA",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Driver app", url: "/driver" },
      { name: "Dispatcher", url: "/dispatch" },
    ],
  };
}
