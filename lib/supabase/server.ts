import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseKey, supabaseUrl } from "../env";

/** Hier staat de code van een gast in; het cookie gaat alleen mee naar /gta. */
export const GUEST_COOKIE = "gast";

/** Voor openbare pagina's: anoniem, zonder sessie. */
export function publicClient(headers: Record<string, string> = {}) {
  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers },
  });
}

/**
 * Voor beheer en GTA 6: stuurt de sessie van de beheerder of de code van de gast mee.
 * De database beslist daarmee wat er te zien is.
 */
export const sessionClient = cache(async () => {
  const store = await cookies();
  const code = store.get(GUEST_COOKIE)?.value;
  return createServerClient(supabaseUrl, supabaseKey, {
    global: { headers: code ? { "x-guest-code": code } : {} },
    cookies: {
      getAll: () => store.getAll(),
      // Een server component kan geen cookies zetten; proxy.ts ververst de sessie.
      setAll: () => {},
    },
  });
});

/** Stuurt iedereen die geen beheerder is naar de inlogpagina. */
export async function requireAdmin() {
  const supabase = await sessionClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error || data !== true) redirect("/admin/login");
  if ((await gtaAccess()) === "outdated") redirect("/admin/bijwerken");
}

/** Mag deze bezoeker GTA 6 zien? Bij twijfel niet. */
export const gtaAccess = cache(async (): Promise<"open" | "closed" | "outdated"> => {
  const { data, error } = await (await sessionClient()).rpc("can_see_gta");
  if (error?.code === "PGRST202") return "outdated";
  return !error && data === true ? "open" : "closed";
});

/** Stuurt wie niet op de gastenlijst staat naar de deur, en daarna weer terug naar `path`. */
export async function requireGuest(path: string) {
  if ((await gtaAccess()) !== "open") {
    redirect(`/gta/toegang?${new URLSearchParams({ naar: path })}`);
  }
}
