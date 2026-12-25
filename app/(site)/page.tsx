import Link from "next/link";
import { AlbumPiles } from "@/components/album-piles";
import { Letters } from "@/components/letters";
import { PhotoGrid } from "@/components/photo-grid";
import { PhotoTable } from "@/components/photo-table";
import { SlideWheel } from "@/components/slide-wheel";
import { formatDay, today } from "@/lib/dates";
import { getAlbums, getFeaturedPhotos, getLatestPhotos, getPhotoOfTheDay } from "@/lib/queries";
import { site } from "@/lib/site";

export default async function HomePage() {
  const [daily, albums, favourites, latest] = await Promise.all([
    getPhotoOfTheDay(),
    getAlbums({ featured: true, withPhotos: true, previews: true }),
    getFeaturedPhotos(12),
    getLatestPhotos(15),
  ]);

  if (!daily) {
    return (
      <div className="wrap notice">
        <h1>{site.tagline}</h1>
        <p>Hier hangt nog niets. De eerste foto’s zijn onderweg.</p>
        <Link href="/admin" className="button">
          Foto’s uploaden
        </Link>
      </div>
    );
  }

  // Bovenop ligt de foto van de dag, eromheen je favorieten en wat er nieuw is.
  const loose = [daily, ...favourites, ...latest].filter(
    (photo, index, all) => all.findIndex((other) => other.id === photo.id) === index,
  );
  return (
    <>
      <PhotoTable
        photos={loose.slice(0, 8)}
        day={formatDay(today(), { day: "numeric", month: "short" }).replace(".", "")}
      />

      {albums.length > 0 && (
        <section className="wrap section">
          <div className="section-head">
            <h2>
              <Letters text="Pak een album" />
            </h2>
            <Link href="/albums" className="tape">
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
          <Link href="/fotos" className="tape">
            Alle foto’s
          </Link>
        </div>
        <PhotoGrid photos={latest} />
      </section>
    </>
  );
}
