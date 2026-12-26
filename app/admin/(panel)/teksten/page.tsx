import type { Metadata } from "next";
import { TextsForm } from "@/components/admin/texts-form";
import { getChangedTexts } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Teksten" };

export default async function AdminTextsPage() {
  await requireAdmin();
  return (
    <>
      <h1>Teksten</h1>
      <p className="lead">
        Wat je leeg laat, krijgt de standaardtekst die er in het grijs staat. Je verhaal en
        contactgegevens staan bij Over jou.
      </p>
      <TextsForm changed={await getChangedTexts()} />
    </>
  );
}
