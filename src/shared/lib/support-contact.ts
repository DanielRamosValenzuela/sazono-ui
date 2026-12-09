import { envValue } from "@/shared/config/env-value";

const SUPPORT_CONTACT = envValue(process.env.NEXT_PUBLIC_SUPPORT_CONTACT) ?? "";

export function toSupportHref(contact: string, message?: string) {
  const text = message ? encodeURIComponent(message) : "";

  if (contact.includes("@")) {
    return text ? `mailto:${contact}?body=${text}` : `mailto:${contact}`;
  }

  if (/^https?:\/\//.test(contact)) {
    return contact;
  }

  const whatsapp = `https://wa.me/${contact.replace(/\D/g, "")}`;

  return text ? `${whatsapp}?text=${text}` : whatsapp;
}

export function getSupportHref(message?: string): string | null {
  return SUPPORT_CONTACT ? toSupportHref(SUPPORT_CONTACT, message) : null;
}
