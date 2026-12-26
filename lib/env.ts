export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";
export const isConfigured = Boolean(supabaseUrl && supabaseKey);

/**
 * Het eigen adres van het beheer, zoals beheer.jouwsite.nl; alleen op de server te lezen.
 * Leeg betekent dat het beheer nog op /admin van de site zelf zit.
 */
export function cmsHost() {
  return (process.env.BEHEER_HOST ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}
