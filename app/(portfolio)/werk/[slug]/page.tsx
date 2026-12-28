import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Band } from "@/components/looks/band";
import { Figure } from "@/components/looks/figure";
import { Mouse } from "@/components/looks/mouse";
import { Rider } from "@/components/looks/rider";
import "@/components/looks/layouts.css";
import { Letters } from "@/components/letters";
import { Pager } from "@/components/pager";
import { toTrip } from "@/lib/atlas/trips";
import { getLook, lookVars, pageColors } from "@/lib/looks";
import { albumPath, photoUrl } from "@/lib/photo";
import { getAlbum, getPhotoPage, getStory, pageNumber } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/werk/[slug]">): Promise<Metadata> {
  const album = await getAlbum("portfolio", (await params).slug);
  if (!album) return {};
  return {
    title: album.title,
    description: album.description || undefined,
    openGraph: {
      title: album.title,
      images: album.cover_large_path ? [photoUrl(album.cover_large_path)] : undefined,
    },
  };
}

export default async function SeriePage({ params, searchParams }: PageProps<"/werk/[slug]">) {
  const album = await getAlbum("portfolio", (await params).slug);
  if (!album) notFound();
  const page = pageNumber((await searchParams).pagina);
  const [{ photos, pages }, story] = await Promise.all([
    getPhotoPage("portfolio", page, { album: album.id }),
    getStory(album),
  ]);
  const look = getLook(album.look);
  const trip = toTrip(album);
  const lead = (
    <>
      {album.description && <p className="folio-lead">{album.description}</p>}
      {trip && (
        <Link href={`/kaart?album=${album.slug}`} className="folio-place">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M12 23l-1.200-9.600a6 6 0 1 1 2.400 0z" />
          </svg>
          <span className="pencil-link">
            {[trip.place, trip.country].filter(Boolean).join(", ")}
          </span>
          {trip.when && <small>{trip.when}</small>}
        </Link>
      )}
      {story && (
        <Link href={`${albumPath(album)}/verhaal`} className="torn-button">
          Speel het verhaal af
        </Link>
      )}
    </>
  );
  const pager = <Pager page={page} pages={pages} path={albumPath(album)} />;
  const heading = (
    <h1>
      <Letters text={album.title} />
    </h1>
  );
  if (!look) {
    return (
      <div className="wrap folio-page">
        {heading}
        {lead}
        <PhotoRows key={page} photos={photos} />
        {pager}
      </div>
    );
  }
  const { opening, layout, scroll } = look.moves;
  return (
    <div className="look-page" data-opening={page === 1 ? opening : undefined}>
      <style>{pageColors(look)}</style>
      {page === 1 && <Band look={look} title={album.title} as="h1" />}
      <div className="look-body">
        <div className="wrap folio-page">
          {page > 1 && heading}
          {lead}
          <div
            className="look-photos"
            data-frame={look.frame}
            data-scroll={scroll}
            style={lookVars(look)}
          >
            <PhotoRows key={page} photos={photos} layout={layout} torn={look.frame === "scheur"} />
          </div>
          {pager}
        </div>
      </div>
      <Rider look={look} />
      <Mouse key={look.id} moves={look.moves} style={lookVars(look)}>
        {look.moves.mouse === "volg" && <Figure name={look.moves.with} />}
      </Mouse>
    </div>
  );
}
