import { envValue } from "@/shared/config/env-value";

const WHATSAPP_PLACEHOLDER = "56900000000";

const configuredWhatsapp = (
  envValue(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP) ?? ""
).replace(/\D/g, "");

export const publicEnv = {
  apiBaseUrl: "/api/backend",
  appUrl: (envValue(process.env.NEXT_PUBLIC_APP_URL) ?? "").replace(/\/+$/, ""),
  contactWhatsapp:
    configuredWhatsapp && configuredWhatsapp !== WHATSAPP_PLACEHOLDER
      ? configuredWhatsapp
      : "",
  contactEmail:
    envValue(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ?? "hola@sazono.cl",
};

export function buildWhatsappHref(text: string): string | null {
  if (!publicEnv.contactWhatsapp) {
    return null;
  }
  return `https://wa.me/${publicEnv.contactWhatsapp}?text=${encodeURIComponent(text)}`;
}
