import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Letters } from "@/components/letters";
import { Pager } from "@/components/pager";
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
  return (
    <div className="wrap folio-page">
      <h1>
        <Letters text={album.title} />
      </h1>
      {album.description && <p className="folio-lead">{album.description}</p>}
      {story && (
        <Link href={`${albumPath(album)}/verhaal`} className="torn-button">
          Speel het verhaal af
        </Link>
      )}
      <PhotoRows key={page} photos={photos} />
      <Pager page={page} pages={pages} path={albumPath(album)} />
    </div>
  );
}
