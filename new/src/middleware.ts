import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { defaultLocale, isLocale } from "@/shared/i18n/config";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next") || pathname.includes(".")) return NextResponse.next();
  const adminMatch = pathname.match(/^\/(ru|uz|en)\/admin(?:\/|$)/);
  if (adminMatch) {
    const origin = (process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
    return NextResponse.redirect(`${origin}/${adminMatch[1]}`);
  }
  const first = pathname.split("/")[1];
  if (!isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }
  const response = NextResponse.next();
  response.headers.set("x-locale", first);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|favicon.svg|apple-touch-icon.png|icon.png|logo.svg|logo-white.svg).*)"],
};
