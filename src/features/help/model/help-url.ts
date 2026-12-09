import type { AuthenticatedProfile } from "@/shared/types/auth";

const BACK_PATTERN = /^\/(?:qr|r|admin|staff|ingresar)(?:[/?][^\s\\]*)?$/;

export type HelpUrlParams = {
  q?: string | null;
  a?: string | null;
  audience?: string | null;
  back?: string | null;
};

export type HelpBackTarget = "home" | "admin" | "staff";

export function sanitizeBack(value: string | null | undefined): string | null {
  if (!value || value.includes("//") || !BACK_PATTERN.test(value)) {
    return null;
  }

  return value;
}

export function nextHelpSearch(current: string, updates: HelpUrlParams): string {
  const params = new URLSearchParams(current);

  for (const [key, value] of Object.entries(updates)) {
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
  }

  const search = params.toString();

  return search ? `?${search}` : "";
}

export function helpBackTarget(
  user: AuthenticatedProfile | null | undefined,
): HelpBackTarget {
  if (!user) {
    return "home";
  }

  if (user.profileType === "platform_admin" || user.branchRoles.length === 0) {
    return "admin";
  }

  return "staff";
}

export function helpHref(params: HelpUrlParams): string {
  return `/ayuda${nextHelpSearch("", params)}`;
}
