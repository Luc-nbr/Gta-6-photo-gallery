import Link from "next/link";
import { Altimeter } from "@/components/flight/altimeter";
import { Cabin } from "@/components/flight/cabin";
import { Flaps } from "@/components/flight/flaps";
import { Sky } from "@/components/flight/sky";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Pager } from "@/components/pager";
import { albumPath, countLabel, photoUrl } from "@/lib/photo";
import {
  getAlbums,
  getFeaturedPhotos,
  getLatestPhotos,
  getPhotoPage,
  pageNumber,
} from "@/lib/queries";
import { sections } from "@/lib/site";

export default async function FlightPage({ searchParams }: PageProps<"/flightsim">) {
  const page = pageNumber((await searchParams).pagina);
  const [albums, featured, latest, { photos, total, pages }] = await Promise.all([
    getAlbums("flightsim", { withPhotos: true }),
    getFeaturedPhotos("flightsim", 12),
    getLatestPhotos("flightsim", 8),
    getPhotoPage("flightsim", page),
  ]);
  const windows = featured.length > 0 ? featured : latest;

  return (
    <>
      <Sky title={sections.flightsim.name} descend>
        <h1>{sections.flightsim.name}</h1>
      </Sky>
      <Altimeter />

      {total === 0 && (
        <p className="wrap flight-quiet">Er is nog niets opgestegen. De eerste foto’s volgen.</p>
      )}
      {page === 1 && windows.length > 0 && <Cabin photos={windows} />}

      {page === 1 && albums.length > 0 && (
        <section className="wrap flight-part">
          <div className="board">
            <h2>Vertrek</h2>
            <ul>
              {albums.map((album) => (
                <li key={album.id}>
                  <Link href={albumPath(album)}>
                    <span className="board-view">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoUrl(album.cover_thumb_path!)} alt="" loading="lazy" />
                    </span>
                    <Flaps text={album.title} width={16} />
                    <span className="board-count">{countLabel(album.photo_count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {total > 0 && (
        <section className="wrap flight-part">
          <h2>Alle foto’s</h2>
          <PhotoRows key={page} photos={photos} torn={false} />
          <Pager page={page} pages={pages} path="/flightsim" />
        </section>
      )}
    </>
  );
}
