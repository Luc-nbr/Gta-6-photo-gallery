import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { claudeServer } from "@/lib/claude";
import { isConfigured } from "@/lib/env";
import { cmsOrigin, siteOrigin } from "@/lib/origin";
import { publicClient } from "@/lib/supabase/server";

/*
 * Hier praat Claude met de site (Model Context Protocol). Elk verzoek staat op zichzelf
 * en heeft de sleutel nodig die de beheerder op /admin/claude maakt.
 */

function refuse(status: number, message: string) {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32001, message }, id: null },
    { status, headers: status === 401 ? { "WWW-Authenticate": "Bearer" } : undefined },
  );
}

export async function POST(request: Request) {
  if (!isConfigured) return refuse(503, "De site is nog niet verbonden met Supabase.");

  // Eerst de sleutel, dan pas de inhoud van het verzoek lezen.
  const key = /^Bearer\s+(\S{1,200})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!key) return refuse(401, "Geef je sleutel mee als Authorization: Bearer.");
  const { error } = await publicClient().rpc("claude_check", { claude_key: key });
  if (error?.code === "28000") return refuse(401, "Deze sleutel werkt niet (meer).");
  if (error?.code === "PGRST202") {
    return refuse(503, "De database mist een update: 20261228000000_claude.sql.");
  }
  if (error) return refuse(502, "De database geeft geen antwoord. Probeer het zo nog eens.");

  const server = claudeServer(key, siteOrigin(request.headers), cmsOrigin(request.headers));
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}
