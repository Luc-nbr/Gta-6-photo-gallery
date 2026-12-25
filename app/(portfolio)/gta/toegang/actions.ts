"use server";

import { cookies } from "next/headers";
import { GUEST_COOKIE, publicClient } from "@/lib/supabase/server";

export type DoorState = { error?: string; open?: string };

/** Controleert de code en onthoudt hem in een cookie waar scripts niet bij kunnen. */
export async function enter(_: DoorState, form: FormData): Promise<DoorState> {
  const code = String(form.get("code") ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 40);
  if (!form.has("adult")) return { error: "Deze foto’s zijn alleen voor 18 jaar en ouder." };
  if (!code) return { error: "Vul je code in." };

  const { data, error } = await publicClient().rpc("enter_gta", { code, is_adult: true });
  if (error) return { error: "De deur klemt even. Probeer het zo nog eens." };
  if (!data) return { error: "Deze code klopt niet, of hij is ingetrokken." };

  (await cookies()).set(GUEST_COOKIE, code, {
    path: "/gta",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 90,
  });
  // Alleen terug naar een pagina binnen GTA 6, nooit naar een andere site.
  const wanted = String(form.get("naar") ?? "");
  return { open: /^\/gta(\/[a-z0-9-]+)*$/i.test(wanted) ? wanted : "/gta" };
}
