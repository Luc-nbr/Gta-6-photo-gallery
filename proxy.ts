import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cmsHost, isConfigured, supabaseKey, supabaseUrl } from "./lib/env";
import { hostOf, siteOrigin } from "./lib/origin";

/**
 * Houdt de site en het beheer uit elkaar. Met BEHEER_HOST ingesteld bestaat het beheer alleen
 * op dat adres: op de site zelf is /admin er niet, en telt een inlog als beheerder niet mee.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const isImage = pathname.startsWith("/gta/beeld/");
  const cms = cmsHost();

  if (cms && hostOf(request.headers) !== cms) {
    if (isAdmin) return NextResponse.rewrite(new URL("/niet-gevonden", request.url));
    const old = request.cookies.getAll().filter(({ name }) => name.startsWith("sb-"));
    if (old.length === 0) return NextResponse.next();
    for (const { name } of old) request.cookies.delete(name);
    const response = NextResponse.next({ request });
    for (const { name } of old) response.cookies.delete(name);
    return response;
  }
  if (cms && pathname === "/") return NextResponse.redirect(new URL("/admin", request.url));
  if (cms && !isAdmin && !isImage && pathname !== "/icon.svg" && !pathname.startsWith("/atlas/")) {
    return NextResponse.redirect(siteOrigin(request.headers) + pathname + search);
  }
  // Losse foto's controleert de database zelf; de sessie verversen hoeft daar niet bij.
  if (isImage) return NextResponse.next();

  const response = await withSession(request, isAdmin);
  if (isAdmin) {
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
    response.headers.set("Referrer-Policy", "same-origin");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

/** Houdt de sessie van de beheerder geldig en stuurt wie niet is ingelogd naar het inlogscherm. */
async function withSession(request: NextRequest, isAdmin: boolean) {
  let response = NextResponse.next({ request });
  const hasSession = request.cookies.getAll().some(({ name }) => name.startsWith("sb-"));
  const inGta = /^\/gta(\/|$)/.test(request.nextUrl.pathname);
  if (!isConfigured || (!isAdmin && !(hasSession && inGta))) return response;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  if (isAdmin && !data.user && request.nextUrl.pathname !== "/admin/login") {
    const redirect = NextResponse.redirect(new URL("/admin/login", request.url));
    // Verlopen sessiecookies ook bij de omleiding opruimen.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = { matcher: ["/((?!_next/).*)"] };
