import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyPayload } from "@/lib/auth";

const CUSTOMER_COOKIE = "vc_customer_session";

/**
 * Protects the admin area and the customer portal.
 * (Next.js 16 renamed middleware.ts → proxy.ts.)
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ----- Admin -----
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (pathname === "/admin/login") return NextResponse.next();
    const session = await verifyPayload<{ id: number; exp: number }>(request.cookies.get(SESSION_COOKIE)?.value);
    if (session) return NextResponse.next();
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ----- Customer portal -----
  const session = await verifyPayload<{ cid: number; exp: number }>(request.cookies.get(CUSTOMER_COOKIE)?.value);
  if (session) return NextResponse.next();
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/account/:path*", "/book/:path*"],
};
