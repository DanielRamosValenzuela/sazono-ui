import { NextRequest } from "next/server";
import { serverEnv } from "@/shared/config/server-env";
import { extractClientIp } from "@/shared/lib/client-ip";

const UPSTREAM_TIMEOUT_MS = 60_000;

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const LONG_POLL_PATH = "print/device/jobs/next";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "retry-after",
  "etag",
  "cache-control",
];
const PUBLIC_MENU_PATH = /^qr\/tables\/[^/]+\/menu$/;
const PUBLIC_MENU_CACHE_CONTROL = "public, s-maxage=30, stale-while-revalidate=60";

async function forwardRequest(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const search = request.nextUrl.search;
  const targetUrl = `${serverEnv.apiBaseUrl}/${path.join("/")}${search}`;

  const contentType = request.headers.get("content-type");
  const authorization = request.headers.get("authorization");
  const idempotencyKey = request.headers.get("idempotency-key");
  const userAgent = request.headers.get("user-agent");
  const ifNoneMatch =
    request.method === "GET" ? request.headers.get("if-none-match") : null;
  const proxySecret = serverEnv.proxySecret;
  const clientIp = proxySecret ? extractClientIp(request.headers) : undefined;
  const isReadOnly = request.method === "GET" || request.method === "HEAD";
  const isLongPoll = path.join("/") === LONG_POLL_PATH;
  const timeout = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  const signal = isLongPoll
    ? request.signal
    : isReadOnly
      ? AbortSignal.any([request.signal, timeout])
      : timeout;

  const init = {
    method: request.method,
    headers: {
      ...(contentType ? { "Content-Type": contentType } : {}),
      ...(authorization ? { Authorization: authorization } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      ...(userAgent ? { "User-Agent": userAgent } : {}),
      ...(clientIp && proxySecret
        ? {
            "X-Sazono-Client-Ip": clientIp,
            "X-Sazono-Proxy-Secret": proxySecret,
          }
        : {}),
      ...(ifNoneMatch ? { "If-None-Match": ifNoneMatch } : {}),
    },
    ...(isReadOnly ? {} : { body: request.body, duplex: "half" }),
    cache: isReadOnly ? "no-cache" : "no-store",
    signal,
  } as RequestInit & { duplex: "half" };

  let response: Response;

  try {
    try {
      response = await fetch(targetUrl, init);
    } catch (error) {
      if (!isReadOnly || isLongPoll || signal.aborted) {
        throw error;
      }

      response = await fetch(targetUrl, init);
    }
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return Response.json(
        { message: "El servidor tardó demasiado en responder." },
        { status: 504 }
      );
    }

    return Response.json(
      {
        code: "UPSTREAM_UNREACHABLE",
        message: "No se pudo conectar con el servidor.",
      },
      { status: 502 }
    );
  }

  const responseHeaders: Record<string, string> = {};
  const cacheable =
    request.method === "GET" &&
    response.ok &&
    !authorization &&
    PUBLIC_MENU_PATH.test(path.join("/"));

  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);

    if (value) {
      responseHeaders[name] = value;
    }
  }

  if (cacheable) {
    responseHeaders["cache-control"] = PUBLIC_MENU_CACHE_CONTROL;
  }

  return new Response(response.status === 304 ? null : response.body, {
    status: response.status,
    headers: responseHeaders,
  });
}

export async function GET(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context);
}
