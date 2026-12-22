import { NextResponse, type NextRequest } from "next/server";

const AUTH_COOKIE = "auth";

export function proxy(request: NextRequest) {
  const hasToken = request.cookies.has(AUTH_COOKIE);
  if (!hasToken) {
    const url = new URL("/prijava", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/moja-glasanja/:path*", "/profil/:path*", "/organizator/:path*", "/admin/:path*"],
};
