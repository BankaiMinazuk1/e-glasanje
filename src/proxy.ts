import { NextResponse, type NextRequest } from "next/server";

// isto ime kao u lib/auth.ts (ne uvozimo taj modul da proxy ne bi učitavao jsonwebtoken)
const AUTH_COOKIE = "auth";

/**
 * Proxy (u Next.js 16 ranije zvan "middleware") se izvršava pre svakog zahteva
 * za zaštićene stranice. Ovde radimo samo "optimističnu" proveru: ako nema
 * kolačića sa tokenom, odmah preusmeravamo na prijavu, bez učitavanja stranice.
 *
 * Potpuna provera (potpis tokena, uloga, blokiranje) se radi na serveru u API rutama.
 */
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
