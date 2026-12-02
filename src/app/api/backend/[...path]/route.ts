import { NextRequest } from "next/server";
import { serverEnv } from "@/shared/config/server-env";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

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
    } as RequestInit & { duplex: "half" });
  } catch {
    return Response.json(
      { message: "No se pudo conectar con el servidor." },
      { status: 502 }
    );
  }

  const responseContentType = response.headers.get("content-type");
  const cacheable =
    request.method === "GET" &&
    response.ok &&
    !authorization &&
    PUBLIC_MENU_PATH.test(path.join("/"));

  return new Response(response.body, {
    status: response.status,
    headers: {
      ...(responseContentType ? { "Content-Type": responseContentType } : {}),
      ...(cacheable ? { "Cache-Control": PUBLIC_MENU_CACHE_CONTROL } : {}),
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
