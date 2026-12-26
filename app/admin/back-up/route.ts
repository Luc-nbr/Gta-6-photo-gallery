import { today } from "@/lib/dates";
import { requireAdmin, sessionClient } from "@/lib/supabase/server";

/** Elke tabel met de kolommen waarop hij vast gesorteerd wordt, zodat bladeren niets overslaat. */
const TABLES = {
  albums: ["id"],
  photos: ["id"],
  stories: ["album_id"],
  story_scenes: ["album_id", "photo_id"],
  daily_photos: ["day"],
  daily_table: ["day", "photo_id"],
  profile: ["is_only"],
  site_texts: ["key"],
  trash: ["id"],
};
const STEP = 1000;

export async function GET() {
  await requireAdmin();
  const supabase = await sessionClient();
  const backup: Record<string, unknown[]> = {};
  for (const [table, order] of Object.entries(TABLES)) {
    const rows: unknown[] = [];
    for (;;) {
      let query = supabase.from(table).select("*");
      for (const column of order) query = query.order(column);
      const { data, error } = await query.range(rows.length, rows.length + STEP - 1);
      // Een tabel uit een database-update die nog niet is uitgevoerd.
      if (error?.code === "PGRST205") break;
      // Liever geen back-up dan een halve.
      if (error)
        return new Response(`De back-up is niet gelukt: ${error.message}`, { status: 502 });
      rows.push(...data);
      if (data.length === 0) break;
    }
    backup[table] = rows;
  }
  return new Response(JSON.stringify({ gemaakt: new Date().toISOString(), ...backup }, null, 1), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ruigbeeld-back-up-${today()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
