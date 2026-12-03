import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sazono",
    short_name: "Sazono",
    description:
      "Operacion de salon, cocina y cuenta compartida para restaurantes.",
    id: "/staff",
    scope: "/",
    lang: "es",
    start_url: "/staff?source=pwa",
    display: "standalone",
    background_color: "#a83c28",
    theme_color: "#a83c28",
    shortcuts: [
      { name: "Cocina", url: "/staff/kitchen" },
      { name: "Caja", url: "/staff/caja" },
    ],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
