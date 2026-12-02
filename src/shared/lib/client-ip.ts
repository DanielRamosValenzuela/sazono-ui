import { isIP } from "node:net";

const MAX_HEADER_LENGTH = 256;

export function extractClientIp(headers: {
  get(name: string): string | null;
}): string | undefined {
  const raw =
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0] ??
    null;

  if (!raw || raw.length > MAX_HEADER_LENGTH) {
    return undefined;
  }

  const candidate = raw.trim();

  return isIP(candidate) ? candidate : undefined;
}
