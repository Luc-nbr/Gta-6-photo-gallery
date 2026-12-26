import type { Metadata } from "next";
import { TrashList } from "@/components/admin/trash-list";
import { getTrash } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Prullenbak" };

export default async function AdminTrashPage() {
  await requireAdmin();
  const items = await getTrash();
  return (
    <>
      <h1>Prullenbak</h1>
      <p className="lead">
        Wat hier ligt staat niet meer op de site. Terugzetten kan altijd, tot je het hier voorgoed
        verwijdert. Tot die tijd telt het nog mee voor je opslag.
      </p>
      {items && <TrashList items={items} />}
    </>
  );
}
