import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DevelopStage } from "@/components/develop-stage";
import { Letters } from "@/components/letters";
import { Pager } from "@/components/pager";
import { PhotoGrid } from "@/components/photo-grid";
import { fontStyle } from "@/lib/fonts";
import { photoUrl } from "@/lib/photo";
import { getAlbum, getPhotoPage, getStory, pageNumber } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/albums/[slug]">): Promise<Metadata> {
  const album = await getAlbum((await params).slug);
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

export default async function AlbumPage({ params, searchParams }: PageProps<"/albums/[slug]">) {
  const album = await getAlbum((await params).slug);
  if (!album) notFound();
  const page = pageNumber((await searchParams).pagina);
  const [{ photos, pages }, story] = await Promise.all([
    getPhotoPage(page, album.id),
    getStory(album.id),
  ]);

  return (
    <div className="wrap">
      <header className="album-hero">
        {album.cover_thumb_path && album.cover_large_path && (
          <div className="paper album-print">
            <DevelopStage
              image={{ thumb: album.cover_thumb_path, large: album.cover_large_path, alt: "" }}
              priority
            />
            <span className="seal">
              {album.photo_count}
              <span className="sr-only"> {album.photo_count === 1 ? "foto" : "foto’s"}</span>
            </span>
          </div>
        )}
        <h1 className="album-type" style={fontStyle(album.font)}>
          <Letters text={album.title} />
        </h1>
        {album.description && <p className="lead">{album.description}</p>}
        {story && (
          <Link href={`/albums/${album.slug}/verhaal`} className="tape story-link">
            Speel het verhaal af
          </Link>
        )}
      </header>
      <PhotoGrid key={page} photos={photos} />
      <Pager page={page} pages={pages} path={`/albums/${album.slug}`} />
    </div>
  );
}
