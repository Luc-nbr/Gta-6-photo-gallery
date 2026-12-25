import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isConfigured, supabaseKey, supabaseUrl } from "./lib/env";

/** Houdt de sessie van de beheerder geldig en stuurt bezoekers zonder sessie weg uit het beheer. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;
  const isAdmin = pathname.startsWith("/admin");
  const hasSession = request.cookies.getAll().some(({ name }) => name.startsWith("sb-"));
  if (!isConfigured || (!isAdmin && !hasSession)) return response;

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

  if (isAdmin && !data.user && pathname !== "/admin/login") {
    const redirect = NextResponse.redirect(new URL("/admin/login", request.url));
    // Verlopen sessiecookies ook bij de omleiding opruimen.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

// Niet bij elke losse foto: /gta/beeld blijft erbuiten.
export const config = { matcher: ["/admin/:path*", "/gta/((?!beeld).*)", "/gta"] };
