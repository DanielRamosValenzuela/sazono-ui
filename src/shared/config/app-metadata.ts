import type { Metadata, Viewport } from "next";

export const appMetadata: Metadata = {
  title: {
    default: "Sazono",
    template: "%s | Sazono",
  },
  description:
    "Carta digital, pedidos QR, operación de salón y cuenta compartida para restaurantes que quieren atender con más ritmo y menos fricción.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sazono",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const appViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#a83c28" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1917" },
  ],
};
