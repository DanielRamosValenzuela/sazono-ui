import { NextRequest } from "next/server";
import { serverEnv } from "@/shared/config/server-env";

const UPSTREAM_TIMEOUT_MS = 75_000;
const LONG_POLL_PATH = "print/device/jobs/next";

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

  const isLongPoll = path.join("/") === LONG_POLL_PATH;

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: request.method,
      headers: {
        ...(contentType ? { "Content-Type": contentType } : {}),
        ...(authorization ? { Authorization: authorization } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        ...(userAgent ? { "User-Agent": userAgent } : {}),
      },
      ...(request.method === "GET" || request.method === "HEAD"
        ? {}
        : { body: request.body, duplex: "half" }),
      cache: "no-store",
      ...(isLongPoll ? {} : { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) }),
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

  return new Response(response.body, {
    status: response.status,
    headers: {
      ...(responseContentType ? { "Content-Type": responseContentType } : {}),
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
