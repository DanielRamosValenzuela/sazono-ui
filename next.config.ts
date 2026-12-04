import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { envValue } from "./src/shared/config/env-value";

const DEFAULT_IMAGE_HOSTS = "cuiwvxblhkqxenaspnmi.supabase.co";
const isDev = process.env.NODE_ENV !== "production";

const imageHosts = (envValue(process.env.IMAGE_HOSTS) ?? DEFAULT_IMAGE_HOSTS)
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://sdk.mercadopago.com https://*.mercadopago.com`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  `img-src 'self' data: blob: ${imageHosts.map((host) => `https://${host}`).join(" ")} https://*.mercadopago.com https://*.mlstatic.com`,
  `connect-src 'self' https://*.mercadopago.com https://*.mercadolibre.com${isDev ? " ws: wss:" : ""}`,
  "frame-src https://*.mercadopago.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["10.0.2.2"],
  poweredByHeader: false,
  images: {
    remotePatterns: imageHosts.map((hostname) => ({
      protocol: "https" as const,
      hostname,
      pathname: "/storage/v1/object/public/**",
    })),
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
