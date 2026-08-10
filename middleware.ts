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

  // Seed location cookie from edge geo when missing (Vercel/Cloudflare headers)
  if (!pathname.startsWith("/api/auth")) {
    const existing = decodeLocation(req.cookies.get(LOC_COOKIE)?.value);
    if (!existing) {
      const edge = locationFromEdgeHeaders(req.headers);
      response.cookies.set(LOC_COOKIE, encodeLocation(edge), {
        path: "/",
        maxAge: 60 * 60 * 24 * 180,
        sameSite: "lax",
      });
    }
  }

  if (pathname.startsWith("/admin")) {
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|uploads/).*)"],
};
