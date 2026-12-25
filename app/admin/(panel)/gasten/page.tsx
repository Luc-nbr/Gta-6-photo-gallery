import { headers } from "next/headers";
import { GuestList } from "@/components/admin/guest-list";
import { originOf } from "@/lib/origin";
import { getGuests } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export default async function AdminGuestsPage() {
  await requireAdmin();
  const [guests, list] = await Promise.all([getGuests(), headers()]);
  return (
    <>
      <h1>Gastenlijst</h1>
      <p className="lead">
        Alleen wie hier staat kan bij GTA 6. Iedereen krijgt een eigen code en bevestigt bij de deur
        18 jaar of ouder te zijn. Haal je iemand van de lijst, dan gaat de deur meteen dicht.
      </p>
      <GuestList guests={guests} door={`${originOf(list)}/gta/toegang`} />
    </>
  );
}
