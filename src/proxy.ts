import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/auth/session";

/**
 * Edge gate for the admin area (Next.js 16 "proxy", formerly middleware).
 *
 * 1. /admin/*            -> requires a valid signed session cookie, otherwise redirect to /admin/login.
 * 2. /admin/login        -> if already signed in, redirect to /admin.
 * 3. /api/* (admin-only) -> 401 JSON without a valid session.
 *
 * This is defense layer #1. The dashboard layout re-verifies the session on the server (layer #2).
 */

const ADMIN_LOGIN_PATH = "/admin/login";

/** Requests that customers / the public site are allowed to make without a session. */
function isPublicApiRequest(pathname: string, method: string): boolean {
  // Admin login endpoint + session probe/logout are always reachable.
  if (pathname === "/api/admin/account" && method === "POST") return true;
  if (pathname === "/api/admin/session") return true;

  // Customer-facing writes: placing an order and booking an inspection.
  if ((pathname === "/api/orders" || pathname === "/api/requests") && method === "POST") return true;

  // Public catalog reads.
  const publicReadPaths = ["/api/products", "/api/branches", "/api/categories", "/api/materials", "/api/settings"];
  if ((method === "GET" || method === "HEAD") && publicReadPaths.includes(pathname)) return true;

  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();
  const session = await verifyAdminSessionToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value).catch(() => null);

  // ---- API protection ----
  if (pathname.startsWith("/api/")) {
    if (session || isPublicApiRequest(pathname, method)) return NextResponse.next();
    return NextResponse.json({ success: false, error: "غير مصرح. يرجى تسجيل الدخول كمسؤول." }, { status: 401 });
  }

  // ---- Admin pages ----
  if (pathname === ADMIN_LOGIN_PATH) {
    if (session) return NextResponse.redirect(new URL("/admin", request.url));
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url);
    const response = NextResponse.redirect(loginUrl);
    // Clear any stale / tampered cookie.
    if (request.cookies.has(ADMIN_SESSION_COOKIE)) response.cookies.delete(ADMIN_SESSION_COOKIE);
    return response;
  }

  const response = NextResponse.next();
  // Never let browsers / proxies cache authenticated admin pages (prevents "Back" after logout showing data).
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/:path*"],
};
