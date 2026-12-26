import type { Metadata } from "next";
import { DayPlanner } from "@/components/admin/day-planner";
import { today } from "@/lib/dates";
import { photoAlt, photoUrl } from "@/lib/photo";
import { getPhotoOfTheDay, getPlannedDays } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Foto van de dag" };

export default async function AdminDailyPage() {
  await requireAdmin();
  const [current, planned] = await Promise.all([getPhotoOfTheDay(), getPlannedDays()]);
  return (
    <>
      <h1>Foto van de dag</h1>
      <p className="lead">
        Dit gaat over de fototafel van GTA 6. Elke dag liggen er vanzelf andere foto’s op tafel. Wil
        je zelf kiezen? Pak een dag en leg neer wat je wilt; de lege plekken vult de site.
      </p>
      {current && (
        <figure className="daily-now">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl(current.thumb_path)}
            alt={photoAlt(current)}
            width={current.width}
            height={current.height}
          />
          <figcaption>Nu op de fototafel: {current.title || "zonder titel"}</figcaption>
        </figure>
      )}
      <DayPlanner today={today()} planned={planned} />
    </>
  );
}
