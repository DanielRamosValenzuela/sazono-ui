import { envValue } from "./env-value";

export type CspMode = "enforce" | "report-only" | "off";

const DEFAULT_IMAGE_HOSTS = "cuiwvxblhkqxenaspnmi.supabase.co";

const MERCADO_PAGO_HOSTS = [
  "https://*.mercadopago.com",
  "https://*.mercadopago.cl",
  "https://*.mercadolibre.com",
  "https://*.mercadolibre.cl",
  "https://*.mlstatic.com",
];

export function resolveCspMode(
  raw: string | undefined,
  nodeEnv: string | undefined,
): CspMode {
  const value = envValue(raw)?.toLowerCase();

  if (value === "off" && nodeEnv === "production") {
    return "enforce";
  }

  if (value === "enforce" || value === "report-only" || value === "off") {
    return value;
  }

  return nodeEnv === "production" ? "enforce" : "report-only";
}

export function isCspEnabled() {
  return resolveCspMode(process.env.CSP_MODE, process.env.NODE_ENV) !== "off";
}

export function createNonce() {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

export function getImageHosts() {
  return (envValue(process.env.IMAGE_HOSTS) ?? DEFAULT_IMAGE_HOSTS)
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean);
}

type BuildContentSecurityPolicyInput = {
  nonce: string;
  isDev: boolean;
  imageHosts: string[];
};

export function buildContentSecurityPolicy({
  nonce,
  isDev,
  imageHosts,
}: BuildContentSecurityPolicyInput) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://sdk.mercadopago.com https://*.mercadopago.com https://*.mlstatic.com${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${imageHosts.map((host) => `https://${host}`).join(" ")} https://*.mercadopago.com https://*.mlstatic.com`,
    "font-src 'self' data:",
    `connect-src 'self' ${MERCADO_PAGO_HOSTS.join(" ")}${isDev ? " ws: wss:" : ""}`,
    `frame-src ${MERCADO_PAGO_HOSTS.join(" ")}`,
    "form-action 'self' https://*.transbank.cl",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'self' blob:",
    "worker-src 'self'",
    "manifest-src 'self'",
    "report-uri /api/csp-report",
  ].join("; ");
}
