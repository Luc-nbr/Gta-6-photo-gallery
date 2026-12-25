import { DailyList } from "@/components/admin/daily-list";
import { photoAlt, photoUrl } from "@/lib/photo";
import { getPhotoOfTheDay, getPlannedPhotos } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export default async function AdminDailyPage() {
  await requireAdmin();
  const [current, planned] = await Promise.all([getPhotoOfTheDay(), getPlannedPhotos()]);
  return (
    <>
      <h1>Foto van de dag</h1>
      <p className="lead">
        Plan een foto in door hem bij Foto’s te openen en een datum te kiezen. Op dagen zonder
        planning kiest de site er zelf een.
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
          <figcaption>Nu op de homepage: {current.title || "zonder titel"}</figcaption>
        </figure>
      )}
      <h2>Ingepland</h2>
      {planned.length === 0 && <p className="hint">Er is nog niets ingepland.</p>}
      <DailyList planned={planned} />
    </>
  );
}
