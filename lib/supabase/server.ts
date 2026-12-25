import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseKey, supabaseUrl } from "../env";

/** Voor openbare pagina's: anoniem, zonder sessie. */
export function publicClient() {
  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Voor beheerpagina's: leest de sessie uit de cookies. */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      // Een server component kan geen cookies zetten; proxy.ts ververst de sessie.
      setAll: () => {},
    },
  });
}

/** Stuurt iedereen die geen beheerder is naar de inlogpagina. */
export async function requireAdmin() {
  const supabase = await sessionClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error || data !== true) redirect("/admin/login");
}
