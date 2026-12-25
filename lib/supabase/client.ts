import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "../env";

/** Voor de browser: gebruikt de sessie van de ingelogde beheerder. */
export function browserClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
