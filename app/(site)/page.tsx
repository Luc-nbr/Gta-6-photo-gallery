import Link from "next/link";
import { AlbumCard } from "@/components/album-card";
import { Hero } from "@/components/hero";
import { PhotoGrid } from "@/components/photo-grid";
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

  const slides = [daily, ...favourites.filter((photo) => photo.id !== daily.id).slice(0, 4)];
  return (
    <>
      <Hero photos={slides} day={formatDay(today(), { day: "numeric", month: "long" })} />

      {albums.length > 0 && (
        <section className="featured-albums">
          <div className="wrap">
            <div className="section-head">
              <h2>Uitgelichte albums</h2>
              <Link href="/albums">Alle albums</Link>
            </div>
            <div className="album-stage" data-count={Math.min(albums.length, 4)}>
              {albums.map((album, index) => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  sizes={index === 0 ? "(max-width: 800px) 94vw, 60vw" : "(max-width: 800px) 94vw, 40vw"}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {favourites.length > 0 && (
        <section className="wrap section wall-section">
          <div className="section-head">
            <h2>Favorieten</h2>
          </div>
          <PhotoGrid photos={favourites} layout="wall" />
        </section>
      )}

      <section className="wrap section">
        <div className="section-head">
          <h2>Nieuw toegevoegd</h2>
          <Link href="/fotos">Alle foto’s</Link>
        </div>
        <PhotoGrid photos={latest} />
      </section>
    </>
  );
}
