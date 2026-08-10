import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import {
  LOC_COOKIE,
  decodeLocation,
  encodeLocation,
  locationFromEdgeHeaders,
} from "@/lib/geo/location";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Never interfere with NextAuth endpoints
  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Admin auth gate
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }
    const permissions = (token.permissions as string[]) || [];
    if (!permissions.includes("admin.access")) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("error", "forbidden");
      return NextResponse.redirect(url);
    }
  }

  const response = NextResponse.next();

  // Seed location cookie from CDN geo headers only when we have a real country
  try {
    const existing = decodeLocation(req.cookies.get(LOC_COOKIE)?.value);
    if (!existing?.country && existing?.mode !== "manual") {
      const edge = locationFromEdgeHeaders(req.headers);
      if (edge.country) {
        response.cookies.set(LOC_COOKIE, encodeLocation({ ...edge, mode: "auto" }), {
          path: "/",
          maxAge: 60 * 60 * 24 * 180,
          sameSite: "lax",
        });
      }
    }
  } catch {
    // Edge cookie encoding must never break page or API requests
  }

  if (pathname.startsWith("/admin")) {
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }

  if (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/((?!api/auth|_next/static|_next/image|favicon.ico|uploads/).*)",
  ],
};
