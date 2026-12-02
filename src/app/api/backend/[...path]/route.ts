import { NextRequest } from "next/server";
import { serverEnv } from "@/shared/config/server-env";
import { extractClientIp } from "@/shared/lib/client-ip";

const UPSTREAM_TIMEOUT_MS = 60_000;

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

async function forwardRequest(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const search = request.nextUrl.search;
  const targetUrl = `${serverEnv.apiBaseUrl}/${path.join("/")}${search}`;

  const contentType = request.headers.get("content-type");
  const authorization = request.headers.get("authorization");
  const idempotencyKey = request.headers.get("idempotency-key");
  const userAgent = request.headers.get("user-agent");
  const proxySecret = serverEnv.proxySecret;
  const clientIp = proxySecret ? extractClientIp(request.headers) : undefined;
  const isReadOnly = request.method === "GET" || request.method === "HEAD";
  const timeout = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  const signal = isReadOnly
    ? AbortSignal.any([request.signal, timeout])
    : timeout;

  let response: Response;

  try {
    response = await fetch(targetUrl, {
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
      },
      ...(isReadOnly ? {} : { body: request.body, duplex: "half" }),
      cache: "no-store",
      signal,
    } as RequestInit & { duplex: "half" });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return Response.json(
        { message: "El servidor tardó demasiado en responder." },
        { status: 504 }
      );
    }

    return Response.json(
      { message: "No se pudo conectar con el servidor." },
      { status: 502 }
    );
  }

  const responseContentType = response.headers.get("content-type");
  const retryAfter = response.headers.get("retry-after");

  return new Response(response.body, {
    status: response.status,
    headers: {
      ...(responseContentType ? { "Content-Type": responseContentType } : {}),
      ...(retryAfter ? { "Retry-After": retryAfter } : {}),
    },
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
