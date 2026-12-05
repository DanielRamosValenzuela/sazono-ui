import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import {
  buildContentSecurityPolicy,
  createNonce,
  getImageHosts,
  resolveCspMode,
} from "@/shared/config/content-security-policy";

const intlMiddleware = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const mode = resolveCspMode(process.env.CSP_MODE, process.env.NODE_ENV);

  if (mode === "off") {
    return intlMiddleware(request);
  }

  const nonce = createNonce();
  const policy = buildContentSecurityPolicy({
    nonce,
    isDev: process.env.NODE_ENV !== "production",
    imageHosts: getImageHosts(),
  });
  const headerName =
    mode === "enforce"
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only";
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(headerName, policy);

  const response = intlMiddleware(
    new NextRequest(request, { headers: requestHeaders }),
  );
  response.headers.set(headerName, policy);

  return response;
}

export const config = {
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
