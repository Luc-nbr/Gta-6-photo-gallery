import Link from "next/link";
import { AlbumPiles } from "@/components/album-piles";
import { Letters } from "@/components/letters";
import { PhotoGrid } from "@/components/photo-grid";
import { PhotoTable } from "@/components/photo-table";
import { SlideWheel } from "@/components/slide-wheel";
import { Coast } from "@/components/vice/coast";
import { formatDay, today } from "@/lib/dates";
import {
  getAlbums,
  getFeaturedPhotos,
  getLatestPhotos,
  getPhotoOfTheDay,
  getTablePhotos,
} from "@/lib/queries";
import { TABLE_PHOTOS } from "@/lib/site";
import { requireGuest } from "@/lib/supabase/server";

export default async function GtaPage() {
  await requireGuest("/gta");
  const [daily, table, albums, favourites, latest] = await Promise.all([
    getPhotoOfTheDay(),
    getTablePhotos(),
    getAlbums("gta", { featured: true, withPhotos: true, previews: true }),
    getFeaturedPhotos("gta", 12),
    getLatestPhotos("gta", 15),
  ]);

  if (!daily) {
    return (
      <div className="wrap notice">
        <h1>GTA 6</h1>
        <p>Hier hangt nog niets. De eerste foto’s zijn onderweg.</p>
      </div>
    );
  }

  const loose = table.filter((photo) => photo.id !== daily.id).slice(0, TABLE_PHOTOS);
  return (
    <>
      <Coast>
        <PhotoTable
          photos={[daily, ...loose]}
          day={formatDay(today(), { day: "numeric", month: "short" }).replace(".", "")}
        />
      </Coast>

      {albums.length > 0 && (
        <section className="wrap section">
          <div className="section-head">
            <h2 className="cool">
              <Letters text="Pak een album" />
            </h2>
            <Link href="/gta/albums" className="tape">
              Alle albums
            </Link>
          </div>
          <AlbumPiles albums={albums} />
        </section>
      )}

      {favourites.length > 0 && (
        <section className="favourites">
          <h2>
            <Letters text="Favorieten" />
          </h2>
          <SlideWheel photos={favourites} />
        </section>
      )}

      <section className="wrap section">
        <div className="section-head">
          <h2>
            <Letters text="Net binnen" />
          </h2>
          <Link href="/gta/fotos" className="tape">
            Alle foto’s
          </Link>
        </div>
        <PhotoGrid photos={latest} />
      </section>
    </>
  );
}
