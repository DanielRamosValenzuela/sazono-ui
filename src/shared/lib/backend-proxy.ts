const MAX_DECODE_PASSES = 3;
const PRIVATE_CACHE_CONTROL = "private, no-store";
const API_CONTENT_SECURITY_POLICY =
  "default-src 'none'; frame-ancestors 'none'; sandbox";
const PDF_CONTENT_SECURITY_POLICY = "frame-ancestors 'none'";
const FORWARDED_RESPONSE_HEADERS = ["content-type", "retry-after", "etag"];

function isUnsafeSegment(value: string) {
  if (value === "" || value === "." || value === "..") {
    return true;
  }

  for (const char of value) {
    const code = char.charCodeAt(0);

    if (
      char === "/" ||
      char === "\\" ||
      char === "?" ||
      char === "#" ||
      code < 32 ||
      code === 127
    ) {
      return true;
    }
  }

  return false;
}

export function resolveProxyPath(segments: string[]): string | null {
  if (segments.length === 0) {
    return null;
  }

  for (const segment of segments) {
    let current = segment;

    for (let pass = 0; ; pass += 1) {
      if (isUnsafeSegment(current)) {
        return null;
      }

      if (pass === MAX_DECODE_PASSES) {
        break;
      }

      let decoded: string;

      try {
        decoded = decodeURIComponent(current);
      } catch {
        break;
      }

      if (decoded === current) {
        break;
      }

      current = decoded;
    }
  }

  return segments.map(encodeURIComponent).join("/");
}

function mimeType(contentType: string | null | undefined) {
  return (contentType ?? "").split(";")[0].trim().toLowerCase();
}

export function isBlockedContentType(contentType: string | null | undefined) {
  const mime = mimeType(contentType);

  return (
    mime === "text/html" ||
    mime === "text/xml" ||
    mime === "application/xml" ||
    mime.endsWith("+xml")
  );
}

export function proxyResponseHeaders(
  upstream: Headers,
  publicCacheControl?: string
) {
  const headers: Record<string, string> = {};

  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.get(name);

    if (value) {
      headers[name] = value;
    }
  }

  headers["cache-control"] = publicCacheControl ?? PRIVATE_CACHE_CONTROL;
  headers["x-content-type-options"] = "nosniff";
  headers["content-security-policy"] =
    mimeType(headers["content-type"]) === "application/pdf"
      ? PDF_CONTENT_SECURITY_POLICY
      : API_CONTENT_SECURITY_POLICY;

  return headers;
}

export function proxyJsonError(
  status: number,
  body: { code?: string; message: string }
) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": PRIVATE_CACHE_CONTROL,
      "x-content-type-options": "nosniff",
      "content-security-policy": API_CONTENT_SECURITY_POLICY,
    },
  });
}

let missingProxySecretWarned = false;

export function warnMissingProxySecret(secret: string | undefined) {
  if (secret || process.env.NODE_ENV !== "production" || missingProxySecretWarned) {
    return;
  }

  missingProxySecretWarned = true;
  console.error(
    "BACKEND_PROXY_SECRET no está configurada en producción: el proxy no envía la IP real del cliente al backend, así que los límites por IP (intentos de login, PIN, pedidos QR) quedan en un cupo compartido entre todos los visitantes. Configura el mismo valor en la UI y en el backend."
  );
}
