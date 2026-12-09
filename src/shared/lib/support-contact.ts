import { envValue } from "@/shared/config/env-value";

const SUPPORT_CONTACT = envValue(process.env.NEXT_PUBLIC_SUPPORT_CONTACT) ?? "";

export function toSupportHref(contact: string) {
  if (contact.includes("@")) {
    return `mailto:${contact}`;
  }

  if (/^https?:\/\//.test(contact)) {
    return contact;
  }

  return `https://wa.me/${contact.replace(/\D/g, "")}`;
}

export function getSupportHref(): string | null {
  return SUPPORT_CONTACT ? toSupportHref(SUPPORT_CONTACT) : null;
}
