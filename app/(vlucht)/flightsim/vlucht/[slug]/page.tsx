import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Sky } from "@/components/flight/sky";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Pager } from "@/components/pager";
import { albumPath, photoUrl } from "@/lib/photo";
import { getAlbum, getPhotoPage, getStory, pageNumber } from "@/lib/queries";

type Props = PageProps<"/flightsim/vlucht/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const album = await getAlbum("flightsim", (await params).slug);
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

export default async function FlightAlbumPage({ params, searchParams }: Props) {
  const album = await getAlbum("flightsim", (await params).slug);
  if (!album) notFound();
  const page = pageNumber((await searchParams).pagina);
  const [{ photos, pages }, story] = await Promise.all([
    getPhotoPage("flightsim", page, { album: album.id }),
    getStory(album),
  ]);
  return (
    <>
      <Sky title={album.title}>
        <h1>{album.title}</h1>
      </Sky>
      <div className="wrap flight-album">
        {album.description && <p className="flight-lead">{album.description}</p>}
        {story && (
          <Link href={`${albumPath(album)}/verhaal`} className="sign">
            Speel het verhaal af <span aria-hidden>→</span>
          </Link>
        )}
        <PhotoRows key={page} photos={photos} torn={false} />
        <Pager page={page} pages={pages} path={albumPath(album)} />
      </div>
    </>
  );
}
