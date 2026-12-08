import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { AUTH_REFRESH_ENABLED, restorePath } from "./lib/session-refresh";
import { isProtectedPath } from "./lib/session-expiry";

export function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const { pathname, search } = request.nextUrl;
  // PDF is a binary API route; it returns a structured 401 and checks auth itself.
  // Never replace its response with an HTML redirect to session-restore.
  if (/^\/internal\/quotation-preview\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/pdf$/i.test(pathname)) return NextResponse.next();
  const protectedRoute = isProtectedPath(pathname);
  if (!token && protectedRoute) {
    return NextResponse.redirect(new URL(AUTH_REFRESH_ENABLED ? restorePath(pathname + search) : "/login", request.url));
  }
  // Do not trust cookie presence as authentication. The server layout validates it.
  if (protectedRoute && AUTH_REFRESH_ENABLED) {
    const headers = new Headers(request.headers);
    headers.set("x-catha-return-path", pathname + search);
    return NextResponse.next({ request: { headers } });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/internal/:path*", "/portal/:path*", "/login"] };
