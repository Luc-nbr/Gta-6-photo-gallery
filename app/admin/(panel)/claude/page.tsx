import type { Metadata } from "next";
import { headers } from "next/headers";
import { ClaudeKey } from "@/components/admin/claude-key";
import { siteOrigin } from "@/lib/origin";
import { getClaudeKey } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Claude" };

export default async function AdminClaudePage() {
  await requireAdmin();
  const [current, list] = await Promise.all([getClaudeKey(), headers()]);
  return (
    <>
      <h1>Claude erbij</h1>
      <p className="lead">
        Verbind Claude met je site en vraag gewoon in een gesprek: “schrijf een spannend verhaal bij
        mijn album, als politieonderzoek”. Claude kan je albums en foto’s bekijken en verhalen
        maken, aanpassen en verwijderen. Aan je foto’s en albums zelf kan Claude niets veranderen.
      </p>
      <ClaudeKey address={`${siteOrigin(list)}/mcp`} current={current} />
    </>
  );
}
