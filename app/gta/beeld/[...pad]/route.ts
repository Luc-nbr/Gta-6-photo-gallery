import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "@/lib/env";
import { GUEST_COOKIE, sessionClient } from "@/lib/supabase/server";

const FILE = /^[0-9a-f-]{36}\/(thumb|large|original)\.(jpg|png|webp|avif)$/;

/** Geeft een GTA-foto door aan wie hem mag zien; Supabase controleert dat per bestand. */
export async function GET(request: Request, { params }: RouteContext<"/gta/beeld/[...pad]">) {
  const path = (await params).pad.join("/");
  if (!FILE.test(path)) return new Response(null, { status: 404 });

  const headers: Record<string, string> = { apikey: supabaseKey };
  const code = (await cookies()).get(GUEST_COOKIE)?.value;
  if (code) headers["x-guest-code"] = code;
  const { data } = await (await sessionClient()).auth.getSession();
  if (data.session) headers.authorization = `Bearer ${data.session.access_token}`;
  if (!code && !data.session) return new Response(null, { status: 404 });

  const file = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/photos/${path}`, {
    headers,
    cache: "no-store",
    signal: request.signal,
  });
  if (!file.ok || !file.body) return new Response(null, { status: 404 });

  const reply = new Headers({
    "Content-Type": file.headers.get("content-type") ?? "application/octet-stream",
    // Alleen in de browser van de gast zelf bewaren, nooit onderweg.
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  });
  const length = file.headers.get("content-length");
  if (length) reply.set("Content-Length", length);
  const name = new URL(request.url).searchParams.get("download");
  if (name) {
    reply.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(name)}`);
  }
  return new Response(file.body, { headers: reply });
}
