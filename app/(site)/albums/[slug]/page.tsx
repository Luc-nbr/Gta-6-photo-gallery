import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DevelopStage } from "@/components/develop-stage";
import { Pager } from "@/components/pager";
import { PhotoGrid } from "@/components/photo-grid";
import { countLabel, photoUrl } from "@/lib/photo";
import { getAlbum, getPhotoPage, pageNumber } from "@/lib/queries";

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
  const { photos, pages } = await getPhotoPage(page, album.id);

  return (
    <div className="wrap">
      <header className="album-hero">
        <div className="album-intro">
          <Link href="/albums">Alle albums</Link>
          <h1>{album.title}</h1>
          {album.description && <p className="lead">{album.description}</p>}
          <p className="hint">{countLabel(album.photo_count)}</p>
        </div>
        {album.cover_thumb_path && album.cover_large_path && (
          <div className="album-print gilt">
            <DevelopStage
              image={{ thumb: album.cover_thumb_path, large: album.cover_large_path, alt: "" }}
              priority
            />
          </div>
        )}
      </header>
      <PhotoGrid key={page} photos={photos} />
      <Pager page={page} pages={pages} path={`/albums/${album.slug}`} />
    </div>
  );
}
