import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Minimal shared-password gate for staff pages, meant to be turned on before
 * this app is exposed on the public internet (see PLAN.md "Hosting / deploy").
 * Off by default locally: only active when APP_PASSWORD is set.
 *
 * Client-facing pages (lead capture, contract signing, invoice payment, and
 * the downloadable contract PDF) stay open since clients have no password —
 * they're reached only via an emailed, unguessable per-record link.
 */
const COOKIE_NAME = "stone_orchid_auth";
const PARTNER_COOKIE_NAME = "stone_orchid_partner_auth";
const PUBLIC_PATH_PATTERNS = [
  /^\/inquire(\/.*)?$/,
  /^\/catalog(\/.*)?$/,
  /^\/contracts\/[^/]+\/sign(\/.*)?$/,
  /^\/contracts\/[^/]+\/pdf$/,
  /^\/invoices\/[^/]+\/pay$/,
  /^\/proposals\/[^/]+\/view$/,
  /^\/refer$/,
];

/**
 * Pages for a referral partner (e.g. a florist) to enter her own weddings
 * directly, gated by a separate password so she never gets the full staff
 * password. Staff can also open these pages with their own staff cookie.
 */
const PARTNER_PATH_PATTERN = /^\/partner(\/.*)?$/;

export function proxy(request: NextRequest) {
  const appPassword = process.env.APP_PASSWORD;
  if (!appPassword) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === "/login" || PUBLIC_PATH_PATTERNS.some((re) => re.test(pathname))) {
    return NextResponse.next();
  }

  const cookie = request.cookies.get(COOKIE_NAME)?.value;
  if (cookie === appPassword) {
    return NextResponse.next();
  }

  const partnerPassword = process.env.PARTNER_PASSWORD;
  if (PARTNER_PATH_PATTERN.test(pathname)) {
    if (pathname === "/partner/login") return NextResponse.next();
    const partnerCookie = request.cookies.get(PARTNER_COOKIE_NAME)?.value;
    if (partnerPassword && partnerCookie === partnerPassword) {
      return NextResponse.next();
    }
    const partnerLoginUrl = new URL("/partner/login", request.url);
    partnerLoginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(partnerLoginUrl);
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
