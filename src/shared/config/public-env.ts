const WHATSAPP_PLACEHOLDER = "56900000000";

const configuredWhatsapp = (
  process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? ""
).replace(/\D/g, "");

export const publicEnv = {
  apiBaseUrl: "/api/backend",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/+$/, ""),
  contactWhatsapp:
    configuredWhatsapp && configuredWhatsapp !== WHATSAPP_PLACEHOLDER
      ? configuredWhatsapp
      : "",
  contactEmail:
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hola@sazono.cl",
};

export function buildWhatsappHref(text: string): string | null {
  if (!publicEnv.contactWhatsapp) {
    return null;
  }
  return `https://wa.me/${publicEnv.contactWhatsapp}?text=${encodeURIComponent(text)}`;
}
