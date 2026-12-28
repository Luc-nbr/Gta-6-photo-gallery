import type { Metadata } from "next";
import Link from "next/link";
import { PhotoRows } from "@/components/folio/photo-rows";
import { TornPrint } from "@/components/folio/torn-print";
import { Postcard } from "@/components/looks/scene";
import { Sign } from "@/components/looks/sign";
import "@/components/looks/looks.css";
import { Letters } from "@/components/letters";
import { Pager } from "@/components/pager";
import { getLook, lookVars } from "@/lib/looks";
import { albumPath, countLabel, photoUrl } from "@/lib/photo";
import { getAlbums, getPhotoPage, getTexts, pageNumber } from "@/lib/queries";

export const metadata: Metadata = { title: "Werk" };

export default async function WorkPage({ searchParams }: PageProps<"/werk">) {
  const page = pageNumber((await searchParams).pagina);
  const [albums, { photos, total, pages }, texts] = await Promise.all([
    getAlbums("portfolio", { withPhotos: true }),
    getPhotoPage("portfolio", page),
    getTexts(),
  ]);
  return (
    <div className="wrap folio-page">
      <h1>
        <Letters text="Werk" />
      </h1>
      {page === 1 && total > 0 && texts["werk.intro"] && (
        <p className="folio-lead">{texts["werk.intro"]}</p>
      )}
      {total === 0 && <p className="folio-lead">Hier hangt nog niets. Kom gauw terug.</p>}
      {page === 1 && albums.length > 0 && (
        <ul className="covers">
          {albums.map((album) => {
            const look = getLook(album.look);
            return (
              <li key={album.id}>
                <Link
                  href={albumPath(album)}
                  className={look ? "look" : undefined}
                  style={look ? lookVars(look) : undefined}
                >
                  {look && <Postcard look={look} />}
                  <TornPrint id={album.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(album.cover_large_path!)} alt="" loading="lazy" />
                  </TornPrint>
                  {look ? (
                    <Sign look={look} title={album.title} />
                  ) : (
                    <span className="covers-title">{album.title}</span>
                  )}
                  <span className="covers-count">{countLabel(album.photo_count)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {total > 0 && (
        <section>
          {page === 1 && albums.length > 0 && <h2>Alles bij elkaar</h2>}
          <PhotoRows key={page} photos={photos} />
          <Pager page={page} pages={pages} path="/werk" />
        </section>
      )}
    </div>
  );
}
