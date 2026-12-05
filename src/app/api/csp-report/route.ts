import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_BODY_LENGTH = 10000;
const MAX_TEXT_LENGTH = 2000;
const MAX_LOGS_PER_MINUTE = 30;
const IGNORED_SCHEMES = [
  "chrome-extension:",
  "moz-extension:",
  "safari-extension:",
  "safari-web-extension:",
  "webkit-masked-url:",
];

let windowStart = 0;
let windowCount = 0;

function allowLog() {
  const now = Date.now();

  if (now - windowStart >= 60000) {
    windowStart = now;
    windowCount = 0;
  }

  windowCount += 1;

  return windowCount <= MAX_LOGS_PER_MINUTE;
}

function readField(source: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === "string") {
      return value;
    }

    if (typeof value === "number") {
      return String(value);
    }
  }

  return "";
}

function stripQuery(value: string) {
  if (!value) {
    return "";
  }

  try {
    const url = new URL(value);

    return `${url.origin}${url.pathname}`.slice(0, MAX_TEXT_LENGTH);
  } catch {
    return value.split(/[?#]/)[0].slice(0, 200);
  }
}

function extractReport(text: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(text);

    if (Array.isArray(parsed)) {
      const entry = parsed.find(
        (item): item is { body: Record<string, unknown> } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as { body?: unknown }).body === "object" &&
          (item as { body?: unknown }).body !== null,
      );

      return entry ? entry.body : null;
    }

    if (typeof parsed === "object" && parsed !== null) {
      const legacy = (parsed as Record<string, unknown>)["csp-report"];

      if (typeof legacy === "object" && legacy !== null) {
        return legacy as Record<string, unknown>;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });

  if (Number(request.headers.get("content-length")) > MAX_BODY_LENGTH) {
    return done;
  }

  const text = (await request.text().catch(() => "")).slice(0, MAX_TEXT_LENGTH);
  const report = extractReport(text);

  if (!report) {
    return done;
  }

  const blockedUri = readField(report, "blockedUri", "blocked-uri", "blockedURL");
  const sourceFile = readField(report, "sourceFile", "source-file");

  if (
    IGNORED_SCHEMES.some(
      (scheme) => blockedUri.startsWith(scheme) || sourceFile.startsWith(scheme),
    )
  ) {
    return done;
  }

  if (!allowLog()) {
    return done;
  }

  console.warn("[csp-violation]", {
    documentUri: stripQuery(
      readField(report, "documentUri", "document-uri", "documentURL"),
    ),
    blockedUri: stripQuery(blockedUri),
    violatedDirective: readField(report, "violatedDirective", "violated-directive"),
    effectiveDirective: readField(
      report,
      "effectiveDirective",
      "effective-directive",
    ),
    disposition: readField(report, "disposition"),
    sourceFile: stripQuery(sourceFile),
    line: readField(
      report,
      "lineNumber",
      "line-number",
      "line",
    ),
  });

  return done;
}
